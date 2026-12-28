import { Router } from 'express';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { authenticate, authorize } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { AppError } from '../lib/errors';

const router = Router();

const updateCoachSchema = z.object({
  sportId: z.string().uuid().optional().nullable(),
  specialization: z.string().max(150).optional().nullable(),
  certifications: z.string().max(250).optional().nullable(),
  yearsExperience: z.number().int().min(0).max(70).optional(),
  organization: z.string().max(120).optional().nullable(),
  hourlyRate: z.number().min(0).optional().nullable(),
});

router.get(
  '/',
  authenticate,
  asyncHandler(async (_req, res) => {
    const coaches = await prisma.coach.findMany({
      include: {
        user: { select: { id: true, fullName: true, email: true, avatarUrl: true, bio: true } },
        sport: { select: { id: true, name: true, category: true } },
      },
      orderBy: [{ verified: 'desc' }, { yearsExperience: 'desc' }],
    });
    res.json({ success: true, data: coaches });
  }),
);

router.patch(
  '/me',
  authenticate,
  authorize(UserRole.COACH, UserRole.ADMIN),
  asyncHandler(async (req, res) => {
    const input = updateCoachSchema.parse(req.body);
    const coach = await prisma.coach.upsert({
      where: { userId: req.user!.id },
      update: input,
      create: { userId: req.user!.id, ...input },
      include: {
        user: { select: { id: true, fullName: true, email: true, avatarUrl: true, bio: true } },
        sport: true,
      },
    });
    res.json({ success: true, data: coach });
  }),
);

router.get(
  '/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const coach = await prisma.coach.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, fullName: true, email: true, avatarUrl: true, bio: true } },
        sport: true,
      },
    });
    if (!coach) throw new AppError(404, 'Coach not found.');
    res.json({ success: true, data: coach });
  }),
);

export default router;
