import React, { useEffect, useState } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Eye,
  EyeOff,
  Layers,
  Palette,
  Plus,
  RotateCcw,
  Share2,
  Trash2,
} from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  DEFAULT_COMMUNITY_TILES,
  DEFAULT_GUIDE_MODULES,
  DEFAULT_MODULE_TILES,
  HOME_THEME_PALETTES,
} from '../../lib/theme';
import type {
  GuideItemConfig,
  HomeThemeId,
  HomeTileConfig,
  TileActionType,
} from '../../types/domain';

const COMMUNITY_ICON_OPTIONS = [
  'facebook',
  'telegram',
  'telegram_dark',
  'whatsapp',
  'whatsapp_dark',
  'youtube',
  'banknote',
  'tiktok',
  'instagram',
  'trophy',
  'headphones',
  'shield',
  'globe',
];

const MODULE_ICON_OPTIONS = [
  'smartphone',
  'sparkles',
  'shop',
  'grid',
  'briefcase',
  'megaphone',
  'quiz',
  'keyboard',
  'share',
  'globe',
  'target',
  'target_alt',
  'users',
  'gift',
  'award',
  'math',
  'cpu',
  'trending',
  'wallet',
  'book',
  'palette',
  'video',
];

const ACTION_TYPE_OPTIONS: Array<{ value: TileActionType; label: string }> = [
  { value: 'section', label: 'Open App Page (shop, services, jobs, guides, dashboard)' },
  { value: 'jobs_tab', label: 'Open Task Module (typing, quiz, math, micro_task, give_code, daily_targets, leaderboard)' },
  { value: 'dashboard_tab', label: 'Open Wallet Tab (overview, orders, transactions, withdraw, referrals, profile)' },
  { value: 'service_group', label: 'Open Digital Service Group' },
  { value: 'modal', label: 'Open Modal (support, payment_proof, policy)' },
  { value: 'external_url', label: 'Open External URL (https://...)' },
];

export function AdminHomeAndGuidesPanel() {
  const { settings, notify } = usePlatform();

  const [homeTheme, setHomeTheme] = useState<HomeThemeId>(settings.homeTheme || 'emerald');
  const [heroTitle, setHeroTitle] = useState(
    settings.heroTitle || 'Shop Quality Products, Digital Services & Verified Work'
  );
  const [heroSubtitle, setHeroSubtitle] = useState(
    settings.heroSubtitle ||
      'Explore real-time storefront inventory, order authorized creator services, and earn through verified typing, quiz, math, and micro tasks.'
  );
  const [communitySectionTitle, setCommunitySectionTitle] = useState(
    settings.communitySectionTitle || 'Our Social Media & Community'
  );
  const [modulesSectionTitle, setModulesSectionTitle] = useState(
    settings.modulesSectionTitle || 'Platform Modules'
  );
  const [featuredSectionTitle, setFeaturedSectionTitle] = useState(
    settings.featuredSectionTitle || 'Reselling & Featured Products'
  );
  const [verificationEnabled, setVerificationEnabled] = useState(
    settings.verificationSubscriptionEnabled === true
  );

  const [communityTiles, setCommunityTiles] = useState<HomeTileConfig[]>(
    settings.communityTiles && settings.communityTiles.length > 0
      ? settings.communityTiles
      : DEFAULT_COMMUNITY_TILES
  );
  const [moduleTiles, setModuleTiles] = useState<HomeTileConfig[]>(
    settings.moduleTiles && settings.moduleTiles.length > 0
      ? settings.moduleTiles
      : DEFAULT_MODULE_TILES
  );
  const [guideModules, setGuideModules] = useState<GuideItemConfig[]>(
    settings.guideModules && settings.guideModules.length > 0
      ? settings.guideModules
      : DEFAULT_GUIDE_MODULES
  );

  const [subTab, setSubTab] = useState<'general' | 'community' | 'modules' | 'guides'>('general');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setHomeTheme(settings.homeTheme || 'emerald');
    setHeroTitle(settings.heroTitle || 'Shop Quality Products, Digital Services & Verified Work');
    setHeroSubtitle(
      settings.heroSubtitle ||
        'Explore real-time storefront inventory, order authorized creator services, and earn through verified typing, quiz, math, and micro tasks.'
    );
    setCommunitySectionTitle(settings.communitySectionTitle || 'Our Social Media & Community');
    setModulesSectionTitle(settings.modulesSectionTitle || 'Platform Modules');
    setFeaturedSectionTitle(settings.featuredSectionTitle || 'Reselling & Featured Products');
    setVerificationEnabled(settings.verificationSubscriptionEnabled === true);
    if (settings.communityTiles && settings.communityTiles.length > 0) {
      setCommunityTiles(settings.communityTiles);
    }
    if (settings.moduleTiles && settings.moduleTiles.length > 0) {
      setModuleTiles(settings.moduleTiles);
    }
    if (settings.guideModules && settings.guideModules.length > 0) {
      setGuideModules(settings.guideModules);
    }
  }, [settings]);

  const moveItem = <T,>(list: T[], idx: number, dir: -1 | 1): T[] => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= list.length) return list;
    const copy = [...list];
    const [picked] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, picked);
    return copy;
  };

  const handleSaveAll = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      const cleanCommunity = communityTiles.slice(0, 16).map((t) => ({
        id: t.id.trim().slice(0, 60) || `comm_${Date.now()}`,
        label: t.label.trim().slice(0, 40) || 'Link',
        iconKey: t.iconKey.trim().slice(0, 32) || 'globe',
        actionType: t.actionType,
        actionTarget: t.actionTarget.trim().slice(0, 300),
        visible: Boolean(t.visible),
      }));

      const cleanModules = moduleTiles.slice(0, 32).map((t) => ({
        id: t.id.trim().slice(0, 60) || `mod_${Date.now()}`,
        label: t.label.trim().slice(0, 40) || 'Module',
        iconKey: t.iconKey.trim().slice(0, 32) || 'grid',
        actionType: t.actionType,
        actionTarget: t.actionTarget.trim().slice(0, 300),
        visible: Boolean(t.visible),
      }));

      const cleanGuides = guideModules.slice(0, 16).map((g, idx) => ({
        id: g.id.trim().slice(0, 60) || `guide_${idx + 1}`,
        sessionLabel: g.sessionLabel.trim().slice(0, 40) || `Session 0${idx + 1}`,
        title: g.title.trim().slice(0, 120) || 'Platform Guide',
        duration: g.duration.trim().slice(0, 24) || '3 min',
        summary: g.summary.trim().slice(0, 300) || 'Step-by-step instructions.',
        steps: g.steps.map((s) => s.trim().slice(0, 240)).filter(Boolean).slice(0, 10),
        ctaLabel: g.ctaLabel.trim().slice(0, 40) || 'Open',
        actionType: g.actionType,
        actionTarget: g.actionTarget.trim().slice(0, 80) || 'shop',
        visible: Boolean(g.visible),
      }));

      await updateDoc(doc(db, 'settings', 'global'), {
        homeTheme,
        heroTitle: heroTitle.trim().slice(0, 120),
        heroSubtitle: heroSubtitle.trim().slice(0, 240),
        communitySectionTitle: communitySectionTitle.trim().slice(0, 80),
        modulesSectionTitle: modulesSectionTitle.trim().slice(0, 80),
        featuredSectionTitle: featuredSectionTitle.trim().slice(0, 80),
        verificationSubscriptionEnabled: verificationEnabled,
        communityTiles: cleanCommunity,
        moduleTiles: cleanModules,
        guideModules: cleanGuides,
        updatedAt: serverTimestamp(),
      });
      notify('All Home, Color Theme, Module & Guide options saved live!', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'settings/global');
    } finally {
      setSaving(false);
    }
  };

  const addCommunityTile = () => {
    if (communityTiles.length >= 16) {
      notify('Maximum 16 community tiles allowed.', 'info');
      return;
    }
    setCommunityTiles((prev) => [
      ...prev,
      {
        id: `comm_${Date.now()}`,
        label: 'New Link',
        iconKey: 'globe',
        actionType: 'external_url',
        actionTarget: 'https://',
        visible: true,
      },
    ]);
  };

  const addModuleTile = () => {
    if (moduleTiles.length >= 32) {
      notify('Maximum 32 platform module tiles allowed.', 'info');
      return;
    }
    setModuleTiles((prev) => [
      ...prev,
      {
        id: `mod_${Date.now()}`,
        label: 'New Module',
        iconKey: 'sparkles',
        actionType: 'section',
        actionTarget: 'shop',
        visible: true,
      },
    ]);
  };

  const addGuideItem = () => {
    if (guideModules.length >= 16) {
      notify('Maximum 16 guide sessions allowed.', 'info');
      return;
    }
    const nextNum = guideModules.length + 1;
    setGuideModules((prev) => [
      ...prev,
      {
        id: `guide_${Date.now()}`,
        sessionLabel: `Session ${nextNum < 10 ? `0${nextNum}` : nextNum}`,
        title: 'New Platform Guide',
        duration: '3 min',
        summary: 'Explain how members use this feature.',
        steps: ['Open the target page from Home.', 'Complete the required steps accurately.'],
        ctaLabel: 'Open Section',
        actionType: 'section',
        actionTarget: 'shop',
        visible: true,
      },
    ]);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Customize Home Page, Colors, Modules &amp; Guides
          </h2>
          <p className="text-xs text-slate-500">
            Edit any option below—theme color, hero text, social links, module grid tiles, guides, or Verify subscription toggle.
          </p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSaveAll()}
          className="px-4 py-2.5 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer shadow-sm"
        >
          <Check className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save All Changes'}
        </button>
      </div>

      {/* Editor Section Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'general', label: 'Color, Hero & Verify', icon: <Palette className="w-3.5 h-3.5" /> },
          { id: 'community', label: `Community Tiles (${communityTiles.length})`, icon: <Share2 className="w-3.5 h-3.5" /> },
          { id: 'modules', label: `Platform Modules (${moduleTiles.length})`, icon: <Layers className="w-3.5 h-3.5" /> },
          { id: 'guides', label: `Course / Guides (${guideModules.length})`, icon: <BookOpen className="w-3.5 h-3.5" /> },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id as typeof subTab)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              subTab === t.id
                ? 'bg-[var(--brand-deep)] text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:text-slate-900'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {/* GENERAL: THEME, HERO & VERIFICATION TOGGLE */}
      {subTab === 'general' && (
        <form
          onSubmit={handleSaveAll}
          className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 space-y-5 shadow-sm"
        >
          <div className="space-y-2.5">
            <label className="block text-xs font-bold text-slate-800">Home &amp; Brand Color Palette</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {Object.values(HOME_THEME_PALETTES).map((pal) => {
                const selected = homeTheme === pal.id;
                return (
                  <button
                    key={pal.id}
                    type="button"
                    onClick={() => setHomeTheme(pal.id)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      selected
                        ? 'border-slate-900 bg-slate-50 ring-2 ring-slate-200'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-lg shrink-0 border border-black/10"
                      style={{ backgroundColor: pal.primary }}
                    />
                    <span className="text-xs font-semibold text-slate-800 truncate">{pal.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs font-bold text-slate-900">
                Verification Subscription / Pay Fee Option (Verify)
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Currently {verificationEnabled ? 'ON (visible to members in Network)' : 'OFF (hidden from members; turn ON anytime later)'}.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={verificationEnabled}
                onChange={(e) => setVerificationEnabled(e.target.checked)}
                className="w-4 h-4 accent-[var(--brand-primary)]"
              />
              {verificationEnabled ? 'Enabled' : 'Turned Off'}
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Home Hero Headline</label>
              <input
                type="text"
                maxLength={120}
                value={heroTitle}
                onChange={(e) => setHeroTitle(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Home Hero Subtitle</label>
              <textarea
                rows={2}
                maxLength={240}
                value={heroSubtitle}
                onChange={(e) => setHeroSubtitle(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Social Section Title</label>
              <input
                type="text"
                maxLength={80}
                value={communitySectionTitle}
                onChange={(e) => setCommunitySectionTitle(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Modules Section Title</label>
              <input
                type="text"
                maxLength={80}
                value={modulesSectionTitle}
                onChange={(e) => setModulesSectionTitle(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Featured Section Title</label>
              <input
                type="text"
                maxLength={80}
                value={featuredSectionTitle}
                onChange={(e) => setFeaturedSectionTitle(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-bold cursor-pointer shadow-sm"
          >
            {saving ? 'Saving...' : 'Save Home Appearance'}
          </button>
        </form>
      )}

      {/* COMMUNITY TILES EDITOR */}
      {subTab === 'community' && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">
              Social &amp; Community Icons ({communityTiles.length}/16)
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCommunityTiles(DEFAULT_COMMUNITY_TILES)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
              </button>
              <button
                type="button"
                onClick={addCommunityTile}
                className="px-3 py-1.5 rounded-lg bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Tile
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {communityTiles.map((tile, idx) => (
              <div
                key={tile.id}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs"
              >
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <input
                    type="text"
                    maxLength={40}
                    value={tile.label}
                    onChange={(e) =>
                      setCommunityTiles((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item))
                      )
                    }
                    placeholder="Tile label"
                    className="px-3 py-2 rounded-lg bg-white border border-slate-200 font-semibold text-slate-900"
                  />
                  <select
                    value={tile.iconKey}
                    onChange={(e) =>
                      setCommunityTiles((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, iconKey: e.target.value } : item))
                      )
                    }
                    className="px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-800"
                  >
                    {COMMUNITY_ICON_OPTIONS.map((ic) => (
                      <option key={ic} value={ic}>
                        Icon: {ic}
                      </option>
                    ))}
                  </select>
                  <select
                    value={tile.actionType}
                    onChange={(e) =>
                      setCommunityTiles((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, actionType: e.target.value as TileActionType } : item
                        )
                      )
                    }
                    className="px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-800"
                  >
                    {ACTION_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    maxLength={300}
                    value={tile.actionTarget}
                    onChange={(e) =>
                      setCommunityTiles((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, actionTarget: e.target.value } : item
                        )
                      )
                    }
                    placeholder="Target (e.g. https://... or Facebook Services)"
                    className="px-3 py-2 rounded-lg bg-white border border-slate-200 font-mono text-slate-800"
                  />
                </div>
                <div className="flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCommunityTiles((prev) => moveItem(prev, idx, -1))}
                    className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 cursor-pointer"
                    title="Move Up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCommunityTiles((prev) => moveItem(prev, idx, 1))}
                    className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 cursor-pointer"
                    title="Move Down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCommunityTiles((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, visible: !item.visible } : item))
                      )
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    {tile.visible ? <Eye className="w-3.5 h-3.5 text-emerald-600" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
                    {tile.visible ? 'Visible' : 'Hidden'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCommunityTiles((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-600 hover:text-white cursor-pointer"
                    title="Delete tile"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PLATFORM MODULES EDITOR */}
      {subTab === 'modules' && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">
              Platform Modules Grid ({moduleTiles.length}/32)
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setModuleTiles(DEFAULT_MODULE_TILES)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
              </button>
              <button
                type="button"
                onClick={addModuleTile}
                className="px-3 py-1.5 rounded-lg bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Module
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {moduleTiles.map((mod, idx) => (
              <div
                key={mod.id}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs"
              >
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <input
                    type="text"
                    maxLength={40}
                    value={mod.label}
                    onChange={(e) =>
                      setModuleTiles((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item))
                      )
                    }
                    placeholder="Module title"
                    className="px-3 py-2 rounded-lg bg-white border border-slate-200 font-semibold text-slate-900"
                  />
                  <select
                    value={mod.iconKey}
                    onChange={(e) =>
                      setModuleTiles((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, iconKey: e.target.value } : item))
                      )
                    }
                    className="px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-800"
                  >
                    {MODULE_ICON_OPTIONS.map((ic) => (
                      <option key={ic} value={ic}>
                        Icon: {ic}
                      </option>
                    ))}
                  </select>
                  <select
                    value={mod.actionType}
                    onChange={(e) =>
                      setModuleTiles((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, actionType: e.target.value as TileActionType } : item
                        )
                      )
                    }
                    className="px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-800"
                  >
                    {ACTION_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    maxLength={300}
                    value={mod.actionTarget}
                    onChange={(e) =>
                      setModuleTiles((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, actionTarget: e.target.value } : item
                        )
                      )
                    }
                    placeholder="Target (e.g. typing, shop, overview)"
                    className="px-3 py-2 rounded-lg bg-white border border-slate-200 font-mono text-slate-800"
                  />
                </div>
                <div className="flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setModuleTiles((prev) => moveItem(prev, idx, -1))}
                    className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 cursor-pointer"
                    title="Move Up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setModuleTiles((prev) => moveItem(prev, idx, 1))}
                    className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 cursor-pointer"
                    title="Move Down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setModuleTiles((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, visible: !item.visible } : item))
                      )
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    {mod.visible ? <Eye className="w-3.5 h-3.5 text-emerald-600" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
                    {mod.visible ? 'Visible' : 'Hidden'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setModuleTiles((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-600 hover:text-white cursor-pointer"
                    title="Delete module"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* GUIDES / COURSE SESSIONS EDITOR */}
      {subTab === 'guides' && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">
              Course / Workflow Guide Sessions ({guideModules.length}/16)
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setGuideModules(DEFAULT_GUIDE_MODULES)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
              </button>
              <button
                type="button"
                onClick={addGuideItem}
                className="px-3 py-1.5 rounded-lg bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Guide
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {guideModules.map((g, idx) => (
              <div
                key={g.id}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    maxLength={40}
                    value={g.sessionLabel}
                    onChange={(e) =>
                      setGuideModules((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, sessionLabel: e.target.value } : item
                        )
                      )
                    }
                    placeholder="Session 01"
                    className="px-3 py-2 rounded-lg bg-white border border-slate-200 font-semibold text-slate-900"
                  />
                  <input
                    type="text"
                    maxLength={120}
                    value={g.title}
                    onChange={(e) =>
                      setGuideModules((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, title: e.target.value } : item))
                      )
                    }
                    placeholder="Guide title"
                    className="px-3 py-2 rounded-lg bg-white border border-slate-200 font-bold text-slate-900 sm:col-span-2"
                  />
                </div>

                <input
                  type="text"
                  maxLength={300}
                  value={g.summary}
                  onChange={(e) =>
                    setGuideModules((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, summary: e.target.value } : item))
                    )
                  }
                  placeholder="Short summary..."
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-800"
                />

                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Steps (one step per line)
                  </label>
                  <textarea
                    rows={3}
                    value={g.steps.join('\n')}
                    onChange={(e) =>
                      setGuideModules((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, steps: e.target.value.split('\n') } : item
                        )
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-800"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <input
                    type="text"
                    maxLength={24}
                    value={g.duration}
                    onChange={(e) =>
                      setGuideModules((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, duration: e.target.value } : item))
                      )
                    }
                    placeholder="3 min"
                    className="px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-800"
                  />
                  <input
                    type="text"
                    maxLength={40}
                    value={g.ctaLabel}
                    onChange={(e) =>
                      setGuideModules((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, ctaLabel: e.target.value } : item))
                      )
                    }
                    placeholder="Button Label"
                    className="px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-800"
                  />
                  <select
                    value={g.actionType}
                    onChange={(e) =>
                      setGuideModules((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, actionType: e.target.value as GuideItemConfig['actionType'] }
                            : item
                        )
                      )
                    }
                    className="px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-800"
                  >
                    <option value="section">App Page</option>
                    <option value="jobs_tab">Task Module</option>
                    <option value="dashboard_tab">Wallet Tab</option>
                  </select>
                  <input
                    type="text"
                    maxLength={80}
                    value={g.actionTarget}
                    onChange={(e) =>
                      setGuideModules((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, actionTarget: e.target.value } : item
                        )
                      )
                    }
                    placeholder="Target (e.g. typing, shop)"
                    className="px-3 py-2 rounded-lg bg-white border border-slate-200 font-mono text-slate-800"
                  />
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setGuideModules((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, visible: !item.visible } : item))
                      )
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    {g.visible ? <Eye className="w-3.5 h-3.5 text-emerald-600" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
                    {g.visible ? 'Visible' : 'Hidden'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setGuideModules((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-600 hover:text-white cursor-pointer"
                    title="Delete guide"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
