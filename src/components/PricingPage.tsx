import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  LogOut,
  MessageCircle,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AuthUser } from '../types/auth';
import {
  buildWhatsAppProofUrl,
  CurrencyCode,
  formatPlanPrice,
  PAYMENT_INSTRUCTIONS,
  PRICING_PLANS,
  PricingPlanConfig,
  SUPPORT_CONTACT,
} from '../config/pricing';
import { BrandMark } from './BrandMark';

interface PricingPageProps {
  currentUser: AuthUser | null;
  onBackHome: () => void;
  onGoStudio: () => void;
  onGoAccount: () => void;
  onGoAuth: (mode: 'login' | 'signup') => void;
  onGoAdmin: () => void;
  onLogout: () => void;
  onNotify: (tone: 'info' | 'success' | 'warning' | 'error', title: string, description?: string) => void;
}

export const PricingPage: React.FC<PricingPageProps> = ({
  currentUser,
  onBackHome,
  onGoStudio,
  onGoAccount,
  onGoAuth,
  onGoAdmin,
  onLogout,
  onNotify,
}) => {
  const [currency, setCurrency] = useState<CurrencyCode>('PKR');
  const [selectedPlan, setSelectedPlan] = useState<PricingPlanConfig | null>(null);

  const handlePlanClick = (plan: PricingPlanConfig) => {
    if (plan.id === 'free') {
      if (currentUser) {
        onGoStudio();
      } else {
        onGoAuth('signup');
      }
      return;
    }
    setSelectedPlan(plan);
  };

  const copyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      onNotify('success', 'Copied to clipboard', `${label}: ${value}`);
    } catch {
      onNotify('info', label, value);
    }
  };

  const paymentMeta = PAYMENT_INSTRUCTIONS[currency];

  const proofMessage = selectedPlan
    ? `Hello CertiFlow Billing, I want to activate the "${selectedPlan.name}" plan (${formatPlanPrice(
        selectedPlan,
        currency
      )} ${currency}). Account Email: ${currentUser?.email ?? '[My Email]'}, Organization: ${
        currentUser?.org_name ?? '[My School/Org]'
      }. Attaching payment proof.`
    : '';

  return (
    <div className="min-h-screen bg-[#E6EDF6] text-[#020C21] flex flex-col">
      {/* Header */}
      <header className="h-16 px-6 border-b border-[#D3DDE9] bg-white/85 backdrop-blur-xl flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2.5 text-xs uppercase tracking-wider text-[#202940] hover:text-[#020C21] transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-[#4A78B0]" />
          <BrandMark size={32} />
          <span className="font-serif text-[15px] font-semibold tracking-[0.04em] text-[#020C21]">CertiFlow</span>
        </button>

        <div className="flex items-center gap-2.5">
          {currentUser?.role === 'admin' && (
            <button type="button" onClick={onGoAdmin} className="btn-ghost text-xs">
              Admin Panel
            </button>
          )}
          {currentUser ? (
            <>
              <button
                type="button"
                onClick={onGoAccount}
                className="btn-ghost text-xs"
              >
                My Account
              </button>
              <button type="button" onClick={onGoStudio} className="btn-primary py-1.5 px-4 text-xs">
                Open Studio
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-red-200 bg-[#F4F7FB] px-3 py-1.5 text-xs font-medium text-red-700 hover:border-red-400 hover:bg-red-50 hover:text-red-900 transition-colors"
                title={`Sign out (${currentUser.email})`}
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onGoAuth('login')}
                className="btn-ghost text-xs"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => onGoAuth('signup')}
                className="btn-primary py-1.5 px-4 text-xs"
              >
                Start Free Trial
              </button>
            </>
          )}
        </div>
      </header>

      <main className="flex-1 studio-mat py-14 px-6">
        <div className="max-w-5xl mx-auto space-y-10">
          {/* Heading & Interactive PKR / USD Currency Switcher */}
          <div className="text-center space-y-4">
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#4A78B0] block">
              Simple Institutional Pricing
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl uppercase tracking-[0.03em] text-[#020C21]">
              Bulk Certificate Plans in PKR &amp; USD
            </h1>
            <p className="text-sm text-[#26354E] max-w-xl mx-auto leading-relaxed">
              Every certificate batch runs 100% locally in your browser so you get instant speed,
              zero server upload risk, and transparent school-friendly pricing.
            </p>

            {/* Interactive Currency Toggle */}
            <div className="pt-2 flex items-center justify-center">
              <div className="inline-flex items-center border border-[#CBD6E6] bg-white/85 backdrop-blur-xl p-1 rounded">
                <button
                  type="button"
                  onClick={() => setCurrency('PKR')}
                  className={`px-4 py-1.5 rounded text-xs font-mono uppercase tracking-wider transition-colors ${
                    currency === 'PKR'
                      ? 'bg-[#0F1B31] text-white font-bold'
                      : 'text-[#1E2B44] hover:text-[#020C21]'
                  }`}
                >
                  PKR (Rs.)
                </button>
                <button
                  type="button"
                  onClick={() => setCurrency('USD')}
                  className={`px-4 py-1.5 rounded text-xs font-mono uppercase tracking-wider transition-colors ${
                    currency === 'USD'
                      ? 'bg-[#0F1B31] text-white font-bold'
                      : 'text-[#1E2B44] hover:text-[#020C21]'
                  }`}
                >
                  USD ($)
                </button>
              </div>
            </div>
          </div>

          {/* 3-Tier Plan Cards */}
          <div className="grid md:grid-cols-3 gap-6">
            {PRICING_PLANS.map((plan) => {
              const isCurrent = currentUser?.plan_type === plan.id;
              return (
                <div
                  key={plan.id}
                  className={`flex flex-col justify-between p-6 border transition-all duration-200 ${
                    plan.highlighted
                      ? 'bg-[#F4F7FB] border-[#4A78B0] shadow-paper-lg'
                      : 'bg-white/85 backdrop-blur-xl border-[#D3DDE9] hover:border-[#4A78B0]/50'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-serif uppercase text-lg tracking-[0.04em] text-[#020C21]">
                        {plan.name}
                      </h2>
                      {plan.badge && (
                        <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded bg-[#EAF0F8] border border-[#4A78B0]/50 text-[#2F5A8E]">
                          {plan.badge}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-[#33415C] leading-relaxed">{plan.tagline}</p>

                    <div className="pt-2 pb-3 border-y border-[#DDE4EE]">
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-bold font-mono tabular-nums-strict text-[#020C21]">
                          {formatPlanPrice(plan, currency)}
                        </span>
                        <span className="text-xs text-[#33415C]">{plan.billingCycle}</span>
                      </div>
                      <p className="font-mono text-[10px] text-[#4A78B0] mt-1">
                        {currency === 'PKR'
                          ? `Also available in USD: ${formatPlanPrice(plan, 'USD')}`
                          : `Also available in PKR: ${formatPlanPrice(plan, 'PKR')}`}
                      </p>
                    </div>

                    <ul className="space-y-2.5 text-xs text-[#0F182F]">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-[#4A78B0] shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-6">
                    <button
                      type="button"
                      onClick={() => handlePlanClick(plan)}
                      className={`w-full py-2.5 text-xs ${
                        plan.highlighted ? 'btn-primary' : 'btn-secondary'
                      }`}
                    >
                      <span>
                        {isCurrent
                          ? 'Current Plan — Open Studio'
                          : plan.id === 'free'
                            ? 'Start Free Trial'
                            : `Choose ${plan.name}`}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Local Privacy Footer Note */}
          <div className="border border-[#D3DDE9] bg-white/85 backdrop-blur-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#26354E]">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#4A78B0] shrink-0" />
              <span>
                Need custom institutional invoicing or multi-campus onboarding? Contact{' '}
                <span className="font-mono text-[#020C21]">{SUPPORT_CONTACT.whatsappDisplay}</span>.
              </span>
            </div>
            <span className="font-mono text-[11px] text-[#4A78B0]">
              100% Client-Side PDF Generation
            </span>
          </div>
        </div>
      </main>

      {/* Currency-Tailored Payment Instructions Modal (PRD FR-2.6) */}
      {selectedPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white/85 backdrop-blur-xl border border-[#4A78B0]/50 rounded-lg shadow-paper-lg overflow-hidden">
            <div className="px-6 py-4 bg-[#E6EDF6] border-b border-[#D3DDE9] flex items-center justify-between">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#4A78B0] block">
                  {selectedPlan.name} · {formatPlanPrice(selectedPlan, currency)} ({currency})
                </span>
                <h3 className="text-base font-bold text-[#020C21] mt-0.5">{paymentMeta.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                className="text-[#33415C] hover:text-[#020C21]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-[#1E2B44] leading-relaxed">{paymentMeta.subtitle}</p>

              <div className="space-y-2.5">
                {paymentMeta.methods.map((method) => (
                  <div
                    key={method.label}
                    className="rounded border border-[#D3DDE9] bg-[#F4F7FB] p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#4A78B0] block">
                        {method.label}
                      </span>
                      <p className="text-xs font-semibold text-[#020C21] mt-0.5">
                        {method.accountTitle}
                      </p>
                      <p className="font-mono text-xs text-[#202940] mt-0.5 break-all">
                        {method.accountNumber}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void copyText(method.accountNumber, method.label)}
                      className="p-2 rounded border border-[#CBD6E6] bg-white/85 backdrop-blur-xl text-[#1E2B44] hover:border-[#4A78B0] hover:text-[#020C21] shrink-0"
                      title="Copy account details"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-center gap-2.5">
                <a
                  href={buildWhatsAppProofUrl(proofMessage)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 w-full btn-primary py-2.5 text-xs"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Submit Payment Proof via WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedPlan(null)}
                  className="w-full sm:w-auto btn-secondary py-2.5 px-4 text-xs"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
