import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  CreditCard,
  Layers,
  LogOut,
  Mail,
  MessageCircle,
  Phone,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { AuthUser } from '../types/auth';
import { buildWhatsAppProofUrl, PRICING_PLANS, SUPPORT_CONTACT } from '../config/pricing';
import { BrandMark } from './BrandMark';

interface AccountPageProps {
  user: AuthUser;
  onBackHome: () => void;
  onGoStudio: () => void;
  onGoPricing: () => void;
  onGoAdmin: () => void;
  onRefreshStatus: () => Promise<void>;
  onLogout: () => void;
}

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getDaysRemaining(iso: string | null, nowMs: number): number | null {
  if (!iso) return null;
  const target = new Date(iso);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date(nowMs);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfExpiry = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime();
  return Math.round((startOfExpiry - startOfToday) / (1000 * 60 * 60 * 24));
}

export const AccountPage: React.FC<AccountPageProps> = ({
  user,
  onBackHome,
  onGoStudio,
  onGoPricing,
  onGoAdmin,
  onRefreshStatus,
  onLogout,
}) => {
  const [refreshing, setRefreshing] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const tick = () => setNowMs(Date.now());
    const interval = window.setInterval(tick, 60_000);
    window.addEventListener('focus', tick);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', tick);
    };
  }, []);

  const planConfig = PRICING_PLANS.find((p) => p.id === user.plan_type) ?? PRICING_PLANS[0];
  const daysLeft = getDaysRemaining(user.subscription_expires_at, nowMs);
  const isExpired = daysLeft !== null && daysLeft < 0;
  const isExpiringSoon = daysLeft !== null && daysLeft >= 0 && daysLeft <= 5;
  const isUnlimited = user.role === 'admin' || user.plan_type !== 'free';

  const whatsappUrl = buildWhatsAppProofUrl(
    `Hello CertiFlow Support, I have a billing/account inquiry for ${user.org_name} (${user.email}, current plan: ${planConfig.name}).`
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefreshStatus();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#E6EDF6] text-[#020C21] flex flex-col">
      {/* Top Bar */}
      <header className="h-16 px-6 border-b border-[#D3DDE9] bg-white/85 backdrop-blur-xl flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-xs uppercase tracking-wider text-[#202940] hover:text-[#020C21] transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4 text-[#4A78B0]" />
            <BrandMark size={32} />
            <span className="font-serif text-[15px] font-semibold tracking-[0.04em] text-[#020C21]">CertiFlow</span>
          </button>
          <span className="hidden sm:inline-block text-[#A7B4C6]">/</span>
          <span className="hidden sm:inline-block font-mono text-[11px] uppercase tracking-[0.14em] text-[#4A78B0]">
            My Account
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {user.role === 'admin' && (
            <button
              type="button"
              onClick={onGoAdmin}
              className="hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[#4A78B0]/45 bg-[#EAF0F8] px-3 py-1.5 text-xs font-medium text-[#2F5A8E] hover:border-[#4A78B0] hover:text-[#020C21] transition-colors"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Admin Panel</span>
            </button>
          )}
          <button
            type="button"
            onClick={onGoStudio}
            className="btn-primary py-1.5 px-4 text-xs"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Open Studio</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-red-200 bg-[#F4F7FB] px-3 py-1.5 text-xs font-medium text-red-700 hover:border-red-400 hover:bg-red-50 hover:text-red-900 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      <main className="flex-1 studio-mat py-10 px-6">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Account Header Summary */}
          <div className="bg-white/85 backdrop-blur-xl border border-[#D3DDE9] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4 min-w-0">
              <div className="w-12 h-12 rounded bg-[#EAF0F8] border border-[#4A78B0]/40 flex items-center justify-center text-[#4A78B0] shrink-0">
                <UserIcon className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-serif text-xl sm:text-2xl uppercase tracking-[0.03em] text-[#020C21] truncate">
                    {user.full_name}
                  </h1>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider border ${
                      user.account_status === 'active'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                        : 'bg-red-50 border-red-300 text-red-700'
                    }`}
                  >
                    {user.account_status === 'active' ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : (
                      <ShieldAlert className="w-3 h-3" />
                    )}
                    {user.account_status}
                  </span>
                  {user.role === 'admin' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-[#EAF0F8] border border-[#4A78B0]/45 text-[#2F5A8E]">
                      <Shield className="w-3 h-3" />
                      Admin
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#26354E] mt-1 truncate">
                  {user.org_name} · <span className="font-mono text-[#4A78B0]">{user.email}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={refreshing}
              onClick={handleRefresh}
              className="btn-secondary py-2 px-3.5 text-xs shrink-0 self-start sm:self-center"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#4A78B0] ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Refreshing...' : 'Refresh Status'}</span>
            </button>
          </div>

          {/* Two-Column Details: Plan & Subscription + Profile Information */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Plan & Billing Status Card */}
            <section className="bg-white/85 backdrop-blur-xl border border-[#4A78B0]/35 p-6 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#4A78B0]">
                    Subscription &amp; Plan
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider border ${
                      user.payment_status === 'paid'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                        : user.payment_status === 'trial'
                          ? 'bg-amber-50 border-amber-300 text-amber-700'
                          : 'bg-red-50 border-red-300 text-red-700'
                    }`}
                  >
                    Payment: {user.payment_status}
                  </span>
                </div>

                <div>
                  <h2 className="font-serif text-xl uppercase tracking-[0.03em] text-[#020C21]">
                    {planConfig.name}
                  </h2>
                  <p className="text-xs text-[#33415C] mt-1 leading-relaxed">
                    {planConfig.tagline}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="rounded border border-[#DDE4EE] bg-[#F4F7FB] p-3">
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-[#33415C]">
                      Export Limit
                    </span>
                    <span className="block text-sm font-semibold text-[#020C21] mt-1">
                      {isUnlimited ? 'Unlimited Rows' : '15 / Batch'}
                    </span>
                  </div>
                  <div className="rounded border border-[#DDE4EE] bg-[#F4F7FB] p-3">
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-[#33415C]">
                      Renewal / Expiry
                    </span>
                    <span
                      className={`block text-sm font-semibold mt-1 ${
                        isExpired ? 'text-red-700' : 'text-[#020C21]'
                      }`}
                    >
                      {user.subscription_expires_at ? formatDate(user.subscription_expires_at) : 'No Expiry'}
                    </span>
                    {daysLeft !== null && (
                      <span
                        className={`block font-mono text-[10px] mt-0.5 ${
                          isExpired
                            ? 'text-red-600'
                            : isExpiringSoon
                              ? 'text-amber-700'
                              : 'text-[#4A78B0]'
                        }`}
                      >
                        {isExpired
                          ? `Expired ${Math.abs(daysLeft)} day${Math.abs(daysLeft) === 1 ? '' : 's'} ago`
                          : daysLeft === 0
                            ? 'Expires today'
                            : `${daysLeft} day${daysLeft === 1 ? '' : 's'} remaining`}
                      </span>
                    )}
                  </div>
                </div>

                <ul className="space-y-1.5 pt-1 text-xs text-[#202940]">
                  {planConfig.features.slice(0, 4).map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#4A78B0] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-[#DDE4EE]">
                <button
                  type="button"
                  onClick={onGoPricing}
                  className="btn-primary w-full min-w-0 justify-center py-2 px-3 text-xs"
                >
                  <CreditCard className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {user.plan_type === 'free' ? 'Upgrade Plan' : 'View Plans'}
                  </span>
                </button>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary w-full min-w-0 justify-center py-2 px-3 text-xs"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#4A78B0] shrink-0" />
                  <span className="truncate">Billing Help</span>
                </a>
              </div>
            </section>

            {/* Profile & Institution Details Card */}
            <section className="bg-white/85 backdrop-blur-xl border border-[#D3DDE9] p-6 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#4A78B0] block">
                  Account Details
                </span>

                <dl className="divide-y divide-[#DDE4EE] text-xs">
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="inline-flex items-center gap-2 text-[#33415C] shrink-0">
                      <UserIcon className="w-3.5 h-3.5 text-[#4A78B0]" />
                      <span>Full Name</span>
                    </dt>
                    <dd className="text-[#020C21] font-medium text-right truncate">
                      {user.full_name}
                    </dd>
                  </div>

                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="inline-flex items-center gap-2 text-[#33415C] shrink-0">
                      <Building2 className="w-3.5 h-3.5 text-[#4A78B0]" />
                      <span>Organization</span>
                    </dt>
                    <dd className="text-[#020C21] font-medium text-right truncate">
                      {user.org_name}
                    </dd>
                  </div>

                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="inline-flex items-center gap-2 text-[#33415C] shrink-0">
                      <Mail className="w-3.5 h-3.5 text-[#4A78B0]" />
                      <span>Email</span>
                    </dt>
                    <dd className="font-mono text-[#020C21] text-right truncate">{user.email}</dd>
                  </div>

                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="inline-flex items-center gap-2 text-[#33415C] shrink-0">
                      <Phone className="w-3.5 h-3.5 text-[#4A78B0]" />
                      <span>Phone / WhatsApp</span>
                    </dt>
                    <dd className="font-mono text-[#020C21] text-right truncate">
                      {user.phone || 'Not provided'}
                    </dd>
                  </div>

                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="inline-flex items-center gap-2 text-[#33415C] shrink-0">
                      <CalendarClock className="w-3.5 h-3.5 text-[#4A78B0]" />
                      <span>Member Since</span>
                    </dt>
                    <dd className="text-[#0F182F] text-right">{formatDate(user.created_at)}</dd>
                  </div>

                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="inline-flex items-center gap-2 text-[#33415C] shrink-0">
                      <Clock className="w-3.5 h-3.5 text-[#4A78B0]" />
                      <span>Last Sign-In</span>
                    </dt>
                    <dd className="text-[#0F182F] text-right">
                      {formatDateTime(user.last_login_at)}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded border border-[#4A78B0]/30 bg-[#F4F7FB] p-3.5 flex items-start gap-2.5 text-[11px] text-[#1E2B44] leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-[#4A78B0] shrink-0 mt-0.5" />
                <p>
                  All certificate templates, student spreadsheets, and generated PDFs stay 100%
                  local in your browser. Support desk:{' '}
                  <span className="font-mono text-[#020C21]">{SUPPORT_CONTACT.whatsappDisplay}</span>
                </p>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
};
