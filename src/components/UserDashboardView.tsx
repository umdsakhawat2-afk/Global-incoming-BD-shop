import React, { useMemo, useState } from 'react';
import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  ArrowDownToLine,
  ArrowLeft,
  Bell,
  CheckCircle2,
  ChevronRight,
  Copy,
  Gift,
  History,
  LogOut,
  PackageCheck,
  ShieldCheck,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { usePlatform, type DashTab } from '../context/PlatformContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

export function UserDashboardView() {
  const {
    firebaseUser,
    profile,
    orders,
    transactions,
    withdrawals,
    notifications,
    referrals,
    verificationPayments,
    settings,
    dashboardTab,
    setDashboardTab,
    unreadNotificationCount,
    setAuthModalOpen,
    logout,
    getIdToken,
    notify,
  } = usePlatform();

  const [nameInput, setNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [addressInput, setAddressInput] = useState('');
  const [applyRefInput, setApplyRefInput] = useState('');

  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawMethod, setWithdrawMethod] = useState<'bKash' | 'Binance'>('bKash');
  const [withdrawAccount, setWithdrawAccount] = useState('');

  const [verifAmount, setVerifAmount] = useState(String(settings.verificationFeeSuggested || 100));
  const [verifMethod, setVerifMethod] = useState<'bKash' | 'Binance' | 'wallet'>('bKash');
  const [verifTrxId, setVerifTrxId] = useState('');
  const [verifNote, setVerifNote] = useState('');

  const [busy, setBusy] = useState(false);

  const sym = settings.currencySymbol || '৳';
  const verificationEnabled = settings.verificationSubscriptionEnabled === true;
  const creditedCount = useMemo(
    () => referrals.filter((r) => r.status === 'credited').length,
    [referrals]
  );

  if (!firebaseUser || !profile) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 pt-8 pb-28">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-7 sm:p-10 text-center space-y-4 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-[var(--brand-soft)] text-[var(--brand-text)] flex items-center justify-center mx-auto">
            <Wallet className="w-7 h-7" />
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Member Wallet &amp; Account Hub
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
            Sign in with Google or your registered email to manage your wallet balance, track orders, invite referrals, and request bKash or Binance withdrawals.
          </p>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="px-6 py-3 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-sm font-semibold shadow-sm cursor-pointer"
          >
            Sign In / Register
          </button>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const displayName = (nameInput || profile.displayName).trim().slice(0, 80);
    const phone = (phoneInput || profile.phone || '').trim().slice(0, 24);
    const address = (addressInput || profile.address || '').trim().slice(0, 240);

    if (displayName.length < 1) {
      notify('Display name cannot be empty.', 'error');
      return;
    }

    setBusy(true);
    try {
      const now = serverTimestamp();
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', firebaseUser.uid), {
        displayName,
        phone,
        address,
        updatedAt: now,
      });
      batch.update(doc(db, 'leaderboard', firebaseUser.uid), {
        displayName,
        updatedAt: now,
      });
      await batch.commit();
      notify('Profile saved.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${firebaseUser.uid}`);
    } finally {
      setBusy(false);
    }
  };

  const handleApplyReferralCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = applyRefInput.trim().toUpperCase();
    if (!code || code === profile.referralCode) {
      notify('Enter a valid referral code belonging to another member.', 'error');
      return;
    }
    if (profile.referredBy) {
      notify('A referral code is already linked to your account.', 'info');
      return;
    }
    setBusy(true);
    try {
      const lookupSnap = await getDoc(doc(db, 'referralCodes', code));
      if (!lookupSnap.exists()) {
        notify('Referral code not found.', 'error');
        return;
      }
      const ownerData = lookupSnap.data() as { ownerUid: string };
      if (ownerData.ownerUid === firebaseUser.uid) {
        notify('You cannot refer yourself.', 'error');
        return;
      }

      const now = serverTimestamp();
      const batch = writeBatch(db);
      batch.set(doc(db, 'referrals', firebaseUser.uid), {
        referrerUid: ownerData.ownerUid,
        referrerCode: code,
        referredUid: firebaseUser.uid,
        referredName: profile.displayName,
        bonusAmount: settings.referralBonusAmount || 50,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      });
      batch.update(doc(db, 'users', firebaseUser.uid), {
        referredBy: code,
        updatedAt: now,
      });
      await batch.commit();
      setApplyRefInput('');
      notify('Referral linked! Admin review will credit the bonus.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `referrals/${firebaseUser.uid}`);
    } finally {
      setBusy(false);
    }
  };

  const handleWithdrawalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(withdrawAmount);
    if (!Number.isFinite(amount) || amount < settings.minWithdrawalAmount) {
      notify(`Minimum withdrawal is ${sym}${settings.minWithdrawalAmount}.`, 'error');
      return;
    }
    if (amount > profile.walletBalance) {
      notify('Requested amount exceeds your current wallet balance.', 'error');
      return;
    }

    setBusy(true);
    try {
      const token = await getIdToken();
      const resp = await fetch('/api/validate-withdrawal', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          amount,
          method: withdrawMethod,
          accountNumber: withdrawAccount.trim(),
          minAmount: settings.minWithdrawalAmount,
        }),
      });
      const data = (await resp.json()) as { valid?: boolean; error?: string; normalizedAccount?: string };
      if (!resp.ok || !data.valid) {
        notify(data.error || 'Withdrawal validation failed.', 'error');
        return;
      }

      const wRef = doc(collection(db, 'withdrawals'));
      const now = serverTimestamp();
      const batch = writeBatch(db);
      batch.set(wRef, {
        userId: firebaseUser.uid,
        userName: profile.displayName,
        amount,
        method: withdrawMethod,
        accountNumber: data.normalizedAccount || withdrawAccount.trim(),
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      });
      batch.set(doc(collection(db, 'transactions')), {
        userId: firebaseUser.uid,
        type: 'withdrawal',
        amount,
        description: `Withdrawal request (${withdrawMethod})`,
        referenceId: wRef.id,
        status: 'pending',
        createdAt: now,
      });
      await batch.commit();
      setWithdrawAmount('');
      setWithdrawAccount('');
      notify('Withdrawal request submitted for admin payout.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'withdrawals');
    } finally {
      setBusy(false);
    }
  };

  const handleVerificationFeeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser.emailVerified) {
      notify('Verify your email or sign in with Google to pay verification fees.', 'error');
      return;
    }

    const amount = Number(Number(verifAmount).toFixed(2));
    if (!Number.isFinite(amount) || amount < 1 || amount > 500000) {
      notify(`Enter any valid verification fee amount (${sym}1 - ${sym}500,000).`, 'error');
      return;
    }

    if (verifMethod === 'wallet') {
      if ((profile.walletBalance ?? 0) < amount) {
        notify('Insufficient wallet balance for this amount. Use bKash or Binance, or adjust the amount.', 'error');
        return;
      }
    } else if (verifTrxId.trim().length < 4) {
      notify(`Enter your ${verifMethod} Transaction ID / Reference (min 4 characters).`, 'error');
      return;
    }

    setBusy(true);
    try {
      const vRef = doc(collection(db, 'verificationPayments'));
      const now = serverTimestamp();
      const batch = writeBatch(db);

      const paymentPayload: Record<string, unknown> = {
        userId: firebaseUser.uid,
        userName: profile.displayName,
        amount,
        paymentMethod: verifMethod,
        status: verifMethod === 'wallet' ? 'approved' : 'pending',
        createdAt: now,
        updatedAt: now,
      };
      if (verifMethod !== 'wallet') {
        paymentPayload.paymentTrxId = verifTrxId.trim().slice(0, 80);
      }
      if (verifNote.trim()) {
        paymentPayload.note = verifNote.trim().slice(0, 200);
      }

      batch.set(vRef, paymentPayload);

      if (verifMethod === 'wallet') {
        const newBal = Number(((profile.walletBalance ?? 0) - amount).toFixed(2));
        const newSpent = Number(((profile.totalSpent ?? 0) + amount).toFixed(2));
        const newPaid = Number(((profile.verificationFeePaid ?? 0) + amount).toFixed(2));
        batch.update(doc(db, 'users', firebaseUser.uid), {
          walletBalance: newBal,
          totalSpent: newSpent,
          verificationStatus: 'verified',
          verificationFeePaid: newPaid,
          lastVerificationId: vRef.id,
          updatedAt: now,
        });
        batch.set(doc(collection(db, 'transactions')), {
          userId: firebaseUser.uid,
          type: 'purchase',
          amount,
          description: 'Referral & account verification fee (wallet)',
          referenceId: vRef.id,
          status: 'completed',
          createdAt: now,
        });
      } else {
        batch.update(doc(db, 'users', firebaseUser.uid), {
          verificationStatus: profile.verificationStatus === 'verified' ? 'verified' : 'pending',
          lastVerificationId: vRef.id,
          updatedAt: now,
        });
        batch.set(doc(collection(db, 'transactions')), {
          userId: firebaseUser.uid,
          type: 'purchase',
          amount,
          description: `Verification fee (${verifMethod})`,
          referenceId: vRef.id,
          status: 'pending',
          createdAt: now,
        });
      }

      await batch.commit();
      setVerifTrxId('');
      setVerifNote('');
      notify(
        verifMethod === 'wallet'
          ? `Verification fee (${sym}${amount}) paid via wallet. Your account is verified!`
          : `Verification fee (${sym}${amount}) submitted via ${verifMethod} for admin confirmation.`,
        'success'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'verificationPayments');
    } finally {
      setBusy(false);
    }
  };

  const markNotificationRead = async (notifId: string) => {
    try {
      await updateDoc(doc(db, 'notifications', notifId), {
        readBy: arrayUnion(firebaseUser.uid),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `notifications/${notifId}`);
    }
  };

  const dashTabs: Array<{ id: DashTab; label: string }> = [
    { id: 'overview', label: 'Wallet Hub' },
    { id: 'transactions', label: 'Transactions' },
    { id: 'orders', label: `Orders (${orders.length})` },
    { id: 'withdraw', label: 'Withdraw' },
    { id: 'referrals', label: 'Network' },
    { id: 'notifications', label: `Alerts (${unreadNotificationCount})` },
    { id: 'profile', label: 'Profile' },
  ];

  const walletMenuRows: Array<{
    tab: DashTab;
    label: string;
    subtitle?: string;
    icon: React.ReactNode;
    badgeBg: string;
  }> = [
    {
      tab: 'transactions',
      label: 'View Income & Transaction History',
      subtitle: `${transactions.length} recorded ledger entries`,
      icon: <History className="w-4 h-4 text-blue-600" />,
      badgeBg: 'bg-blue-50',
    },
    {
      tab: 'orders',
      label: 'Order History & Status',
      subtitle: `${orders.length} shop & digital service order(s)`,
      icon: <PackageCheck className="w-4 h-4 text-pink-600" />,
      badgeBg: 'bg-pink-50',
    },
    {
      tab: 'withdraw',
      label: 'Withdraw Money (bKash / Binance)',
      subtitle: `Min withdrawal ${sym}${settings.minWithdrawalAmount}`,
      icon: <ArrowDownToLine className="w-4 h-4 text-amber-600" />,
      badgeBg: 'bg-amber-50',
    },
    {
      tab: 'withdraw',
      label: 'Withdrawal History & Payout Proof',
      subtitle: `${withdrawals.length} payout request(s)`,
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
      badgeBg: 'bg-emerald-50',
    },
    {
      tab: 'referrals',
      label: verificationEnabled ? 'Verification Fee & Network' : 'Referral Network & Team',
      subtitle: verificationEnabled
        ? `Status: ${profile.verificationStatus || 'unverified'}`
        : `${referrals.length} referred member(s)`,
      icon: <ShieldCheck className="w-4 h-4 text-violet-600" />,
      badgeBg: 'bg-violet-50',
    },
    {
      tab: 'notifications',
      label: 'Notifications & Alerts',
      subtitle: `${unreadNotificationCount} unread notification(s)`,
      icon: <Bell className="w-4 h-4 text-indigo-600" />,
      badgeBg: 'bg-indigo-50',
    },
    {
      tab: 'profile',
      label: 'Account & Delivery Profile',
      subtitle: profile.email,
      icon: <UserCheck className="w-4 h-4 text-slate-700" />,
      badgeBg: 'bg-slate-100',
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 pt-5 pb-28 space-y-5">
      {/* Sub-navigation strip */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1">
        <div className="flex items-center gap-2">
          {dashTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setDashboardTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                dashboardTab === t.id
                  ? 'bg-[var(--brand-deep)] text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-700 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void logout()}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-rose-300 hover:text-rose-600 text-xs font-semibold text-slate-700 shrink-0 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>

      {/* OVERVIEW / WALLET HUB */}
      {dashboardTab === 'overview' && (
        <div className="space-y-5">
          {/* Dynamic Brand Balance Hero Card */}
          <section className="rounded-2xl bg-gradient-to-br from-[var(--brand-light)] via-[var(--brand-primary)] to-[var(--brand-dark)] text-white p-6 sm:p-8 text-center shadow-md relative overflow-hidden space-y-3">
            <Gift className="w-24 h-24 text-white/10 absolute -right-4 -bottom-4 pointer-events-none" />
            <p className="text-xs sm:text-sm font-medium text-white/85">
              Current Earned Balance
            </p>
            <div className="text-3xl sm:text-5xl font-extrabold font-mono tabular-nums tracking-tight">
              {sym}
              {(profile.walletBalance ?? 0).toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-white/90 pt-1">
              <span>
                Total Earned:{' '}
                <strong className="font-mono">{sym}{(profile.totalEarned ?? 0).toLocaleString()}</strong>
              </span>
              <span>·</span>
              <span>
                Spent:{' '}
                <strong className="font-mono">{sym}{(profile.totalSpent ?? 0).toLocaleString()}</strong>
              </span>
              <span>·</span>
              <span>
                Tasks: <strong className="font-mono">{profile.tasksCompleted ?? 0}</strong>
              </span>
            </div>
          </section>

          {/* Stacked White Menu Rows */}
          <section className="space-y-2.5">
            {walletMenuRows.map((row) => (
              <button
                key={row.label}
                type="button"
                onClick={() => setDashboardTab(row.tab)}
                className="w-full bg-white border border-slate-200/80 hover:border-[var(--brand-primary)] rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3 shadow-2xs transition-colors cursor-pointer text-left"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span
                    className={`w-10 h-10 rounded-full ${row.badgeBg} flex items-center justify-center shrink-0`}
                  >
                    {row.icon}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">{row.label}</div>
                    {row.subtitle && (
                      <div className="text-xs text-slate-500 truncate">{row.subtitle}</div>
                    )}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            ))}
          </section>

          {/* Recent Activity Preview on Desktop/Tablet */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-3 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900">Recent Orders</h2>
              {orders.length === 0 ? (
                <p className="text-xs text-slate-500">No orders placed yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {orders.slice(0, 4).map((ord) => (
                    <div
                      key={ord.id}
                      className="flex items-center justify-between py-2 border-b border-slate-100 text-xs"
                    >
                      <div>
                        <div className="font-mono font-semibold text-slate-900">
                          #{ord.id.slice(0, 8).toUpperCase()}
                        </div>
                        <div className="text-slate-500">
                          {ord.items.length} item(s) · {ord.paymentMethod}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono font-bold text-slate-900">
                          {sym}
                          {ord.totalAmount.toLocaleString()}
                        </div>
                        <div className="capitalize font-semibold text-[var(--brand-text)]">{ord.status}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-3 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900">Recent Transactions</h2>
              {transactions.length === 0 ? (
                <p className="text-xs text-slate-500">No wallet transactions recorded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {transactions.slice(0, 4).map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between py-2 border-b border-slate-100 text-xs"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="text-slate-900 font-semibold truncate">{tx.description}</div>
                        <div className="text-slate-500 capitalize">
                          {tx.type} · {tx.status}
                        </div>
                      </div>
                      <div
                        className={`font-mono font-bold shrink-0 ${
                          tx.type === 'purchase' || tx.type === 'withdrawal' || tx.type === 'debit'
                            ? 'text-slate-700'
                            : 'text-emerald-600'
                        }`}
                      >
                        {tx.type === 'purchase' || tx.type === 'withdrawal' || tx.type === 'debit' ? '-' : '+'}
                        {sym}
                        {tx.amount.toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* NETWORK / REFERRALS HUB */}
      {dashboardTab === 'referrals' && (
        <div className="space-y-5">
          {/* 4 Compact Stat Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              {
                label: 'Referred',
                value: String(referrals.length),
                icon: <Users className="w-4 h-4 text-blue-600" />,
                bg: 'bg-blue-50',
                accent: 'text-slate-900',
              },
              {
                label: 'Credited',
                value: String(creditedCount),
                icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
                bg: 'bg-emerald-50',
                accent: 'text-emerald-600',
              },
              {
                label: 'Bonus Rate',
                value: `${sym}${settings.referralBonusAmount}`,
                icon: <Gift className="w-4 h-4 text-[var(--brand-text)]" />,
                bg: 'bg-[var(--brand-soft)]',
                accent: 'text-[var(--brand-text)]',
              },
              verificationEnabled
                ? {
                    label: 'Account Status',
                    value: profile.verificationStatus || 'unverified',
                    icon: <ShieldCheck className="w-4 h-4 text-violet-600" />,
                    bg: 'bg-violet-50',
                    accent: 'text-violet-700 capitalize',
                  }
                : {
                    label: 'Tasks Completed',
                    value: String(profile.tasksCompleted ?? 0),
                    icon: <CheckCircle2 className="w-4 h-4 text-violet-600" />,
                    bg: 'bg-violet-50',
                    accent: 'text-violet-700',
                  },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-white border border-slate-200/80 rounded-2xl p-3.5 text-center space-y-1.5 shadow-2xs"
              >
                <span
                  className={`w-9 h-9 rounded-xl ${stat.bg} flex items-center justify-center mx-auto`}
                >
                  {stat.icon}
                </span>
                <div className="text-[11px] font-medium text-slate-500">{stat.label}</div>
                <div className={`text-lg font-extrabold font-mono ${stat.accent}`}>{stat.value}</div>
              </div>
            ))}
          </div>

          {/* Share Referral Code Card */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-[var(--brand-light)] to-[var(--brand-dark)] text-white flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900">Share Referral Code</div>
                <div className="text-xs text-slate-500 font-mono truncate">
                  ID: {profile.referralCode} · Earn {sym}
                  {settings.referralBonusAmount} per verified referral
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(profile.referralCode);
                notify('Referral code copied!', 'success');
              }}
              className="px-4 py-2.5 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy Code
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {(verificationEnabled || !profile.referredBy) && (
              <div className="lg:col-span-5 space-y-5">
                {!profile.referredBy && (
                  <form
                    onSubmit={handleApplyReferralCode}
                    className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-3 shadow-sm"
                  >
                    <label className="block text-xs font-bold text-slate-800">
                      Were you invited? Apply inviter code
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={24}
                        value={applyRefInput}
                        onChange={(e) => setApplyRefInput(e.target.value.toUpperCase())}
                        placeholder="INVITER CODE"
                        className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)]"
                      />
                      <button
                        type="submit"
                        disabled={busy}
                        className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-white cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                  </form>
                )}

                {verificationEnabled && (
                  <form
                    onSubmit={handleVerificationFeeSubmit}
                    className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-[var(--brand-text)] shrink-0" />
                          Pay Verification Fee
                        </h3>
                        <p className="text-xs text-slate-500">
                          Enter any verification fee amount you wish ({sym}1+) using bKash, Binance, or Wallet.
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize shrink-0 ${
                          profile.verificationStatus === 'verified'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : profile.verificationStatus === 'pending'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {profile.verificationStatus || 'unverified'}
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-600 mb-1">
                        Verification Fee Amount ({sym}) — Custom Amount
                      </label>
                      <input
                        type="number"
                        required
                        min={1}
                        max={500000}
                        step="any"
                        value={verifAmount}
                        onChange={(e) => setVerifAmount(e.target.value)}
                        placeholder="Enter amount as per your wish"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-600 mb-1">Payment Method</label>
                      <select
                        value={verifMethod}
                        onChange={(e) => {
                          setVerifMethod(e.target.value as 'bKash' | 'Binance' | 'wallet');
                          setVerifTrxId('');
                        }}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[var(--brand-primary)]"
                      >
                        <option value="bKash">bKash</option>
                        <option value="Binance">Binance</option>
                        <option value="wallet">
                          Wallet Balance ({sym}{(profile.walletBalance ?? 0).toLocaleString()})
                        </option>
                      </select>
                    </div>

                    {verifMethod !== 'wallet' && (
                      <div className="space-y-2">
                        {((verifMethod === 'bKash' && settings.payoutBkashNumber) ||
                          (verifMethod === 'Binance' && settings.payoutBinanceId)) && (
                          <div className="p-2.5 rounded-xl bg-[var(--brand-soft)] border border-[var(--brand-border)] text-xs text-slate-700">
                            Send {verifMethod} payment to:{' '}
                            <span className="font-mono font-bold text-slate-900">
                              {verifMethod === 'bKash' ? settings.payoutBkashNumber : settings.payoutBinanceId}
                            </span>
                          </div>
                        )}
                        <div>
                          <label className="block text-xs text-slate-600 mb-1">
                            {verifMethod === 'Binance' ? 'Binance Pay TxID / Order ID' : 'bKash Transaction ID (TrxID)'}
                          </label>
                          <input
                            type="text"
                            required
                            minLength={4}
                            maxLength={80}
                            value={verifTrxId}
                            onChange={(e) => setVerifTrxId(e.target.value)}
                            placeholder={verifMethod === 'Binance' ? 'Enter Binance Pay TxID' : 'Enter bKash TrxID'}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)]"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs text-slate-600 mb-1">Sender Info / Note (optional)</label>
                      <input
                        type="text"
                        maxLength={200}
                        value={verifNote}
                        onChange={(e) => setVerifNote(e.target.value)}
                        placeholder="Sender number, Binance UID, or note"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full py-2.5 px-4 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                    >
                      {busy ? 'Submitting...' : 'Pay Verification Fee'}
                    </button>
                  </form>
                )}
              </div>
            )}

            <div className={verificationEnabled || !profile.referredBy ? 'lg:col-span-7 space-y-5' : 'lg:col-span-12 space-y-5'}>
              <div className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-3 shadow-sm">
                <h3 className="text-base font-bold text-slate-900">
                  Referred Members ({referrals.length})
                </h3>
                {referrals.length === 0 ? (
                  <p className="text-xs sm:text-sm text-slate-500">
                    Share your code to start earning verified referral bonuses.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {referrals.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-xs"
                      >
                        <span className="text-slate-900 font-semibold">{r.referredName}</span>
                        <span className="capitalize text-slate-500">{r.status}</span>
                        <span className="font-mono font-bold text-[var(--brand-text)]">
                          {sym}
                          {r.bonusAmount}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {(verificationEnabled || verificationPayments.length > 0) && (
                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-3 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-900">
                      Verification Fee Payments ({verificationPayments.length})
                    </h3>
                    {(profile.verificationFeePaid ?? 0) > 0 && (
                      <span className="text-xs font-mono font-bold text-emerald-700">
                        Paid: {sym}{(profile.verificationFeePaid ?? 0).toLocaleString()}
                      </span>
                    )}
                  </div>
                  {verificationPayments.length === 0 ? (
                    <p className="text-xs sm:text-sm text-slate-500">
                      No verification fee payments submitted yet.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {verificationPayments.map((vp) => (
                        <div
                          key={vp.id}
                          className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="text-slate-900 font-semibold capitalize">{vp.paymentMethod}</div>
                            {vp.paymentTrxId && (
                              <div className="text-[11px] font-mono text-slate-500 truncate">
                                TrxID: {vp.paymentTrxId}
                              </div>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-mono font-bold text-slate-900 tabular-nums">
                              {sym}{vp.amount.toLocaleString()}
                            </div>
                            <div
                              className={`capitalize text-[11px] font-semibold ${
                                vp.status === 'approved'
                                  ? 'text-emerald-600'
                                  : vp.status === 'rejected'
                                    ? 'text-rose-600'
                                    : 'text-amber-600'
                              }`}
                            >
                              {vp.status}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ORDERS TAB */}
      {dashboardTab === 'orders' && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Order History</h2>
            <button
              type="button"
              onClick={() => setDashboardTab('overview')}
              className="text-xs font-semibold text-[var(--brand-text)] inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Wallet Hub
            </button>
          </div>
          {orders.length === 0 ? (
            <p className="text-sm text-slate-500">You have not placed any orders yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-4">Order ID</th>
                    <th className="py-2.5 pr-4">Items</th>
                    <th className="py-2.5 pr-4">Payment</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((ord) => (
                    <tr key={ord.id} className="border-b border-slate-100">
                      <td className="py-3 pr-4 font-mono font-semibold text-slate-900">
                        #{ord.id.slice(0, 8).toUpperCase()}
                      </td>
                      <td className="py-3 pr-4 text-slate-700">
                        {ord.items.map((i) => `${i.title} (x${i.quantity})`).join(', ')}
                      </td>
                      <td className="py-3 pr-4 uppercase text-slate-500">{ord.paymentMethod}</td>
                      <td className="py-3 pr-4 capitalize text-[var(--brand-text)] font-semibold">{ord.status}</td>
                      <td className="py-3 text-right font-mono tabular-nums text-slate-900 font-bold">
                        {sym}
                        {ord.totalAmount.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TRANSACTIONS TAB */}
      {dashboardTab === 'transactions' && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Wallet Transaction History</h2>
            <button
              type="button"
              onClick={() => setDashboardTab('overview')}
              className="text-xs font-semibold text-[var(--brand-text)] inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Wallet Hub
            </button>
          </div>
          {transactions.length === 0 ? (
            <p className="text-sm text-slate-500">No transactions yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-4">Description</th>
                    <th className="py-2.5 pr-4">Type</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="border-b border-slate-100">
                      <td className="py-3 pr-4 text-slate-900 font-medium">{tx.description}</td>
                      <td className="py-3 pr-4 capitalize text-slate-500">{tx.type}</td>
                      <td className="py-3 pr-4 capitalize text-slate-600">{tx.status}</td>
                      <td className="py-3 text-right font-mono tabular-nums text-slate-900 font-bold">
                        {sym}
                        {tx.amount.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* WITHDRAW TAB */}
      {dashboardTab === 'withdraw' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleWithdrawalSubmit}
            className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm"
          >
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900">Request Withdrawal</h2>
              <p className="text-xs text-slate-500">
                Available: <span className="font-mono font-bold text-slate-900">{sym}{profile.walletBalance.toLocaleString()}</span> · Minimum:{' '}
                <span className="font-mono font-bold text-slate-900">{sym}{settings.minWithdrawalAmount}</span>
              </p>
            </div>

            <div>
              <label className="block text-xs text-slate-600 mb-1">Payout Method</label>
              <select
                value={withdrawMethod}
                onChange={(e) => {
                  setWithdrawMethod(e.target.value as 'bKash' | 'Binance');
                  setWithdrawAccount('');
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[var(--brand-primary)]"
              >
                <option value="bKash">bKash</option>
                <option value="Binance">Binance</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-600 mb-1">
                {withdrawMethod === 'Binance' ? 'Binance Pay ID / UID / Email' : 'bKash Wallet Number'}
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={withdrawAccount}
                onChange={(e) => setWithdrawAccount(e.target.value)}
                placeholder={withdrawMethod === 'Binance' ? 'Binance Pay ID, UID or Email' : '017XXXXXXXX'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 mb-1">Amount ({sym})</label>
              <input
                type="number"
                required
                min={settings.minWithdrawalAmount}
                max={profile.walletBalance}
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                placeholder={String(settings.minWithdrawalAmount)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)]"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 px-4 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-sm font-semibold cursor-pointer"
            >
              {busy ? 'Validating...' : 'Submit Withdrawal Request'}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
            <h3 className="text-base font-bold text-slate-900">Withdrawal History</h3>
            {withdrawals.length === 0 ? (
              <p className="text-sm text-slate-500">No withdrawal requests submitted yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-4">Method</th>
                      <th className="py-2 pr-4">Account</th>
                      <th className="py-2 pr-4">Status &amp; Payout Ref</th>
                      <th className="py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {withdrawals.map((w) => (
                      <tr key={w.id} className="border-b border-slate-100">
                        <td className="py-3 pr-4 font-semibold text-slate-900">{w.method}</td>
                        <td className="py-3 pr-4 font-mono text-slate-600">{w.accountNumber}</td>
                        <td className="py-3 pr-4">
                          <div
                            className={`capitalize font-semibold ${
                              w.status === 'approved'
                                ? 'text-emerald-600'
                                : w.status === 'rejected'
                                  ? 'text-rose-600'
                                  : 'text-amber-600'
                            }`}
                          >
                            {w.status}
                          </div>
                          {w.adminNote && (
                            <div className="text-[11px] font-mono text-slate-500 mt-0.5">{w.adminNote}</div>
                          )}
                        </td>
                        <td className="py-3 text-right font-mono tabular-nums font-bold text-slate-900">
                          {sym}
                          {w.amount.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* NOTIFICATIONS TAB */}
      {dashboardTab === 'notifications' && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Notifications</h2>
          {notifications.length === 0 ? (
            <p className="text-sm text-slate-500">No notifications right now.</p>
          ) : (
            <div className="space-y-3">
              {notifications.map((n) => {
                const isRead = (n.readBy || []).includes(firebaseUser.uid);
                return (
                  <div
                    key={n.id}
                    className={`p-4 rounded-xl border flex items-start justify-between gap-4 ${
                      isRead
                        ? 'bg-slate-50 border-slate-200/70'
                        : 'bg-[var(--brand-soft)] border-[var(--brand-border)]'
                    }`}
                  >
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-slate-900">{n.title}</h3>
                      <p className="text-xs text-slate-600">{n.message}</p>
                    </div>
                    {!isRead && (
                      <button
                        type="button"
                        onClick={() => void markNotificationRead(n.id)}
                        className="px-3 py-1.5 rounded-lg bg-[var(--brand-deep)] text-xs font-semibold text-white hover:bg-[var(--brand-dark)] shrink-0 cursor-pointer"
                      >
                        Mark Read
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* PROFILE TAB */}
      {dashboardTab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-xl bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm"
        >
          <h2 className="text-lg font-bold text-slate-900">Profile Settings</h2>
          <div>
            <label className="block text-xs text-slate-600 mb-1">Display Name</label>
            <input
              type="text"
              maxLength={80}
              value={nameInput || profile.displayName}
              onChange={(e) => setNameInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-600 mb-1">Phone Number</label>
            <input
              type="tel"
              maxLength={24}
              value={phoneInput || profile.phone || ''}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="017XXXXXXXX"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-600 mb-1">Default Shipping Address</label>
            <input
              type="text"
              maxLength={240}
              value={addressInput || profile.address || ''}
              onChange={(e) => setAddressInput(e.target.value)}
              placeholder="House, Road, Area, Dhaka"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="px-5 py-2.5 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-sm font-semibold cursor-pointer"
          >
            {busy ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      )}
    </div>
  );
}
