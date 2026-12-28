import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../lib/errors';
import { hashToken, signAccessToken, signRefreshToken, verifyRefreshToken } from '../lib/tokens';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

const registerSchema = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  fullName: z.string().min(2).max(100).trim(),
  role: z.enum(['ATHLETE', 'COACH', 'RECRUITER']).default('ATHLETE'),
  sportId: z.string().uuid().optional(),
  position: z.string().max(80).optional(),
  specialization: z.string().max(120).optional(),
});

const loginSchema = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(1),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

const sanitizeUser = (user: {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  avatarUrl: string | null;
  bio: string | null;
  createdAt: Date;
  athlete?: { id: string; sportId: string | null; careerLevel: string; readinessScore: unknown; sport?: { name: string } | null } | null;
  coach?: { id: string; sportId: string | null; specialization: string | null; verified: boolean } | null;
}) => ({
  id: user.id,
  email: user.email,
  fullName: user.fullName,
  role: user.role,
  avatarUrl: user.avatarUrl,
  bio: user.bio,
  createdAt: user.createdAt,
  athleteProfile: user.athlete ?? null,
  coachProfile: user.coach ?? null,
});

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const input = registerSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email: input.email } });
    if (existing) {
      throw new AppError(409, 'An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email: input.email,
          passwordHash,
          fullName: input.fullName,
          role: input.role as UserRole,
        },
      });

      if (input.role === 'ATHLETE') {
        await tx.athlete.create({
          data: {
            userId: created.id,
            sportId: input.sportId || null,
            position: input.position || null,
          },
        });
      } else if (input.role === 'COACH') {
        await tx.coach.create({
          data: {
            userId: created.id,
            sportId: input.sportId || null,
            specialization: input.specialization || null,
          },
        });
      }

      return tx.user.findUniqueOrThrow({
        where: { id: created.id },
        include: {
          athlete: { select: { id: true, sportId: true, careerLevel: true, readinessScore: true, sport: { select: { name: true } } } },
          coach: { select: { id: true, sportId: true, specialization: true, verified: true } },
        },
      });
    });

    const accessToken = signAccessToken({ sub: user.id, email: user.email, role: user.role });
    const refresh = signRefreshToken(user.id);
    await prisma.refreshToken.create({
      data: {
        tokenHash: refresh.tokenHash,
        userId: user.id,
        expiresAt: refresh.expiresAt,
      },
    });

    res.status(201).json({
      success: true,
      data: {
        user: sanitizeUser(user),
        accessToken,
        refreshToken: refresh.token,
      },
    });
  }),
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const input = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { email: input.email },
      include: {
        athlete: { select: { id: true, sportId: true, careerLevel: true, readinessScore: true, sport: { select: { name: true } } } },
        coach: { select: { id: true, sportId: true, specialization: true, verified: true } },
      },
    });

    if (!user || !user.isActive) {
      throw new AppError(401, 'Invalid email or password.');
    }

    const valid = await bcrypt.compare(input.password, user.passwordHash);
    if (!valid) {
      throw new AppError(401, 'Invalid email or password.');
    }

    const accessToken = signAccessToken({ sub: user.id, email: user.email, role: user.role });
    const refresh = signRefreshToken(user.id);
    await prisma.refreshToken.create({
      data: {
        tokenHash: refresh.tokenHash,
        userId: user.id,
        expiresAt: refresh.expiresAt,
      },
    });

    res.json({
      success: true,
      data: {
        user: sanitizeUser(user),
        accessToken,
        refreshToken: refresh.token,
      },
    });
  }),
);

router.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const { refreshToken } = refreshSchema.parse(req.body);

    let payload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw new AppError(401, 'Invalid or expired refresh token.');
    }

    const tokenHash = hashToken(refreshToken);
    const stored = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!stored || stored.revokedAt || stored.expiresAt < new Date() || !stored.user.isActive) {
      throw new AppError(401, 'Refresh token is no longer valid.');
    }

    // Rotate refresh token
    const nextRefresh = signRefreshToken(stored.userId);
    await prisma.$transaction([
      prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } }),
      prisma.refreshToken.create({
        data: { tokenHash: nextRefresh.tokenHash, userId: stored.userId, expiresAt: nextRefresh.expiresAt },
      }),
    ]);

    const accessToken = signAccessToken({
      sub: stored.user.id,
      email: stored.user.email,
      role: stored.user.role,
    });

    res.json({
      success: true,
      data: {
        accessToken,
        refreshToken: nextRefresh.token,
      },
    });
  }),
);

router.post(
  '/logout',
  asyncHandler(async (req, res) => {
    const token = typeof req.body?.refreshToken === 'string' ? req.body.refreshToken : '';
    if (token) {
      const tokenHash = hashToken(token);
      await prisma.refreshToken.updateMany({
        where: { tokenHash, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    res.json({ success: true, message: 'Signed out successfully.' });
  }),
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: {
        athlete: { include: { sport: true } },
        coach: { include: { sport: true } },
      },
    });

    if (!user) {
      throw new AppError(404, 'User not found.');
    }

    res.json({ success: true, data: sanitizeUser(user) });
  }),
);

router.patch(
  '/profile',
  authenticate,
  asyncHandler(async (req, res) => {
    const schema = z.object({
      fullName: z.string().min(2).max(100).trim().optional(),
      bio: z.string().max(600).optional().nullable(),
      avatarUrl: z.string().url().optional().nullable().or(z.literal('')),
    });
    const input = schema.parse(req.body);

    const updated = await prisma.user.update({
      where: { id: req.user!.id },
      data: {
        ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
        ...(input.bio !== undefined ? { bio: input.bio } : {}),
        ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl || null } : {}),
      },
      include: {
        athlete: { select: { id: true, sportId: true, careerLevel: true, readinessScore: true, sport: { select: { name: true } } } },
        coach: { select: { id: true, sportId: true, specialization: true, verified: true } },
      },
    });

    res.json({ success: true, data: sanitizeUser(updated) });
  }),
);

router.post(
  '/change-password',
  authenticate,
  asyncHandler(async (req, res) => {
    const input = changePasswordSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) throw new AppError(404, 'User not found.');

    const valid = await bcrypt.compare(input.currentPassword, user.passwordHash);
    if (!valid) throw new AppError(400, 'Current password is incorrect.');

    const newHash = await bcrypt.hash(input.newPassword, 10);
    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { passwordHash: newHash } }),
      prisma.refreshToken.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } }),
    ]);

    res.json({ success: true, message: 'Password updated successfully. Please sign in again on other devices.' });
  }),
);

export default router;
