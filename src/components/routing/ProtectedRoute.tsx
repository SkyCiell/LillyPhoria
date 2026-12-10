import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { ErrorState, LoadingState, MySqlSetupNotice } from '../ui/StateViews';
import type { UserRole } from '../../types/database';

export function RoleHomeRedirect() {
  const { isConfigured, setupMessage, loading, profile, authError, signOut } =
    useAuth();

  if (!isConfigured) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-6">
        <MySqlSetupNotice diagnosticMessage={setupMessage} />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-6">
        <LoadingState label="Restoring your library session..." />
      </div>
    );
  }

  if (authError) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-lg items-center justify-center p-6">
        <ErrorState
          title="Session verification failed"
          message={authError}
          onRetry={() => {
            void signOut();
          }}
        />
      </div>
    );
  }

  if (!profile) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={profile.role === 'admin' ? '/admin' : '/student'} replace />;
}

export function PublicOnlyRoute({ children }: { children: ReactNode }) {
  const { loading, profile } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-6">
        <LoadingState label="Checking authentication state..." />
      </div>
    );
  }

  if (profile) {
    return <Navigate to={profile.role === 'admin' ? '/admin' : '/student'} replace />;
  }

  return <>{children}</>;
}

export function ProtectedRoute({
  allowedRole,
  children,
}: {
  allowedRole: UserRole;
  children: ReactNode;
}) {
  const { isConfigured, setupMessage, loading, profile, authError, signOut } =
    useAuth();
  const location = useLocation();

  if (!isConfigured) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-6">
        <MySqlSetupNotice diagnosticMessage={setupMessage} />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-6">
        <LoadingState label="Verifying library credentials..." />
      </div>
    );
  }

  if (authError) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-lg items-center justify-center p-6">
        <ErrorState
          title="Profile verification error"
          message={authError}
          onRetry={() => {
            void signOut();
          }}
        />
      </div>
    );
  }

  if (!profile) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (profile.role !== allowedRole) {
    const fallback = profile.role === 'admin' ? '/admin' : '/student';
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
}
