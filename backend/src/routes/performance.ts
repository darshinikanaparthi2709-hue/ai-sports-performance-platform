import { Router } from 'express';
import { z } from 'zod';
import { Prisma, UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { AppError, parsePagination } from '../lib/errors';

const router = Router();

const createPerformanceSchema = z.object({
  athleteId: z.string().uuid().optional(),
  sportId: z.string().uuid().optional().nullable(),
  metricName: z.string().min(2).max(80).trim(),
  metricCategory: z.string().min(2).max(50).trim(),
  value: z.number().finite(),
  unit: z.string().min(1).max(24).trim(),
  benchmarkValue: z.number().finite().optional().nullable(),
  percentile: z.number().min(0).max(100).optional().nullable(),
  recordedAt: z.string().datetime().optional(),
  notes: z.string().max(500).optional().nullable(),
});

async function resolveAthleteIdForUser(userId: string, role: UserRole, providedId?: string): Promise<string> {
  if (providedId && (role === UserRole.COACH || role === UserRole.ADMIN)) {
    return providedId;
  }
  const athlete = await prisma.athlete.findUnique({ where: { userId } });
  if (!athlete) {
    if (providedId) return providedId;
    throw new AppError(400, 'Please select an athlete or create an athlete profile first.');
  }
  return athlete.id;
}

router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req, 20);
    const athleteIdQuery = typeof req.query.athleteId === 'string' ? req.query.athleteId : undefined;
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : undefined;
    const metricName = typeof req.query.metricName === 'string' ? req.query.metricName.trim() : undefined;

    let targetAthleteId = athleteIdQuery;
    if (!targetAthleteId && req.user!.role === UserRole.ATHLETE) {
      const own = await prisma.athlete.findUnique({ where: { userId: req.user!.id } });
      targetAthleteId = own?.id;
    }

    const where: Prisma.PerformanceWhereInput = {
      ...(targetAthleteId ? { athleteId: targetAthleteId } : {}),
      ...(category ? { metricCategory: { equals: category, mode: 'insensitive' } } : {}),
      ...(metricName ? { metricName: { contains: metricName, mode: 'insensitive' } } : {}),
    };

    const [items, total] = await Promise.all([
      prisma.performance.findMany({
        where,
        skip,
        take: limit,
        orderBy: { recordedAt: 'desc' },
        include: {
          athlete: { select: { id: true, user: { select: { fullName: true } } } },
          sport: { select: { id: true, name: true } },
        },
      }),
      prisma.performance.count({ where }),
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
      throw new AppError(403, 'Recruiters have read-only access to performance records.');
    }
    const input = createPerformanceSchema.parse(req.body);
    const athleteId = await resolveAthleteIdForUser(req.user!.id, req.user!.role, input.athleteId);

    const record = await prisma.performance.create({
      data: {
        athleteId,
        sportId: input.sportId || null,
        metricName: input.metricName,
        metricCategory: input.metricCategory,
        value: input.value,
        unit: input.unit,
        benchmarkValue: input.benchmarkValue ?? null,
        percentile: input.percentile ?? null,
        recordedAt: input.recordedAt ? new Date(input.recordedAt) : new Date(),
        notes: input.notes ?? null,
        recordedById: req.user!.id,
      },
      include: { sport: { select: { id: true, name: true } } },
    });

    res.status(201).json({ success: true, data: record });
  }),
);

router.patch(
  '/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const existing = await prisma.performance.findUnique({
      where: { id },
      include: { athlete: true },
    });
    if (!existing) throw new AppError(404, 'Performance metric not found.');
    if (
      req.user!.role !== UserRole.ADMIN &&
      req.user!.role !== UserRole.COACH &&
      existing.athlete.userId !== req.user!.id
    ) {
      throw new AppError(403, 'You can only edit your own performance records.');
    }

    const input = createPerformanceSchema.partial().parse(req.body);
    const updated = await prisma.performance.update({
      where: { id },
      data: {
        ...input,
        recordedAt: input.recordedAt ? new Date(input.recordedAt) : undefined,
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
    const existing = await prisma.performance.findUnique({
      where: { id },
      include: { athlete: true },
    });
    if (!existing) throw new AppError(404, 'Performance metric not found.');
    if (
      req.user!.role !== UserRole.ADMIN &&
      req.user!.role !== UserRole.COACH &&
      existing.athlete.userId !== req.user!.id
    ) {
      throw new AppError(403, 'You can only delete your own performance records.');
    }

    await prisma.performance.delete({ where: { id } });
    res.json({ success: true, message: 'Performance metric deleted.' });
  }),
);

export default router;
