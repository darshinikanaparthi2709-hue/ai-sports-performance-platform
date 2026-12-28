import { Router } from 'express';
import { z } from 'zod';
import { Prisma, UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { authenticate, authorize } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { AppError, parsePagination } from '../lib/errors';

const router = Router();

const updateAthleteSchema = z.object({
  sportId: z.string().uuid().optional().nullable(),
  position: z.string().max(80).optional().nullable(),
  age: z.number().int().min(10).max(100).optional().nullable(),
  heightCm: z.number().min(81).max(259).optional().nullable(),
  weightKg: z.number().min(21).max(299).optional().nullable(),
  dominantSide: z.string().max(20).optional().nullable(),
  experienceYears: z.number().int().min(0).max(60).optional(),
  location: z.string().max(100).optional().nullable(),
  clubTeam: z.string().max(100).optional().nullable(),
  careerLevel: z.string().max(40).optional(),
  readinessScore: z.number().min(0).max(100).optional(),
  profileHeadline: z.string().max(200).optional().nullable(),
  isDiscoverable: z.boolean().optional(),
});

router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req, 12);
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const sportId = typeof req.query.sportId === 'string' ? req.query.sportId.trim() : '';
    const careerLevel = typeof req.query.careerLevel === 'string' ? req.query.careerLevel.trim() : '';
    const minReadiness = req.query.minReadiness ? Number(req.query.minReadiness) : undefined;

    const where: Prisma.AthleteWhereInput = {
      ...(req.user!.role === UserRole.RECRUITER ? { isDiscoverable: true } : {}),
      ...(sportId ? { sportId } : {}),
      ...(careerLevel ? { careerLevel: { equals: careerLevel, mode: 'insensitive' } } : {}),
      ...(Number.isFinite(minReadiness) ? { readinessScore: { gte: minReadiness! } } : {}),
      ...(search
        ? {
            OR: [
              { user: { fullName: { contains: search, mode: 'insensitive' } } },
              { position: { contains: search, mode: 'insensitive' } },
              { location: { contains: search, mode: 'insensitive' } },
              { clubTeam: { contains: search, mode: 'insensitive' } },
              { profileHeadline: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.athlete.findMany({
        where,
        skip,
        take: limit,
        orderBy: { readinessScore: 'desc' },
        include: {
          user: { select: { id: true, fullName: true, email: true, avatarUrl: true, bio: true } },
          sport: { select: { id: true, name: true, category: true } },
          _count: { select: { achievements: true, performances: true, trainingSessions: true } },
        },
      }),
      prisma.athlete.count({ where }),
    ]);

    res.json({
      success: true,
      data: items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  }),
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const athlete = await prisma.athlete.findUnique({
      where: { userId: req.user!.id },
      include: {
        user: { select: { id: true, fullName: true, email: true, avatarUrl: true, bio: true, role: true } },
        sport: true,
        _count: { select: { achievements: true, performances: true, trainingSessions: true, recommendations: true } },
      },
    });
    if (!athlete) throw new AppError(404, 'Athlete profile not found for this account.');
    res.json({ success: true, data: athlete });
  }),
);

router.patch(
  '/me',
  authenticate,
  authorize(UserRole.ATHLETE, UserRole.ADMIN),
  asyncHandler(async (req, res) => {
    const input = updateAthleteSchema.parse(req.body);
    const updated = await prisma.athlete.upsert({
      where: { userId: req.user!.id },
      update: input,
      create: {
        userId: req.user!.id,
        ...input,
      },
      include: {
        user: { select: { id: true, fullName: true, email: true, avatarUrl: true, bio: true } },
        sport: true,
      },
    });
    res.json({ success: true, data: updated });
  }),
);

router.get(
  '/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const athlete = await prisma.athlete.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, fullName: true, email: true, avatarUrl: true, bio: true } },
        sport: true,
        performances: { orderBy: { recordedAt: 'desc' }, take: 20 },
        trainingSessions: { orderBy: { scheduledAt: 'desc' }, take: 10 },
        achievements: { orderBy: { achievedAt: 'desc' } },
        recommendations: { orderBy: { createdAt: 'desc' }, take: 5 },
      },
    });
    if (!athlete) throw new AppError(404, 'Athlete not found.');
    if (req.user!.role === UserRole.RECRUITER && !athlete.isDiscoverable) {
      throw new AppError(403, 'This athlete profile is private.');
    }
    res.json({ success: true, data: athlete });
  }),
);

export default router;
