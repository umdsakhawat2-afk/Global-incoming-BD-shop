import React, { useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  BarChart3,
  Bell,
  Briefcase,
  Database,
  FileArchive,
  FolderTree,
  HelpCircle,
  Image,
  Package,
  Settings,
  ShieldAlert,
  ShoppingCart,
  Sliders,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import {
  AdminCategoriesPanel,
  AdminOrdersPanel,
  AdminProductsPanel,
} from './admin/AdminCatalogOrders';
import { AdminHomeAndGuidesPanel } from './admin/AdminHomeEditor';
import {
  AdminJobsAndQuizPanel,
  AdminUsersAndWalletPanel,
} from './admin/AdminJobsWallet';
import {
  AdminBannersPanel,
  AdminNotificationsPanel,
  AdminReferralsPanel,
  AdminSettingsAndDatabasePanel,
} from './admin/AdminSystemTools';

type AdminTab =
  | 'analytics'
  | 'home_editor'
  | 'users'
  | 'products'
  | 'categories'
  | 'orders'
  | 'jobs'
  | 'quiz'
  | 'wallet'
  | 'withdrawals'
  | 'referrals'
  | 'banners'
  | 'notifications'
  | 'settings'
  | 'database'
  | 'source';

export function AdminPanelView() {
  const {
    isAdmin,
    allUsers,
    allOrders,
    allWithdrawals,
    allSubmissions,
    products,
    jobs,
    settings,
    setAuthModalOpen,
  } = usePlatform();

  const [activeTab, setActiveTab] = useState<AdminTab>('analytics');
  const sym = settings.currencySymbol || '৳';

  const metrics = useMemo(() => {
    const revenue = allOrders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.totalAmount, 0);
    const pendingOrders = allOrders.filter((o) => o.status === 'pending').length;
    const pendingWithdrawals = allWithdrawals.filter((w) => w.status === 'pending').length;
    const pendingSubs = allSubmissions.filter((s) => s.status === 'pending').length;
    return { revenue, pendingOrders, pendingWithdrawals, pendingSubs };
  }, [allOrders, allWithdrawals, allSubmissions]);

  if (!isAdmin) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16 pb-28">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4 shadow-sm">
          <ShieldAlert className="w-10 h-10 text-[var(--brand-primary)] mx-auto" />
          <h1 className="text-xl font-bold text-slate-900">Administrator Verification Required</h1>
          <p className="text-sm text-slate-500">
            This console is strictly protected by Firebase Authentication and Firestore role verification.
          </p>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-sm font-semibold cursor-pointer shadow-sm"
          >
            Sign In as Administrator
          </button>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'home_editor', label: 'Home & Options', icon: <Sliders className="w-4 h-4" /> },
    { id: 'users', label: 'Users', icon: <Users className="w-4 h-4" /> },
    { id: 'products', label: 'Products', icon: <Package className="w-4 h-4" /> },
    { id: 'categories', label: 'Categories', icon: <FolderTree className="w-4 h-4" /> },
    { id: 'orders', label: 'Orders', icon: <ShoppingCart className="w-4 h-4" /> },
    { id: 'jobs', label: 'Job Management', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'quiz', label: 'Quiz & Codes', icon: <HelpCircle className="w-4 h-4" /> },
    { id: 'wallet', label: 'Wallet Manager', icon: <Wallet className="w-4 h-4" /> },
    { id: 'withdrawals', label: 'Withdrawals', icon: <ArrowDownToLine className="w-4 h-4" /> },
    { id: 'referrals', label: 'Referrals & Fees', icon: <UserCheck className="w-4 h-4" /> },
    { id: 'banners', label: 'Banner Ads', icon: <Image className="w-4 h-4" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
    { id: 'settings', label: 'Site Settings', icon: <Settings className="w-4 h-4" /> },
    { id: 'database', label: 'Database Status', icon: <Database className="w-4 h-4" /> },
    { id: 'source', label: 'Source & Play Store', icon: <FileArchive className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 pb-28">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 bg-white border border-slate-200/80 rounded-2xl p-3 space-y-1 shadow-sm">
          <div className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            Admin Console
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === item.id
                    ? 'bg-[var(--brand-deep)] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-[var(--brand-soft)] hover:text-[var(--brand-text)]'
                }`}
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </div>
        </aside>

        <main className="lg:col-span-9 space-y-6">
          {activeTab === 'analytics' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Gross Revenue', value: `${sym}${metrics.revenue.toLocaleString()}`, accent: 'text-slate-900' },
                  { label: 'Total Members', value: String(allUsers.length), accent: 'text-slate-900' },
                  { label: 'Pending Orders', value: String(metrics.pendingOrders), accent: 'text-[var(--brand-primary)]' },
                  { label: 'Pending Payouts', value: String(metrics.pendingWithdrawals), accent: 'text-purple-600' },
                ].map((kpi) => (
                  <div key={kpi.label} className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-1 shadow-sm">
                    <div className="text-xs font-medium text-slate-500">{kpi.label}</div>
                    <div className={`text-2xl font-bold font-mono tabular-nums ${kpi.accent}`}>{kpi.value}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm">
                  <div className="text-xs font-medium text-slate-500">Active Listings</div>
                  <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">{products.length}</div>
                </div>
                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm">
                  <div className="text-xs font-medium text-slate-500">Micro Jobs &amp; Quizzes</div>
                  <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">{jobs.length}</div>
                </div>
                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm">
                  <div className="text-xs font-medium text-slate-500">Pending Work Reviews</div>
                  <div className="text-xl font-bold font-mono tabular-nums text-purple-600 mt-1">{metrics.pendingSubs}</div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'home_editor' && <AdminHomeAndGuidesPanel />}
          {activeTab === 'products' && <AdminProductsPanel />}
          {activeTab === 'categories' && <AdminCategoriesPanel />}
          {activeTab === 'orders' && <AdminOrdersPanel />}
          {activeTab === 'jobs' && <AdminJobsAndQuizPanel mode="jobs" />}
          {activeTab === 'quiz' && <AdminJobsAndQuizPanel mode="quiz" />}
          {activeTab === 'users' && <AdminUsersAndWalletPanel mode="users" />}
          {activeTab === 'wallet' && <AdminUsersAndWalletPanel mode="wallet" />}
          {activeTab === 'withdrawals' && <AdminUsersAndWalletPanel mode="withdrawals" />}
          {activeTab === 'referrals' && <AdminReferralsPanel />}
          {activeTab === 'banners' && <AdminBannersPanel />}
          {activeTab === 'notifications' && <AdminNotificationsPanel />}
          {activeTab === 'settings' && <AdminSettingsAndDatabasePanel mode="settings" />}
          {activeTab === 'database' && <AdminSettingsAndDatabasePanel mode="database" />}
          {activeTab === 'source' && <AdminSettingsAndDatabasePanel mode="source" />}
        </main>
      </div>
    </div>
  );
}
