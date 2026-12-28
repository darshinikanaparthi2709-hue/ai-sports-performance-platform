import React, { useCallback, useEffect, useState } from 'react';
import { Search, MapPin, Award, Users, ChevronLeft, ChevronRight } from 'lucide-react';
import { api, getApiErrorMessage } from '../lib/api';
import { initials } from '../lib/cn';
import { Athlete, Pagination, Sport } from '../types';
import { Badge, EmptyState, Modal, Skeleton } from '../components/ui/Primitives';

export const AthletesPage: React.FC = () => {
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [sports, setSports] = useState<Sport[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 9, total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [sportId, setSportId] = useState('');
  const [careerLevel, setCareerLevel] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<Athlete | null>(null);

  const loadAthletes = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/athletes', {
        params: {
          page,
          limit: 9,
          search: search.trim() || undefined,
          sportId: sportId || undefined,
          careerLevel: careerLevel || undefined,
        },
      });
      setAthletes(res.data.data || []);
      setPagination(res.data.pagination || { page: 1, limit: 9, total: 0, totalPages: 1 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load athletes.'));
    } finally {
      setLoading(false);
    }
  }, [search, sportId, careerLevel]);

  useEffect(() => {
    api.get('/sports').then((res) => setSports(res.data.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => loadAthletes(1), 220);
    return () => clearTimeout(timer);
  }, [loadAthletes]);

  const openDetails = async (id: string) => {
    try {
      const res = await api.get(`/athletes/${id}`);
      setSelected(res.data.data);
    } catch {
      // Fallback
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Athlete Discovery</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Discover verified athletes by sport, career tier, position, and readiness score.
        </p>
      </div>

      {/* Filters */}
      <div className="card grid gap-3 p-4 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, position, club, location..."
            className="input pl-10"
          />
        </div>
        <select value={sportId} onChange={(e) => setSportId(e.target.value)} className="input">
          <option value="">All Sports</option>
          {sports.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <select value={careerLevel} onChange={(e) => setCareerLevel(e.target.value)} className="input">
          <option value="">All Levels</option>
          <option value="Youth">Youth</option>
          <option value="Collegiate">Collegiate</option>
          <option value="Semi-Pro">Semi-Pro</option>
          <option value="Professional">Professional</option>
        </select>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-48" />)}
        </div>
      ) : error ? (
        <EmptyState icon={<Users className="h-6 w-6" />} title="Could not load athletes" description={error} />
      ) : athletes.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No matching athletes"
          description="Try broadening your search terms or clearing filters."
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {athletes.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => openDetails(a.id)}
                className="card flex flex-col p-5 text-left transition hover:border-brand-300 dark:hover:border-brand-700"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-600/15 text-sm font-bold text-brand-700 dark:text-brand-300">
                      {initials(a.user.fullName)}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-white">{a.user.fullName}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {a.sport?.name || 'General'} · {a.position || 'Athlete'}
                      </p>
                    </div>
                  </div>
                  <Badge variant="emerald">{Number(a.readinessScore).toFixed(0)}</Badge>
                </div>

                {a.profileHeadline && (
                  <p className="mt-3 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">{a.profileHeadline}</p>
                )}

                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4 text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {a.location || 'Remote'}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Award className="h-3.5 w-3.5" />
                    {a._count?.achievements ?? 0} awards
                  </span>
                  <Badge variant="slate">{a.careerLevel}</Badge>
                </div>
              </button>
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-500">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} athletes)
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => loadAthletes(pagination.page - 1)}
                  className="btn-secondary px-3 py-1.5"
                >
                  <ChevronLeft className="h-4 w-4" /> Prev
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => loadAthletes(pagination.page + 1)}
                  className="btn-secondary px-3 py-1.5"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Detail Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.user.fullName || ''}
        subtitle={selected ? `${selected.sport?.name || 'Athletics'} · ${selected.position || selected.careerLevel}` : ''}
        maxWidth="max-w-2xl"
      >
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                <p className="text-[11px] text-slate-500">Readiness</p>
                <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{Number(selected.readinessScore).toFixed(1)}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                <p className="text-[11px] text-slate-500">Experience</p>
                <p className="text-lg font-bold">{selected.experienceYears} yrs</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                <p className="text-[11px] text-slate-500">Height</p>
                <p className="text-lg font-bold">{selected.heightCm ? `${selected.heightCm} cm` : '—'}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                <p className="text-[11px] text-slate-500">Level</p>
                <p className="text-sm font-bold pt-1">{selected.careerLevel}</p>
              </div>
            </div>

            {selected.user.bio && (
              <p className="text-sm text-slate-600 dark:text-slate-300">{selected.user.bio}</p>
            )}

            <div>
              <h3 className="mb-2 text-sm font-bold text-slate-900 dark:text-white">Latest Performance Benchmarks</h3>
              {(selected.performances || []).length === 0 ? (
                <p className="text-xs text-slate-500">No metrics recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {selected.performances?.slice(0, 5).map((p) => (
                    <div key={p.id} className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-sm dark:border-slate-800">
                      <span>{p.metricName} <span className="text-xs text-slate-400">({p.metricCategory})</span></span>
                      <span className="font-semibold">
                        {p.value} {p.unit} {p.percentile ? <Badge variant="sky" className="ml-2">{p.percentile}%ile</Badge> : null}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="mb-2 text-sm font-bold text-slate-900 dark:text-white">Achievements</h3>
              {(selected.achievements || []).length === 0 ? (
                <p className="text-xs text-slate-500">No achievements logged yet.</p>
              ) : (
                <div className="space-y-2">
                  {selected.achievements?.map((ach) => (
                    <div key={ach.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm dark:bg-slate-800">
                      <div>
                        <p className="font-semibold">{ach.title}</p>
                        <p className="text-xs text-slate-500">{ach.eventName || ach.category} · {ach.rankResult || ''}</p>
                      </div>
                      {ach.verified && <Badge variant="emerald">Verified</Badge>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
