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
        onNotify(data.error || 'Gagal menyimpan profil', 'error');
        return;
      }
      setProfileForm(data);
      onSaved(data, settingsForm);
      onNotify('Profil berhasil disimpan ke storage', 'success');
    } catch {
      onNotify('Kesalahan jaringan saat menyimpan profil', 'error');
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
        onNotify(data.error || 'Gagal menyimpan pengaturan', 'error');
        return;
      }
      setSettingsForm(data);
      onSaved(profileForm, data);
      onNotify('Pengaturan situs berhasil disimpan', 'success');
    } catch {
      onNotify('Kesalahan jaringan saat menyimpan pengaturan', 'error');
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
    'w-full rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#232325] px-3 py-2 text-[13px] text-[#EDEDED] placeholder-[#85858B] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#EDEDED]/[0.16] focus:border-[#C9BFFF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]';
  const labelClass = 'mb-1.5 block text-[12px] font-medium text-[#A1A1A6]';
  const primaryBtnClass =
    'inline-flex items-center gap-2 rounded-[8px] bg-[#EDEDED] px-4 py-2 text-[13px] font-medium text-[#141415] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#DCDCE0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF] disabled:opacity-50';

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Profile Editor */}
      <form
        onSubmit={handleSaveProfile}
        className="space-y-5 rounded-[12px] border border-[#EDEDED]/[0.08] bg-[#19191B] p-6 xl:col-span-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EDEDED]/[0.08] pb-4">
          <div className="flex items-center gap-3">
            <UserCircle2 className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
            <div>
              <h2 className="text-[14px] font-medium text-[#EDEDED]">Profil portofolio</h2>
              <p className="font-mono text-[12px] text-[#85858B]">
                SQLite primary · auto-mirror ke data/profile.json
              </p>
            </div>
          </div>
          <button type="submit" disabled={savingProfile} className={primaryBtnClass}>
            <Save className="h-4 w-4" strokeWidth={1.5} />
            {savingProfile ? 'Menyimpan' : 'Simpan profil'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Nama lengkap</label>
            <input
              type="text"
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              className={inputClass}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Role / jabatan</label>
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
            <label className={labelClass}>Bio singkat</label>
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
            <label className={labelClass}>Status ketersediaan</label>
            <input
              type="text"
              value={profileForm.availability || ''}
              onChange={(e) => setProfileForm({ ...profileForm, availability: e.target.value })}
              placeholder="Terbuka untuk freelance & kolaborasi"
              className={inputClass}
            />
          </div>
        </div>

        {/* Skills Groups */}
        <div className="space-y-3 border-t border-[#EDEDED]/[0.08] pt-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[13px] font-medium text-[#EDEDED]">Grup keahlian (skills)</h3>
            <button
              type="button"
              onClick={addSkillGroup}
              className="inline-flex items-center gap-2 rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#232325] px-3 py-1.5 text-[12px] font-medium text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#EDEDED]/[0.16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
            >
              <Plus className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
              Tambah grup
            </button>
          </div>

          <div className="space-y-3">
            {profileForm.skills.map((group, idx) => (
              <div
                key={idx}
                className="rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#141415] p-4"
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
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[#E5484D]/30 bg-[#E5484D]/10 text-[#E5484D] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#E5484D]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
                    title="Hapus grup"
                    aria-label="Hapus grup"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.5} />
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
                  placeholder="SolidWorks, AutoCAD, GD&T"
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
        className="space-y-5 rounded-[12px] border border-[#EDEDED]/[0.08] bg-[#19191B] p-6 xl:col-span-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EDEDED]/[0.08] pb-4">
          <div className="flex items-center gap-3">
            <Settings2 className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
            <div>
              <h2 className="text-[14px] font-medium text-[#EDEDED]">Pengaturan situs</h2>
              <p className="font-mono text-[12px] text-[#85858B]">
                SQLite primary · auto-mirror ke data/settings.json
              </p>
            </div>
          </div>
          <button type="submit" disabled={savingSettings} className={primaryBtnClass}>
            <Save className="h-4 w-4" strokeWidth={1.5} />
            {savingSettings ? 'Menyimpan' : 'Simpan settings'}
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className={labelClass}>Nama situs (siteName)</label>
            <input
              type="text"
              value={settingsForm.siteName}
              onChange={(e) => setSettingsForm({ ...settingsForm, siteName: e.target.value })}
              className={inputClass}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Subtitle situs</label>
            <input
              type="text"
              value={settingsForm.siteSubtitle}
              onChange={(e) => setSettingsForm({ ...settingsForm, siteSubtitle: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Default CAD theme</label>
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
                <option value="autocad">AutoCAD (Dark blueprint)</option>
                <option value="solidworks">SolidWorks (Light engineering)</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Drawing standard</label>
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
                <option value="ISO">ISO (Metric / Third &amp; First Angle)</option>
                <option value="ANSI">ANSI (Imperial / ASME Y14.5)</option>
              </select>
            </div>
          </div>

          <div>
            <label className={labelClass}>Label storage driver</label>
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
              <option value="json">json (File JSON langsung)</option>
              <option value="supabase">supabase (Optional Cloud Postgres)</option>
            </select>
            <p className="mt-1.5 font-mono text-[12px] text-[#85858B]">
              Driver runtime dikendalikan oleh{' '}
              <code className="text-[#A1A1A6]">STORAGE_DRIVER</code> di{' '}
              <code className="text-[#A1A1A6]">.env.local</code>
            </p>
          </div>

          <div>
            <label className={labelClass}>GitHub repo URL</label>
            <input
              type="text"
              value={settingsForm.repoUrl}
              onChange={(e) => setSettingsForm({ ...settingsForm, repoUrl: e.target.value })}
              placeholder="https://github.com/iFadkoko/Repo-Project.git"
              className={`${inputClass} font-mono`}
            />
          </div>

          <div>
            <label className={labelClass}>Netlify site URL</label>
            <input
              type="text"
              value={settingsForm.netlifySiteUrl}
              onChange={(e) => setSettingsForm({ ...settingsForm, netlifySiteUrl: e.target.value })}
              placeholder="https://my-repo.netlify.app"
              className={`${inputClass} font-mono`}
            />
          </div>

          <div>
            <label className={labelClass}>Footer note</label>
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
