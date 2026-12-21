import { useState } from 'react';
import { Link } from 'react-router-dom';

import {
  UserCircle,
  Mail,
  Phone,
  ShieldCheck,
  Trash2,
  AlertTriangle,
  LayoutDashboard,
  LogOut,
  CheckCircle2,
  LogIn,
} from 'lucide-react';

import {
  PageHeader,
  EmptyState,
  Spinner,
  ConfirmDialog,
  ErrorNote,
} from '@/components/ui';

import { useAuth } from '@/context/AuthContext';

// ==========================================
// ACCOUNT PAGE
// Shows who is logged in and lets the user
// permanently delete the account.
// ==========================================

export default function Account() {
  const {
    user,
    profile,
    loading,
    signOut,
    deleteAccount,
  } = useAuth();

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleted, setDeleted] = useState(false);
  // The current password proves it is the account owner, not just an open
  // browser session.
  const [deletePassword, setDeletePassword] = useState('');

  if (loading) {
    return (
      <div className="container-page py-20">
        <Spinner label="Checking your account..." />
      </div>
    );
  }

  // Account just deleted - confirm it clearly.
  if (deleted) {
    return (
      <div>
        <PageHeader
          translatable
          title="Account deleted"
          subtitle="Your account and every crop report saved with it have been permanently removed."
        />
        <div className="container-page py-16 max-w-lg">
          <div className="card p-8 text-center">
            <span className="mx-auto w-16 h-16 rounded-full bg-primary-50 flex items-center justify-center mb-5">
              <CheckCircle2 className="w-9 h-9 text-primary-700" />
            </span>
            <h2 className="text-xl font-bold text-ink">
              Your account is gone
            </h2>
            <p className="mt-2 text-muted">
              You can create a new account at any time with the same or a
              different email address.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link to="/register" className="btn-primary">
                Create a new account
              </Link>
              <Link to="/" className="btn-outline">
                Back to home
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div>
        <PageHeader
          translatable
          title="My Account"
          subtitle="Log in to see your account details."
        />
        <div className="container-page py-16 max-w-lg">
          <EmptyState
            icon={<LogIn className="w-7 h-7 text-primary-600" />}
            title="Login required"
            message="Please log in to view your account details or delete your account."
          />
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/login" className="btn-primary">
              Login
            </Link>
            <Link to="/register" className="btn-outline">
              Register
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const fullName = profile.full_name || 'User';
  const email = user?.email || 'Not available';
  const initial = fullName.trim().charAt(0).toUpperCase() || 'U';

  const confirmAccountDelete = async () => {
    if (deleting) return;

    if (!deletePassword) {
      setDeleteError('Enter your current password to delete the account.');
      return;
    }

    setDeleting(true);
    setDeleteError(null);

    const result = await deleteAccount(deletePassword);

    setDeleting(false);

    if (result.error) {
      setDeleteError(result.error);
      return;
    }

    setConfirmDelete(false);
    setDeletePassword('');
    setDeleted(true);
  };

  return (
    <div>
      <PageHeader
        translatable
        title="My Account"
        subtitle="Your account details and account settings."
      />

      <div className="container-page py-12 max-w-3xl space-y-6">
        {/* ACCOUNT DETAILS */}
        <div className="card overflow-hidden">
          <div className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-5 border-b border-gray-100">
            <span className="w-16 h-16 rounded-2xl bg-primary-900 text-accent-400 flex items-center justify-center text-2xl font-bold shrink-0">
              {initial}
            </span>
            <div className="min-w-0">
              <h2 className="text-2xl font-bold text-ink break-words">
                {fullName}
              </h2>
              <p className="text-sm text-muted mt-1">
                {profile.role === 'farmer' ? 'Farmer account' : 'User account'}
              </p>
            </div>
          </div>

          <dl className="divide-y divide-gray-100">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 px-6 sm:px-8 py-4">
              <dt className="text-sm text-muted flex items-center gap-2">
                <UserCircle className="w-4 h-4" /> Username
              </dt>
              <dd className="text-base font-semibold text-ink sm:col-span-2 break-words">
                {fullName}
              </dd>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 px-6 sm:px-8 py-4">
              <dt className="text-sm text-muted flex items-center gap-2">
                <Mail className="w-4 h-4" /> Email ID
              </dt>
              <dd className="text-base font-semibold text-ink sm:col-span-2 break-words">
                {email}
              </dd>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 px-6 sm:px-8 py-4">
              <dt className="text-sm text-muted flex items-center gap-2">
                <Phone className="w-4 h-4" /> Mobile number
              </dt>
              <dd className="text-base font-semibold text-ink sm:col-span-2">
                {profile.mobile_number || 'Not provided'}
              </dd>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 px-6 sm:px-8 py-4">
              <dt className="text-sm text-muted flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" /> Account ID
              </dt>
              <dd className="text-base font-semibold text-ink sm:col-span-2">
                {profile.id}
              </dd>
            </div>
          </dl>

          <div className="px-6 sm:px-8 py-5 bg-cream flex flex-wrap gap-3">
            <Link to="/dashboard" className="btn-outline">
              <LayoutDashboard className="w-4 h-4" /> My reports
            </Link>
            <button type="button" onClick={signOut} className="btn-primary">
              <LogOut className="w-4 h-4" /> Log out
            </button>
          </div>
        </div>

        {/* DANGER ZONE */}
        <div className="card p-6 sm:p-8 border border-red-200">
          <h3 className="text-lg font-bold text-ink flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-600" />
            Delete account permanently
          </h3>

          <p className="mt-2 text-sm text-muted">
            Deleting your account removes your username, email ID, mobile
            number and every crop report and photo saved with it. This action
            cannot be undone.
          </p>

          {deleteError && (
            <div className="mt-4">
              <ErrorNote message={deleteError} />
            </div>
          )}

          <label className="mt-5 block text-sm font-medium text-ink">
            Current password
          </label>
          <input
            type="password"
            value={deletePassword}
            onChange={(e) => {
              setDeletePassword(e.target.value);
              setDeleteError(null);
            }}
            autoComplete="current-password"
            placeholder="Enter your current password"
            className="mt-1 w-full max-w-sm rounded-xl border border-gray-300 px-4 py-3 text-base focus:border-red-400 focus:outline-none focus:ring-2 focus:ring-red-200"
          />

          <button
            type="button"
            disabled={!deletePassword}
            onClick={() => {
              setDeleteError(null);
              setConfirmDelete(true);
            }}
            className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border-2 border-red-300 bg-red-50 px-5 py-3 text-base font-semibold text-red-700 hover:bg-red-100 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash2 className="w-5 h-5" />
            Delete my account permanently
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete your account permanently?"
        message={`This will permanently delete ${fullName} (${email}) and all crop reports and photos saved with it. This cannot be undone.`}
        confirmLabel={deleting ? 'Deleting...' : 'Yes, delete my account'}
        danger
        onConfirm={confirmAccountDelete}
        onCancel={() => {
          if (deleting) return;
          setConfirmDelete(false);
          setDeleteError(null);
          setDeletePassword('');
        }}
      />
    </div>
  );
}
