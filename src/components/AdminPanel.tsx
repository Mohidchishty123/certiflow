import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Check,
  CheckCircle2,
  Edit3,
  LogOut,
  RefreshCw,
  Search,
  Shield,
  Users,
  X,
} from 'lucide-react';
import {
  AccountStatus,
  AdminUsersResponse,
  AuthUser,
  PaymentStatus,
  PlanType,
} from '../types/auth';
import {
  apiAdminListUsers,
  apiAdminUpdatePayment,
  apiAdminUpdateStatus,
} from '../utils/api';
import { BrandMark } from './BrandMark';

interface AdminPanelProps {
  currentUser: AuthUser;
  onGoStudio: () => void;
  onGoPricing: () => void;
  onBackHome: () => void;
  onLogout: () => void;
  onNotify: (tone: 'info' | 'success' | 'warning' | 'error', title: string, description?: string) => void;
}

function formatDateShort(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function toDateInputValue(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

function isUserOverdue(user: AuthUser): boolean {
  if (!user.subscription_expires_at) return false;
  return new Date(user.subscription_expires_at).getTime() < Date.now();
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  currentUser,
  onGoStudio,
  onGoPricing,
  onBackHome,
  onLogout,
  onNotify,
}) => {
  const [data, setData] = useState<AdminUsersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AccountStatus>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentStatus>('all');

  // Block modal state
  const [blockTarget, setBlockTarget] = useState<AuthUser | null>(null);
  const [blockReason, setBlockReason] = useState('Unpaid monthly renewal');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Inline payment editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPayment, setEditPayment] = useState<PaymentStatus>('paid');
  const [editPlan, setEditPlan] = useState<PlanType>('monthly');
  const [editExpiry, setEditExpiry] = useState<string>('');

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiAdminListUsers({
        search,
        account_status: statusFilter,
        payment_status: paymentFilter,
        limit: 100,
      });
      setData(res);
    } catch (err: unknown) {
      onNotify(
        'error',
        'Failed to load users',
        err instanceof Error ? err.message : 'Check backend API connection.'
      );
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, paymentFilter, onNotify]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchUsers();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [fetchUsers]);

  const handleUnblock = async (user: AuthUser) => {
    setBusyId(user.id);
    try {
      await apiAdminUpdateStatus(user.id, { account_status: 'active', block_reason: null });
      onNotify('success', 'Account unblocked', `${user.full_name} (${user.org_name}) now has active workspace access.`);
      await fetchUsers();
    } catch (err: unknown) {
      onNotify('error', 'Could not unblock user', err instanceof Error ? err.message : 'Request failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmBlock = async () => {
    if (!blockTarget) return;
    setBusyId(blockTarget.id);
    try {
      await apiAdminUpdateStatus(blockTarget.id, {
        account_status: 'blocked',
        block_reason: blockReason.trim() || 'Account paused pending payment confirmation.',
      });
      onNotify(
        'warning',
        'Account blocked immediately',
        `${blockTarget.full_name} will be redirected to /account-suspended on next action.`
      );
      setBlockTarget(null);
      await fetchUsers();
    } catch (err: unknown) {
      onNotify('error', 'Could not block user', err instanceof Error ? err.message : 'Request failed');
    } finally {
      setBusyId(null);
    }
  };

  const startEditPayment = (user: AuthUser) => {
    setEditingId(user.id);
    setEditPayment(user.payment_status);
    setEditPlan(user.plan_type);
    setEditExpiry(
      toDateInputValue(user.subscription_expires_at) ||
        new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    );
  };

  const handleSavePayment = async (userId: string) => {
    setBusyId(userId);
    try {
      await apiAdminUpdatePayment(userId, {
        payment_status: editPayment,
        plan_type: editPlan,
        subscription_expires_at: editExpiry ? new Date(`${editExpiry}T23:59:59Z`).toISOString() : null,
      });
      onNotify('success', 'Subscription updated', 'Payment status, plan tier, and expiry saved.');
      setEditingId(null);
      await fetchUsers();
    } catch (err: unknown) {
      onNotify('error', 'Update failed', err instanceof Error ? err.message : 'Request failed');
    } finally {
      setBusyId(null);
    }
  };

  const stats = data?.stats;

  return (
    <div className="min-h-screen bg-[#E6EDF6] text-[#020C21] flex flex-col">
      {/* Top Admin Bar */}
      <header className="h-16 px-6 border-b border-[#D3DDE9] bg-white/85 backdrop-blur-xl flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-xs text-[#1E2B44] hover:text-[#020C21] transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-[#4A78B0]" />
            <BrandMark size={30} />
            <span className="font-serif uppercase text-[15px] font-semibold tracking-[0.04em] text-[#020C21]">
              CertiFlow
            </span>
          </button>
          <span className="h-4 w-[1px] bg-[#CBD6E6]" />
          <span className="inline-flex items-center gap-1.5 rounded border border-[#4A78B0]/50 bg-[#EAF0F8] px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-wider text-[#2F5A8E]">
            <Shield className="w-3 h-3 text-[#4A78B0]" />
            Admin Control Panel
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button type="button" onClick={onGoPricing} className="btn-ghost text-xs">
            Pricing
          </button>
          <button type="button" onClick={onGoStudio} className="btn-secondary py-1.5 px-3 text-xs">
            Open Studio
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded border border-[#CBD6E6] bg-[#F4F7FB] px-3 py-1.5 text-xs text-[#202940] hover:border-red-500/50 hover:text-red-700 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 space-y-6">
        {/* KPI Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { label: 'Total Users', value: stats?.total ?? 0, tone: 'text-[#020C21]' },
            { label: 'Active Accounts', value: stats?.active ?? 0, tone: 'text-emerald-600' },
            { label: 'Blocked Accounts', value: stats?.blocked ?? 0, tone: 'text-red-600' },
            { label: 'Paid Plans', value: stats?.paid ?? 0, tone: 'text-[#4A78B0]' },
            { label: 'Overdue / Expired', value: stats?.overdue ?? 0, tone: 'text-amber-600' },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="bg-white/85 backdrop-blur-xl border border-[#D3DDE9] rounded-lg p-4 space-y-1"
            >
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#33415C] block">
                {kpi.label}
              </span>
              <span className={`text-2xl font-bold font-mono tabular-nums-strict ${kpi.tone}`}>
                {kpi.value}
              </span>
            </div>
          ))}
        </div>

        {/* Search & Filter Toolbar */}
        <div className="bg-white/85 backdrop-blur-xl border border-[#D3DDE9] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-[#33415C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by full name, school/organization, email, or phone..."
              className="studio-input pl-9 py-2 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Account Status Filter */}
            <div className="flex items-center border border-[#D3DDE9] rounded bg-[#F4F7FB] p-0.5 text-xs">
              {(['all', 'active', 'blocked'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatusFilter(s)}
                  className={`px-2.5 py-1 rounded uppercase font-mono text-[10px] tracking-wider transition-colors ${
                    statusFilter === s
                      ? 'bg-[#0F1B31] text-white font-semibold'
                      : 'text-[#26354E] hover:text-[#020C21]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            {/* Payment Status Filter */}
            <div className="flex items-center border border-[#D3DDE9] rounded bg-[#F4F7FB] p-0.5 text-xs">
              {(['all', 'trial', 'paid', 'unpaid'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPaymentFilter(p)}
                  className={`px-2.5 py-1 rounded uppercase font-mono text-[10px] tracking-wider transition-colors ${
                    paymentFilter === p
                      ? 'bg-[#0F1B31] text-white font-semibold'
                      : 'text-[#26354E] hover:text-[#020C21]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => void fetchUsers()}
              className="p-2 rounded border border-[#CBD6E6] bg-[#F4F7FB] text-[#202940] hover:border-[#4A78B0] hover:text-[#020C21] transition-colors"
              title="Refresh user directory"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* User Directory Table (PRD FR-2.3 & FR-2.4) */}
        <div className="bg-white/85 backdrop-blur-xl border border-[#D3DDE9] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-[#F4F7FB] border-b border-[#D3DDE9] font-mono text-[10px] uppercase tracking-wider text-[#33415C]">
                <tr>
                  <th className="px-4 py-3">User &amp; Organization</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Plan &amp; Payment</th>
                  <th className="px-4 py-3">Account Status</th>
                  <th className="px-4 py-3">Registered / Expiry</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE4EE]">
                {data?.users.map((u) => {
                  const isSelf = u.id === currentUser.id;
                  const overdue = isUserOverdue(u);
                  const isEditing = editingId === u.id;

                  return (
                    <tr
                      key={u.id}
                      className={`transition-colors ${
                        u.account_status === 'blocked'
                          ? 'bg-red-50/70'
                          : overdue
                            ? 'bg-amber-50/70'
                            : 'hover:bg-[#F4F7FB]/60'
                      }`}
                    >
                      {/* Name & Org */}
                      <td className="px-4 py-3.5 align-top">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#020C21]">{u.full_name}</span>
                          {u.role === 'admin' && (
                            <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 rounded bg-[#EAF0F8] border border-[#4A78B0]/50 text-[#4A78B0]">
                              Admin
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#33415C] mt-0.5">{u.org_name}</p>
                      </td>

                      {/* Email & Phone */}
                      <td className="px-4 py-3.5 align-top">
                        <p className="font-mono text-[11px] text-[#0F182F]">{u.email}</p>
                        <p className="font-mono text-[11px] text-[#33415C] mt-0.5">{u.phone}</p>
                      </td>

                      {/* Plan & Payment (with inline editor!) */}
                      <td className="px-4 py-3.5 align-top">
                        {isEditing ? (
                          <div className="space-y-1.5 min-w-[170px]">
                            <div className="grid grid-cols-2 gap-1.5">
                              <select
                                value={editPlan}
                                onChange={(e) => setEditPlan(e.target.value as PlanType)}
                                className="studio-input py-1 text-[11px]"
                              >
                                <option value="free">Free</option>
                                <option value="monthly">Monthly</option>
                                <option value="annual">Annual</option>
                              </select>
                              <select
                                value={editPayment}
                                onChange={(e) => setEditPayment(e.target.value as PaymentStatus)}
                                className="studio-input py-1 text-[11px]"
                              >
                                <option value="trial">Trial</option>
                                <option value="paid">Paid</option>
                                <option value="unpaid">Unpaid</option>
                              </select>
                            </div>
                            <input
                              type="date"
                              value={editExpiry}
                              onChange={(e) => setEditExpiry(e.target.value)}
                              className="studio-input py-1 text-[11px] font-mono"
                            />
                            <div className="flex items-center gap-1.5 pt-0.5">
                              <button
                                type="button"
                                disabled={busyId === u.id}
                                onClick={() => void handleSavePayment(u.id)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#0F1B31] text-white font-semibold text-[10px] uppercase"
                              >
                                <Check className="w-3 h-3" />
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#CBD6E6] text-[#1E2B44] text-[10px] uppercase"
                              >
                                <X className="w-3 h-3" />
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded bg-[#F4F7FB] border border-[#CBD6E6] text-[#020C21]">
                                {u.plan_type}
                              </span>
                              <span
                                className={`font-mono text-[10px] uppercase px-2 py-0.5 rounded border ${
                                  u.payment_status === 'paid'
                                    ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                                    : u.payment_status === 'trial'
                                      ? 'bg-[#EAF0F8] border-[#4A78B0]/40 text-[#2F5A8E]'
                                      : 'bg-red-50 border-red-300 text-red-700'
                                }`}
                              >
                                {u.payment_status}
                              </span>
                            </div>
                          </div>
                        )}
                      </td>

                      {/* Account Status */}
                      <td className="px-4 py-3.5 align-top">
                        <span
                          className={`inline-flex items-center gap-1.5 font-mono text-[10px] uppercase px-2 py-0.5 rounded border ${
                            u.account_status === 'active'
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                              : 'bg-red-100 border-red-500/50 text-red-700'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              u.account_status === 'active' ? 'bg-emerald-400' : 'bg-red-400'
                            }`}
                          />
                          {u.account_status}
                        </span>
                        {u.block_reason && (
                          <p className="text-[10px] text-red-700/80 mt-1 max-w-[190px] leading-snug">
                            {u.block_reason}
                          </p>
                        )}
                      </td>

                      {/* Dates & Overdue Flag */}
                      <td className="px-4 py-3.5 align-top font-mono text-[11px] tabular-nums-strict">
                        <p className="text-[#33415C]">Reg: {formatDateShort(u.created_at)}</p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className={overdue ? 'text-amber-700 font-semibold' : 'text-[#0F182F]'}>
                            Exp: {formatDateShort(u.subscription_expires_at)}
                          </span>
                          {overdue && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-50 border border-amber-300 text-[9px] text-amber-700 uppercase">
                              <AlertTriangle className="w-2.5 h-2.5" />
                              Overdue
                            </span>
                          )}
                        </div>
                      </td>

                      {/* One-Click Actions */}
                      <td className="px-4 py-3.5 align-top text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {!isEditing && (
                            <button
                              type="button"
                              onClick={() => startEditPayment(u)}
                              className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-[#CBD6E6] bg-[#F4F7FB] px-2.5 py-1 text-[11px] font-medium text-[#0F182F] hover:border-[#4A78B0] hover:text-[#020C21] transition-colors"
                            >
                              <Edit3 className="w-3 h-3 text-[#4A78B0]" />
                              <span>Edit Plan</span>
                            </button>
                          )}

                          {u.account_status === 'active' ? (
                            <button
                              type="button"
                              disabled={isSelf || busyId === u.id}
                              onClick={() => {
                                setBlockTarget(u);
                                setBlockReason('Unpaid monthly renewal');
                              }}
                              title={
                                isSelf
                                  ? 'Safeguard: You cannot block your own admin account'
                                  : 'Block account immediately'
                              }
                              className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100 hover:border-red-400 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                            >
                              <Ban className="w-3 h-3" />
                              <span>Block</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busyId === u.id}
                              onClick={() => void handleUnblock(u)}
                              className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100 transition-colors"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Unblock</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {!loading && (data?.users.length ?? 0) === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-xs text-[#33415C]">
                      <Users className="w-5 h-5 mx-auto mb-2 opacity-50" />
                      No users match the selected search or filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Block Confirmation Modal with Optional Reason */}
      {blockTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white/85 backdrop-blur-xl border border-red-300 rounded-lg shadow-paper-lg p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-red-600">
                  Immediate Access Revocation
                </span>
                <h3 className="text-base font-bold text-[#020C21] mt-0.5">
                  Block {blockTarget.full_name}?
                </h3>
                <p className="text-xs text-[#33415C] mt-0.5">
                  {blockTarget.org_name} · {blockTarget.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBlockTarget(null)}
                className="text-[#33415C] hover:text-[#020C21]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#202940] mb-1.5">
                Block Reason (shown to user on /account-suspended)
              </label>
              <textarea
                rows={3}
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                placeholder="e.g., Unpaid monthly renewal — please share receipt on WhatsApp."
                className="studio-input text-xs"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBlockTarget(null)}
                className="btn-secondary py-1.5 px-3 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === blockTarget.id}
                onClick={() => void handleConfirmBlock()}
                className="inline-flex items-center gap-1.5 rounded border border-red-500 bg-red-600 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-red-700 disabled:opacity-50 transition-colors"
              >
                <Ban className="w-3.5 h-3.5" />
                <span>Confirm Block</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
