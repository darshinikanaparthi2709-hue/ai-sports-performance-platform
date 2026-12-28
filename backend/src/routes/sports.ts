import { Router } from 'express';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { authenticate, authorize } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { AppError } from '../lib/errors';

const router = Router();

const createSportSchema = z.object({
  name: z.string().min(2).max(80).trim(),
  category: z.string().min(2).max(60).trim(),
  description: z.string().max(400).optional(),
  primaryMetrics: z.array(z.string().min(1)).default([]),
  icon: z.string().max(40).optional(),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : undefined;
    const sports = await prisma.sport.findMany({
      where: category ? { category: { equals: category, mode: 'insensitive' } } : undefined,
      include: { _count: { select: { athletes: true, coaches: true } } },
      orderBy: { name: 'asc' },
    });
    res.json({ success: true, data: sports });
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const sport = await prisma.sport.findUnique({
      where: { id },
      include: { _count: { select: { athletes: true, coaches: true, performances: true } } },
    });
    if (!sport) throw new AppError(404, 'Sport not found.');
    res.json({ success: true, data: sport });
  }),
);

router.post(
  '/',
  authenticate,
  authorize(UserRole.ADMIN, UserRole.COACH),
  asyncHandler(async (req, res) => {
    const input = createSportSchema.parse(req.body);
    const sport = await prisma.sport.create({ data: input });
    res.status(201).json({ success: true, data: sport });
  }),
);

export default router;
