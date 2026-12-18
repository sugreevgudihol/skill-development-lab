import { useState, type FormEvent } from 'react';
import { KeyRound, Loader2, Save } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import {
  CURRENCIES,
  TEMPLATE_METADATA,
  WRITING_TONES,
  type CurrencyCode,
  type ProposalTemplateId,
  type UserProfile,
  type WritingTone,
} from '../types/proposal';

interface SettingsViewProps {
  user: UserProfile;
  geminiConfigured: boolean;
  onUserUpdated: (user: UserProfile) => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function SettingsView({
  user,
  geminiConfigured,
  onUserUpdated,
  onNotify,
}: SettingsViewProps) {
  const [defaultCurrency, setDefaultCurrency] = useState<CurrencyCode>(
    user.defaultCurrency || 'USD',
  );
  const [defaultTone, setDefaultTone] = useState<WritingTone>(
    user.defaultTone || 'Professional',
  );
  const [defaultTemplate, setDefaultTemplate] = useState<ProposalTemplateId>(
    user.defaultTemplate || 'modern-professional',
  );
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  async function handleSavePreferences(e: FormEvent) {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const res = await api.updateProfile({
        name: user.name,
        email: user.email,
        profession: user.profession,
        skills: user.skills,
        experience: user.experience,
        portfolioUrl: user.portfolioUrl,
        contactInfo: user.contactInfo,
        defaultCurrency,
        defaultTone,
        defaultTemplate,
      });
      onUserUpdated(res.user);
      onNotify('success', 'Workspace defaults updated.');
    } catch (err) {
      onNotify(
        'error',
        err instanceof ApiError ? err.message : 'Failed to save preferences.',
      );
    } finally {
      setSavingPrefs(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await api.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      onNotify('success', 'Account password updated.');
    } catch (err) {
      onNotify(
        'error',
        err instanceof ApiError ? err.message : 'Could not change password.',
      );
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Workspace Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Configure default proposal settings and manage account security.
        </p>
      </div>

      {/* Proposal Defaults */}
      <form
        onSubmit={handleSavePreferences}
        className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5"
      >
        <div>
          <h2 className="text-base font-bold text-slate-900">Proposal Defaults</h2>
          <p className="text-xs text-slate-500">
            Applied automatically whenever you start a new proposal.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Default Currency
            </label>
            <select
              value={defaultCurrency}
              onChange={(e) => setDefaultCurrency(e.target.value as CurrencyCode)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Default Tone
            </label>
            <select
              value={defaultTone}
              onChange={(e) => setDefaultTone(e.target.value as WritingTone)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            >
              {WRITING_TONES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Default Template
            </label>
            <select
              value={defaultTemplate}
              onChange={(e) =>
                setDefaultTemplate(e.target.value as ProposalTemplateId)
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            >
              {TEMPLATE_METADATA.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingPrefs}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white rounded-xl bg-indigo-600 hover:bg-indigo-700 cursor-pointer disabled:opacity-60"
          >
            {savingPrefs ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            Save Defaults
          </button>
        </div>
      </form>

      {/* Password Update */}
      <form
        onSubmit={handleChangePassword}
        className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5"
      >
        <div>
          <h2 className="text-base font-bold text-slate-900">Change Password</h2>
          <p className="text-xs text-slate-500">
            Update the password associated with {user.email}.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              New Password (min 6 chars)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingPassword}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer disabled:opacity-60"
          >
            {savingPassword ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <KeyRound className="h-3.5 w-3.5" />
            )}
            Update Password
          </button>
        </div>
      </form>

      {/* Integration Notes */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-2">
        <h2 className="text-base font-bold text-slate-900">Service Configuration</h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          AI Generation:{' '}
          <span className="font-semibold text-slate-900">
            {geminiConfigured
              ? 'Connected via server-side Gemini API'
              : 'Not configured — add GEMINI_API_KEY in Settings > Secrets'}
          </span>
        </p>
        <p className="text-xs text-slate-600 leading-relaxed">
          Storage: Server-side persistent storage with per-user authentication and
          isolated proposal records.
        </p>
      </div>
    </div>
  );
}
