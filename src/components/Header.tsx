import { useState } from 'react';
import {
  Bell,
  BookOpen,
  Briefcase,
  Home,
  LayoutGrid,
  LogOut,
  Menu,
  Shield,
  ShoppingBag,
  Trophy,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import type { AppSection } from '../types/domain';
import { PWAInstallButton } from './PWAInstallButton';
import { BrandEmblem } from './SplashScreen';

export function Header() {
  const {
    activeSection,
    setActiveSection,
    openDashboardTab,
    firebaseUser,
    profile,
    isAdmin,
    cartCount,
    unreadNotificationCount,
    setCartDrawerOpen,
    setAuthModalOpen,
    logout,
    settings,
  } = usePlatform();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);

  const sym = settings.currencySymbol || '৳';

  const handleNav = (id: AppSection) => {
    setActiveSection(id);
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBellClick = () => {
    if (!firebaseUser) {
      setAuthModalOpen(true);
      return;
    }
    openDashboardTab('notifications');
  };

  const drawerItems: Array<{ id: AppSection; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: 'Home Hub', icon: <Home className="w-4 h-4" /> },
    { id: 'guides', label: 'Platform Guides', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'shop', label: 'Online Shop', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'services', label: 'Digital Services', icon: <LayoutGrid className="w-4 h-4" /> },
    { id: 'jobs', label: 'Micro Jobs & Earn', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'leaderboard', label: 'Leaderboard', icon: <Trophy className="w-4 h-4" /> },
    { id: 'dashboard', label: 'Wallet & Dashboard', icon: <Wallet className="w-4 h-4" /> },
    ...(isAdmin ? [{ id: 'admin' as AppSection, label: 'Admin Console', icon: <Shield className="w-4 h-4" /> }] : []),
  ];

  return (
    <>
      <div className="sticky top-0 z-40">
        {settings.announcementEnabled && settings.announcementText && !announcementDismissed && (
          <div className="bg-slate-900 text-white px-4 h-8 flex items-center justify-between text-[11px] font-medium">
            <div className="w-6 shrink-0" />
            <p className="truncate text-center">{settings.announcementText}</p>
            <button
              type="button"
              onClick={() => setAnnouncementDismissed(true)}
              aria-label="Dismiss announcement"
              className="p-1 text-white/75 hover:text-white shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <header className="bg-gradient-to-r from-[var(--brand-primary)] via-[var(--brand-deep)] to-[var(--brand-dark)] text-white shadow-md">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
            {/* Left: Menu Button */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open navigation menu"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                <Menu className="w-5 h-5 text-white" />
              </button>

              <button
                type="button"
                onClick={() => handleNav('home')}
                className="text-left text-sm sm:text-lg font-extrabold tracking-tight text-white truncate cursor-pointer"
              >
                {settings.siteName}
              </button>
            </div>

            {/* Desktop quick links */}
            <nav className="hidden lg:flex items-center gap-5 text-xs font-semibold text-white/90">
              {[
                { id: 'home' as AppSection, label: 'Home' },
                { id: 'shop' as AppSection, label: 'Shop' },
                { id: 'services' as AppSection, label: 'Services' },
                { id: 'jobs' as AppSection, label: 'Micro Jobs' },
                { id: 'guides' as AppSection, label: 'Guides' },
                ...(isAdmin ? [{ id: 'admin' as AppSection, label: 'Admin' }] : []),
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`py-1 border-b-2 whitespace-nowrap cursor-pointer transition-colors ${
                    activeSection === item.id
                      ? 'border-white text-white'
                      : 'border-transparent text-white/80 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            {/* Right: Cart, Account/Install & Notification Bell */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden xl:block">
                <PWAInstallButton compact />
              </div>

              <button
                type="button"
                onClick={() => setCartDrawerOpen(true)}
                aria-label="Open shopping cart"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span className="font-mono tabular-nums">({cartCount})</span>
              </button>

              {firebaseUser ? (
                <button
                  type="button"
                  onClick={() => openDashboardTab('overview')}
                  className="hidden md:inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white text-[var(--brand-text)] hover:bg-[var(--brand-soft)] text-xs font-bold whitespace-nowrap shadow-sm cursor-pointer"
                >
                  <span className="max-w-[96px] truncate">
                    {profile?.displayName || firebaseUser.displayName || 'Wallet'}
                  </span>
                  <span className="font-mono tabular-nums">
                    {sym}
                    {(profile?.walletBalance ?? 0).toLocaleString()}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="hidden sm:inline-flex items-center px-3.5 py-2 rounded-xl bg-white text-[var(--brand-text)] hover:bg-[var(--brand-soft)] text-xs font-bold whitespace-nowrap shadow-sm cursor-pointer"
                >
                  Sign In
                </button>
              )}

              <button
                type="button"
                onClick={handleBellClick}
                aria-label="Notifications"
                className="relative min-h-[44px] min-w-[44px] rounded-full bg-white/15 hover:bg-white/25 border border-white/30 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                <Bell className="w-5 h-5 text-white" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-white text-[var(--brand-text)] border border-[var(--brand-border)] text-[10px] font-extrabold font-mono flex items-center justify-center">
                    {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>
      </div>

      {/* Slide-out Navigation Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 w-80 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col">
            <div className="bg-gradient-to-br from-[var(--brand-primary)] to-[var(--brand-dark)] text-white p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <BrandEmblem size="sm" />
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold truncate">{settings.siteName}</div>
                    <div className="text-[11px] text-white/85 truncate">{settings.tagline}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 rounded-lg bg-white/15 hover:bg-white/25 text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {firebaseUser && profile ? (
                <div className="p-3 rounded-xl bg-white/15 border border-white/20 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-bold truncate">{profile.displayName}</div>
                    <div className="text-white/85 truncate text-[11px]">{profile.email}</div>
                  </div>
                  <div className="text-right shrink-0 font-mono font-bold">
                    {sym}
                    {(profile.walletBalance ?? 0).toLocaleString()}
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    setAuthModalOpen(true);
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-white text-[var(--brand-text)] font-bold text-xs shadow-sm cursor-pointer"
                >
                  Sign In / Create Account
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {drawerItems.map((item) => {
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--brand-soft)] text-[var(--brand-text)] border border-[var(--brand-border)]'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className={active ? 'text-[var(--brand-primary)]' : 'text-slate-400'}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  openDashboardTab('referrals');
                }}
                className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Users className="w-4 h-4 text-slate-400" />
                <span>Network &amp; Referrals</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setCartDrawerOpen(true);
                }}
                className="w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <ShoppingBag className="w-4 h-4 text-slate-400" />
                  Shopping Cart
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[var(--brand-soft)] text-[var(--brand-text)] font-mono">
                  {cartCount}
                </span>
              </button>
            </div>

            <div className="p-4 border-t border-slate-100 space-y-2.5">
              <PWAInstallButton />
              {firebaseUser && (
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    void logout();
                  }}
                  className="w-full py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-slate-700 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
