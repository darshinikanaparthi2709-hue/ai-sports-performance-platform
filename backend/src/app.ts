import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { env, isProd } from './config/env';
import { checkDatabaseConnection } from './lib/prisma';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import authRoutes from './routes/auth';
import sportsRoutes from './routes/sports';
import athletesRoutes from './routes/athletes';
import coachesRoutes from './routes/coaches';
import performanceRoutes from './routes/performance';
import trainingRoutes from './routes/training';
import achievementsRoutes from './routes/achievements';
import recommendationsRoutes from './routes/recommendations';
import postureRoutes from './routes/posture';
import analyticsRoutes from './routes/analytics';

export const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
    credentials: true,
  }),
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(isProd ? 'combined' : 'dev'));
}

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', limiter);

const healthHandler = async (_req: express.Request, res: express.Response) => {
  const dbConnected = await checkDatabaseConnection();
  let aiServiceOnline = false;
  let postureCvAvailable = false;

  if (env.AI_SERVICE_URL) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 1200);
      const aiRes = await fetch(`${env.AI_SERVICE_URL}/health`, { signal: controller.signal });
      clearTimeout(timeout);
      if (aiRes.ok) {
        const aiData = (await aiRes.json()) as { mediapipe_available?: boolean };
        aiServiceOnline = true;
        postureCvAvailable = Boolean(aiData.mediapipe_available);
      }
    } catch {
      aiServiceOnline = false;
    }
  }

  res.status(200).json({
    success: true,
    service: 'athletiq-backend',
    status: 'ok',
    timestamp: new Date().toISOString(),
    dependencies: {
      database: dbConnected ? 'connected' : 'disconnected',
      aiService: aiServiceOnline ? 'online' : 'offline (using TypeScript fallback engine)',
      postureCV: postureCvAvailable ? 'available' : 'unavailable',
      llmConfigured: Boolean(env.GEMINI_API_KEY || env.OPENAI_API_KEY),
    },
  });
};

app.get('/health', healthHandler);
app.get('/api/v1/health', healthHandler);

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/sports', sportsRoutes);
app.use('/api/v1/athletes', athletesRoutes);
app.use('/api/v1/coaches', coachesRoutes);
app.use('/api/v1/performance', performanceRoutes);
app.use('/api/v1/training', trainingRoutes);
app.use('/api/v1/achievements', achievementsRoutes);
app.use('/api/v1/recommendations', recommendationsRoutes);
app.use('/api/v1/posture', postureRoutes);
app.use('/api/v1/analytics', analyticsRoutes);

app.use(notFoundHandler);
app.use(errorHandler);
