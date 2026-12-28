import { Router } from 'express';
import { TrainingStatus, UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { computeWorkloadMetrics } from '../services/aiEngine';

const router = Router();

router.get(
  '/overview',
  authenticate,
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;
    const role = req.user!.role;

    const [totalAthletes, totalCoaches, totalSports, topAthletes] = await Promise.all([
      prisma.athlete.count(),
      prisma.coach.count(),
      prisma.sport.count(),
      prisma.athlete.findMany({
        where: { isDiscoverable: true },
        orderBy: { readinessScore: 'desc' },
        take: 4,
        include: {
          user: { select: { fullName: true } },
          sport: { select: { name: true } },
        },
      }),
    ]);

    if (role === UserRole.ATHLETE) {
      const athlete = await prisma.athlete.findUnique({
        where: { userId },
        include: {
          sport: true,
          performances: { orderBy: { recordedAt: 'asc' }, take: 40 },
          trainingSessions: { orderBy: { scheduledAt: 'desc' }, take: 40 },
          achievements: { orderBy: { achievedAt: 'desc' } },
          recommendations: { orderBy: { createdAt: 'desc' }, take: 5 },
        },
      });

      const sessions = athlete?.trainingSessions ?? [];
      const workload = computeWorkloadMetrics(
        sessions.map((s) => ({
          title: s.title,
          sessionType: s.sessionType,
          durationMinutes: s.durationMinutes,
          intensity: s.intensity,
          rpe: s.rpe,
          status: s.status,
          scheduledAt: s.scheduledAt,
        })),
      );

      const categoryMap = new Map<string, { sum: number; count: number }>();
      for (const p of athlete?.performances ?? []) {
        if (p.percentile !== null) {
          const curr = categoryMap.get(p.metricCategory) ?? { sum: 0, count: 0 };
          categoryMap.set(p.metricCategory, { sum: curr.sum + Number(p.percentile), count: curr.count + 1 });
        }
      }
      const categoryBreakdown = Array.from(categoryMap.entries()).map(([category, stats]) => ({
        category,
        avgPercentile: Math.round(stats.sum / stats.count),
      }));

      res.json({
        success: true,
        data: {
          role,
          kpis: {
            readinessScore: athlete ? Number(athlete.readinessScore) : 0,
            completedSessions: sessions.filter((s) => s.status === TrainingStatus.COMPLETED).length,
            plannedSessions: sessions.filter((s) => s.status === TrainingStatus.PLANNED).length,
            achievementsCount: athlete?.achievements.length ?? 0,
            activeRecommendations: athlete?.recommendations.filter((r) => r.status === 'ACTIVE').length ?? 0,
            acwr: workload.acwr,
          },
          workload,
          categoryBreakdown,
          recentPerformances: athlete?.performances.slice(-10) ?? [],
          recentSessions: sessions.slice(0, 5),
          recommendations: athlete?.recommendations ?? [],
          topAthletes,
        },
      });
      return;
    }

    // Coach / Recruiter / Admin overview
    const [recentSessions, avgReadiness, totalAchievements] = await Promise.all([
      prisma.trainingSession.findMany({
        orderBy: { scheduledAt: 'desc' },
        take: 6,
        include: {
          athlete: { select: { user: { select: { fullName: true } } } },
          sport: { select: { name: true } },
        },
      }),
      prisma.athlete.aggregate({ _avg: { readinessScore: true } }),
      prisma.achievement.count(),
    ]);

    const sportCounts = await prisma.sport.findMany({
      include: { _count: { select: { athletes: true } } },
      orderBy: { name: 'asc' },
    });

    res.json({
      success: true,
      data: {
        role,
        kpis: {
          totalAthletes,
          totalCoaches,
          totalSports,
          totalAchievements,
          avgReadinessScore: avgReadiness._avg.readinessScore ? Number(avgReadiness._avg.readinessScore.toFixed(1)) : 0,
        },
        sportDistribution: sportCounts.map((s) => ({ sport: s.name, athletes: s._count.athletes })),
        recentSessions,
        topAthletes,
      },
    });
  }),
);

export default router;
