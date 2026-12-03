import type { GuideItemConfig, HomeThemeId, HomeTileConfig } from '../types/domain';

export interface ThemePalette {
  id: HomeThemeId;
  label: string;
  light: string;
  primary: string;
  deep: string;
  dark: string;
  soft: string;
  border: string;
  text: string;
}

export const HOME_THEME_PALETTES: Record<HomeThemeId, ThemePalette> = {
  emerald: {
    id: 'emerald',
    label: 'Emerald Green (Default)',
    light: '#10B981',
    primary: '#059669',
    deep: '#047857',
    dark: '#065F46',
    soft: '#ECFDF5',
    border: '#A7F3D0',
    text: '#047857',
  },
  teal: {
    id: 'teal',
    label: 'Royal Teal',
    light: '#14B8A6',
    primary: '#0D9488',
    deep: '#0F766E',
    dark: '#115E59',
    soft: '#F0FDFA',
    border: '#99F6E4',
    text: '#0F766E',
  },
  ocean: {
    id: 'ocean',
    label: 'Ocean Blue',
    light: '#3B82F6',
    primary: '#2563EB',
    deep: '#1D4ED8',
    dark: '#1E40AF',
    soft: '#EFF6FF',
    border: '#BFDBFE',
    text: '#1D4ED8',
  },
  indigo: {
    id: 'indigo',
    label: 'Indigo Royal',
    light: '#6366F1',
    primary: '#4F46E5',
    deep: '#4338CA',
    dark: '#3730A3',
    soft: '#EEF2FF',
    border: '#C7D2FE',
    text: '#4338CA',
  },
  crimson: {
    id: 'crimson',
    label: 'Ruby Crimson',
    light: '#F43F5E',
    primary: '#E11D48',
    deep: '#BE123C',
    dark: '#9F1239',
    soft: '#FFF1F2',
    border: '#FECDD3',
    text: '#BE123C',
  },
  amber: {
    id: 'amber',
    label: 'Golden Amber',
    light: '#F59E0B',
    primary: '#D97706',
    deep: '#B45309',
    dark: '#92400E',
    soft: '#FFFBEB',
    border: '#FDE68A',
    text: '#B45309',
  },
};

export function applyHomeTheme(themeId?: string): ThemePalette {
  const key = (themeId && themeId in HOME_THEME_PALETTES ? themeId : 'emerald') as HomeThemeId;
  const p = HOME_THEME_PALETTES[key];
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.style.setProperty('--brand-light', p.light);
    root.style.setProperty('--brand-primary', p.primary);
    root.style.setProperty('--brand-primary-deep', p.deep);
    root.style.setProperty('--brand-deep', p.deep);
    root.style.setProperty('--brand-dark', p.dark);
    root.style.setProperty('--brand-soft', p.soft);
    root.style.setProperty('--brand-border', p.border);
    root.style.setProperty('--brand-text', p.text);
  }
  return p;
}

export const DEFAULT_COMMUNITY_TILES: HomeTileConfig[] = [
  { id: 'comm_fb_group', label: 'FB Group', iconKey: 'facebook', actionType: 'service_group', actionTarget: 'Facebook Services', visible: true },
  { id: 'comm_fb_page', label: 'FB Page', iconKey: 'facebook', actionType: 'service_group', actionTarget: 'Facebook Services', visible: true },
  { id: 'comm_tg_group', label: 'TG Group', iconKey: 'telegram', actionType: 'modal', actionTarget: 'support', visible: true },
  { id: 'comm_wa_group', label: 'WA Group', iconKey: 'whatsapp', actionType: 'modal', actionTarget: 'support', visible: true },
  { id: 'comm_yt', label: 'YouTube', iconKey: 'youtube', actionType: 'service_group', actionTarget: 'YouTube Services', visible: true },
  { id: 'comm_proof', label: 'Payment Proof', iconKey: 'banknote', actionType: 'modal', actionTarget: 'payment_proof', visible: true },
  { id: 'comm_tg_biz', label: 'TG Business', iconKey: 'telegram_dark', actionType: 'service_group', actionTarget: 'Digital Marketing', visible: true },
  { id: 'comm_wa_biz', label: 'WA Business', iconKey: 'whatsapp_dark', actionType: 'modal', actionTarget: 'support', visible: true },
];

export const DEFAULT_MODULE_TILES: HomeTileConfig[] = [
  { id: 'mod_recharge', label: 'Mobile Recharge', iconKey: 'smartphone', actionType: 'service_group', actionTarget: 'Other Digital Services', visible: true },
  { id: 'mod_drive', label: 'Drive Offer', iconKey: 'sparkles', actionType: 'section', actionTarget: 'shop', visible: true },
  { id: 'mod_resell', label: 'Reselling', iconKey: 'shop', actionType: 'section', actionTarget: 'shop', visible: true },
  { id: 'mod_vendor', label: 'Vendorship', iconKey: 'grid', actionType: 'section', actionTarget: 'services', visible: true },
  { id: 'mod_micro', label: 'Micro Job', iconKey: 'briefcase', actionType: 'jobs_tab', actionTarget: 'micro_task', visible: true },
  { id: 'mod_job_post', label: 'Job Post', iconKey: 'megaphone', actionType: 'jobs_tab', actionTarget: 'micro_task', visible: true },
  { id: 'mod_quiz', label: 'Quiz Job', iconKey: 'quiz', actionType: 'jobs_tab', actionTarget: 'quiz', visible: true },
  { id: 'mod_typing', label: 'Typing Job', iconKey: 'keyboard', actionType: 'jobs_tab', actionTarget: 'typing', visible: true },
  { id: 'mod_smm', label: 'SMM Work', iconKey: 'share', actionType: 'service_group', actionTarget: 'Facebook Services', visible: true },
  { id: 'mod_web', label: 'Web Service', iconKey: 'globe', actionType: 'service_group', actionTarget: 'Other Digital Services', visible: true },
  { id: 'mod_daily', label: 'Daily Target', iconKey: 'target', actionType: 'jobs_tab', actionTarget: 'daily_targets', visible: true },
  { id: 'mod_weekly', label: 'Weekly Target', iconKey: 'target_alt', actionType: 'jobs_tab', actionTarget: 'daily_targets', visible: true },
  { id: 'mod_leader', label: 'Leadership', iconKey: 'users', actionType: 'dashboard_tab', actionTarget: 'referrals', visible: true },
  { id: 'mod_code', label: 'Work Code', iconKey: 'gift', actionType: 'jobs_tab', actionTarget: 'give_code', visible: true },
  { id: 'mod_board', label: 'Top Refer Board', iconKey: 'award', actionType: 'jobs_tab', actionTarget: 'leaderboard', visible: true },
  { id: 'mod_math', label: 'Math & Tasks', iconKey: 'math', actionType: 'jobs_tab', actionTarget: 'math', visible: true },
  { id: 'mod_digital', label: 'Digital Service', iconKey: 'cpu', actionType: 'section', actionTarget: 'services', visible: true },
  { id: 'mod_ads', label: 'Ad Marketing', iconKey: 'trending', actionType: 'service_group', actionTarget: 'Digital Marketing', visible: true },
  { id: 'mod_wallet', label: 'My Wallet', iconKey: 'wallet', actionType: 'dashboard_tab', actionTarget: 'overview', visible: true },
  { id: 'mod_guides', label: 'Learning Guides', iconKey: 'book', actionType: 'section', actionTarget: 'guides', visible: true },
];

export const DEFAULT_GUIDE_MODULES: GuideItemConfig[] = [
  {
    id: 'guide_typing',
    sessionLabel: 'Session 01',
    title: 'How to Complete Typing & Math Jobs',
    duration: '3 min',
    summary: 'Learn how accuracy verification credits real rewards into your member wallet.',
    steps: [
      'Open Micro Jobs from the Home Modules grid or slide-out menu.',
      'For Typing Jobs, transcribe the passage cleanly with matching spelling and punctuation.',
      'For Math Jobs, solve the expression and submit your exact numeric answer for instant credit.',
    ],
    ctaLabel: 'Open Typing Jobs',
    actionType: 'jobs_tab',
    actionTarget: 'typing',
    visible: true,
  },
  {
    id: 'guide_micro_task',
    sessionLabel: 'Session 02',
    title: 'Submitting Micro Task Proof Properly',
    duration: '4 min',
    summary: 'Write clear proof descriptions so administrators can approve your work quickly.',
    steps: [
      'Read the task instructions carefully before starting the action.',
      'Write a factual summary of what you completed (minimum 5 characters) plus an optional proof link.',
      'Monitor approval status directly in Micro Jobs or Transaction History.',
    ],
    ctaLabel: 'Open Micro Tasks',
    actionType: 'jobs_tab',
    actionTarget: 'micro_task',
    visible: true,
  },
  {
    id: 'guide_services',
    sessionLabel: 'Session 03',
    title: 'Ordering Authorized Digital Services',
    duration: '3 min',
    summary: 'Book Facebook, YouTube, TikTok, Instagram, Graphic Design, and Video Editing packages safely.',
    steps: [
      'Select any service category from Digital Services to compare turnaround SLAs and deliverables.',
      'Add the service to your Cart and provide ONLY your public brand page or channel URL.',
      'Never share private passwords or personal account credentials—100% authorized campaigns only.',
    ],
    ctaLabel: 'Browse Digital Services',
    actionType: 'section',
    actionTarget: 'services',
    visible: true,
  },
  {
    id: 'guide_shop',
    sessionLabel: 'Session 04',
    title: 'Shopping Catalog, Cart & Checkout Guide',
    duration: '3 min',
    summary: 'Purchase real-time synced electronics and bundles via COD, bKash, Binance, or Wallet.',
    steps: [
      'Use the Shop search bar or horizontal category cards to locate any item.',
      'Add items to your Cart and confirm delivery phone number and address.',
      'Pay with Cash on Delivery, bKash / Binance Transaction ID, or your earned Wallet balance.',
    ],
    ctaLabel: 'Open Storefront',
    actionType: 'section',
    actionTarget: 'shop',
    visible: true,
  },
  {
    id: 'guide_withdraw',
    sessionLabel: 'Session 05',
    title: 'Wallet, bKash & Binance Withdrawals',
    duration: '4 min',
    summary: 'Understand minimum withdrawal rules and how admin payout proof works.',
    steps: [
      'Build your wallet balance strictly through completed tasks, quizzes, and verified referrals.',
      'Go to Wallet -> Withdraw, choose bKash or Binance, and enter your verified receiving ID.',
      'Track payout status and official admin TrxID proof inside Withdrawal History.',
    ],
    ctaLabel: 'Open Withdrawals',
    actionType: 'dashboard_tab',
    actionTarget: 'withdraw',
    visible: true,
  },
  {
    id: 'guide_referrals',
    sessionLabel: 'Session 06',
    title: 'Referrals & Member Network',
    duration: '3 min',
    summary: 'Invite verified members with your referral code and track team rewards.',
    steps: [
      'Copy your unique referral code from the Network tab and share it with genuine users.',
      'Link an inviter code if someone referred you during sign-up or in Network.',
      'Admin review confirms verified referral bonuses.',
    ],
    ctaLabel: 'Open Network Hub',
    actionType: 'dashboard_tab',
    actionTarget: 'referrals',
    visible: true,
  },
];
