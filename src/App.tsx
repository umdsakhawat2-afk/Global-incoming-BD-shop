import { X } from 'lucide-react';
import { AdminPanelView } from './components/AdminPanelView';
import { AuthModal } from './components/AuthModal';
import { BottomNavBar, PlatformInfoModals } from './components/BottomNavAndSupport';
import { CartDrawer } from './components/CartDrawer';
import { DigitalServicesView } from './components/DigitalServicesView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GuidesView } from './components/GuidesView';
import { Header } from './components/Header';
import { MicroJobsView } from './components/MicroJobsView';
import { OfflineIndicator } from './components/PWAInstallButton';
import { ProductDetailModal } from './components/ProductDetailModal';
import { SplashScreen } from './components/SplashScreen';
import { StorefrontView } from './components/StorefrontView';
import { UserDashboardView } from './components/UserDashboardView';
import { PlatformProvider, usePlatform } from './context/PlatformContext';

function ToastStack() {
  const { toasts, dismissToast } = usePlatform();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-32 sm:bottom-24 right-4 z-50 space-y-2 max-w-sm w-full px-4 sm:px-0">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`px-4 py-3 rounded-xl border text-xs font-medium flex items-center justify-between gap-3 shadow-lg ${
            t.tone === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : t.tone === 'success'
                ? 'bg-white border-emerald-300 text-slate-900'
                : 'bg-slate-900 border-slate-800 text-white'
          }`}
        >
          <span>{t.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss notification"
            className={
              t.tone === 'info'
                ? 'text-slate-300 hover:text-white shrink-0'
                : 'text-slate-400 hover:text-slate-700 shrink-0'
            }
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

function Footer() {
  const { setActiveSection, settings } = usePlatform();

  return (
    <footer className="border-t border-slate-200/80 bg-white mt-auto pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div className="space-y-1">
          <div className="text-sm font-bold text-slate-900">{settings.siteName}</div>
          <div className="text-xs text-slate-500">{settings.tagline}</div>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-600">
          <button type="button" onClick={() => setActiveSection('home')} className="hover:text-[var(--brand-text)] cursor-pointer">
            Home
          </button>
          <button type="button" onClick={() => setActiveSection('guides')} className="hover:text-[var(--brand-text)] cursor-pointer">
            Guides
          </button>
          <button type="button" onClick={() => setActiveSection('shop')} className="hover:text-[var(--brand-text)] cursor-pointer">
            Shop
          </button>
          <button type="button" onClick={() => setActiveSection('services')} className="hover:text-[var(--brand-text)] cursor-pointer">
            Digital Services
          </button>
          <button type="button" onClick={() => setActiveSection('jobs')} className="hover:text-[var(--brand-text)] cursor-pointer">
            Micro Jobs
          </button>
          <button type="button" onClick={() => setActiveSection('dashboard')} className="hover:text-[var(--brand-text)] cursor-pointer">
            Wallet
          </button>
        </div>

        <div className="text-xs text-slate-400">
          © {new Date().getFullYear()} {settings.siteName}
        </div>
      </div>
    </footer>
  );
}

function AppShell() {
  const { activeSection, settings, isAdmin } = usePlatform();

  if (settings.maintenanceMode && !isAdmin) {
    return (
      <div className="min-h-screen bg-[#F5F6FA] text-slate-900 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">{settings.siteName}</h1>
          <p className="text-sm text-slate-600">
            Scheduled platform maintenance is currently underway. Please check back shortly.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F6FA] text-slate-900">
      <SplashScreen />
      <Header />

      <main className="flex-1">
        {activeSection === 'home' && <StorefrontView mode="home" />}
        {activeSection === 'guides' && <GuidesView />}
        {activeSection === 'shop' && <StorefrontView mode="shop" />}
        {activeSection === 'services' && <DigitalServicesView />}
        {activeSection === 'jobs' && <MicroJobsView />}
        {activeSection === 'leaderboard' && <MicroJobsView initialTab="leaderboard" />}
        {activeSection === 'dashboard' && <UserDashboardView />}
        {activeSection === 'admin' && <AdminPanelView />}
      </main>

      <Footer />
      <BottomNavBar />
      <PlatformInfoModals />
      <AuthModal />
      <CartDrawer />
      <ProductDetailModal />
      <OfflineIndicator />
      <ToastStack />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PlatformProvider>
        <AppShell />
      </PlatformProvider>
    </ErrorBoundary>
  );
}
