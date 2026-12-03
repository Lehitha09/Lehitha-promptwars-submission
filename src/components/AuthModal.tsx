import { useEffect, useState, type FormEvent } from 'react';
import { X, Shield, KeyRound } from 'lucide-react';
import { apiFetch, setAuthToken, type ApiUser } from '../lib/api';

interface AuthModalProps {
  open: boolean;
  initialMode: 'login' | 'register';
  initialRole: 'student' | 'mentor' | 'admin';
  onClose: () => void;
  onSuccess: (user: ApiUser, onboardingCompleted: boolean) => void;
}

export default function AuthModal({
  open,
  initialMode,
  initialRole,
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'admin_claim'>(initialMode);
  const [role, setRole] = useState<'student' | 'mentor' | 'admin'>(initialRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [designation, setDesignation] = useState('');
  const [organization, setOrganization] = useState('');
  const [industry, setIndustry] = useState('Software & AI');
  const [yearsExperience, setYearsExperience] = useState(5);

  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [previewResetCode, setPreviewResetCode] = useState<string | null>(null);

  const [adminStatus, setAdminStatus] = useState<{ claimed: boolean; hasEnvPasscode: boolean }>({
    claimed: true,
    hasEnvPasscode: false,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setRole(initialRole);
    setError(null);
    setInfo(null);
    apiFetch<{ claimed: boolean; hasEnvPasscode: boolean }>('/api/auth/admin-status')
      .then((status) => {
        setAdminStatus(status);
        if (initialRole === 'admin' && !status.claimed && !status.hasEnvPasscode) {
          setMode('admin_claim');
          setEmail('prasadraoavva81@gmail.com');
        }
      })
      .catch(() => {});
  }, [open, initialMode, initialRole]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);

    try {
      if (mode === 'admin_claim') {
        const res = await apiFetch<{ token: string; user: ApiUser }>('/api/auth/admin-bootstrap', {
          method: 'POST',
          body: JSON.stringify({ email, fullName: fullName || 'Platform Administrator', password }),
        });
        setAuthToken(res.token);
        onSuccess(res.user, true);
        return;
      }

      if (mode === 'register') {
        const regRole = role === 'mentor' ? 'mentor' : 'student';
        const res = await apiFetch<{ token: string; user: ApiUser }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            email,
            password,
            fullName,
            role: regRole,
            designation,
            organization,
            industry,
            yearsExperience,
          }),
        });
        setAuthToken(res.token);
        onSuccess(res.user, regRole !== 'student');
        return;
      }

      if (mode === 'login') {
        const res = await apiFetch<{ token: string; user: ApiUser }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        setAuthToken(res.token);
        const me = await apiFetch<{ user: ApiUser; onboardingCompleted: boolean }>('/api/auth/me');
        onSuccess(me.user, me.onboardingCompleted);
        return;
      }

      if (mode === 'forgot') {
        if (!previewResetCode) {
          const res = await apiFetch<{ message: string; previewCode?: string }>('/api/auth/forgot-password', {
            method: 'POST',
            body: JSON.stringify({ email }),
          });
          setInfo(res.message);
          if (res.previewCode) setPreviewResetCode(res.previewCode);
        } else {
          const res = await apiFetch<{ message: string }>('/api/auth/reset-password', {
            method: 'POST',
            body: JSON.stringify({ email, code: resetCode, newPassword }),
          });
          setInfo(res.message);
          setMode('login');
          setPreviewResetCode(null);
          setResetCode('');
          setNewPassword('');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async (demoRole: 'student' | 'mentor') => {
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: ApiUser }>('/api/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify({ role: demoRole }),
      });
      setAuthToken(res.token);
      onSuccess(res.user, true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load demo account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-xl overflow-hidden max-h-[92vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-950">
              {mode === 'admin_claim'
                ? 'First-Run Administrator Setup'
                : mode === 'register'
                ? 'Create CareerOS Account'
                : mode === 'forgot'
                ? 'Password Recovery'
                : 'Sign In to CareerOS AI'}
            </h2>
            <p className="text-xs text-slate-500">
              {mode === 'admin_claim'
                ? 'Claim the initial platform administrator account.'
                : 'Students, Verified Mentors, and Administrators'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication modal"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          {/* Role selector */}
          {mode !== 'forgot' && (
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg mb-5">
              {(['student', 'mentor', 'admin'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setRole(r);
                    setError(null);
                    if (r === 'admin') {
                      if (!adminStatus.claimed && !adminStatus.hasEnvPasscode) {
                        setMode('admin_claim');
                        setEmail('prasadraoavva81@gmail.com');
                      } else {
                        setMode('login');
                      }
                    } else if (mode === 'admin_claim') {
                      setMode('login');
                    }
                  }}
                  className={`py-1.5 text-xs font-semibold rounded-md capitalize transition-colors cursor-pointer ${
                    role === r ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}
          {info && (
            <div className="mb-4 p-3 rounded-lg bg-indigo-50 border border-indigo-200 text-xs text-indigo-800">
              <p>{info}</p>
              {previewResetCode && (
                <p className="font-mono font-semibold mt-1">Preview Recovery Code: {previewResetCode}</p>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {(mode === 'register' || mode === 'admin_claim') && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={mode === 'admin_claim' ? 'Platform Administrator' : 'Alex Rivera'}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {mode !== 'forgot' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {role === 'admin' && adminStatus.hasEnvPasscode ? 'Admin Passcode / Password' : 'Password'}
                </label>
                <input
                  type="password"
                  required
                  minLength={mode === 'admin_claim' ? 8 : 6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'admin_claim' ? 'Minimum 8 characters' : 'Minimum 6 characters'}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}

            {mode === 'register' && role === 'mentor' && (
              <div className="space-y-3 pt-2 border-t border-slate-200">
                <p className="text-xs font-semibold text-slate-600">Mentor Credentials</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Designation</label>
                    <input
                      type="text"
                      required
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      placeholder="Senior Engineer"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Organization</label>
                    <input
                      type="text"
                      required
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="Acme Tech"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Industry</label>
                    <input
                      type="text"
                      value={industry}
                      onChange={(e) => setIndustry(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Years Experience</label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={yearsExperience}
                      onChange={(e) => setYearsExperience(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              </div>
            )}

            {mode === 'forgot' && previewResetCode && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">6-Digit Recovery Code</label>
                  <input
                    type="text"
                    required
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    placeholder="Enter 6-digit code"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">New Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2"
            >
              {mode === 'admin_claim' && <Shield className="w-4 h-4" />}
              {mode === 'forgot' && <KeyRound className="w-4 h-4" />}
              {loading
                ? 'Processing...'
                : mode === 'admin_claim'
                ? 'Claim Administrator Account'
                : mode === 'register'
                ? `Create ${role === 'mentor' ? 'Mentor' : 'Student'} Account`
                : mode === 'forgot'
                ? previewResetCode
                  ? 'Confirm Password Reset'
                  : 'Generate Recovery Code'
                : 'Sign In'}
            </button>
          </form>

          <div className="mt-4 flex items-center justify-between text-xs text-slate-600">
            {mode === 'login' ? (
              <>
                {role !== 'admin' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setError(null);
                    }}
                    className="font-semibold text-indigo-700 hover:underline cursor-pointer"
                  >
                    Need an account? Register
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot');
                    setError(null);
                  }}
                  className="hover:text-slate-900 hover:underline cursor-pointer ml-auto"
                >
                  Forgot password?
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className="font-semibold text-indigo-700 hover:underline cursor-pointer"
              >
                Back to Sign In
              </button>
            )}
          </div>

          {/* Clearly labelled Preview Demo Accounts */}
          <div className="mt-6 pt-4 border-t border-slate-200">
            <p className="text-xs font-semibold text-slate-500 mb-2.5">
              Instant Preview Workspaces (Sample Demo Data)
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemo('student')}
                className="px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Sample Student
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemo('mentor')}
                className="px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Sample Mentor
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
