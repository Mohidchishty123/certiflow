import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import { AuthUser } from '../types/auth';
import { apiLogin, apiRegister, apiResetPassword } from '../utils/api';
import { BrandMark } from './BrandMark';

export type AuthScreenMode = 'login' | 'signup' | 'reset';

interface AuthPagesProps {
  mode: AuthScreenMode;
  onChangeMode: (mode: AuthScreenMode) => void;
  onAuthSuccess: (user: AuthUser) => void;
  onBackHome: () => void;
  onGoPricing: () => void;
}

export const AuthPages: React.FC<AuthPagesProps> = ({
  mode,
  onChangeMode,
  onAuthSuccess,
  onBackHome,
  onGoPricing,
}) => {
  const [fullName, setFullName] = useState('');
  const [orgName, setOrgName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        const user = await apiLogin({ email, password });
        onAuthSuccess(user);
      } else if (mode === 'signup') {
        const user = await apiRegister({
          full_name: fullName,
          org_name: orgName,
          email,
          phone,
          password,
        });
        onAuthSuccess(user);
      } else {
        const res = await apiResetPassword({ email, phone, new_password: password });
        setNotice(res.message);
        setPassword('');
        onChangeMode('login');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#E6EDF6] text-[#020C21] flex flex-col">
      {/* Top Bar */}
      <header className="h-16 px-6 border-b border-[#D3DDE9] bg-white/85 backdrop-blur-xl flex items-center justify-between">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2.5 text-xs uppercase tracking-wider text-[#202940] hover:text-[#020C21] transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-[#4A78B0]" />
          <BrandMark size={32} />
          <span className="font-serif text-[15px] font-semibold tracking-[0.04em] text-[#020C21]">CertiFlow</span>
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onGoPricing}
            className="text-xs uppercase tracking-wider text-[#1E2B44] hover:text-[#4A78B0] transition-colors"
          >
            Pricing (PKR / USD)
          </button>
          {mode !== 'signup' ? (
            <button
              type="button"
              onClick={() => {
                setError(null);
                onChangeMode('signup');
              }}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              Create Account
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setError(null);
                onChangeMode('login');
              }}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* Main Auth Container */}
      <main className="flex-1 flex items-center justify-center p-6 studio-mat">
        <div className="w-full max-w-md bg-white/85 backdrop-blur-xl border border-[#CBD6E6] shadow-paper-lg p-7 space-y-6">
          <div className="space-y-1.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#4A78B0] block">
              {mode === 'login'
                ? 'Workspace Access Gate'
                : mode === 'signup'
                  ? 'Free 14-Day Trial Account'
                  : 'Account Recovery'}
            </span>
            <h1 className="font-serif text-2xl uppercase tracking-[0.03em] text-[#020C21]">
              {mode === 'login'
                ? 'Sign In to CertiFlow'
                : mode === 'signup'
                  ? 'Create Institution Account'
                  : 'Reset Password'}
            </h1>
            <p className="text-xs text-[#33415C] leading-relaxed">
              {mode === 'login'
                ? 'Access your local bulk certificate studio. Student rosters always stay on your device.'
                : mode === 'signup'
                  ? 'Register your school, university, or organization to start generating certificates immediately.'
                  : 'Verify your email and registered Phone/WhatsApp number to set a new password.'}
            </p>
          </div>

          {notice && (
            <div className="rounded border border-[#4A78B0]/50 bg-[#EAF0F8] p-3 flex items-start gap-2.5 text-xs text-[#020C21]">
              <CheckCircle2 className="w-4 h-4 text-[#4A78B0] shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          {error && (
            <div className="rounded border border-red-500/50 bg-red-50 p-3 flex items-start gap-2.5 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <>
                <div>
                  <label className="block text-[11px] font-medium text-[#202940] mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-[#33415C] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g., Amina Rahman"
                      className="studio-input pl-9 py-2"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#202940] mb-1">
                    School / Organization Name
                  </label>
                  <div className="relative">
                    <Building2 className="w-3.5 h-3.5 text-[#33415C] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      placeholder="e.g., Alderbrook Grammar School"
                      className="studio-input pl-9 py-2"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-[11px] font-medium text-[#202940] mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-[#33415C] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@school.edu.pk"
                  className="studio-input pl-9 py-2"
                />
              </div>
            </div>

            {(mode === 'signup' || mode === 'reset') && (
              <div>
                <label className="block text-[11px] font-medium text-[#202940] mb-1">
                  Phone / WhatsApp Number
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-[#33415C] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 300 1234567"
                    className="studio-input pl-9 py-2"
                  />
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-medium text-[#202940]">
                  {mode === 'reset' ? 'New Password' : 'Password'}
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      onChangeMode('reset');
                    }}
                    className="text-[11px] text-[#4A78B0] hover:text-[#020C21] transition-colors"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                {mode === 'reset' ? (
                  <KeyRound className="w-3.5 h-3.5 text-[#33415C] absolute left-3 top-1/2 -translate-y-1/2" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-[#33415C] absolute left-3 top-1/2 -translate-y-1/2" />
                )}
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="studio-input pl-9 py-2"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary py-2.5 text-xs mt-1"
            >
              <span>
                {loading
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Sign In to Workspace'
                    : mode === 'signup'
                      ? 'Create Free Trial Account'
                      : 'Update Password'}
              </span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          {/* Quick Demo Credentials for Local Testing */}
          {mode === 'login' && (
            <div className="pt-4 border-t border-[#D3DDE9] space-y-2">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#33415C]">
                Quick-Fill Test Accounts
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => quickFill('admin@certiflow.local', 'Admin@1234')}
                  className="px-2 py-1.5 rounded border border-[#4A78B0]/40 bg-[#EAF0F8] text-[10px] font-mono text-[#2F5A8E] hover:bg-[#DFE8F4] transition-colors"
                >
                  Admin Role
                </button>
                <button
                  type="button"
                  onClick={() => quickFill('amina@alderbrook.edu.pk', 'Demo@1234')}
                  className="px-2 py-1.5 rounded border border-[#CBD6E6] bg-[#F4F7FB] text-[10px] font-mono text-[#0F182F] hover:border-[#4A78B0] transition-colors"
                >
                  Paid School
                </button>
                <button
                  type="button"
                  onClick={() => quickFill('blocked@horizon.edu.pk', 'Demo@1234')}
                  className="px-2 py-1.5 rounded border border-red-300 bg-red-50 text-[10px] font-mono text-red-700 hover:border-red-400 transition-colors"
                >
                  Blocked User
                </button>
              </div>
            </div>
          )}

          {/* Mode Switch Footer */}
          <div className="pt-3 border-t border-[#DDE4EE] flex items-center justify-between text-xs text-[#33415C]">
            {mode === 'login' ? (
              <>
                <span>New to CertiFlow?</span>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    onChangeMode('signup');
                  }}
                  className="text-[#4A78B0] font-medium hover:text-[#020C21] transition-colors"
                >
                  Create Account →
                </button>
              </>
            ) : (
              <>
                <span>Already registered?</span>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    onChangeMode('login');
                  }}
                  className="text-[#4A78B0] font-medium hover:text-[#020C21] transition-colors"
                >
                  Sign In →
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 text-[11px] text-[#33415C]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#4A78B0] shrink-0" />
            <span>Certificate files &amp; student Excel lists remain 100% local in your browser.</span>
          </div>
        </div>
      </main>
    </div>
  );
};
