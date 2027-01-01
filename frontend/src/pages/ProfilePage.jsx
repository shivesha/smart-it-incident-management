import React, { useState } from 'react';
import { Loader2, Lock, Save, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authService } from '../services/authService';
import { extractErrorMessage, formatDate, getInitials } from '../utils/formatters';
import { RoleBadge } from '../components/Badges';

export const ProfilePage = () => {
  const { user, refreshUser } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    department: user?.department || '',
    jobTitle: user?.jobTitle || '',
    phone: user?.phone || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await authService.updateProfile(profile);
      await refreshUser();
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwords.newPassword.length < 6) {
      toast.warning('New password must be at least 6 characters.');
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.warning('New passwords do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await authService.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password changed successfully.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Profile Settings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Update your contact information and keep your account secure.
        </p>
      </div>

      {/* Summary Banner */}
      <div className="card p-6 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-lg font-bold text-white shadow-sm">
          {getInitials(user?.name)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">{user?.name}</h2>
            <RoleBadge role={user?.role} />
          </div>
          <p className="text-sm text-slate-500 truncate">{user?.email}</p>
          <p className="mt-0.5 text-xs text-slate-400">
            Member since {formatDate(user?.createdAt)}
          </p>
        </div>
      </div>

      {/* Profile Form */}
      <form onSubmit={handleSaveProfile} className="card p-6 space-y-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 pb-2 border-b border-slate-100">
          <User className="h-4 w-4 text-brand-600" />
          Personal Details
        </h3>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label-text">Full Name</label>
            <input
              value={profile.name}
              onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="label-text">Email Address</label>
            <input value={user?.email || ''} disabled className="input-field" />
          </div>
          <div>
            <label className="label-text">Department</label>
            <input
              value={profile.department}
              onChange={(e) => setProfile((p) => ({ ...p, department: e.target.value }))}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Job Title</label>
            <input
              value={profile.jobTitle}
              onChange={(e) => setProfile((p) => ({ ...p, jobTitle: e.target.value }))}
              className="input-field"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label-text">Phone Number</label>
            <input
              value={profile.phone}
              onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
              className="input-field"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button type="submit" disabled={savingProfile} className="btn-primary">
            {savingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Changes
          </button>
        </div>
      </form>

      {/* Password Form */}
      <form onSubmit={handleChangePassword} className="card p-6 space-y-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 pb-2 border-b border-slate-100">
          <Lock className="h-4 w-4 text-brand-600" />
          Change Password
        </h3>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="label-text">Current Password</label>
            <input
              type="password"
              value={passwords.currentPassword}
              onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="label-text">New Password</label>
            <input
              type="password"
              value={passwords.newPassword}
              onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
              className="input-field"
              placeholder="Min. 6 characters"
              required
            />
          </div>
          <div>
            <label className="label-text">Confirm New Password</label>
            <input
              type="password"
              value={passwords.confirmPassword}
              onChange={(e) => setPasswords((p) => ({ ...p, confirmPassword: e.target.value }))}
              className="input-field"
              placeholder="Re-enter new password"
              required
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button type="submit" disabled={savingPassword} className="btn-secondary">
            {savingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
            Update Password
          </button>
        </div>
      </form>
    </div>
  );
};
