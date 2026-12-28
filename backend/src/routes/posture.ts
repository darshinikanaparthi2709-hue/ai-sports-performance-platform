import fs from 'fs';
import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { env } from '../config/env';
import { authenticate } from '../middleware/auth';
import { postureUpload } from '../middleware/upload';
import { asyncHandler } from '../middleware/errorHandler';
import { AppError } from '../lib/errors';

const router = Router();

router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    let athleteId = typeof req.query.athleteId === 'string' ? req.query.athleteId : undefined;
    if (!athleteId && req.user!.role === UserRole.ATHLETE) {
      const own = await prisma.athlete.findUnique({ where: { userId: req.user!.id } });
      athleteId = own?.id;
    }

    const items = await prisma.postureAnalysis.findMany({
      where: athleteId ? { athleteId } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    res.json({ success: true, data: items });
  }),
);

router.post(
  '/analyze',
  authenticate,
  postureUpload.single('media'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new AppError(400, 'Please upload a video or image file under field name "media".');
    }

    const exerciseType = typeof req.body?.exerciseType === 'string' && req.body.exerciseType.trim()
      ? req.body.exerciseType.trim()
      : 'sprint_start';

    const athlete = await prisma.athlete.findUnique({ where: { userId: req.user!.id } });
    if (!athlete) {
      throw new AppError(400, 'An athlete profile is required to save posture analyses.');
    }

    let status = 'UNAVAILABLE';
    let score: number | null = null;
    let keyAngles: Record<string, number> = {};
    let feedback: string[] = [
      'Python MediaPipe posture analysis microservice is not currently reachable.',
      'Start ai-service with opencv-python and mediapipe installed to compute live joint-angle telemetry.',
      'Your uploaded file has been securely stored and logged for review.',
    ];
    let engineUsed = 'none:ai-service-offline';

    // Forward to Python AI microservice when available
    try {
      const fileBytes = fs.readFileSync(req.file.path);
      const formData = new FormData();
      const blob = new Blob([fileBytes], { type: req.file.mimetype });
      formData.append('file', blob, req.file.originalname);
      formData.append('exercise_type', exerciseType);

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      const aiRes = await fetch(`${env.AI_SERVICE_URL}/analyze-posture`, {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (aiRes.ok) {
        const result = (await aiRes.json()) as {
          status: string;
          score: number | null;
          key_angles: Record<string, number>;
          feedback: string[];
          engine_used: string;
        };
        status = result.status || 'COMPLETED';
        score = result.score ?? null;
        keyAngles = result.key_angles || {};
        feedback = result.feedback || [];
        engineUsed = result.engine_used || 'python:mediapipe';
      }
    } catch {
      // Keep honest offline status — never fabricate posture scores
    }

    const saved = await prisma.postureAnalysis.create({
      data: {
        athleteId: athlete.id,
        exerciseType,
        mediaFilename: req.file.filename,
        mediaType: req.file.mimetype,
        status,
        score,
        keyAngles,
        feedback,
        engineUsed,
      },
    });

    res.status(201).json({
      success: true,
      data: saved,
    });
  }),
);

export default router;
