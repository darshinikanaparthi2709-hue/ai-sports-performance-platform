import React, { useState } from 'react';
import { Moon, Sun, Lock } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { api, getApiErrorMessage } from '../lib/api';

export const SettingsPage: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const { notify } = useToast();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      notify('New password must be at least 8 characters.', 'error');
      return;
    }
    setSaving(true);
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword });
      notify('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to change password.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Settings</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Manage appearance and account security.</p>
      </div>

      <div className="card flex items-center justify-between p-6">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Appearance</h2>
          <p className="text-sm text-slate-500">Current theme: {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</p>
        </div>
        <button type="button" onClick={toggleTheme} className="btn-secondary">
          {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          Switch to {theme === 'light' ? 'Dark' : 'Light'}
        </button>
      </div>

      <form onSubmit={handlePasswordChange} className="card space-y-4 p-6">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-slate-500" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Update Password</h2>
        </div>
        <div>
          <label className="label">Current Password</label>
          <input required type="password" className="input" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
        </div>
        <div>
          <label className="label">New Password (min 8 characters)</label>
          <input required type="password" minLength={8} className="input" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
        </div>
        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
};
