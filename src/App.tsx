/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useState } from 'react';
import { apiFetch, setAuthToken, type ApiUser } from './lib/api';
import LandingPage from './components/LandingPage';
import AuthModal from './components/AuthModal';
import StudentOnboarding from './components/StudentOnboarding';
import StudentWorkspace from './components/StudentWorkspace';
import MentorPortal from './components/MentorPortal';
import AdminPortal from './components/AdminPortal';

export default function App() {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [onboardingCompleted, setOnboardingCompleted] = useState(true);
  const [authModal, setAuthModal] = useState<{
    open: boolean;
    mode: 'login' | 'register';
    role: 'student' | 'mentor' | 'admin';
  }>({ open: false, mode: 'login', role: 'student' });

  const handleOpenAuth = (
    initialMode: 'login' | 'register' = 'login',
    role: 'student' | 'mentor' | 'admin' = 'student'
  ) => {
    setAuthModal({ open: true, mode: initialMode, role });
  };

  const handleDemoLogin = async (role: 'student' | 'mentor') => {
    const res = await apiFetch<{ token: string; user: ApiUser }>('/api/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ role }),
    });
    setAuthToken(res.token);
    setUser(res.user);
    setOnboardingCompleted(true);
  };

  const handleLogout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setAuthToken(null);
    setUser(null);
  };

  if (!user) {
    return (
      <>
        <LandingPage onOpenAuth={handleOpenAuth} onDemoLogin={handleDemoLogin} />
        <AuthModal
          open={authModal.open}
          initialMode={authModal.mode}
          initialRole={authModal.role}
          onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
          onSuccess={(loggedUser, onboarded) => {
            setUser(loggedUser);
            setOnboardingCompleted(onboarded);
            setAuthModal((prev) => ({ ...prev, open: false }));
          }}
        />
      </>
    );
  }

  if (user.role === 'student' && !onboardingCompleted) {
    return (
      <StudentOnboarding
        initialName={user.fullName}
        onComplete={(updatedName) => {
          setUser((prev) => (prev ? { ...prev, fullName: updatedName } : prev));
          setOnboardingCompleted(true);
        }}
      />
    );
  }

  if (user.role === 'mentor') {
    return <MentorPortal user={user} onLogout={handleLogout} />;
  }

  if (user.role === 'admin') {
    return <AdminPortal user={user} onLogout={handleLogout} />;
  }

  return (
    <StudentWorkspace
      user={user}
      onLogout={handleLogout}
      onUserUpdated={(newName) => setUser((prev) => (prev ? { ...prev, fullName: newName } : prev))}
    />
  );
}
