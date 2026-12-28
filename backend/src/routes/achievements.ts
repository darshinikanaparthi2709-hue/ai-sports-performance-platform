import { Router } from 'express';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { authenticate, authorize } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { AppError } from '../lib/errors';

const router = Router();

const achievementSchema = z.object({
  athleteId: z.string().uuid().optional(),
  title: z.string().min(2).max(140).trim(),
  category: z.string().min(2).max(60).trim(),
  eventName: z.string().max(140).optional().nullable(),
  rankResult: z.string().max(80).optional().nullable(),
  achievedAt: z.string().datetime(),
  description: z.string().max(600).optional().nullable(),
  proofUrl: z.string().url().optional().nullable().or(z.literal('')),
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
    const items = await prisma.achievement.findMany({
      where: athleteId ? { athleteId } : undefined,
      orderBy: { achievedAt: 'desc' },
      include: { athlete: { select: { id: true, user: { select: { fullName: true } } } } },
    });
    res.json({ success: true, data: items });
  }),
);

router.post(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    if (req.user!.role === UserRole.RECRUITER) {
      throw new AppError(403, 'Recruiters cannot add achievements.');
    }
    const input = achievementSchema.parse(req.body);
    let athleteId = input.athleteId;
    if (!athleteId || req.user!.role === UserRole.ATHLETE) {
      const own = await prisma.athlete.findUnique({ where: { userId: req.user!.id } });
      if (!own && !athleteId) throw new AppError(400, 'Athlete profile required.');
      athleteId = own?.id ?? athleteId;
    }

    const created = await prisma.achievement.create({
      data: {
        athleteId: athleteId!,
        title: input.title,
        category: input.category,
        eventName: input.eventName ?? null,
        rankResult: input.rankResult ?? null,
        achievedAt: new Date(input.achievedAt),
        description: input.description ?? null,
        proofUrl: input.proofUrl || null,
      },
    });
    res.status(201).json({ success: true, data: created });
  }),
);

router.patch(
  '/:id/verify',
  authenticate,
  authorize(UserRole.COACH, UserRole.ADMIN),
  asyncHandler(async (req, res) => {
    const verified = Boolean(req.body?.verified ?? true);
    const id = String(req.params.id);
    const updated = await prisma.achievement.update({
      where: { id },
      data: { verified },
    });
    res.json({ success: true, data: updated });
  }),
);

router.delete(
  '/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const existing = await prisma.achievement.findUnique({
      where: { id },
      include: { athlete: true },
    });
    if (!existing) throw new AppError(404, 'Achievement not found.');
    if (
      req.user!.role !== UserRole.ADMIN &&
      req.user!.role !== UserRole.COACH &&
      existing.athlete.userId !== req.user!.id
    ) {
      throw new AppError(403, 'You can only delete your own achievements.');
    }
    await prisma.achievement.delete({ where: { id } });
    res.json({ success: true, message: 'Achievement deleted.' });
  }),
);

export default router;
