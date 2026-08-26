import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../lib/api';
import { UserSettings, AIMode } from '../types';
import { LoadingState } from '../components/common/LoadingState';
import { Button } from '../components/common/Button';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { 
  Settings, 
  Brain, 
  Download, 
  Trash2, 
  ShieldAlert, 
  Check, 
  Clock, 
  User, 
  Moon, 
  Sparkles,
  AlertCircle
} from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const data = await api.getSettings();
      setSettings(data);
    } catch (err: any) {
      console.error('Failed to load settings:', err);
      setError(err?.message || 'Failed to load user settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleUpdate = async (updates: Partial<UserSettings>) => {
    if (!settings) return;
    setSaving(true);
    setSavedSuccess(false);
    setError(null);

    try {
      const updated = await api.updateSettings(updates);
      setSettings(updated);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2500);
    } catch (err: any) {
      console.error('Failed to update settings:', err);
      setError(err?.message || 'Failed to update preferences.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportData = async () => {
    setExporting(true);
    setError(null);
    try {
      const data = await api.exportData();
      const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
        JSON.stringify(data, null, 2)
      )}`;
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', jsonString);
      downloadAnchor.setAttribute(
        'download',
        `reflection_ai_export_${new Date().toISOString().slice(0, 10)}.json`
      );
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    } catch (err: any) {
      console.error('Failed to export data:', err);
      setError(err?.message || 'Failed to export data.');
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    setError(null);
    try {
      await api.deleteAccount();
      await signOut();
      navigate('/');
    } catch (err: any) {
      console.error('Failed to delete account:', err);
      setError(err?.message || 'Failed to delete account.');
      setDeletingAccount(false);
    }
  };

  if (loading || !settings) {
    return <LoadingState message="Loading preferences..." height="h-[70vh]" />;
  }

  return (
    <div className="space-y-8 max-w-3xl mx-auto pb-12">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Settings & Preferences
        </h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
          Customize your reflection AI companion, notifications, data export, and privacy.
        </p>
      </div>

      {savedSuccess && (
        <div className="flex items-center gap-2 p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>Preferences updated successfully!</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-3 bg-rose-50 text-rose-800 border border-rose-200 rounded-xl text-xs">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Account Info */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
          <User className="w-4 h-4 text-zinc-500" />
          <span>Authenticated Account</span>
        </h3>

        <div className="flex items-center gap-4">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'Avatar'}
              referrerPolicy="no-referrer"
              className="h-12 w-12 rounded-full border border-zinc-200 dark:border-zinc-700"
            />
          ) : (
            <div className="h-12 w-12 rounded-full bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 flex items-center justify-center font-bold">
              {(user?.displayName || user?.email || 'U')[0].toUpperCase()}
            </div>
          )}

          <div>
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {user?.displayName || 'Reflector'}
            </p>
            <p className="text-xs text-zinc-500">{user?.email}</p>
            <p className="text-[10px] text-zinc-400 mt-1">
              UID: <span className="font-mono">{user?.uid}</span>
            </p>
          </div>
        </div>
      </div>

      {/* AI Companion Preferences */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 space-y-5">
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-indigo-500" />
          <span>AI Interaction Tuning</span>
        </h3>

        {/* AI Tone */}
        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2">
            AI Personality & Tone
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 'empathetic', label: 'Empathetic', desc: 'Warm & validating' },
              { id: 'socratic', label: 'Socratic', desc: 'Deep probing questions' },
              { id: 'direct', label: 'Direct', desc: 'Clear & concise' },
              { id: 'analytical', label: 'Analytical', desc: 'Logic & systems' },
            ].map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleUpdate({ aiTone: t.id as any })}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  settings.aiTone === t.id
                    ? 'border-zinc-900 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'border-zinc-200 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                }`}
              >
                <p className="text-xs font-semibold">{t.label}</p>
                <p className={`text-[10px] mt-0.5 ${settings.aiTone === t.id ? 'opacity-80' : 'text-zinc-400'}`}>
                  {t.desc}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Response Length */}
        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2">
            Response Depth
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'concise', label: 'Concise' },
              { id: 'balanced', label: 'Balanced' },
              { id: 'in_depth', label: 'In-Depth Exploration' },
            ].map(l => (
              <button
                key={l.id}
                type="button"
                onClick={() => handleUpdate({ aiResponseLength: l.id as any })}
                className={`py-2 px-3 rounded-xl border text-xs font-medium text-center transition-all cursor-pointer ${
                  settings.aiResponseLength === l.id
                    ? 'border-zinc-900 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'border-zinc-200 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        {/* Default Reflection Mode */}
        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
            Default Reflection Mode
          </label>
          <select
            value={settings.defaultMode}
            onChange={(e) => handleUpdate({ defaultMode: e.target.value as AIMode })}
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs bg-zinc-50 text-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
          >
            <option value="reflect">Deep Reflection</option>
            <option value="summarize">Summarize</option>
            <option value="brainstorm">Brainstorm</option>
            <option value="action_plan">Action Plan</option>
            <option value="socratic">Socratic Coach</option>
          </select>
        </div>
      </div>

      {/* Routine & Reminders */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 space-y-4">
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <Clock className="w-4 h-4 text-emerald-500" />
          <span>Reflection Routine & Schedule</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              Daily Reflection Time
            </label>
            <input
              type="time"
              value={settings.dailyReminderTime || '20:00'}
              onChange={(e) => handleUpdate({ dailyReminderTime: e.target.value })}
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs bg-zinc-50 text-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              Weekly Synthesis Day
            </label>
            <select
              value={settings.weeklyReflectionDay || 'Sunday'}
              onChange={(e) => handleUpdate({ weeklyReflectionDay: e.target.value })}
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs bg-zinc-50 text-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            >
              {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Data Portability, Seed Demo Data & GDPR Export */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Download className="w-4 h-4 text-zinc-600 dark:text-zinc-400" />
              <span>Complete Data Export</span>
            </h3>
            <p className="text-xs text-zinc-500 mt-1">
              Download all your journal entries, messages, goals, approved memories, and insights in open JSON format.
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportData}
            isLoading={exporting}
            leftIcon={<Download className="w-4 h-4" />}
          >
            Export All Data (.json)
          </Button>
        </div>

        <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h4 className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#5A5A40] dark:text-[#A7C87D]" />
              <span>Populate Sample Starter Data</span>
            </h4>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Instantly create sample reflections, socratic conversations, active goals, AI memories, and weekly insights for previewing.
            </p>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              setSaving(true);
              try {
                await api.seedData();
                setSavedSuccess(true);
                setTimeout(() => {
                  setSavedSuccess(false);
                  navigate('/dashboard');
                }, 1000);
              } catch (err: any) {
                setError(err?.message || 'Failed to seed sample data');
              } finally {
                setSaving(false);
              }
            }}
            isLoading={saving}
          >
            Seed Sample Data
          </Button>
        </div>
      </div>

      {/* Danger Zone: Account Deletion */}
      <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-6 dark:border-rose-900/50 dark:bg-rose-950/20 space-y-4">
        <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400">
          <ShieldAlert className="w-5 h-5" />
          <h3 className="text-sm font-bold">Danger Zone</h3>
        </div>

        <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
          Permanently delete your Reflection AI account and erase all reflections, messages, memories, document vault files, and preferences from Firebase Firestore. This cannot be recovered.
        </p>

        <Button
          variant="danger"
          size="sm"
          onClick={() => setIsDeleteModalOpen(true)}
          leftIcon={<Trash2 className="w-4 h-4" />}
        >
          Permanently Delete Account
        </Button>
      </div>

      {/* Delete Account Confirmation */}
      <ConfirmDialog
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteAccount}
        title="Permanently Delete Account"
        message="Are you absolutely sure? All your journal entries, messages, goals, documents, and memories will be immediately purged from our servers. This action is final and irreversible."
        variant="danger"
        confirmText="Yes, Permanently Delete"
        isLoading={deletingAccount}
      />
    </div>
  );
};
