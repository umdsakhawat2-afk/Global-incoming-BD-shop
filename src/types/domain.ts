import type { Timestamp } from 'firebase/firestore';

export const LIMITS = {
  TITLE_MIN: 2,
  TITLE_MAX: 120,
  SLUG_PATTERN: /^[a-z0-9-]+$/,
  CODE_PATTERN: /^[A-Z0-9_-]+$/,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  DESCRIPTION_MAX: 1500,
  PROOF_MAX: 1000,
  URL_MAX: 600,
  FEATURES_MAX: 8,
  ORDER_ITEMS_MAX: 25,
} as const;

export const DIGITAL_SERVICE_GROUPS = [
  'Facebook Services',
  'YouTube Services',
  'TikTok Services',
  'Instagram Services',
  'Digital Marketing',
  'Graphic Design',
  'Video Editing',
  'Other Digital Services',
] as const;

export type DigitalServiceGroup = (typeof DIGITAL_SERVICE_GROUPS)[number];

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  phone?: string;
  address?: string;
  referralCode: string;
  referredBy?: string;
  walletBalance: number;
  totalEarned: number;
  totalSpent: number;
  tasksCompleted: number;
  dailyTargetProgress: number;
  lastRewardRef?: string;
  lastOrderId?: string;
  lastVerificationId?: string;
  verificationStatus?: 'unverified' | 'pending' | 'verified';
  verificationFeePaid?: number;
  role: 'user' | 'admin';
  status: 'active' | 'suspended';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  photoURL?: string;
  totalEarned: number;
  tasksCompleted: number;
  updatedAt?: Timestamp;
}

export interface ReferralRecord {
  id: string;
  referrerUid: string;
  referrerCode: string;
  referredUid: string;
  referredName: string;
  bonusAmount: number;
  status: 'pending' | 'credited' | 'rejected';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  type: 'product' | 'service';
  description?: string;
  sortOrder: number;
  active: boolean;
  createdAt?: Timestamp;
}

export interface Product {
  id: string;
  title: string;
  slug: string;
  category: string;
  kind: 'product' | 'service';
  serviceGroup?: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
  deliveryTime?: string;
  imageUrl: string;
  description: string;
  features: string[];
  active: boolean;
  featured: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface OrderItem {
  productId: string;
  title: string;
  kind: 'product' | 'service';
  price: number;
  quantity: number;
  imageUrl: string;
}

export interface Order {
  id: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  shippingAddress?: string;
  serviceTargetLink?: string;
  items: OrderItem[];
  subtotal: number;
  totalAmount: number;
  paymentMethod: 'wallet' | 'cod' | 'mobile_banking';
  paymentTrxId?: string;
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface MicroJob {
  id: string;
  title: string;
  moduleType: 'typing' | 'quiz' | 'math' | 'micro_task';
  description: string;
  instructions?: string;
  rewardAmount: number;
  targetText?: string;
  quizQuestion?: string;
  quizOptions?: string[];
  correctOptionIndex?: number;
  mathExpression?: string;
  mathAnswer?: string;
  maxCompletions: number;
  completedCount: number;
  active: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface JobSubmission {
  id: string;
  jobId: string;
  jobTitle: string;
  userId: string;
  userName: string;
  moduleType: 'typing' | 'quiz' | 'math' | 'micro_task';
  proofText: string;
  proofUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  rewardAmount: number;
  reviewNote?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PromoCode {
  id: string;
  code: string;
  title: string;
  rewardAmount: number;
  maxUses: number;
  usedCount: number;
  active: boolean;
  createdAt?: Timestamp;
}

export interface WalletTransaction {
  id: string;
  userId: string;
  type: 'credit' | 'debit' | 'referral' | 'withdrawal' | 'purchase' | 'reward';
  amount: number;
  description: string;
  referenceId?: string;
  status: 'completed' | 'pending' | 'rejected';
  createdAt?: Timestamp;
}

export interface WithdrawalRequest {
  id: string;
  userId: string;
  userName: string;
  amount: number;
  method: 'bKash' | 'Binance' | 'Nagad' | 'Rocket' | 'Bank Transfer';
  accountNumber: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'info' | 'order' | 'reward' | 'withdrawal';
  readBy: string[];
  createdAt?: Timestamp;
}

export interface BannerAd {
  id: string;
  title: string;
  subtitle?: string;
  imageUrl: string;
  linkUrl: string;
  position: 'hero' | 'mid_catalog' | 'bottom_showcase';
  displayOrder: number;
  enabled: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type HomeThemeId = 'emerald' | 'teal' | 'ocean' | 'indigo' | 'crimson' | 'amber';

export type TileActionType =
  | 'section'
  | 'jobs_tab'
  | 'dashboard_tab'
  | 'service_group'
  | 'modal'
  | 'external_url';

export interface HomeTileConfig {
  id: string;
  label: string;
  iconKey: string;
  actionType: TileActionType;
  actionTarget: string;
  visible: boolean;
}

export interface GuideItemConfig {
  id: string;
  sessionLabel: string;
  title: string;
  duration: string;
  summary: string;
  steps: string[];
  ctaLabel: string;
  actionType: 'section' | 'jobs_tab' | 'dashboard_tab';
  actionTarget: string;
  visible: boolean;
}

export interface SiteSettings {
  siteName: string;
  tagline: string;
  announcementText?: string;
  announcementEnabled: boolean;
  referralBonusAmount: number;
  dailyTargetCount: number;
  dailyTargetBonus: number;
  minWithdrawalAmount: number;
  verificationFeeSuggested?: number;
  verificationSubscriptionEnabled?: boolean;
  homeTheme?: HomeThemeId;
  heroTitle?: string;
  heroSubtitle?: string;
  communitySectionTitle?: string;
  modulesSectionTitle?: string;
  featuredSectionTitle?: string;
  communityTiles?: HomeTileConfig[];
  moduleTiles?: HomeTileConfig[];
  guideModules?: GuideItemConfig[];
  payoutBkashNumber?: string;
  payoutBinanceId?: string;
  currencySymbol: string;
  supportEmail?: string;
  supportPhone?: string;
  maintenanceMode: boolean;
  updatedAt?: Timestamp;
}

export interface ReleaseRecord {
  id: string;
  version: string;
  notes: string;
  createdBy: string;
  createdAt?: Timestamp;
}

export interface VerificationPayment {
  id: string;
  userId: string;
  userName: string;
  amount: number;
  paymentMethod: 'wallet' | 'bKash' | 'Binance';
  paymentTrxId?: string;
  note?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CartEntry {
  product: Product;
  quantity: number;
}

export type AppSection =
  | 'home'
  | 'guides'
  | 'shop'
  | 'services'
  | 'jobs'
  | 'leaderboard'
  | 'dashboard'
  | 'admin';
