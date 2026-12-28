import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, Activity } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { api, getApiErrorMessage } from '../lib/api';
import { formatDate } from '../lib/cn';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PerformanceMetric, Sport } from '../types';
import { Badge, ConfirmDialog, EmptyState, Modal, Skeleton } from '../components/ui/Primitives';

export const PerformancePage: React.FC = () => {
  const { user } = useAuth();
  const { notify } = useToast();

  const [metrics, setMetrics] = useState<PerformanceMetric[]>([]);
  const [sports, setSports] = useState<Sport[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    metricName: '',
    metricCategory: 'Speed',
    value: '',
    unit: 's',
    benchmarkValue: '',
    percentile: '',
    sportId: '',
    notes: '',
  });

  const canWrite = user?.role !== 'RECRUITER';

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/performance', {
        params: { category: categoryFilter || undefined, limit: 50 },
      });
      setMetrics(res.data.data || []);
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to load metrics.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, notify]);

  useEffect(() => {
    api.get('/sports').then((res) => setSports(res.data.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/performance', {
        metricName: form.metricName.trim(),
        metricCategory: form.metricCategory,
        value: Number(form.value),
        unit: form.unit.trim(),
        benchmarkValue: form.benchmarkValue ? Number(form.benchmarkValue) : null,
        percentile: form.percentile ? Number(form.percentile) : null,
        sportId: form.sportId || null,
        notes: form.notes.trim() || null,
      });
      notify('Performance metric logged.');
      setModalOpen(false);
      setForm({ metricName: '', metricCategory: 'Speed', value: '', unit: 's', benchmarkValue: '', percentile: '', sportId: '', notes: '' });
      loadData();
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to save metric.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setSubmitting(true);
    try {
      await api.delete(`/performance/${deleteId}`);
      notify('Metric deleted.');
      setDeleteId(null);
      loadData();
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to delete metric.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const chartSeries = [...metrics]
    .reverse()
    .filter((m) => m.percentile !== null)
    .slice(-12)
    .map((m) => ({ date: formatDate(m.recordedAt), percentile: Number(m.percentile), metric: m.metricName }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Performance Tracking</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Log objective testing data and monitor percentile progression against benchmarks.
          </p>
        </div>
        {canWrite && (
          <button type="button" onClick={() => setModalOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" />
            Log Metric
          </button>
        )}
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {['', 'Speed', 'Power', 'Endurance', 'Agility', 'Accuracy', 'Strength'].map((cat) => (
          <button
            key={cat || 'all'}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
              categoryFilter === cat
                ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
            }`}
          >
            {cat || 'All Categories'}
          </button>
        ))}
      </div>

      {chartSeries.length >= 2 && (
        <div className="card p-5">
          <h2 className="mb-3 text-base font-bold text-slate-900 dark:text-white">Percentile Progression</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', backgroundColor: '#0f172a', color: '#fff', fontSize: '12px' }} />
                <Line type="monotone" dataKey="percentile" name="Percentile" stroke="#059669" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {loading ? (
        <Skeleton className="h-64" />
      ) : metrics.length === 0 ? (
        <EmptyState
          icon={<Activity className="h-6 w-6" />}
          title="No performance metrics yet"
          description="Record sprint times, VO2 max, vertical jump, or custom sport KPIs to unlock AI insights."
          action={canWrite ? <button type="button" onClick={() => setModalOpen(true)} className="btn-primary">Log First Metric</button> : undefined}
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Metric</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Result</th>
                  <th className="px-5 py-3.5">Benchmark</th>
                  <th className="px-5 py-3.5">Percentile</th>
                  <th className="px-5 py-3.5">Date</th>
                  {canWrite && <th className="px-5 py-3.5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {metrics.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="px-5 py-3.5 font-semibold text-slate-900 dark:text-white">{m.metricName}</td>
                    <td className="px-5 py-3.5"><Badge variant="slate">{m.metricCategory}</Badge></td>
                    <td className="px-5 py-3.5 font-semibold">{m.value} <span className="font-normal text-slate-500">{m.unit}</span></td>
                    <td className="px-5 py-3.5 text-slate-500">{m.benchmarkValue ? `${m.benchmarkValue} ${m.unit}` : '—'}</td>
                    <td className="px-5 py-3.5">
                      {m.percentile !== null ? (
                        <Badge variant={Number(m.percentile) >= 80 ? 'emerald' : Number(m.percentile) >= 55 ? 'sky' : 'amber'}>
                          {Number(m.percentile).toFixed(0)}th
                        </Badge>
                      ) : '—'}
                    </td>
                    <td className="px-5 py-3.5 text-slate-500">{formatDate(m.recordedAt)}</td>
                    {canWrite && (
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setDeleteId(m.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Log Performance Metric">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Metric Name</label>
              <input required className="input" value={form.metricName} onChange={(e) => setForm({ ...form, metricName: e.target.value })} placeholder="100m Sprint" />
            </div>
            <div>
              <label className="label">Category</label>
              <select className="input" value={form.metricCategory} onChange={(e) => setForm({ ...form, metricCategory: e.target.value })}>
                <option value="Speed">Speed</option>
                <option value="Power">Power</option>
                <option value="Endurance">Endurance</option>
                <option value="Agility">Agility</option>
                <option value="Accuracy">Accuracy</option>
                <option value="Strength">Strength</option>
              </select>
            </div>
            <div>
              <label className="label">Value</label>
              <input required type="number" step="any" className="input" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} placeholder="10.74" />
            </div>
            <div>
              <label className="label">Unit</label>
              <input required className="input" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="s, cm, %, km/h" />
            </div>
            <div>
              <label className="label">Benchmark Target (optional)</label>
              <input type="number" step="any" className="input" value={form.benchmarkValue} onChange={(e) => setForm({ ...form, benchmarkValue: e.target.value })} placeholder="10.6" />
            </div>
            <div>
              <label className="label">Percentile 0–100 (optional)</label>
              <input type="number" min={0} max={100} className="input" value={form.percentile} onChange={(e) => setForm({ ...form, percentile: e.target.value })} placeholder="86" />
            </div>
          </div>
          <div>
            <label className="label">Sport (optional)</label>
            <select className="input" value={form.sportId} onChange={(e) => setForm({ ...form, sportId: e.target.value })}>
              <option value="">Select sport</option>
              {sports.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Notes</label>
            <textarea className="input min-h-[72px]" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Conditions, equipment, observations..." />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">{submitting ? 'Saving...' : 'Save Metric'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete Performance Metric"
        description="This action permanently removes this recorded metric from your history."
        loading={submitting}
        onCancel={() => setDeleteId(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
};
