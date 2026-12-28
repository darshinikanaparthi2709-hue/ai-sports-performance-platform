import { Router } from 'express';
import { z } from 'zod';
import { Prisma, TrainingIntensity, TrainingStatus, UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { AppError, parsePagination } from '../lib/errors';

const router = Router();

const trainingSchema = z.object({
  athleteId: z.string().uuid().optional(),
  coachId: z.string().uuid().optional().nullable(),
  sportId: z.string().uuid().optional().nullable(),
  title: z.string().min(2).max(120).trim(),
  sessionType: z.string().min(2).max(60).trim(),
  durationMinutes: z.number().int().min(1).max(600),
  intensity: z.nativeEnum(TrainingIntensity).default(TrainingIntensity.MODERATE),
  rpe: z.number().int().min(1).max(10).optional().nullable(),
  caloriesBurned: z.number().int().min(0).max(10000).optional().nullable(),
  distanceKm: z.number().min(0).max(500).optional().nullable(),
  status: z.nativeEnum(TrainingStatus).default(TrainingStatus.PLANNED),
  scheduledAt: z.string().datetime().optional(),
  completedAt: z.string().datetime().optional().nullable(),
  notes: z.string().max(600).optional().nullable(),
});

router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req, 20);
    const status = typeof req.query.status === 'string' ? (req.query.status as TrainingStatus) : undefined;
    const athleteIdQuery = typeof req.query.athleteId === 'string' ? req.query.athleteId : undefined;

    let targetAthleteId = athleteIdQuery;
    if (!targetAthleteId && req.user!.role === UserRole.ATHLETE) {
      const own = await prisma.athlete.findUnique({ where: { userId: req.user!.id } });
      targetAthleteId = own?.id;
    }

    const where: Prisma.TrainingSessionWhereInput = {
      ...(targetAthleteId ? { athleteId: targetAthleteId } : {}),
      ...(status && Object.values(TrainingStatus).includes(status) ? { status } : {}),
    };

    const [items, total] = await Promise.all([
      prisma.trainingSession.findMany({
        where,
        skip,
        take: limit,
        orderBy: { scheduledAt: 'desc' },
        include: {
          athlete: { select: { id: true, user: { select: { fullName: true } } } },
          coach: { select: { id: true, user: { select: { fullName: true } } } },
          sport: { select: { id: true, name: true } },
        },
      }),
      prisma.trainingSession.count({ where }),
    ]);

    res.json({
      success: true,
      data: items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  }),
);

router.post(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    if (req.user!.role === UserRole.RECRUITER) {
      throw new AppError(403, 'Recruiters cannot create training sessions.');
    }
    const input = trainingSchema.parse(req.body);
    let athleteId = input.athleteId;
    if (!athleteId || req.user!.role === UserRole.ATHLETE) {
      const own = await prisma.athlete.findUnique({ where: { userId: req.user!.id } });
      if (!own && !athleteId) throw new AppError(400, 'Please specify an athlete profile.');
      athleteId = own?.id ?? athleteId;
    }

    const session = await prisma.trainingSession.create({
      data: {
        athleteId: athleteId!,
        coachId: input.coachId ?? null,
        sportId: input.sportId ?? null,
        title: input.title,
        sessionType: input.sessionType,
        durationMinutes: input.durationMinutes,
        intensity: input.intensity,
        rpe: input.rpe ?? null,
        caloriesBurned: input.caloriesBurned ?? null,
        distanceKm: input.distanceKm ?? null,
        status: input.status,
        scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : new Date(),
        completedAt:
          input.status === TrainingStatus.COMPLETED
            ? input.completedAt
              ? new Date(input.completedAt)
              : new Date()
            : null,
        notes: input.notes ?? null,
      },
      include: { sport: { select: { id: true, name: true } } },
    });

    res.status(201).json({ success: true, data: session });
  }),
);

router.patch(
  '/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const existing = await prisma.trainingSession.findUnique({
      where: { id },
      include: { athlete: true },
    });
    if (!existing) throw new AppError(404, 'Training session not found.');
    if (
      req.user!.role !== UserRole.ADMIN &&
      req.user!.role !== UserRole.COACH &&
      existing.athlete.userId !== req.user!.id
    ) {
      throw new AppError(403, 'You can only update your own training sessions.');
    }

    const input = trainingSchema.partial().parse(req.body);
    const nextStatus = input.status ?? existing.status;

    const updated = await prisma.trainingSession.update({
      where: { id },
      data: {
        ...input,
        scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : undefined,
        completedAt:
          nextStatus === TrainingStatus.COMPLETED
            ? input.completedAt
              ? new Date(input.completedAt)
              : existing.completedAt ?? new Date()
            : input.completedAt === null
              ? null
              : undefined,
      },
    });
    res.json({ success: true, data: updated });
  }),
);

router.delete(
  '/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const existing = await prisma.trainingSession.findUnique({
      where: { id },
      include: { athlete: true },
    });
    if (!existing) throw new AppError(404, 'Training session not found.');
    if (
      req.user!.role !== UserRole.ADMIN &&
      req.user!.role !== UserRole.COACH &&
      existing.athlete.userId !== req.user!.id
    ) {
      throw new AppError(403, 'You can only delete your own training sessions.');
    }

    await prisma.trainingSession.delete({ where: { id } });
    res.json({ success: true, message: 'Training session deleted.' });
  }),
);

export default router;
