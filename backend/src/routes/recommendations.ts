import { Router } from 'express';
import { z } from 'zod';
import { RecommendationStatus, UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { AppError } from '../lib/errors';
import { generateTrainingRecommendations } from '../services/aiEngine';

const router = Router();

const statusSchema = z.object({
  status: z.nativeEnum(RecommendationStatus),
});

router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    let athleteId = typeof req.query.athleteId === 'string' ? req.query.athleteId : undefined;
    if (!athleteId && req.user!.role === UserRole.ATHLETE) {
      const own = await prisma.athlete.findUnique({ where: { userId: req.user!.id } });
      athleteId = own?.id;
    }
    const items = await prisma.recommendation.findMany({
      where: athleteId ? { athleteId } : undefined,
      orderBy: { createdAt: 'desc' },
      include: { athlete: { select: { id: true, user: { select: { fullName: true } } } } },
    });
    res.json({ success: true, data: items });
  }),
);

router.post(
  '/generate',
  authenticate,
  asyncHandler(async (req, res) => {
    if (req.user!.role === UserRole.RECRUITER) {
      throw new AppError(403, 'Recruiters cannot generate training recommendations.');
    }
    const requestedAthleteId = typeof req.body?.athleteId === 'string' ? req.body.athleteId : undefined;
    const athlete = requestedAthleteId && (req.user!.role === UserRole.COACH || req.user!.role === UserRole.ADMIN)
      ? await prisma.athlete.findUnique({
          where: { id: requestedAthleteId },
          include: {
            user: { select: { fullName: true } },
            sport: { select: { name: true } },
            performances: { orderBy: { recordedAt: 'desc' }, take: 30 },
            trainingSessions: { orderBy: { scheduledAt: 'desc' }, take: 40 },
          },
        })
      : await prisma.athlete.findUnique({
          where: { userId: req.user!.id },
          include: {
            user: { select: { fullName: true } },
            sport: { select: { name: true } },
            performances: { orderBy: { recordedAt: 'desc' }, take: 30 },
            trainingSessions: { orderBy: { scheduledAt: 'desc' }, take: 40 },
          },
        });

    if (!athlete) {
      throw new AppError(404, 'Athlete profile not found.');
    }

    const result = await generateTrainingRecommendations({
      athleteName: athlete.user.fullName,
      sportName: athlete.sport?.name || 'General Athletics',
      position: athlete.position,
      careerLevel: athlete.careerLevel,
      readinessScore: Number(athlete.readinessScore),
      performances: athlete.performances.map((p) => ({
        metricName: p.metricName,
        metricCategory: p.metricCategory,
        value: Number(p.value),
        unit: p.unit,
        benchmarkValue: p.benchmarkValue !== null ? Number(p.benchmarkValue) : null,
        percentile: p.percentile !== null ? Number(p.percentile) : null,
        recordedAt: p.recordedAt,
      })),
      sessions: athlete.trainingSessions.map((s) => ({
        title: s.title,
        sessionType: s.sessionType,
        durationMinutes: s.durationMinutes,
        intensity: s.intensity,
        rpe: s.rpe,
        status: s.status,
        scheduledAt: s.scheduledAt,
      })),
    });

    const created = await prisma.$transaction(
      result.recommendations.map((rec) =>
        prisma.recommendation.create({
          data: {
            athleteId: athlete.id,
            generatedBy: rec.generatedBy,
            category: rec.category,
            priority: rec.priority,
            title: rec.title,
            rationale: rec.rationale,
            actionSteps: rec.actionSteps,
            focusMetrics: rec.focusMetrics,
            confidenceScore: rec.confidenceScore,
          },
        }),
      ),
    );

    res.status(201).json({
      success: true,
      data: {
        engineUsed: result.engineUsed,
        workload: result.workload,
        recommendations: created,
      },
    });
  }),
);

router.patch(
  '/:id/status',
  authenticate,
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const { status } = statusSchema.parse(req.body);
    const existing = await prisma.recommendation.findUnique({
      where: { id },
      include: { athlete: true },
    });
    if (!existing) throw new AppError(404, 'Recommendation not found.');
    if (
      req.user!.role !== UserRole.ADMIN &&
      req.user!.role !== UserRole.COACH &&
      existing.athlete.userId !== req.user!.id
    ) {
      throw new AppError(403, 'Not authorized to modify this recommendation.');
    }

    const updated = await prisma.recommendation.update({
      where: { id },
      data: { status },
    });
    res.json({ success: true, data: updated });
  }),
);

router.delete(
  '/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const existing = await prisma.recommendation.findUnique({
      where: { id },
      include: { athlete: true },
    });
    if (!existing) throw new AppError(404, 'Recommendation not found.');
    if (
      req.user!.role !== UserRole.ADMIN &&
      req.user!.role !== UserRole.COACH &&
      existing.athlete.userId !== req.user!.id
    ) {
      throw new AppError(403, 'Not authorized to delete this recommendation.');
    }
    await prisma.recommendation.delete({ where: { id } });
    res.json({ success: true, message: 'Recommendation deleted.' });
  }),
);

export default router;
