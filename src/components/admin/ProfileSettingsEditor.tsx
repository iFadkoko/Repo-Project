'use client';

import { useEffect, useState } from 'react';
import { Plus, Save, Settings2, Trash2, UserCircle2 } from 'lucide-react';
import type { PortfolioProfile, PortfolioSkillGroup, SiteSettings } from '@/types/portfolio';

interface ProfileSettingsEditorProps {
  profile: PortfolioProfile;
  settings: SiteSettings;
  onSaved: (nextProfile: PortfolioProfile, nextSettings: SiteSettings) => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export function ProfileSettingsEditor({
  profile,
  settings,
  onSaved,
  onNotify,
}: ProfileSettingsEditorProps) {
  const [profileForm, setProfileForm] = useState<PortfolioProfile>(profile);
  const [settingsForm, setSettingsForm] = useState<SiteSettings>(settings);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setProfileForm(profile);
  }, [profile]);

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileForm),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Gagal menyimpan profil.', 'error');
        return;
      }
      setProfileForm(data);
      onSaved(data, settingsForm);
      onNotify('Profil berhasil disimpan ke storage.', 'success');
    } catch {
      onNotify('Kesalahan jaringan saat menyimpan profil.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settingsForm),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Gagal menyimpan pengaturan.', 'error');
        return;
      }
      setSettingsForm(data);
      onSaved(profileForm, data);
      onNotify('Pengaturan situs berhasil disimpan.', 'success');
    } catch {
      onNotify('Kesalahan jaringan saat menyimpan pengaturan.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const updateSkillGroup = (index: number, patch: Partial<PortfolioSkillGroup>) => {
    setProfileForm((prev) => ({
      ...prev,
      skills: prev.skills.map((g, idx) => (idx === index ? { ...g, ...patch } : g)),
    }));
  };

  const addSkillGroup = () => {
    setProfileForm((prev) => ({
      ...prev,
      skills: [...prev.skills, { group: 'New Skill Group', items: ['Item 1', 'Item 2'] }],
    }));
  };

  const removeSkillGroup = (index: number) => {
    setProfileForm((prev) => ({
      ...prev,
      skills: prev.skills.filter((_, idx) => idx !== index),
    }));
  };

  const inputClass =
    'w-full rounded-[6px] border border-[#30363D] bg-[#0D1117] px-3 py-2 text-xs text-[#F0F2F5] placeholder-[#6E7681] focus:border-[#2F81F7] focus:outline-none';
  const labelClass = 'mb-1 block text-[11px] font-medium text-[#8B949E]';

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      {/* Profile Editor */}
      <form
        onSubmit={handleSaveProfile}
        className="space-y-5 rounded-[8px] border border-[#21262D] bg-[#14171D] p-5 xl:col-span-7"
      >
        <div className="flex items-center justify-between border-b border-[#21262D] pb-4">
          <div className="flex items-center gap-2.5">
            <UserCircle2 className="h-4 w-4 text-[#8B949E]" />
            <div>
              <h2 className="text-sm font-semibold text-[#F0F2F5]">Profil Portofolio</h2>
              <p className="font-mono text-[11px] text-[#6E7681]">
                SQLite primary · auto-mirror ke data/profile.json
              </p>
            </div>
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#2F81F7] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#388BFD] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {savingProfile ? 'Menyimpan...' : 'Simpan Profil'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Nama Lengkap</label>
            <input
              type="text"
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              className={inputClass}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Role / Jabatan</label>
            <input
              type="text"
              value={profileForm.role}
              onChange={(e) => setProfileForm({ ...profileForm, role: e.target.value })}
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Tagline</label>
            <input
              type="text"
              value={profileForm.tagline}
              onChange={(e) => setProfileForm({ ...profileForm, tagline: e.target.value })}
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Bio Singkat</label>
            <textarea
              rows={3}
              value={profileForm.bio}
              onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Lokasi</label>
            <input
              type="text"
              value={profileForm.location}
              onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Email</label>
            <input
              type="email"
              value={profileForm.email}
              onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>GitHub URL</label>
            <input
              type="text"
              value={profileForm.github}
              onChange={(e) => setProfileForm({ ...profileForm, github: e.target.value })}
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <label className={labelClass}>LinkedIn URL</label>
            <input
              type="text"
              value={profileForm.linkedin}
              onChange={(e) => setProfileForm({ ...profileForm, linkedin: e.target.value })}
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <label className={labelClass}>Dribbble URL</label>
            <input
              type="text"
              value={profileForm.dribbble}
              onChange={(e) => setProfileForm({ ...profileForm, dribbble: e.target.value })}
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <label className={labelClass}>Website URL</label>
            <input
              type="text"
              value={profileForm.website}
              onChange={(e) => setProfileForm({ ...profileForm, website: e.target.value })}
              className={`${inputClass} font-mono`}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Status Ketersediaan</label>
            <input
              type="text"
              value={profileForm.availability || ''}
              onChange={(e) => setProfileForm({ ...profileForm, availability: e.target.value })}
              placeholder="Contoh: Terbuka untuk Freelance & Kolaborasi"
              className={inputClass}
            />
          </div>
        </div>

        {/* Skills Groups */}
        <div className="space-y-3 border-t border-[#21262D] pt-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[#F0F2F5]">Grup Keahlian (Skills)</h3>
            <button
              type="button"
              onClick={addSkillGroup}
              className="inline-flex items-center gap-1 rounded-[6px] border border-[#30363D] bg-[#161B22] px-2.5 py-1 text-xs font-medium text-[#F0F2F5] transition hover:border-[#8B949E]/40"
            >
              <Plus className="h-3.5 w-3.5 text-[#8B949E]" />
              Tambah Grup
            </button>
          </div>

          <div className="space-y-2.5">
            {profileForm.skills.map((group, idx) => (
              <div
                key={idx}
                className="rounded-[6px] border border-[#21262D] bg-[#161B22]/60 p-3"
              >
                <div className="mb-2 flex items-center gap-2">
                  <input
                    type="text"
                    value={group.group}
                    onChange={(e) => updateSkillGroup(idx, { group: e.target.value })}
                    placeholder="Nama grup skill"
                    className={`${inputClass} font-medium`}
                  />
                  <button
                    type="button"
                    onClick={() => removeSkillGroup(idx)}
                    className="rounded-[6px] border border-[#F85149]/30 bg-[#F85149]/10 p-2 text-[#F85149] transition hover:bg-[#F85149]/20"
                    title="Hapus grup"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <input
                  type="text"
                  value={group.items.join(', ')}
                  onChange={(e) =>
                    updateSkillGroup(idx, {
                      items: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder="Pisahkan dengan koma: SolidWorks, AutoCAD, GD&T"
                  className={inputClass}
                />
              </div>
            ))}
          </div>
        </div>
      </form>

      {/* Site Settings Editor */}
      <form
        onSubmit={handleSaveSettings}
        className="space-y-5 rounded-[8px] border border-[#21262D] bg-[#14171D] p-5 xl:col-span-5"
      >
        <div className="flex items-center justify-between border-b border-[#21262D] pb-4">
          <div className="flex items-center gap-2.5">
            <Settings2 className="h-4 w-4 text-[#8B949E]" />
            <div>
              <h2 className="text-sm font-semibold text-[#F0F2F5]">Pengaturan Situs</h2>
              <p className="font-mono text-[11px] text-[#6E7681]">
                SQLite primary · auto-mirror ke data/settings.json
              </p>
            </div>
          </div>
          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#2F81F7] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#388BFD] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {savingSettings ? 'Menyimpan...' : 'Simpan Settings'}
          </button>
        </div>

        <div className="space-y-3.5">
          <div>
            <label className={labelClass}>Nama Situs (siteName)</label>
            <input
              type="text"
              value={settingsForm.siteName}
              onChange={(e) => setSettingsForm({ ...settingsForm, siteName: e.target.value })}
              className={inputClass}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Subtitle Situs</label>
            <input
              type="text"
              value={settingsForm.siteSubtitle}
              onChange={(e) => setSettingsForm({ ...settingsForm, siteSubtitle: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Default CAD Theme</label>
              <select
                value={settingsForm.defaultCadTheme}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    defaultCadTheme: e.target.value as SiteSettings['defaultCadTheme'],
                  })
                }
                className={inputClass}
              >
                <option value="autocad">AutoCAD (Dark Blueprint)</option>
                <option value="solidworks">SolidWorks (Light Engineering)</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Drawing Standard</label>
              <select
                value={settingsForm.drawingStandard}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    drawingStandard: e.target.value as SiteSettings['drawingStandard'],
                  })
                }
                className={inputClass}
              >
                <option value="ISO">ISO (Metric / Third & First Angle)</option>
                <option value="ANSI">ANSI (Imperial / ASME Y14.5)</option>
              </select>
            </div>
          </div>

          <div>
            <label className={labelClass}>Label Storage Driver di Settings</label>
            <select
              value={settingsForm.storageDriver}
              onChange={(e) =>
                setSettingsForm({
                  ...settingsForm,
                  storageDriver: e.target.value as SiteSettings['storageDriver'],
                })
              }
              className={inputClass}
            >
              <option value="sqlite">sqlite (Default — Local SQLite + Auto-Sync JSON)</option>
              <option value="json">json (File JSON Langsung)</option>
              <option value="supabase">supabase (Optional Cloud Postgres)</option>
            </select>
            <p className="mt-1.5 font-mono text-[10px] text-[#6E7681]">
              Driver runtime dikendalikan oleh <code className="text-[#8B949E]">STORAGE_DRIVER</code> di <code className="text-[#8B949E]">.env.local</code>.
            </p>
          </div>

          <div>
            <label className={labelClass}>GitHub Repo URL</label>
            <input
              type="text"
              value={settingsForm.repoUrl}
              onChange={(e) => setSettingsForm({ ...settingsForm, repoUrl: e.target.value })}
              placeholder="https://github.com/iFadkoko/Repo-Project.git"
              className={`${inputClass} font-mono`}
            />
          </div>

          <div>
            <label className={labelClass}>Netlify Site URL</label>
            <input
              type="text"
              value={settingsForm.netlifySiteUrl}
              onChange={(e) => setSettingsForm({ ...settingsForm, netlifySiteUrl: e.target.value })}
              placeholder="https://my-repo.netlify.app"
              className={`${inputClass} font-mono`}
            />
          </div>

          <div>
            <label className={labelClass}>Footer Note</label>
            <textarea
              rows={3}
              value={settingsForm.footerNote}
              onChange={(e) => setSettingsForm({ ...settingsForm, footerNote: e.target.value })}
              className={inputClass}
            />
          </div>
        </div>
      </form>
    </div>
  );
}
