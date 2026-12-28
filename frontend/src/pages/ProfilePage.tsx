import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { api, getApiErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Sport } from '../types';

export const ProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { notify } = useToast();

  const [sports, setSports] = useState<Sport[]>([]);
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [position, setPosition] = useState('');
  const [sportId, setSportId] = useState('');
  const [location, setLocation] = useState('');
  const [clubTeam, setClubTeam] = useState('');
  const [careerLevel, setCareerLevel] = useState('Collegiate');
  const [profileHeadline, setProfileHeadline] = useState('');
  const [isDiscoverable, setIsDiscoverable] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/sports').then((res) => setSports(res.data.data || [])).catch(() => {});
    if (user?.role === 'ATHLETE') {
      api.get('/athletes/me').then((res) => {
        const a = res.data.data;
        if (a) {
          setPosition(a.position || '');
          setSportId(a.sportId || '');
          setLocation(a.location || '');
          setClubTeam(a.clubTeam || '');
          setCareerLevel(a.careerLevel || 'Collegiate');
          setProfileHeadline(a.profileHeadline || '');
          setIsDiscoverable(Boolean(a.isDiscoverable));
        }
      }).catch(() => {});
    }
  }, [user?.role]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch('/auth/profile', { fullName: fullName.trim(), bio: bio.trim() || null });
      if (user?.role === 'ATHLETE') {
        await api.patch('/athletes/me', {
          sportId: sportId || null,
          position: position.trim() || null,
          location: location.trim() || null,
          clubTeam: clubTeam.trim() || null,
          careerLevel,
          profileHeadline: profileHeadline.trim() || null,
          isDiscoverable,
        });
      }
      await refreshUser();
      notify('Profile updated successfully.');
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to update profile.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Profile</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Keep your bio, athletic metadata, and recruiter visibility current.
        </p>
      </div>

      <form onSubmit={handleSave} className="card space-y-5 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Full Name</label>
            <input required className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div>
            <label className="label">Email (read-only)</label>
            <input disabled className="input opacity-70" value={user?.email || ''} />
          </div>
        </div>

        <div>
          <label className="label">Bio</label>
          <textarea className="input min-h-[88px]" value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Share your athletic goals, coaching background, or scouting focus..." />
        </div>

        {user?.role === 'ATHLETE' && (
          <>
            <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
              <h2 className="mb-4 text-sm font-bold text-slate-900 dark:text-white">Athlete Details</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label">Primary Sport</label>
                  <select className="input" value={sportId} onChange={(e) => setSportId(e.target.value)}>
                    <option value="">Select sport</option>
                    {sports.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Position / Event</label>
                  <input className="input" value={position} onChange={(e) => setPosition(e.target.value)} />
                </div>
                <div>
                  <label className="label">Career Level</label>
                  <select className="input" value={careerLevel} onChange={(e) => setCareerLevel(e.target.value)}>
                    <option value="Youth">Youth</option>
                    <option value="Collegiate">Collegiate</option>
                    <option value="Semi-Pro">Semi-Pro</option>
                    <option value="Professional">Professional</option>
                  </select>
                </div>
                <div>
                  <label className="label">Location</label>
                  <input className="input" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Bengaluru, IN" />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Club / University Team</label>
                  <input className="input" value={clubTeam} onChange={(e) => setClubTeam(e.target.value)} />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Scouting Headline</label>
                  <input className="input" value={profileHeadline} onChange={(e) => setProfileHeadline(e.target.value)} placeholder="Sub-10.7 sprinter with 90th percentile acceleration" />
                </div>
              </div>

              <label className="mt-4 flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={isDiscoverable}
                  onChange={(e) => setIsDiscoverable(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                <span className="text-sm text-slate-700 dark:text-slate-300">
                  Allow verified recruiters and scouts to discover my profile
                </span>
              </label>
            </div>
          </>
        )}

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
};
