import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trophy, ShieldCheck, Trash2 } from 'lucide-react';
import { api, getApiErrorMessage } from '../lib/api';
import { formatDate } from '../lib/cn';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Achievement } from '../types';
import { Badge, ConfirmDialog, EmptyState, Modal, Skeleton } from '../components/ui/Primitives';

export const AchievementsPage: React.FC = () => {
  const { user } = useAuth();
  const { notify } = useToast();

  const [items, setItems] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    category: 'Competition',
    eventName: '',
    rankResult: '',
    achievedAt: new Date().toISOString().slice(0, 10),
    description: '',
  });

  const canWrite = user?.role !== 'RECRUITER';
  const canVerify = user?.role === 'COACH' || user?.role === 'ADMIN';

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/achievements');
      setItems(res.data.data || []);
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to load achievements.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/achievements', {
        title: form.title.trim(),
        category: form.category,
        eventName: form.eventName.trim() || null,
        rankResult: form.rankResult.trim() || null,
        achievedAt: new Date(form.achievedAt).toISOString(),
        description: form.description.trim() || null,
      });
      notify('Achievement added!');
      setModalOpen(false);
      setForm({ title: '', category: 'Competition', eventName: '', rankResult: '', achievedAt: new Date().toISOString().slice(0, 10), description: '' });
      load();
    } catch (err) {
      notify(getApiErrorMessage(err, 'Could not save achievement.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleVerify = async (id: string, verified: boolean) => {
    try {
      await api.patch(`/achievements/${id}/verify`, { verified });
      notify(verified ? 'Achievement verified.' : 'Verification removed.');
      load();
    } catch (err) {
      notify(getApiErrorMessage(err, 'Could not update verification.'), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setSubmitting(true);
    try {
      await api.delete(`/achievements/${deleteId}`);
      notify('Achievement deleted.');
      setDeleteId(null);
      load();
    } catch (err) {
      notify(getApiErrorMessage(err, 'Delete failed.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Achievements & Career Milestones</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Showcase podium finishes, records, and awards — verified by coaches for recruiters.
          </p>
        </div>
        {canWrite && (
          <button type="button" onClick={() => setModalOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" />
            Add Achievement
          </button>
        )}
      </div>

      {loading ? (
        <Skeleton className="h-56" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Trophy className="h-6 w-6" />}
          title="No achievements logged yet"
          description="Add competition medals, personal records, or MVPs to strengthen your career profile."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((a) => (
            <div key={a.id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                    <Trophy className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white">{a.title}</h3>
                    <p className="text-xs text-slate-500">
                      {a.eventName || a.category} · {formatDate(a.achievedAt)}
                    </p>
                  </div>
                </div>
                {a.verified ? <Badge variant="emerald">Verified</Badge> : <Badge variant="slate">Pending</Badge>}
              </div>
              {a.rankResult && <p className="mt-3 text-sm font-semibold text-brand-700 dark:text-brand-300">{a.rankResult}</p>}
              {a.description && <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">{a.description}</p>}
              {(canVerify || canWrite) && (
                <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  {canVerify && (
                    <button
                      type="button"
                      onClick={() => toggleVerify(a.id, !a.verified)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {a.verified ? 'Unverify' : 'Verify'}
                    </button>
                  )}
                  {canWrite && (
                    <button
                      type="button"
                      onClick={() => setDeleteId(a.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Achievement">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="label">Title</label>
            <input required className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Regional 100m Gold Medal" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Category</label>
              <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="Competition">Competition</option>
                <option value="Record">Record</option>
                <option value="Award">Award</option>
                <option value="Selection">Selection</option>
              </select>
            </div>
            <div>
              <label className="label">Date Achieved</label>
              <input required type="date" className="input" value={form.achievedAt} onChange={(e) => setForm({ ...form, achievedAt: e.target.value })} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Event Name</label>
              <input className="input" value={form.eventName} onChange={(e) => setForm({ ...form, eventName: e.target.value })} placeholder="Inter-University Meet" />
            </div>
            <div>
              <label className="label">Rank / Result</label>
              <input className="input" value={form.rankResult} onChange={(e) => setForm({ ...form, rankResult: e.target.value })} placeholder="1st Place (10.68s)" />
            </div>
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input min-h-[70px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">{submitting ? 'Saving...' : 'Save Achievement'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete Achievement"
        description="This permanently removes the selected milestone from your career portfolio."
        loading={submitting}
        onCancel={() => setDeleteId(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
};
