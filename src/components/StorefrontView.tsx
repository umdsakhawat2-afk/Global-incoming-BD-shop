import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  Banknote,
  BookOpen,
  Briefcase,
  Calculator,
  Camera,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Cpu,
  ExternalLink,
  Gift,
  Globe,
  Headphones,
  HelpCircle,
  Keyboard,
  Layers,
  LayoutGrid,
  Megaphone,
  MessageCircle,
  Palette,
  Pencil,
  PlaySquare,
  Search,
  Send,
  Share2,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Users,
  Video,
  Wallet,
} from 'lucide-react';
import { usePlatform, type DashTab, type JobsTab } from '../context/PlatformContext';
import { ASSET_IMAGES } from '../lib/seedData';
import { DEFAULT_COMMUNITY_TILES, DEFAULT_MODULE_TILES } from '../lib/theme';
import type { AppSection, BannerAd, HomeTileConfig, Product } from '../types/domain';
import { SmartImage } from './SmartImage';

function sanitizeExternalUrl(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('#')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

const VALID_SECTIONS: readonly AppSection[] = [
  'home',
  'guides',
  'shop',
  'services',
  'jobs',
  'leaderboard',
  'dashboard',
  'admin',
];

const VALID_JOBS_TABS: readonly JobsTab[] = [
  'typing',
  'quiz',
  'math',
  'micro_task',
  'give_code',
  'daily_targets',
  'referrals',
  'leaderboard',
];

const VALID_DASH_TABS: readonly DashTab[] = [
  'overview',
  'orders',
  'transactions',
  'withdraw',
  'referrals',
  'notifications',
  'profile',
];

function renderCommunityIcon(iconKey: string) {
  switch (iconKey) {
    case 'facebook':
      return <Share2 className="w-5 h-5 text-blue-600" />;
    case 'telegram':
      return <Send className="w-5 h-5 text-sky-500" />;
    case 'telegram_dark':
      return <Send className="w-5 h-5 text-sky-700" />;
    case 'whatsapp':
      return <MessageCircle className="w-5 h-5 text-emerald-500" />;
    case 'whatsapp_dark':
      return <MessageCircle className="w-5 h-5 text-emerald-700" />;
    case 'youtube':
      return <PlaySquare className="w-5 h-5 text-rose-600" />;
    case 'banknote':
      return <Banknote className="w-5 h-5 text-emerald-600" />;
    case 'tiktok':
      return <Video className="w-5 h-5 text-slate-900" />;
    case 'instagram':
      return <Camera className="w-5 h-5 text-pink-600" />;
    case 'trophy':
      return <Trophy className="w-5 h-5 text-amber-600" />;
    case 'headphones':
      return <Headphones className="w-5 h-5 text-violet-600" />;
    case 'shield':
      return <ShieldCheck className="w-5 h-5 text-[var(--brand-text)]" />;
    default:
      return <Globe className="w-5 h-5 text-sky-600" />;
  }
}

function renderModuleVisual(iconKey: string): { icon: React.ReactNode; ring: string } {
  switch (iconKey) {
    case 'smartphone':
      return {
        icon: <Smartphone className="w-5 h-5 text-emerald-600" />,
        ring: 'border-emerald-200 bg-emerald-50/70',
      };
    case 'sparkles':
      return {
        icon: <Sparkles className="w-5 h-5 text-amber-600" />,
        ring: 'border-amber-200 bg-amber-50/70',
      };
    case 'shop':
      return {
        icon: <ShoppingBag className="w-5 h-5 text-[var(--brand-text)]" />,
        ring: 'border-[var(--brand-border)] bg-[var(--brand-soft)]',
      };
    case 'grid':
      return {
        icon: <LayoutGrid className="w-5 h-5 text-violet-600" />,
        ring: 'border-violet-200 bg-violet-50/70',
      };
    case 'briefcase':
      return {
        icon: <Briefcase className="w-5 h-5 text-sky-600" />,
        ring: 'border-sky-200 bg-sky-50/70',
      };
    case 'megaphone':
      return {
        icon: <Megaphone className="w-5 h-5 text-rose-600" />,
        ring: 'border-rose-200 bg-rose-50/70',
      };
    case 'quiz':
      return {
        icon: <HelpCircle className="w-5 h-5 text-amber-600" />,
        ring: 'border-amber-200 bg-amber-50/70',
      };
    case 'keyboard':
      return {
        icon: <Keyboard className="w-5 h-5 text-emerald-600" />,
        ring: 'border-emerald-200 bg-emerald-50/70',
      };
    case 'share':
      return {
        icon: <Share2 className="w-5 h-5 text-purple-600" />,
        ring: 'border-purple-200 bg-purple-50/70',
      };
    case 'globe':
      return {
        icon: <Globe className="w-5 h-5 text-blue-600" />,
        ring: 'border-blue-200 bg-blue-50/70',
      };
    case 'target':
      return {
        icon: <Target className="w-5 h-5 text-rose-600" />,
        ring: 'border-rose-200 bg-rose-50/70',
      };
    case 'target_alt':
      return {
        icon: <Target className="w-5 h-5 text-[var(--brand-text)]" />,
        ring: 'border-[var(--brand-border)] bg-[var(--brand-soft)]',
      };
    case 'users':
      return {
        icon: <Users className="w-5 h-5 text-sky-600" />,
        ring: 'border-sky-200 bg-sky-50/70',
      };
    case 'gift':
      return {
        icon: <Gift className="w-5 h-5 text-rose-500" />,
        ring: 'border-rose-200 bg-rose-50/70',
      };
    case 'award':
      return {
        icon: <Award className="w-5 h-5 text-yellow-600" />,
        ring: 'border-yellow-200 bg-yellow-50/70',
      };
    case 'math':
      return {
        icon: <Calculator className="w-5 h-5 text-indigo-600" />,
        ring: 'border-indigo-200 bg-indigo-50/70',
      };
    case 'cpu':
      return {
        icon: <Cpu className="w-5 h-5 text-cyan-600" />,
        ring: 'border-cyan-200 bg-cyan-50/70',
      };
    case 'trending':
      return {
        icon: <TrendingUp className="w-5 h-5 text-teal-600" />,
        ring: 'border-teal-200 bg-teal-50/70',
      };
    case 'wallet':
      return {
        icon: <Wallet className="w-5 h-5 text-emerald-700" />,
        ring: 'border-emerald-200 bg-emerald-50/70',
      };
    case 'book':
      return {
        icon: <BookOpen className="w-5 h-5 text-[var(--brand-text)]" />,
        ring: 'border-[var(--brand-border)] bg-[var(--brand-soft)]',
      };
    case 'palette':
      return {
        icon: <Palette className="w-5 h-5 text-pink-600" />,
        ring: 'border-pink-200 bg-pink-50/70',
      };
    case 'video':
      return {
        icon: <Video className="w-5 h-5 text-purple-600" />,
        ring: 'border-purple-200 bg-purple-50/70',
      };
    default:
      return {
        icon: <ClipboardCheck className="w-5 h-5 text-[var(--brand-text)]" />,
        ring: 'border-[var(--brand-border)] bg-[var(--brand-soft)]',
      };
  }
}

export function StorefrontView({ mode }: { mode: 'home' | 'shop' }) {
  const {
    products,
    categories,
    banners,
    settings,
    cartCount,
    loadingCatalog,
    addToCart,
    setSelectedProduct,
    setActiveSection,
    openDashboardTab,
    openJobsTab,
    openServiceGroup,
    setCartDrawerOpen,
    setSupportModalOpen,
    setPaymentProofOpen,
    setPolicyModalOpen,
    isAdmin,
    setAuthModalOpen,
    triggerSeedCatalog,
    notify,
  } = usePlatform();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const sym = settings.currencySymbol || '৳';

  const retailProducts = useMemo(
    () => products.filter((p) => (mode === 'shop' ? p.kind === 'product' : true)),
    [products, mode]
  );

  const availableCategories = useMemo(() => {
    const names = new Set<string>(['All']);
    categories
      .filter((c) => (mode === 'shop' ? c.type === 'product' : true))
      .forEach((c) => names.add(c.name));
    retailProducts.forEach((p) => names.add(p.category));
    return Array.from(names);
  }, [categories, retailProducts, mode]);

  const categoryCards = useMemo(() => {
    return availableCategories
      .filter((name) => name !== 'All')
      .map((name) => {
        const items = retailProducts.filter((p) => p.category === name);
        return {
          name,
          count: items.length,
          thumb: items[0]?.imageUrl || ASSET_IMAGES.smartwatch,
        };
      });
  }, [availableCategories, retailProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return retailProducts.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.serviceGroup || '').toLowerCase().includes(q)
      );
    });
  }, [retailProducts, selectedCategory, searchQuery]);

  const heroBanner = useMemo(
    () => banners.find((b) => b.position === 'hero' && b.enabled),
    [banners]
  );
  const midBanners = useMemo(
    () => banners.filter((b) => b.position === 'mid_catalog' && b.enabled),
    [banners]
  );
  const bottomBanners = useMemo(
    () => banners.filter((b) => b.position === 'bottom_showcase' && b.enabled),
    [banners]
  );

  const visibleCommunityTiles = useMemo(() => {
    const source =
      settings.communityTiles && settings.communityTiles.length > 0
        ? settings.communityTiles
        : DEFAULT_COMMUNITY_TILES;
    return source.filter((t) => t.visible !== false);
  }, [settings.communityTiles]);

  const visibleModuleTiles = useMemo(() => {
    const source =
      settings.moduleTiles && settings.moduleTiles.length > 0
        ? settings.moduleTiles
        : DEFAULT_MODULE_TILES;
    return source.filter((t) => t.visible !== false);
  }, [settings.moduleTiles]);

  const executeTileAction = (tile: HomeTileConfig) => {
    const target = tile.actionTarget.trim();
    if (tile.actionType === 'section') {
      const sec = VALID_SECTIONS.includes(target as AppSection) ? (target as AppSection) : 'shop';
      setActiveSection(sec);
      return;
    }
    if (tile.actionType === 'jobs_tab') {
      const jTab = VALID_JOBS_TABS.includes(target as JobsTab) ? (target as JobsTab) : 'micro_task';
      openJobsTab(jTab);
      return;
    }
    if (tile.actionType === 'dashboard_tab') {
      const dTab = VALID_DASH_TABS.includes(target as DashTab) ? (target as DashTab) : 'overview';
      openDashboardTab(dTab);
      return;
    }
    if (tile.actionType === 'service_group') {
      openServiceGroup(target || 'All');
      return;
    }
    if (tile.actionType === 'modal') {
      if (target === 'payment_proof') {
        setPaymentProofOpen(true);
      } else if (target === 'policy') {
        setPolicyModalOpen(true);
      } else {
        setSupportModalOpen(true);
      }
      return;
    }
    notify('Configure an external URL or internal destination inside Admin -> Home & Options.', 'info');
  };

  const handleInternalBannerAction = (banner: BannerAd) => {
    const link = banner.linkUrl.trim();
    if (link === '#services') {
      setActiveSection('services');
      return;
    }
    if (link === '#shop') {
      setActiveSection('shop');
      return;
    }
    if (link === '#jobs') {
      setActiveSection('jobs');
      return;
    }
    if (link === '#guides') {
      setActiveSection('guides');
      return;
    }
    if (link === '#dashboard') {
      setActiveSection('dashboard');
      return;
    }
    setActiveSection('shop');
  };

  const renderTileButton = (
    tile: HomeTileConfig,
    iconNode: React.ReactNode,
    containerClass: string,
    wrapperClass: string
  ) => {
    const safeExt =
      tile.actionType === 'external_url' ? sanitizeExternalUrl(tile.actionTarget) : null;
    if (safeExt && safeExt.startsWith('http')) {
      return (
        <a
          key={tile.id}
          href={safeExt}
          target="_blank"
          rel="noopener noreferrer"
          className={containerClass}
        >
          <span className={wrapperClass}>{iconNode}</span>
          <span className="text-[11px] font-semibold text-slate-700 text-center leading-tight line-clamp-2">
            {tile.label}
          </span>
        </a>
      );
    }

    return (
      <button
        key={tile.id}
        type="button"
        onClick={() => executeTileAction(tile)}
        className={containerClass}
      >
        <span className={wrapperClass}>{iconNode}</span>
        <span className="text-[11px] font-semibold text-slate-700 text-center leading-tight line-clamp-2">
          {tile.label}
        </span>
      </button>
    );
  };

  const renderProductCard = (item: Product) => (
    <motion.article
      key={item.id}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16 }}
      className="group bg-white border border-slate-200/80 rounded-2xl overflow-hidden flex flex-col shadow-sm hover:border-[var(--brand-primary)] hover:shadow-md transition-all"
    >
      <button
        type="button"
        onClick={() => setSelectedProduct(item)}
        className="block w-full bg-slate-50 text-left cursor-pointer"
      >
        <SmartImage
          src={item.imageUrl}
          alt={item.title}
          aspectClassName="aspect-[4/3]"
          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
        />
      </button>

      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <span className="truncate font-semibold text-[var(--brand-text)]">
              {item.serviceGroup || item.category}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">
              {item.kind === 'service' ? item.deliveryTime || 'Digital' : `${item.stock} in stock`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedProduct(item)}
            className="text-left block w-full cursor-pointer"
          >
            <h3 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-[var(--brand-text)] transition-colors line-clamp-2">
              {item.title}
            </h3>
          </button>
        </div>

        <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 gap-2">
          <div className="flex items-baseline gap-1.5 min-w-0">
            <span className="text-base font-extrabold font-mono tabular-nums text-[var(--brand-text)]">
              {sym}
              {item.price.toLocaleString()}
            </span>
            {item.compareAtPrice && item.compareAtPrice > item.price && (
              <span className="text-[11px] font-mono tabular-nums text-slate-400 line-through">
                {sym}
                {item.compareAtPrice.toLocaleString()}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => addToCart(item, 1)}
            className="px-3.5 py-2 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Add to Cart
          </button>
        </div>
      </div>
    </motion.article>
  );

  const productsBlock = (
    <section
      className={
        mode === 'home'
          ? 'bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4'
          : 'space-y-4'
      }
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center justify-between w-full sm:w-auto gap-3">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[var(--brand-text)]" />
            {mode === 'shop'
              ? 'Products & Catalog'
              : settings.featuredSectionTitle || 'Reselling & Featured Products'}
          </h2>
          {mode === 'home' && (
            <button
              type="button"
              onClick={() => setActiveSection('shop')}
              className="text-xs font-semibold text-[var(--brand-text)] hover:underline whitespace-nowrap cursor-pointer"
            >
              View All →
            </button>
          )}
        </div>

        {mode === 'home' && (
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Quick search..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
        )}
      </div>

      {/* Category Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {availableCategories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === cat
                ? 'bg-[var(--brand-deep)] text-white shadow-xs'
                : 'bg-slate-50 border border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loadingCatalog ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-72 rounded-2xl bg-slate-100 border border-slate-200 animate-pulse"
            />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-3">
          <p className="text-base font-bold text-slate-900">
            {products.length === 0
              ? 'Storefront Catalog Waiting for Initial Publish'
              : 'No matching items found'}
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {products.length === 0
              ? 'Sign in with your administrator Google account to publish the live Firestore catalog, digital services, and micro jobs.'
              : 'Try adjusting your search keywords or selecting another category.'}
          </p>
          {products.length === 0 && (
            <div>
              {isAdmin ? (
                <button
                  type="button"
                  onClick={() => void triggerSeedCatalog()}
                  className="px-5 py-2.5 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-semibold cursor-pointer"
                >
                  Publish Starter Catalog Now
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="px-5 py-2.5 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-semibold cursor-pointer"
                >
                  Sign In
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {(mode === 'home' ? filteredProducts.slice(0, 6) : filteredProducts).map(renderProductCard)}
        </div>
      )}
    </section>
  );

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-4 pb-28 space-y-5">
      {/* HOME HUB MODE (Smart Incoming BD Structure with Emerald-Teal Dynamic Theme) */}
      {mode === 'home' && (
        <>
          {/* Hero Promotional Banner Card */}
          <section className="rounded-2xl overflow-hidden bg-gradient-to-br from-[var(--brand-light)] via-[var(--brand-primary)] to-[var(--brand-dark)] text-white shadow-md grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 p-5 sm:p-8 flex flex-col justify-between space-y-5">
              <div className="space-y-2.5">
                <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-white/85">
                  {settings.tagline}
                </span>
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold leading-tight [text-wrap:balance]">
                  {heroBanner?.title ||
                    settings.heroTitle ||
                    'Shop Quality Products, Digital Services & Verified Work'}
                </h1>
                <p className="text-xs sm:text-sm text-white/90 max-w-xl leading-relaxed">
                  {heroBanner?.subtitle ||
                    settings.heroSubtitle ||
                    'Explore real-time storefront inventory, order authorized creator services, and earn through verified typing, quiz, math, and micro tasks.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveSection('shop')}
                  className="px-4 py-2.5 rounded-xl bg-white text-[var(--brand-text)] hover:bg-[var(--brand-soft)] text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-sm cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Open Shop
                </button>
                <button
                  type="button"
                  onClick={() => openJobsTab('typing')}
                  className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  Start Micro Jobs
                  <ArrowRight className="w-4 h-4" />
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setActiveSection('admin')}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-900/30 hover:bg-slate-900/45 border border-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Customize Home
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 min-h-[190px] sm:min-h-[240px] bg-black/15">
              <img
                src={heroBanner?.imageUrl || ASSET_IMAGES.heroStudio}
                alt="GLOBAL INCOMING BD SHOP studio workspace"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </section>

          {/* Community & Social White Card (4x2 Grid) */}
          <section className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                <Share2 className="w-4 h-4 text-[var(--brand-text)]" />
                {settings.communitySectionTitle || 'Our Social Media & Community'}
              </h2>
              <div className="flex items-center gap-3">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setActiveSection('admin')}
                    className="text-xs font-semibold text-slate-500 hover:text-[var(--brand-text)] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    Edit
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPolicyModalOpen(true)}
                  className="text-xs font-semibold text-[var(--brand-text)] hover:underline cursor-pointer"
                >
                  Policy
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 lg:grid-cols-8 gap-2.5 sm:gap-3">
              {visibleCommunityTiles.map((tile) =>
                renderTileButton(
                  tile,
                  renderCommunityIcon(tile.iconKey),
                  'flex flex-col items-center gap-1.5 p-2 rounded-2xl hover:bg-[var(--brand-soft)] transition-colors cursor-pointer',
                  'w-12 h-12 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center justify-center'
                )
              )}
            </div>
          </section>

          {/* Platform Modules Grid */}
          <section className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                <Layers className="w-4 h-4 text-[var(--brand-text)]" />
                {settings.modulesSectionTitle || 'Platform Modules'}
              </h2>
              <div className="flex items-center gap-3">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setActiveSection('admin')}
                    className="text-xs font-semibold text-[var(--brand-text)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    Edit Modules
                  </button>
                )}
                <span className="text-xs text-slate-500 hidden sm:inline">All Services &amp; Work</span>
              </div>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 sm:gap-3.5">
              {visibleModuleTiles.map((mod) => {
                const visual = renderModuleVisual(mod.iconKey);
                return renderTileButton(
                  mod,
                  visual.icon,
                  'flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-[var(--brand-soft)] transition-colors cursor-pointer',
                  `w-12 h-12 rounded-2xl border ${visual.ring} flex items-center justify-center shadow-2xs`
                );
              })}
            </div>
          </section>
        </>
      )}

      {/* SHOP MODE HEADER & QUICK TOOLS */}
      {mode === 'shop' && (
        <section className="space-y-4">
          {/* Online Shop Top Banner */}
          <div className="rounded-2xl overflow-hidden bg-gradient-to-r from-[var(--brand-light)] via-[var(--brand-primary)] to-[var(--brand-dark)] text-white shadow-md grid grid-cols-1 md:grid-cols-12 items-center">
            <div className="md:col-span-7 p-5 sm:p-7 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-white/85">
                {settings.siteName}
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold">Online Shop &amp; Catalog</h1>
              <p className="text-xs sm:text-sm text-white/90 max-w-lg">
                Trusted hardware &amp; authorized digital packages synced in real time via Firestore.
              </p>
            </div>
            <div className="md:col-span-5 h-36 sm:h-44">
              <img
                src={heroBanner?.imageUrl || ASSET_IMAGES.heroStudio}
                alt="Online Shop Banner"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Search Row */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products or categories..."
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[var(--brand-primary)] shadow-2xs"
              />
            </div>
            <button
              type="button"
              onClick={() => setSearchQuery((q) => q.trim())}
              className="px-5 py-3 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs sm:text-sm font-bold shadow-sm whitespace-nowrap cursor-pointer"
            >
              Search
            </button>
          </div>

          {/* Dark Policy Bar */}
          <button
            type="button"
            onClick={() => setPolicyModalOpen(true)}
            className="w-full rounded-xl bg-[#161B2E] hover:bg-[#1E2540] text-white px-4 py-3.5 flex items-center justify-between text-xs sm:text-sm font-semibold shadow-sm cursor-pointer transition-colors"
          >
            <span>Shopping, Digital Service &amp; Work Policy</span>
            <ChevronRight className="w-4 h-4 text-slate-300" />
          </button>

          {/* 4 Quick Action White Tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              {
                label: 'My Dashboard',
                icon: <Wallet className="w-5 h-5 text-[var(--brand-text)]" />,
                action: () => openDashboardTab('overview'),
              },
              {
                label: 'My Orders',
                icon: <ShoppingCart className="w-5 h-5 text-[var(--brand-text)]" />,
                action: () => openDashboardTab('orders'),
              },
              {
                label: `Cart (${cartCount})`,
                icon: <ShoppingBag className="w-5 h-5 text-[var(--brand-text)]" />,
                action: () => setCartDrawerOpen(true),
              },
              {
                label: 'Digital Services',
                icon: <LayoutGrid className="w-5 h-5 text-[var(--brand-text)]" />,
                action: () => setActiveSection('services'),
              },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.action}
                className="bg-white border border-slate-200/80 hover:border-[var(--brand-primary)] rounded-2xl p-3.5 flex flex-col items-center gap-2 shadow-2xs cursor-pointer transition-colors"
              >
                <span className="w-10 h-10 rounded-xl bg-[var(--brand-soft)] flex items-center justify-center">
                  {item.icon}
                </span>
                <span className="text-xs font-bold text-slate-800 whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            ))}
          </div>

          {/* Horizontal Category Cards */}
          {categoryCards.length > 0 && (
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <h2 className="text-base sm:text-lg font-bold text-slate-900">Categories</h2>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('All')}
                  className="text-xs font-semibold text-[var(--brand-text)] hover:underline cursor-pointer"
                >
                  View All →
                </button>
              </div>
              <div className="flex items-stretch gap-3 overflow-x-auto pb-1">
                {categoryCards.map((cat) => {
                  const active = selectedCategory === cat.name;
                  return (
                    <button
                      key={cat.name}
                      type="button"
                      onClick={() => setSelectedCategory(active ? 'All' : cat.name)}
                      className={`w-36 shrink-0 rounded-2xl bg-white border p-2.5 text-center space-y-2 shadow-2xs cursor-pointer transition-colors ${
                        active ? 'border-[var(--brand-primary)] ring-2 ring-[var(--brand-border)]' : 'border-slate-200/80'
                      }`}
                    >
                      <SmartImage
                        src={cat.thumb}
                        alt={cat.name}
                        aspectClassName="aspect-[4/3] rounded-xl overflow-hidden"
                      />
                      <div className="text-xs font-bold text-slate-900 truncate">{cat.name}</div>
                      <span className="inline-block px-2 py-0.5 rounded-md bg-[var(--brand-soft)] text-[var(--brand-text)] text-[11px] font-semibold">
                        {cat.count} item{cat.count === 1 ? '' : 's'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* PRODUCT & FEATURED LISTINGS SECTION */}
      {productsBlock}

      {/* Mid-Catalog Banner on Home */}
      {mode === 'home' && midBanners.length > 0 && (
        <section>
          {midBanners.slice(0, 1).map((ad) => {
            const extUrl = sanitizeExternalUrl(ad.linkUrl);
            const isHttp = Boolean(extUrl && extUrl.startsWith('http'));
            return (
              <div
                key={ad.id}
                className="rounded-2xl overflow-hidden border border-slate-200/80 bg-white shadow-sm grid grid-cols-1 lg:grid-cols-12 items-stretch"
              >
                <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-3">
                  <span className="text-xs font-bold text-[var(--brand-text)]">Featured Campaign</span>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{ad.title}</h2>
                  {ad.subtitle && <p className="text-xs sm:text-sm text-slate-600 max-w-xl">{ad.subtitle}</p>}
                  <div>
                    {isHttp && extUrl ? (
                      <a
                        href={extUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2.5 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                      >
                        Explore Services
                        <ArrowRight className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleInternalBannerAction(ad)}
                        className="px-4 py-2.5 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                      >
                        Explore Services
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="lg:col-span-5 min-h-[200px]">
                  <img
                    src={ad.imageUrl}
                    alt={ad.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Bottom Partner Advertisement Showcase */}
      <section className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Partner &amp; Sponsored Showcase</h2>
          <span className="text-xs text-slate-500">Live Ads</span>
        </div>

        {bottomBanners.length > 0 ? (
          <div className="grid grid-cols-1 gap-4">
            {bottomBanners.map((ad) => {
              const extUrl = sanitizeExternalUrl(ad.linkUrl);
              const isHttp = Boolean(extUrl && extUrl.startsWith('http'));
              return (
                <div
                  key={ad.id}
                  className="rounded-2xl overflow-hidden border border-slate-200/80 bg-white shadow-sm grid grid-cols-1 md:grid-cols-12 items-stretch"
                >
                  <div className="md:col-span-5 min-h-[180px]">
                    <img
                      src={ad.imageUrl}
                      alt={ad.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="md:col-span-7 p-5 sm:p-7 flex flex-col justify-center space-y-2.5">
                    <h3 className="text-lg font-bold text-slate-900">{ad.title}</h3>
                    {ad.subtitle && <p className="text-xs sm:text-sm text-slate-600">{ad.subtitle}</p>}
                    <div className="pt-1">
                      {isHttp && extUrl ? (
                        <a
                          href={extUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          Learn More
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleInternalBannerAction(ad)}
                          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          Learn More
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl overflow-hidden border border-slate-200/80 bg-white shadow-sm grid grid-cols-1 md:grid-cols-12 items-stretch">
            <div className="md:col-span-5 min-h-[160px]">
              <img
                src={ASSET_IMAGES.partnerBanner}
                alt="GLOBAL INCOMING BD SHOP partner showcase"
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="md:col-span-7 p-5 sm:p-7 flex flex-col justify-center space-y-1.5">
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                Promote Your Brand on {settings.siteName}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600">
                Admins can upload banners, set display order, and publish promotions from Banner Management.
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
