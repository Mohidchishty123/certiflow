import React, { useState } from 'react';
import {
  LogOut,
  MessageCircle,
  RefreshCw,
  ShieldAlert,
  CreditCard,
} from 'lucide-react';
import { AuthUser } from '../types/auth';
import { buildWhatsAppProofUrl, SUPPORT_CONTACT } from '../config/pricing';
import { BrandMark } from './BrandMark';

interface AccountSuspendedPageProps {
  user: AuthUser;
  onRecheckStatus: () => Promise<void>;
  onGoPricing: () => void;
  onLogout: () => void;
}

export const AccountSuspendedPage: React.FC<AccountSuspendedPageProps> = ({
  user,
  onRecheckStatus,
  onGoPricing,
  onLogout,
}) => {
  const [checking, setChecking] = useState(false);

  const whatsappUrl = buildWhatsAppProofUrl(
    `Hello CertiFlow Support, my account (${user.email} — ${user.org_name}) is currently suspended. I am sharing my payment proof to request reactivation.`
  );

  const handleRecheck = async () => {
    setChecking(true);
    try {
      await onRecheckStatus();
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#E6EDF6] text-[#020C21] flex flex-col">
      <header className="h-16 px-6 border-b border-[#D3DDE9] bg-white/85 backdrop-blur-xl flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <BrandMark size={32} />
          <span className="font-serif uppercase text-[15px] font-semibold tracking-[0.04em] text-[#020C21]">
            CertiFlow
          </span>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="btn-secondary py-1.5 px-3 text-xs"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-6 studio-mat">
        <div className="max-w-lg w-full bg-white/85 backdrop-blur-xl border border-red-300 shadow-paper-lg p-8 space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded bg-red-50 border border-red-300 flex items-center justify-center text-red-600 shrink-0">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-red-600 block">
                Access Paused · Account Suspended
              </span>
              <h1 className="font-serif text-2xl uppercase tracking-[0.03em] text-[#020C21] mt-1">
                Account Temporarily Paused
              </h1>
              <p className="text-xs text-[#1E2B44] mt-1.5 leading-relaxed">
                Workspace access for{' '}
                <span className="text-[#020C21] font-semibold">{user.org_name}</span> (
                <span className="font-mono text-[#4A78B0]">{user.email}</span>) has been paused due
                to a pending subscription payment.
              </p>
            </div>
          </div>

          {user.block_reason && (
            <div className="rounded border border-red-200 bg-red-50/90 p-4 space-y-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-red-700 block">
                Administrator Note
              </span>
              <p className="text-xs text-red-900 leading-relaxed">{user.block_reason}</p>
            </div>
          )}

          <div className="rounded border border-[#D3DDE9] bg-[#F4F7FB] p-4 space-y-2 text-xs text-[#202940]">
            <p className="font-semibold text-[#020C21]">How to Reactivate Immediately:</p>
            <ol className="list-decimal list-inside space-y-1.5 leading-relaxed text-[#1E2B44]">
              <li>Review the PKR / USD renewal rates and bank or mobile wallet details.</li>
              <li>
                Send your transfer screenshot / payment proof to our Support WhatsApp desk (
                <span className="font-mono text-[#020C21]">{SUPPORT_CONTACT.whatsappDisplay}</span>).
              </li>
              <li>
                Once verified by an administrator, click{' '}
                <span className="text-[#4A78B0] font-medium">Check Reactivation Status</span> below
                to resume immediately.
              </li>
            </ol>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-primary w-full min-w-0 justify-center py-2.5 px-4 text-xs"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span className="truncate">WhatsApp Support</span>
            </a>

            <button
              type="button"
              onClick={onGoPricing}
              className="btn-secondary w-full min-w-0 justify-center py-2.5 px-4 text-xs"
            >
              <CreditCard className="w-4 h-4 text-[#4A78B0] shrink-0" />
              <span className="truncate">View Payment Details</span>
            </button>
          </div>

          <div className="pt-3 border-t border-[#DDE4EE] flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={checking}
              onClick={handleRecheck}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A78B0] hover:text-[#020C21] transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
              <span>{checking ? 'Checking live status...' : 'Check Reactivation Status'}</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="text-xs text-[#33415C] hover:text-[#020C21] transition-colors"
            >
              Switch Account
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
