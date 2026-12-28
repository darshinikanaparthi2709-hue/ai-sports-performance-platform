import React, { useCallback, useEffect, useState } from 'react';
import { Plus, CheckCircle2, Trash2, CalendarClock } from 'lucide-react';
import { api, getApiErrorMessage } from '../lib/api';
import { formatDate } from '../lib/cn';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { TrainingIntensity, TrainingSession, TrainingStatus } from '../types';
import { Badge, ConfirmDialog, EmptyState, Modal, Skeleton } from '../components/ui/Primitives';

export const TrainingPage: React.FC = () => {
  const { user } = useAuth();
  const { notify } = useToast();

  const [sessions, setSessions] = useState<TrainingSession[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    sessionType: 'Speed Work',
    durationMinutes: '60',
    intensity: 'MODERATE' as TrainingIntensity,
    rpe: '7',
    caloriesBurned: '',
    status: 'PLANNED' as TrainingStatus,
    notes: '',
  });

  const canWrite = user?.role !== 'RECRUITER';

  const loadSessions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/training', { params: { status: statusFilter || undefined, limit: 50 } });
      setSessions(res.data.data || []);
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to load training log.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, notify]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/training', {
        title: form.title.trim(),
        sessionType: form.sessionType,
        durationMinutes: Number(form.durationMinutes),
        intensity: form.intensity,
        rpe: form.rpe ? Number(form.rpe) : null,
        caloriesBurned: form.caloriesBurned ? Number(form.caloriesBurned) : null,
        status: form.status,
        notes: form.notes.trim() || null,
      });
      notify('Training session added.');
      setModalOpen(false);
      setForm({ title: '', sessionType: 'Speed Work', durationMinutes: '60', intensity: 'MODERATE', rpe: '7', caloriesBurned: '', status: 'PLANNED', notes: '' });
      loadSessions();
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to save session.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const markCompleted = async (id: string) => {
    try {
      await api.patch(`/training/${id}`, { status: 'COMPLETED' });
      notify('Session marked completed!');
      loadSessions();
    } catch (err) {
      notify(getApiErrorMessage(err, 'Could not update session.'), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setSubmitting(true);
    try {
      await api.delete(`/training/${deleteId}`);
      notify('Session removed.');
      setDeleteId(null);
      loadSessions();
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to delete session.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Training History & Planner</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Schedule workouts, record RPE load, and feed accurate data into ACWR injury-risk calculations.
          </p>
        </div>
        {canWrite && (
          <button type="button" onClick={() => setModalOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" />
            New Session
          </button>
        )}
      </div>

      <div className="flex gap-2">
        {['', 'PLANNED', 'COMPLETED', 'CANCELLED'].map((st) => (
          <button
            key={st || 'all'}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
              statusFilter === st
                ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300'
                : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
            }`}
          >
            {st || 'All'}
          </button>
        ))}
      </div>

      {loading ? (
        <Skeleton className="h-64" />
      ) : sessions.length === 0 ? (
        <EmptyState
          icon={<CalendarClock className="h-6 w-6" />}
          title="No training sessions found"
          description="Plan your next speed, strength, skill, or recovery block to start tracking load."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {sessions.map((s) => (
            <div key={s.id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white">{s.title}</h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {s.sessionType} · {s.durationMinutes} min · {formatDate(s.scheduledAt)}
                  </p>
                </div>
                <Badge variant={s.status === 'COMPLETED' ? 'emerald' : s.status === 'CANCELLED' ? 'rose' : 'sky'}>
                  {s.status}
                </Badge>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge variant={s.intensity === 'MAX' ? 'rose' : s.intensity === 'HIGH' ? 'amber' : 'slate'}>
                  {s.intensity}
                </Badge>
                {s.rpe && <Badge variant="violet">RPE {s.rpe}/10</Badge>}
                {s.caloriesBurned && <Badge variant="slate">{s.caloriesBurned} kcal</Badge>}
              </div>
              {s.notes && <p className="mt-3 text-xs text-slate-600 dark:text-slate-400">{s.notes}</p>}
              {canWrite && (
                <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  {s.status === 'PLANNED' && (
                    <button
                      type="button"
                      onClick={() => markCompleted(s.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Complete
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeleteId(s.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Schedule Training Session">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="label">Session Title</label>
            <input required className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Block Starts & Acceleration" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Type</label>
              <select className="input" value={form.sessionType} onChange={(e) => setForm({ ...form, sessionType: e.target.value })}>
                <option value="Speed Work">Speed Work</option>
                <option value="Strength">Strength</option>
                <option value="Conditioning">Conditioning</option>
                <option value="Skill Work">Skill Work</option>
                <option value="Recovery">Recovery</option>
              </select>
            </div>
            <div>
              <label className="label">Duration (min)</label>
              <input required type="number" min={1} max={600} className="input" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} />
            </div>
            <div>
              <label className="label">Intensity</label>
              <select className="input" value={form.intensity} onChange={(e) => setForm({ ...form, intensity: e.target.value as TrainingIntensity })}>
                <option value="LOW">LOW</option>
                <option value="MODERATE">MODERATE</option>
                <option value="HIGH">HIGH</option>
                <option value="MAX">MAX</option>
              </select>
            </div>
            <div>
              <label className="label">RPE (1–10)</label>
              <input type="number" min={1} max={10} className="input" value={form.rpe} onChange={(e) => setForm({ ...form, rpe: e.target.value })} />
            </div>
            <div>
              <label className="label">Calories (optional)</label>
              <input type="number" min={0} className="input" value={form.caloriesBurned} onChange={(e) => setForm({ ...form, caloriesBurned: e.target.value })} />
            </div>
            <div>
              <label className="label">Status</label>
              <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as TrainingStatus })}>
                <option value="PLANNED">PLANNED</option>
                <option value="COMPLETED">COMPLETED</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">Notes</label>
            <textarea className="input min-h-[70px]" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">{submitting ? 'Saving...' : 'Save Session'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete Training Session"
        description="Are you sure you want to remove this training session?"
        loading={submitting}
        onCancel={() => setDeleteId(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
};
