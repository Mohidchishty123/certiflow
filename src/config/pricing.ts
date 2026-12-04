import { PlanType } from '../types/auth';

export type CurrencyCode = 'PKR' | 'USD';

export interface PricingPlanConfig {
  id: PlanType;
  name: string;
  tagline: string;
  badge?: string;
  pkrAmount: number;
  usdAmount: number;
  billingCycle: string;
  batchLimit: number | null; // null = unlimited
  highlighted?: boolean;
  features: string[];
}

/**
 * Centralized Dual-Currency Pricing Configuration (PRD §3).
 * Administrators can update PKR and USD rates here without modifying any page layouts.
 */
export const PRICING_PLANS: PricingPlanConfig[] = [
  {
    id: 'free',
    name: 'Free Trial',
    tagline: 'Test template mapping, Auto-Fit, and PDF export quality.',
    pkrAmount: 0,
    usdAmount: 0,
    billingCycle: '14-day trial',
    batchLimit: 15,
    features: [
      'Full interactive canvas editor & snap guides',
      'Upload PNG, JPG, WebP & single-page PDF templates',
      'Up to 15 certificates per batch export',
      'Auto-Fit bounding boxes & Preview Longest Name',
      '100% client-side privacy (zero server uploads)',
    ],
  },
  {
    id: 'monthly',
    name: 'School Monthly',
    tagline: 'Unlimited bulk certificate generation for active institutions.',
    badge: 'Most Popular',
    pkrAmount: 2500,
    usdAmount: 12,
    billingCycle: 'per month',
    batchLimit: null,
    highlighted: true,
    features: [
      'Unlimited client-side certificate batches (500+ rows)',
      'Merged Multi-Page Print PDF + ZIP (PDF & High-Res PNG)',
      'Custom .TTF / .OTF institutional font embedding',
      'Dynamic sanitized filenames ({{Roll_No}}_{{Full_Name}})',
      'Portable JSON layout save/import & local auto-save',
    ],
  },
  {
    id: 'annual',
    name: 'Institution Annual',
    tagline: 'Best value for universities, NGOs, and training centers.',
    badge: 'Save 20%',
    pkrAmount: 24000,
    usdAmount: 110,
    billingCycle: 'per year',
    batchLimit: null,
    features: [
      'Everything in School Monthly with 20% annual discount',
      'Unlimited batches for all graduating cohorts & events',
      'Priority WhatsApp onboarding & template setup support',
      'Dedicated institutional renewal reminders',
      'Early access to Version 3 verification features',
    ],
  },
];

export const SUPPORT_CONTACT = {
  whatsappNumber: '923000000001',
  whatsappDisplay: '+92 300 0000001',
  supportEmail: 'billing@certiflow.local',
};

export const PAYMENT_INSTRUCTIONS = {
  PKR: {
    title: 'Local Pakistani Bank Transfer / Mobile Wallet (PKR)',
    subtitle:
      'Transfer the plan amount via Raast, IBFT Bank Transfer, JazzCash, or EasyPaisa and share your receipt on WhatsApp for fast activation.',
    methods: [
      {
        label: 'Meezan Bank (IBAN / Raast)',
        accountTitle: 'CertiFlow Digital Solutions',
        accountNumber: 'PK36 MEZN 0002 1401 0458 9210',
      },
      {
        label: 'JazzCash / EasyPaisa Mobile Wallet',
        accountTitle: 'CertiFlow Billing Desk',
        accountNumber: '0300-0000001',
      },
    ],
  },
  USD: {
    title: 'International Transfer / Wise / Card (USD)',
    subtitle:
      'Complete payment via Wise, international wire, or card link and share your transaction confirmation for instant activation.',
    methods: [
      {
        label: 'Wise / International USD Account',
        accountTitle: 'CertiFlow Digital Solutions LLC',
        accountNumber: 'Routing: 026073150 · Account: 8310492811',
      },
      {
        label: 'Payoneer / Direct Invoice Link',
        accountTitle: 'billing@certiflow.local',
        accountNumber: 'Request instant card invoice via WhatsApp or Email',
      },
    ],
  },
};

export function formatPlanPrice(plan: PricingPlanConfig, currency: CurrencyCode): string {
  if (currency === 'PKR') {
    return plan.pkrAmount === 0 ? 'Rs. 0' : `Rs. ${plan.pkrAmount.toLocaleString('en-PK')}`;
  }
  return plan.usdAmount === 0 ? '$0' : `$${plan.usdAmount.toLocaleString('en-US')}`;
}

export function buildWhatsAppProofUrl(message: string): string {
  return `https://wa.me/${SUPPORT_CONTACT.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
