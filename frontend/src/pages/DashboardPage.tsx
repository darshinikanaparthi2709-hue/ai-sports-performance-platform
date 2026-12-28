import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  CalendarClock,
  Trophy,
  Sparkles,
  Users,
  ArrowUpRight,
  Gauge,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
} from 'recharts';
import { api, getApiErrorMessage } from '../lib/api';
import { formatDate } from '../lib/cn';
import { Badge, EmptyState, Skeleton, StatCard } from '../components/ui/Primitives';

interface OverviewResponse {
  role: string;
  kpis: Record<string, number>;
  workload?: { acuteLoad: number; chronicWeeklyAvg: number; acwr: number };
  categoryBreakdown?: Array<{ category: string; avgPercentile: number }>;
  sportDistribution?: Array<{ sport: string; athletes: number }>;
  recentPerformances?: Array<{ id: string; metricName: string; value: string; unit: string; percentile: string | null; recordedAt: string }>;
  recentSessions?: Array<{ id: string; title: string; sessionType: string; durationMinutes: number; intensity: string; status: string; scheduledAt: string; athlete?: { user: { fullName: string } } }>;
  recommendations?: Array<{ id: string; title: string; priority: string; category: string; rationale: string }>;
  topAthletes?: Array<{ id: string; position: string | null; careerLevel: string; readinessScore: string; user: { fullName: string }; sport: { name: string } | null }>;
}

export const DashboardPage: React.FC = () => {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/analytics/overview')
      .then((res) => setData(res.data.data))
      .catch((err) => setError(getApiErrorMessage(err, 'Failed to load dashboard.')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28" />)}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <EmptyState
        icon={<Activity className="h-6 w-6" />}
        title="Unable to load overview"
        description={error || 'Verify backend API and PostgreSQL database connectivity.'}
      />
    );
  }

  const isAthlete = data.role === 'ATHLETE';

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Performance Overview</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isAthlete
              ? 'Track readiness, workload balance, and AI coaching priorities.'
              : 'Monitor athlete readiness, sport distribution, and recent training activity.'}
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/ai-coach" className="btn-primary">
            <Sparkles className="h-4 w-4" />
            AI Coach
          </Link>
        </div>
      </div>

      {/* KPIs */}
      {isAthlete ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Readiness Score" value={`${data.kpis.readinessScore}/100`} sublabel="Current form index" icon={<Gauge className="h-5 w-5" />} accent="emerald" />
          <StatCard
            label="ACWR Ratio"
            value={data.kpis.acwr?.toFixed(2) ?? '1.00'}
            sublabel="Optimal window: 0.80–1.30"
            icon={<Activity className="h-5 w-5" />}
            accent={data.kpis.acwr > 1.3 ? 'amber' : 'sky'}
          />
          <StatCard label="Completed Sessions" value={data.kpis.completedSessions ?? 0} sublabel={`${data.kpis.plannedSessions ?? 0} upcoming`} icon={<CalendarClock className="h-5 w-5" />} accent="violet" />
          <StatCard label="Achievements" value={data.kpis.achievementsCount ?? 0} sublabel={`${data.kpis.activeRecommendations ?? 0} active AI tips`} icon={<Trophy className="h-5 w-5" />} accent="amber" />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total Athletes" value={data.kpis.totalAthletes ?? 0} sublabel="Across all sports" icon={<Users className="h-5 w-5" />} accent="emerald" />
          <StatCard label="Avg Readiness" value={`${data.kpis.avgReadinessScore ?? 0}/100`} sublabel="Roster benchmark" icon={<Gauge className="h-5 w-5" />} accent="sky" />
          <StatCard label="Active Coaches" value={data.kpis.totalCoaches ?? 0} sublabel={`${data.kpis.totalSports ?? 0} sports tracked`} icon={<Activity className="h-5 w-5" />} accent="violet" />
          <StatCard label="Achievements" value={data.kpis.totalAchievements ?? 0} sublabel="Logged milestones" icon={<Trophy className="h-5 w-5" />} accent="amber" />
        </div>
      )}

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        {isAthlete ? (
          <>
            <div className="card p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Percentile by Category</h2>
                <Link to="/performance" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400">
                  Log metric <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {data.categoryBreakdown && data.categoryBreakdown.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.categoryBreakdown}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                      <XAxis dataKey="category" stroke="#94a3b8" fontSize={12} />
                      <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                      <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', backgroundColor: '#0f172a', color: '#fff', fontSize: '12px' }} />
                      <Bar dataKey="avgPercentile" name="Avg Percentile" fill="#10b981" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="py-12 text-center text-sm text-slate-500">Log performance metrics with percentile targets to populate this chart.</p>
              )}
            </div>

            <div className="card p-5">
              <h2 className="mb-4 text-base font-bold text-slate-900 dark:text-white">Recent Metric Trend</h2>
              {data.recentPerformances && data.recentPerformances.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.recentPerformances.map((p) => ({ name: formatDate(p.recordedAt), percentile: Number(p.percentile ?? 0), metric: p.metricName }))}>
                      <defs>
                        <linearGradient id="dashGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0284c7" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#0284c7" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                      <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                      <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', backgroundColor: '#0f172a', color: '#fff', fontSize: '12px' }} />
                      <Area type="monotone" dataKey="percentile" name="Percentile" stroke="#0284c7" strokeWidth={2.5} fill="url(#dashGrad)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="py-12 text-center text-sm text-slate-500">No metrics logged yet.</p>
              )}
            </div>
          </>
        ) : (
          <div className="card p-5 lg:col-span-2">
            <h2 className="mb-4 text-base font-bold text-slate-900 dark:text-white">Athletes by Sport</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.sportDistribution || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                  <XAxis dataKey="sport" stroke="#94a3b8" fontSize={12} />
                  <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={12} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', backgroundColor: '#0f172a', color: '#fff', fontSize: '12px' }} />
                  <Bar dataKey="athletes" name="Athletes" fill="#059669" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Panels */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Recent Training Sessions</h2>
            <Link to="/training" className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400">View all</Link>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(data.recentSessions || []).length === 0 ? (
              <p className="py-6 text-sm text-slate-500">No sessions scheduled yet.</p>
            ) : (
              data.recentSessions?.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{s.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {s.sessionType} · {s.durationMinutes} min · {formatDate(s.scheduledAt)}
                    </p>
                  </div>
                  <Badge variant={s.status === 'COMPLETED' ? 'emerald' : s.status === 'CANCELLED' ? 'rose' : 'sky'}>
                    {s.status}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {isAthlete ? 'AI Recommendations' : 'Top Ready Athletes'}
            </h2>
            <Link to={isAthlete ? '/ai-coach' : '/athletes'} className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400">
              Explore
            </Link>
          </div>
          <div className="space-y-3">
            {isAthlete ? (
              (data.recommendations || []).length === 0 ? (
                <p className="py-6 text-sm text-slate-500">Run AI Coach to generate your first personalized plan.</p>
              ) : (
                data.recommendations?.slice(0, 3).map((rec) => (
                  <div key={rec.id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{rec.title}</p>
                      <Badge variant={rec.priority === 'HIGH' ? 'rose' : rec.priority === 'MEDIUM' ? 'amber' : 'emerald'}>
                        {rec.priority}
                      </Badge>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">{rec.rationale}</p>
                  </div>
                ))
              )
            ) : (
              (data.topAthletes || []).map((a) => (
                <div key={a.id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{a.user.fullName}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {a.sport?.name || 'Athletics'} · {a.position || a.careerLevel}
                    </p>
                  </div>
                  <Badge variant="emerald">{Number(a.readinessScore).toFixed(1)} Ready</Badge>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
