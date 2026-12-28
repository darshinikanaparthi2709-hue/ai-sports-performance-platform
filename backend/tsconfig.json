import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';
import { computeWorkloadMetrics, generateTrainingRecommendations } from '../src/services/aiEngine';
import { hashToken, signAccessToken, signRefreshToken, verifyAccessToken, verifyRefreshToken } from '../src/lib/tokens';
import { TrainingIntensity, UserRole } from '@prisma/client';

describe('AthletiQ Backend API & Services', () => {
  it('GET /api/v1/health returns service diagnostics', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.service).toBe('athletiq-backend');
    expect(res.body.dependencies).toHaveProperty('database');
    expect(res.body.dependencies).toHaveProperty('aiService');
    expect(res.body.dependencies).toHaveProperty('postureCV');
  });

  it('returns 404 JSON for unknown API route', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('rejects unauthenticated access to protected routes', async () => {
    const res = await request(app).get('/api/v1/athletes');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('validates login input payload with Zod', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'bad-email', password: '' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Validation failed');
  });

  it('validates register input payload rejects weak passwords', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'new@test.com', password: '123', fullName: 'Test Athlete', role: 'ATHLETE' });
    expect(res.status).toBe(400);
    expect(res.body.details.some((d: { path: string }) => d.path === 'password')).toBe(true);
  });

  it('blocks recruiter role from creating performance metrics (RBAC)', async () => {
    const token = signAccessToken({ sub: '00000000-0000-0000-0000-000000000001', email: 'scout@test.com', role: UserRole.RECRUITER });
    const res = await request(app)
      .post('/api/v1/performance')
      .set('Authorization', `Bearer ${token}`)
      .send({ metricName: '100m Sprint', metricCategory: 'Speed', value: 10.9, unit: 's' });
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('signs, verifies, and hashes JWT access and refresh tokens correctly', () => {
    const access = signAccessToken({ sub: 'user-123', email: 'a@b.com', role: UserRole.ATHLETE });
    const decodedAccess = verifyAccessToken(access);
    expect(decodedAccess.sub).toBe('user-123');
    expect(decodedAccess.role).toBe(UserRole.ATHLETE);

    const refresh = signRefreshToken('user-123');
    const decodedRefresh = verifyRefreshToken(refresh.token);
    expect(decodedRefresh.sub).toBe('user-123');
    expect(refresh.tokenHash).toBe(hashToken(refresh.token));
    expect(refresh.tokenHash).not.toBe(refresh.token);
  });

  it('computes ACWR workload metrics accurately and detects high acute spikes', () => {
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;
    const workload = computeWorkloadMetrics([
      { title: 'Sprint 1', sessionType: 'Speed', durationMinutes: 90, intensity: TrainingIntensity.MAX, rpe: 9, status: 'COMPLETED', scheduledAt: new Date(now - 1 * day) },
      { title: 'Sprint 2', sessionType: 'Speed', durationMinutes: 90, intensity: TrainingIntensity.HIGH, rpe: 8, status: 'COMPLETED', scheduledAt: new Date(now - 2 * day) },
      { title: 'Base 1', sessionType: 'Endurance', durationMinutes: 30, intensity: TrainingIntensity.LOW, rpe: 3, status: 'COMPLETED', scheduledAt: new Date(now - 15 * day) },
    ]);
    expect(workload.completedCount).toBe(3);
    expect(workload.acuteLoad).toBeGreaterThan(workload.chronicWeeklyAvg);
    expect(workload.acwr).toBeGreaterThan(1.3);
  });

  it('generates targeted sports-science recommendations based on weakest percentile', async () => {
    const result = await generateTrainingRecommendations({
      athleteName: 'Test Sprinter',
      sportName: 'Track & Field',
      position: '100m Sprinter',
      careerLevel: 'Collegiate',
      readinessScore: 84,
      performances: [
        { metricName: '100m Sprint', metricCategory: 'Speed', value: 10.7, unit: 's', benchmarkValue: 10.6, percentile: 90, recordedAt: new Date() },
        { metricName: 'VO2 Max', metricCategory: 'Endurance', value: 55.2, unit: 'mL/kg/min', benchmarkValue: 64.0, percentile: 45, recordedAt: new Date() },
      ],
      sessions: [],
    });
    expect(result.recommendations.length).toBeGreaterThanOrEqual(2);
    expect(result.recommendations.some((r) => r.title.includes('VO2 Max'))).toBe(true);
    expect(result.engineUsed).toBeTruthy();
  });
});
