'use client';

import { useState, useRef, useEffect } from 'react';
import { User, Lock, Camera, Loader2, CheckCircle2, AlertTriangle, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormField } from '@/components/domain/FormField';
import { portalProfileApi, type UserProfile } from '@/lib/portalApi';

// ── Avatar display ─────────────────────────────────────────────────────────────

function Avatar({ profile, size = 'lg' }: { profile: UserProfile; size?: 'lg' | 'sm' }) {
  const dim = size === 'lg' ? 'w-20 h-20 text-2xl' : 'w-10 h-10 text-sm';
  if (profile.profileImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={profile.profileImage}
        alt="Profile"
        className={`${dim} rounded-full object-cover border-2 border-border`}
      />
    );
  }
  return (
    <div className={`${dim} bg-emerald/10 text-emerald font-display font-bold flex items-center justify-center rounded-full border-2 border-border`}>
      {profile.firstName[0]}{profile.lastName[0]}
    </div>
  );
}

// ── Section card wrapper ───────────────────────────────────────────────────────

function Section({ title, icon: Icon, children }: {
  title: string; icon: React.ElementType; children: React.ReactNode;
}) {
  return (
    <div className="surface overflow-hidden">
      <div className="flex items-center gap-2 px-5 py-3.5 border-b border-border">
        <Icon className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
        <h2 className="font-display text-sm font-semibold text-foreground">{title}</h2>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

// ── Toast helper ──────────────────────────────────────────────────────────────

function Toast({ msg, type }: { msg: string; type: 'success' | 'error' }) {
  return (
    <div className={`flex items-center gap-2 text-xs px-3 py-2 border
      ${type === 'success' ? 'bg-emerald/10 text-emerald border-emerald/30' : 'bg-crimson/10 text-crimson border-crimson/30'}`}>
      {type === 'success' ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
      {msg}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function MyProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Profile form state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [profileImageUrl, setProfileImageUrl] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Password form state
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const profileToastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pwToastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let mounted = true;
    portalProfileApi.getProfile()
      .then((r) => {
        if (!mounted) return;
        setProfile(r.data);
        setFirstName(r.data.firstName);
        setLastName(r.data.lastName);
        setProfileImageUrl(r.data.profileImage ?? '');
      })
      .catch((err) => {
        console.error('Failed to load profile:', err);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, []);

  function showProfileMsg(text: string, type: 'success' | 'error') {
    if (profileToastTimer.current) clearTimeout(profileToastTimer.current);
    setProfileMsg({ text, type });
    profileToastTimer.current = setTimeout(() => setProfileMsg(null), 4000);
  }

  function showPwMsg(text: string, type: 'success' | 'error') {
    if (pwToastTimer.current) clearTimeout(pwToastTimer.current);
    setPwMsg({ text, type });
    pwToastTimer.current = setTimeout(() => setPwMsg(null), 4000);
  }

  async function handleProfileSave() {
    setProfileSaving(true);
    try {
      const updated = await portalProfileApi.updateProfile({
        firstName: firstName || undefined,
        lastName: lastName || undefined,
        profileImage: profileImageUrl || null,
      });
      setProfile(updated.data);
      showProfileMsg('Profile updated successfully.', 'success');
    } catch (e: unknown) {
      showProfileMsg(e instanceof Error ? e.message : 'Failed to save.', 'error');
    } finally {
      setProfileSaving(false);
    }
  }

  async function handlePasswordChange() {
    if (newPw !== confirmPw) {
      showPwMsg('New passwords do not match.', 'error');
      return;
    }
    if (newPw.length < 8) {
      showPwMsg('Password must be at least 8 characters.', 'error');
      return;
    }
    setPwSaving(true);
    try {
      await portalProfileApi.changePassword({ currentPassword: currentPw, newPassword: newPw });
      setCurrentPw(''); setNewPw(''); setConfirmPw('');
      showPwMsg('Password changed successfully.', 'success');
    } catch (e: unknown) {
      showPwMsg(e instanceof Error ? e.message : 'Failed to change password.', 'error');
    } finally {
      setPwSaving(false);
    }
  }

  if (loading || !profile) {
    return (
      <div className="space-y-4 animate-pulse max-w-2xl">
        <div className="h-8 bg-muted w-48" />
        <div className="surface h-64 bg-muted/40" />
        <div className="surface h-48 bg-muted/40" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight flex items-center gap-2">
          <User className="w-6 h-6 text-emerald" />
          My Profile
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Manage your account details and security settings.
        </p>
      </div>

      {/* Profile card — avatar + fields */}
      <Section title="Personal Information" icon={User}>
        <div className="flex items-start gap-5">
          {/* Avatar preview */}
          <div className="relative group shrink-0">
            <Avatar profile={{ ...profile, profileImage: profileImageUrl || null }} size="lg" />
            <div className="absolute inset-0 bg-ink/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
              <Camera className="w-4 h-4 text-white" strokeWidth={1.75} />
            </div>
          </div>

          <div className="flex-1 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <FormField label="First Name" htmlFor="profile-fname" required>
                <Input
                  id="profile-fname"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
              </FormField>
              <FormField label="Last Name" htmlFor="profile-lname" required>
                <Input
                  id="profile-lname"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </FormField>
            </div>

            <FormField label="Email" htmlFor="profile-email" hint="Email cannot be changed here.">
              <Input id="profile-email" value={profile.email} disabled className="opacity-50" />
            </FormField>

            <FormField
              label="Profile Image URL"
              htmlFor="profile-image"
              hint="Paste a public image URL (e.g. Gravatar)"
            >
              <Input
                id="profile-image"
                type="url"
                placeholder="https://…"
                value={profileImageUrl}
                onChange={(e) => setProfileImageUrl(e.target.value)}
              />
            </FormField>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <Button id="profile-save-btn" disabled={profileSaving} onClick={handleProfileSave}>
            {profileSaving
              ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</>
              : <><Save className="w-4 h-4" /> Save Changes</>}
          </Button>
          {profileMsg && <Toast msg={profileMsg.text} type={profileMsg.type} />}
        </div>

        {/* Read-only meta */}
        <div className="mt-4 pt-4 border-t border-border text-xs text-muted-foreground font-mono grid grid-cols-2 gap-2">
          <span>Role: <strong className="text-foreground">{profile.role === 'PORTAL_USER' ? 'Portal User' : 'Admin'}</strong></span>
          <span>Member since: <strong className="text-foreground">{new Date(profile.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</strong></span>
        </div>
      </Section>

      {/* Change Password */}
      <Section title="Change Password" icon={Lock}>
        <div className="space-y-3">
          <FormField label="Current Password" htmlFor="pw-current" required>
            <Input
              id="pw-current"
              type="password"
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
              placeholder="Enter current password"
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="New Password" htmlFor="pw-new" required>
              <Input
                id="pw-new"
                type="password"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                placeholder="Min. 8 characters"
              />
            </FormField>
            <FormField label="Confirm Password" htmlFor="pw-confirm" required>
              <Input
                id="pw-confirm"
                type="password"
                value={confirmPw}
                onChange={(e) => setConfirmPw(e.target.value)}
                placeholder="Repeat new password"
              />
            </FormField>
          </div>
          <div className="flex items-center gap-3">
            <Button id="pw-change-btn" disabled={pwSaving || !currentPw || !newPw} onClick={handlePasswordChange}>
              {pwSaving
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Changing…</>
                : <><Lock className="w-4 h-4" /> Change Password</>}
            </Button>
            {pwMsg && <Toast msg={pwMsg.text} type={pwMsg.type} />}
          </div>
        </div>
      </Section>
    </div>
  );
}
