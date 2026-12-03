import {
  BookOpen,
  CheckCircle2,
  Headphones,
  Home,
  Mail,
  Phone,
  ShieldCheck,
  TrendingUp,
  Trophy,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';

export function BottomNavBar() {
  const {
    activeSection,
    setActiveSection,
    dashboardTab,
    openDashboardTab,
    setSupportModalOpen,
  } = usePlatform();

  const isWalletActive = activeSection === 'dashboard' && dashboardTab !== 'referrals';
  const isNetworkActive = activeSection === 'dashboard' && dashboardTab === 'referrals';

  return (
    <>
      {/* Floating Purple Live Support Button */}
      <button
        type="button"
        onClick={() => setSupportModalOpen(true)}
        className="fixed bottom-20 right-4 z-40 inline-flex items-center gap-2 pl-2.5 pr-4 py-2 rounded-full bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white text-xs font-semibold shadow-[0_8px_24px_rgba(124,58,237,0.4)] transition-transform active:scale-95 cursor-pointer"
      >
        <span className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center">
          <Headphones className="w-3.5 h-3.5" />
        </span>
        <span className="whitespace-nowrap">Live Support</span>
      </button>

      {/* Fixed Theme-Synced Bottom Navigation Bar */}
      <nav
        aria-label="Primary bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-40 bg-gradient-to-r from-[var(--brand-primary)] via-[var(--brand-deep)] to-[var(--brand-dark)] text-white shadow-[0_-4px_20px_rgba(6,95,70,0.28)] border-t border-white/20"
      >
        <div className="max-w-xl mx-auto h-16 px-2 grid grid-cols-5 items-center relative">
          <button
            type="button"
            onClick={() => {
              setActiveSection('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-lg transition-opacity cursor-pointer ${
              activeSection === 'home' ? 'opacity-100 font-bold' : 'opacity-80 hover:opacity-100'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[11px] leading-tight whitespace-nowrap">Home</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveSection('guides');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-lg transition-opacity cursor-pointer ${
              activeSection === 'guides' ? 'opacity-100 font-bold' : 'opacity-80 hover:opacity-100'
            }`}
          >
            <BookOpen className="w-5 h-5" />
            <span className="text-[11px] leading-tight whitespace-nowrap">Guides</span>
          </button>

          {/* Elevated Center Circular Shop Emblem */}
          <div className="flex flex-col items-center justify-end h-full pb-1.5 relative">
            <button
              type="button"
              onClick={() => {
                setActiveSection('shop');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-label="Open Shop Products"
              className={`-mt-6 w-14 h-14 rounded-full bg-gradient-to-br from-[var(--brand-light)] via-[var(--brand-primary)] to-[var(--brand-dark)] p-[3px] ring-4 ring-white shadow-[0_6px_18px_rgba(0,0,0,0.24)] flex items-center justify-center transition-transform active:scale-95 cursor-pointer ${
                activeSection === 'shop' ? 'scale-105' : ''
              }`}
            >
              <div className="w-full h-full rounded-full bg-gradient-to-br from-[var(--brand-light)] to-[var(--brand-deep)] border border-amber-300/80 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-white" strokeWidth={2.6} />
              </div>
            </button>
            <span
              className={`text-[11px] leading-tight whitespace-nowrap mt-0.5 ${
                activeSection === 'shop' ? 'font-bold text-white' : 'text-white/90'
              }`}
            >
              Products
            </span>
          </div>

          <button
            type="button"
            onClick={() => openDashboardTab('overview')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-lg transition-opacity cursor-pointer ${
              isWalletActive ? 'opacity-100 font-bold' : 'opacity-80 hover:opacity-100'
            }`}
          >
            <Wallet className="w-5 h-5" />
            <span className="text-[11px] leading-tight whitespace-nowrap">Wallet</span>
          </button>

          <button
            type="button"
            onClick={() => openDashboardTab('referrals')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-lg transition-opacity cursor-pointer ${
              isNetworkActive ? 'opacity-100 font-bold' : 'opacity-80 hover:opacity-100'
            }`}
          >
            <Users className="w-5 h-5" />
            <span className="text-[11px] leading-tight whitespace-nowrap">Network</span>
          </button>
        </div>
      </nav>
    </>
  );
}

export function PlatformInfoModals() {
  const {
    supportModalOpen,
    setSupportModalOpen,
    paymentProofOpen,
    setPaymentProofOpen,
    policyModalOpen,
    setPolicyModalOpen,
    settings,
    firebaseUser,
    withdrawals,
    verificationPayments,
    leaderboard,
    setAuthModalOpen,
    setActiveSection,
    openDashboardTab,
  } = usePlatform();

  const sym = settings.currencySymbol || '৳';

  return (
    <>
      {/* Live Support Modal */}
      {supportModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 space-y-5 relative shadow-xl">
            <button
              type="button"
              onClick={() => setSupportModalOpen(false)}
              aria-label="Close live support"
              className="absolute top-4 right-4 p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-violet-100 text-violet-600 flex items-center justify-center shrink-0">
                <Headphones className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Live Support &amp; Help Desk</h2>
                <p className="text-xs text-slate-500">{settings.siteName}</p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              {settings.supportEmail && (
                <a
                  href={`mailto:${settings.supportEmail}`}
                  className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 hover:border-violet-300 text-slate-700"
                >
                  <Mail className="w-4 h-4 text-violet-600 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900">Support Email</div>
                    <div className="truncate text-slate-600">{settings.supportEmail}</div>
                  </div>
                </a>
              )}
              {settings.supportPhone && (
                <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-700">
                  <Phone className="w-4 h-4 text-[var(--brand-primary)] shrink-0" />
                  <div>
                    <div className="font-semibold text-slate-900">Official Phone / WhatsApp</div>
                    <div className="font-mono text-slate-600">{settings.supportPhone}</div>
                  </div>
                </div>
              )}
              {(settings.payoutBkashNumber || settings.payoutBinanceId) && (
                <div className="p-3.5 rounded-xl bg-[var(--brand-soft)] border border-[var(--brand-border)] space-y-1 text-slate-700">
                  <div className="font-semibold text-slate-900">Official Payment Channels</div>
                  {settings.payoutBkashNumber && (
                    <div>
                      bKash: <span className="font-mono font-semibold">{settings.payoutBkashNumber}</span>
                    </div>
                  )}
                  {settings.payoutBinanceId && (
                    <div>
                      Binance Pay: <span className="font-mono font-semibold">{settings.payoutBinanceId}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSupportModalOpen(false);
                  setActiveSection('guides');
                }}
                className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
              >
                Read Guides
              </button>
              <button
                type="button"
                onClick={() => {
                  setSupportModalOpen(false);
                  if (firebaseUser) {
                    openDashboardTab('notifications');
                  } else {
                    setAuthModalOpen(true);
                  }
                }}
                className="py-2.5 px-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold cursor-pointer"
              >
                {firebaseUser ? 'View Alerts' : 'Sign In'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Proof & Verified Payouts Modal */}
      {paymentProofOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-6 space-y-5 relative shadow-xl max-h-[85vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setPaymentProofOpen(false)}
              aria-label="Close payment proof"
              className="absolute top-4 right-4 p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Verified Payout &amp; Work Proof</h2>
                <p className="text-xs text-slate-500">
                  Real earnings from completed work &amp; verified bKash / Binance payouts
                </p>
              </div>
            </div>

            {firebaseUser ? (
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                  Your Payout Proofs ({withdrawals.length})
                </h3>
                {withdrawals.length === 0 ? (
                  <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-200/70">
                    You haven&apos;t requested a withdrawal yet. Complete tasks and withdraw via bKash or Binance.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {withdrawals.slice(0, 5).map((w) => (
                      <div
                        key={w.id}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900">
                            {w.method} · {w.accountNumber}
                          </div>
                          {w.adminNote && (
                            <div className="text-[11px] font-mono text-slate-600 truncate">
                              {w.adminNote}
                            </div>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono font-bold text-slate-900">
                            {sym}
                            {w.amount.toLocaleString()}
                          </div>
                          <div
                            className={`text-[11px] font-semibold capitalize ${
                              w.status === 'approved'
                                ? 'text-emerald-600'
                                : w.status === 'rejected'
                                  ? 'text-rose-600'
                                  : 'text-amber-600'
                            }`}
                          >
                            {w.status}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {verificationPayments.length > 0 && (
                  <div className="pt-2 space-y-2">
                    <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                      Your Verification Payments ({verificationPayments.length})
                    </h3>
                    {verificationPayments.slice(0, 3).map((vp) => (
                      <div
                        key={vp.id}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between text-xs"
                      >
                        <span className="font-medium text-slate-800 capitalize">
                          {vp.paymentMethod} {vp.paymentTrxId ? `(${vp.paymentTrxId})` : ''}
                        </span>
                        <span className="font-mono font-bold text-slate-900">
                          {sym}
                          {vp.amount.toLocaleString()} · <span className="capitalize">{vp.status}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-[var(--brand-soft)] border border-[var(--brand-border)] flex items-center justify-between gap-3">
                <p className="text-xs text-slate-700">Sign in to inspect your personal payout receipts.</p>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentProofOpen(false);
                    setAuthModalOpen(true);
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                >
                  Sign In
                </button>
              </div>
            )}

            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-[var(--brand-primary)]" />
                  Top Verified Task Earners
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentProofOpen(false);
                    setActiveSection('leaderboard');
                  }}
                  className="text-xs font-semibold text-[var(--brand-text)] hover:underline cursor-pointer"
                >
                  Full Board →
                </button>
              </div>
              {leaderboard.slice(0, 5).map((entry, idx) => (
                <div
                  key={entry.uid}
                  className="flex items-center justify-between py-2 px-3 rounded-xl bg-slate-50 text-xs"
                >
                  <span className="font-medium text-slate-900">
                    #{idx + 1} {entry.displayName}
                  </span>
                  <span className="font-mono font-semibold text-emerald-700">
                    {entry.tasksCompleted} tasks · {sym}
                    {entry.totalEarned.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Shopping, Service & Work Policy Modal */}
      {policyModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-6 space-y-4 relative shadow-xl">
            <button
              type="button"
              onClick={() => setPolicyModalOpen(false)}
              aria-label="Close policy dialog"
              className="absolute top-4 right-4 p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Platform Policy &amp; Terms</h2>
                <p className="text-xs text-slate-500">Transparency, Compliance &amp; Real Work Standards</p>
              </div>
            </div>

            <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <strong className="text-slate-900 block mb-1">1. Work-Only Earnings Policy</strong>
                All wallet rewards are strictly earned by completing verified micro tasks, typing assignments, quizzes, mathematics tasks, or approved referrals—never free handouts or games of chance.
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <strong className="text-slate-900 block mb-1">2. Authorized Digital Services Only</strong>
                We deliver brand growth, content optimization, graphic design, and video editing using public URLs. Personal account, password, or credential trading is strictly prohibited.
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <strong className="text-slate-900 block mb-1">3. Verified bKash &amp; Binance Payouts</strong>
                Withdrawals (minimum {sym}
                {settings.minWithdrawalAmount}) are reviewed by administrators with Transaction ID proof.
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPolicyModalOpen(false)}
              className="w-full py-2.5 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-semibold cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}
