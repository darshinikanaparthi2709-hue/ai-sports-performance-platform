import { TrainingIntensity, RecommendationPriority } from '@prisma/client';
import { env } from '../config/env';

export interface PerformanceInput {
  metricName: string;
  metricCategory: string;
  value: number;
  unit: string;
  benchmarkValue: number | null;
  percentile: number | null;
  recordedAt: Date;
}

export interface SessionInput {
  title: string;
  sessionType: string;
  durationMinutes: number;
  intensity: TrainingIntensity;
  rpe: number | null;
  status: string;
  scheduledAt: Date;
}

export interface AthleteContext {
  athleteName: string;
  sportName: string;
  position: string | null;
  careerLevel: string;
  readinessScore: number;
  performances: PerformanceInput[];
  sessions: SessionInput[];
}

export interface GeneratedRecommendation {
  category: string;
  priority: RecommendationPriority;
  title: string;
  rationale: string;
  actionSteps: string[];
  focusMetrics: string[];
  confidenceScore: number;
  generatedBy: string;
}

const INTENSITY_MULTIPLIER: Record<TrainingIntensity, number> = {
  LOW: 0.75,
  MODERATE: 1.0,
  HIGH: 1.35,
  MAX: 1.7,
};

export function computeWorkloadMetrics(sessions: SessionInput[]) {
  const now = Date.now();
  const ms7 = 7 * 24 * 60 * 60 * 1000;
  const ms28 = 28 * 24 * 60 * 60 * 1000;

  let acuteLoad = 0;
  let chronicTotal = 0;
  let highIntensityCount = 0;
  let completedCount = 0;

  for (const s of sessions) {
    if (s.status !== 'COMPLETED') continue;
    completedCount += 1;
    const ageMs = now - new Date(s.scheduledAt).getTime();
    const rpe = s.rpe ?? (s.intensity === 'MAX' ? 9 : s.intensity === 'HIGH' ? 7 : s.intensity === 'MODERATE' ? 5 : 3);
    const load = s.durationMinutes * rpe * INTENSITY_MULTIPLIER[s.intensity];

    if (ageMs >= 0 && ageMs <= ms7) {
      acuteLoad += load;
      if (s.intensity === 'HIGH' || s.intensity === 'MAX') highIntensityCount += 1;
    }
    if (ageMs >= 0 && ageMs <= ms28) {
      chronicTotal += load;
    }
  }

  const chronicWeeklyAvg = chronicTotal / 4;
  const acwr = chronicWeeklyAvg > 0 ? Number((acuteLoad / chronicWeeklyAvg).toFixed(2)) : 1.0;

  return {
    acuteLoad: Math.round(acuteLoad),
    chronicWeeklyAvg: Math.round(chronicWeeklyAvg),
    acwr,
    highIntensityCount,
    completedCount,
  };
}

export async function generateTrainingRecommendations(
  ctx: AthleteContext,
): Promise<{ recommendations: GeneratedRecommendation[]; engineUsed: string; workload: ReturnType<typeof computeWorkloadMetrics> }> {
  const workload = computeWorkloadMetrics(ctx.sessions);

  // 1. Try optional Python FastAPI AI service first
  if (env.AI_SERVICE_URL) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(`${env.AI_SERVICE_URL}/analyze-training`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          athlete_name: ctx.athleteName,
          sport_name: ctx.sportName,
          position: ctx.position,
          career_level: ctx.careerLevel,
          readiness_score: ctx.readinessScore,
          workload,
          performances: ctx.performances.slice(0, 30).map((p) => ({
            metric_name: p.metricName,
            metric_category: p.metricCategory,
            value: p.value,
            unit: p.unit,
            benchmark_value: p.benchmarkValue,
            percentile: p.percentile,
            recorded_at: p.recordedAt.toISOString(),
          })),
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (res.ok) {
        const data = (await res.json()) as {
          recommendations?: Array<{
            category: string;
            priority: RecommendationPriority;
            title: string;
            rationale: string;
            action_steps: string[];
            focus_metrics: string[];
            confidence_score: number;
            generated_by: string;
          }>;
          engine_used?: string;
        };
        if (Array.isArray(data.recommendations) && data.recommendations.length > 0) {
          return {
            recommendations: data.recommendations.map((r) => ({
              category: r.category,
              priority: r.priority,
              title: r.title,
              rationale: r.rationale,
              actionSteps: r.action_steps,
              focusMetrics: r.focus_metrics,
              confidenceScore: r.confidence_score,
              generatedBy: r.generated_by,
            })),
            engineUsed: data.engine_used || 'python:sports-science-v1',
            workload,
          };
        }
      }
    } catch {
      // Fall through cleanly to local TypeScript sports-science engine
    }
  }

  // 2. Quantitative TypeScript Sports-Science Engine (ACWR + Percentile Gap Analysis)
  const recommendations: GeneratedRecommendation[] = [];

  if (workload.acwr > 1.3) {
    recommendations.push({
      category: 'Recovery & Load Management',
      priority: 'HIGH',
      title: 'Reduce Acute Training Spike (Deload Week)',
      rationale: `Your 7-day Acute:Chronic Workload Ratio (ACWR) is ${workload.acwr}, above the optimal 0.8–1.3 performance window. Elevated acute spikes raise soft-tissue injury risk.`,
      actionSteps: [
        'Cut total session volume by 20–25% for the next 5–7 days.',
        'Replace one HIGH/MAX intensity session with Zone 2 aerobic recovery and mobility work.',
        'Target 8+ hours of sleep and monitor morning resting heart rate.',
      ],
      focusMetrics: ['ACWR', 'RPE', 'Readiness Score'],
      confidenceScore: 0.91,
      generatedBy: 'engine:sports-science-v1',
    });
  } else if (workload.acwr < 0.75 && workload.completedCount >= 3) {
    recommendations.push({
      category: 'Progressive Overload',
      priority: 'MEDIUM',
      title: 'Gradually Build Weekly Training Stimulus',
      rationale: `Your ACWR is ${workload.acwr}, indicating recent training load is below your 4-week baseline. A structured ramp will restore peak adaptation.`,
      actionSteps: [
        'Increase total weekly duration by 10–12% (avoid jumping more than 15%).',
        'Schedule 2 targeted sport-specific skill or speed sessions with RPE 7–8.',
        'Log post-session RPE and readiness score to track response.',
      ],
      focusMetrics: ['Training Load', 'Session Duration', 'RPE'],
      confidenceScore: 0.84,
      generatedBy: 'engine:sports-science-v1',
    });
  } else {
    recommendations.push({
      category: 'Peak Conditioning',
      priority: 'LOW',
      title: 'Maintain Optimal Load Window & Sharpen Execution',
      rationale: `Your ACWR is ${workload.acwr}, sitting squarely inside the optimal 0.8–1.3 adaptation zone for ${ctx.sportName} (${ctx.careerLevel}).`,
      actionSteps: [
        'Hold current weekly volume steady while improving movement quality at race/game pace.',
        'Keep at least 48 hours between MAX-intensity neuromuscular sessions.',
        'Re-test primary benchmark metrics at the end of this training block.',
      ],
      focusMetrics: ['Readiness Score', 'ACWR'],
      confidenceScore: 0.82,
      generatedBy: 'engine:sports-science-v1',
    });
  }

  // Identify weakest percentile metrics
  const withPercentile = ctx.performances
    .filter((p) => p.percentile !== null)
    .sort((a, b) => (a.percentile ?? 100) - (b.percentile ?? 100));

  if (withPercentile.length > 0) {
    const weakest = withPercentile[0];
    recommendations.push({
      category: 'Weakness Remediation',
      priority: (weakest.percentile ?? 100) < 55 ? 'HIGH' : 'MEDIUM',
      title: `Target ${weakest.metricName} (${weakest.metricCategory})`,
      rationale: `${weakest.metricName} sits at the ${Math.round(weakest.percentile ?? 0)}th percentile (${weakest.value} ${weakest.unit}${weakest.benchmarkValue ? ` vs. benchmark ${weakest.benchmarkValue} ${weakest.unit}` : ''}), representing your highest-leverage growth opportunity.`,
      actionSteps: [
        `Add two 20-minute micro-blocks per week dedicated to ${weakest.metricCategory.toLowerCase()} development.`,
        `Pair technical drills with video posture review to eliminate mechanical energy leaks.`,
        `Re-measure ${weakest.metricName} in 14 days to confirm positive trend.`,
      ],
      focusMetrics: [weakest.metricName, weakest.metricCategory],
      confidenceScore: 0.88,
      generatedBy: 'engine:sports-science-v1',
    });
  } else {
    recommendations.push({
      category: 'Baseline Assessment',
      priority: 'HIGH',
      title: `Record ${ctx.sportName} Benchmark Metrics`,
      rationale: `Benchmark percentile data is missing for your profile. Establishing baseline numbers enables data-driven progression and recruiter visibility.`,
      actionSteps: [
        `Log at least 3 core ${ctx.sportName} metrics (speed, endurance, power, or accuracy).`,
        'Include benchmark target values so percentile ranking can be tracked automatically.',
        'Repeat the identical testing protocol every 4 weeks.',
      ],
      focusMetrics: ['Speed', 'Endurance', 'Power'],
      confidenceScore: 0.86,
      generatedBy: 'engine:sports-science-v1',
    });
  }

  // Career & discovery recommendation
  recommendations.push({
    category: 'Career & Scouting Readiness',
    priority: 'MEDIUM',
    title: `Elevate ${ctx.careerLevel} Profile for Recruiters`,
    rationale: `Athletes with complete ${ctx.sportName} metrics, verified achievements, and recent training consistency stand out in recruiter discovery feeds.`,
    actionSteps: [
      'Ensure at least 2 recent competition results or milestones are logged in Achievements.',
      'Upload a clean technique clip in AI Coach to validate movement efficiency.',
      'Keep your readiness score and profile headline updated before scouting windows.',
    ],
    focusMetrics: ['Readiness Score', 'Verified Achievements'],
    confidenceScore: 0.79,
    generatedBy: 'engine:sports-science-v1',
  });

  // 3. Optional direct LLM enrichment if Gemini/OpenAI API key is set in Node env
  if (env.GEMINI_API_KEY) {
    try {
      const prompt = `You are an elite sports performance scientist. Given athlete ${ctx.athleteName} (${ctx.sportName}, ${ctx.position || 'general'}, level: ${ctx.careerLevel}, readiness: ${ctx.readinessScore}/100, ACWR: ${workload.acwr}), recent metrics: ${JSON.stringify(ctx.performances.slice(0, 8))}, return a concise JSON array of 1 high-impact personalized coaching recommendation with keys: category, priority ("HIGH"|"MEDIUM"|"LOW"), title, rationale, actionSteps (array of 3 strings), focusMetrics (array of strings), confidenceScore (0.0-1.0). Return valid JSON only.`;
      const llmRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${env.GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        },
      );
      if (llmRes.ok) {
        const llmData = (await llmRes.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const rawText = llmData.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const cleaned = rawText.replace(/```json|```/g, '').trim();
        const parsed = JSON.parse(cleaned) as Array<Omit<GeneratedRecommendation, 'generatedBy'>>;
        if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].title) {
          recommendations.unshift({
            ...parsed[0],
            generatedBy: 'llm:gemini-2.0-flash',
          });
          return { recommendations, engineUsed: 'llm:gemini-2.0-flash+sports-science-v1', workload };
        }
      }
    } catch {
      // Gracefully keep sports-science recommendations
    }
  }

  return { recommendations, engineUsed: 'engine:sports-science-v1', workload };
}
