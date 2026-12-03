import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { seedInitialPlatformData } from '../lib/seedData';
import { applyHomeTheme } from '../lib/theme';
import type {
  AppSection,
  BannerAd,
  CartEntry,
  Category,
  JobSubmission,
  LeaderboardEntry,
  MicroJob,
  NotificationItem,
  Order,
  Product,
  PromoCode,
  ReferralRecord,
  ReleaseRecord,
  SiteSettings,
  UserProfile,
  VerificationPayment,
  WalletTransaction,
  WithdrawalRequest,
} from '../types/domain';

interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  text: string;
}

export type DashTab =
  | 'overview'
  | 'orders'
  | 'transactions'
  | 'withdraw'
  | 'referrals'
  | 'notifications'
  | 'profile';

export type JobsTab =
  | 'typing'
  | 'quiz'
  | 'math'
  | 'micro_task'
  | 'give_code'
  | 'daily_targets'
  | 'referrals'
  | 'leaderboard';

interface PlatformContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  activeSection: AppSection;
  setActiveSection: (s: AppSection) => void;
  dashboardTab: DashTab;
  setDashboardTab: (tab: DashTab) => void;
  openDashboardTab: (tab: DashTab) => void;
  jobsTab: JobsTab;
  setJobsTab: (tab: JobsTab) => void;
  openJobsTab: (tab: JobsTab) => void;
  serviceGroupFilter: string;
  setServiceGroupFilter: (group: string) => void;
  openServiceGroup: (group: string) => void;
  unreadNotificationCount: number;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  supportModalOpen: boolean;
  setSupportModalOpen: (open: boolean) => void;
  paymentProofOpen: boolean;
  setPaymentProofOpen: (open: boolean) => void;
  policyModalOpen: boolean;
  setPolicyModalOpen: (open: boolean) => void;
  selectedProduct: Product | null;
  setSelectedProduct: (product: Product | null) => void;
  cart: CartEntry[];
  addToCart: (product: Product, qty?: number) => void;
  updateCartQty: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  cartTotal: number;
  cartCount: number;
  // Live Firestore collections
  products: Product[];
  categories: Category[];
  jobs: MicroJob[];
  banners: BannerAd[];
  leaderboard: LeaderboardEntry[];
  settings: SiteSettings;
  orders: Order[];
  transactions: WalletTransaction[];
  withdrawals: WithdrawalRequest[];
  jobSubmissions: JobSubmission[];
  notifications: NotificationItem[];
  promoCodes: PromoCode[];
  referrals: ReferralRecord[];
  verificationPayments: VerificationPayment[];
  // Admin-wide collections
  allUsers: UserProfile[];
  allOrders: Order[];
  allWithdrawals: WithdrawalRequest[];
  allSubmissions: JobSubmission[];
  allReferrals: ReferralRecord[];
  allVerificationPayments: VerificationPayment[];
  releases: ReleaseRecord[];
  loadingCatalog: boolean;
  // Auth helpers
  signInWithGoogle: (referralCode?: string) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string, referralCode?: string) => Promise<void>;
  logout: () => Promise<void>;
  getIdToken: () => Promise<string>;
  // UI feedback
  toasts: ToastMessage[];
  notify: (text: string, tone?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: string) => void;
  triggerSeedCatalog: () => Promise<void>;
}

const DEFAULT_SETTINGS: SiteSettings = {
  siteName: 'GLOBAL INCOMING BD SHOP',
  tagline: 'SHOP • EARN • DIGITAL SERVICES',
  announcementText: 'Shop verified products, order authorized digital services, and earn via micro jobs.',
  announcementEnabled: true,
  referralBonusAmount: 50,
  dailyTargetCount: 3,
  dailyTargetBonus: 60,
  minWithdrawalAmount: 100,
  verificationFeeSuggested: 100,
  verificationSubscriptionEnabled: false,
  homeTheme: 'emerald',
  heroTitle: 'Shop Quality Products, Digital Services & Verified Work',
  heroSubtitle: 'Explore real-time storefront inventory, order authorized creator services, and earn through verified typing, quiz, math, and micro tasks.',
  communitySectionTitle: 'Community & Verification',
  modulesSectionTitle: 'Platform Modules',
  featuredSectionTitle: 'Featured Products',
  payoutBkashNumber: '',
  payoutBinanceId: '',
  currencySymbol: '৳',
  supportEmail: BOOTSTRAPPED_ADMIN_EMAIL,
  supportPhone: '+880 1700-000000',
  maintenanceMode: false,
};

const PlatformContext = createContext<PlatformContextValue | null>(null);

function generateReferralCode(uid: string, name: string): string {
  const prefix = (name.replace(/[^a-zA-Z]/g, '').toUpperCase() || 'GIBD').slice(0, 4);
  const suffix = uid.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 5);
  return `${prefix}${suffix}`.slice(0, 14);
}

export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdminDoc, setIsAdminDoc] = useState(false);

  const [activeSection, setActiveSection] = useState<AppSection>('home');
  const [dashboardTab, setDashboardTab] = useState<DashTab>('overview');
  const [jobsTab, setJobsTab] = useState<JobsTab>('typing');
  const [serviceGroupFilter, setServiceGroupFilter] = useState<string>('All');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [paymentProofOpen, setPaymentProofOpen] = useState(false);
  const [policyModalOpen, setPolicyModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [jobs, setJobs] = useState<MicroJob[]>([]);
  const [banners, setBanners] = useState<BannerAd[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [orders, setOrders] = useState<Order[]>([]);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [jobSubmissions, setJobSubmissions] = useState<JobSubmission[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>([]);
  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);
  const [verificationPayments, setVerificationPayments] = useState<VerificationPayment[]>([]);

  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [allWithdrawals, setAllWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [allSubmissions, setAllSubmissions] = useState<JobSubmission[]>([]);
  const [allReferrals, setAllReferrals] = useState<ReferralRecord[]>([]);
  const [allVerificationPayments, setAllVerificationPayments] = useState<VerificationPayment[]>([]);
  const [releases, setReleases] = useState<ReleaseRecord[]>([]);

  const [pendingReferralInput, setPendingReferralInput] = useState<string>('');

  useEffect(() => {
    applyHomeTheme(settings.homeTheme);
  }, [settings.homeTheme]);

  const notify = useCallback((text: string, tone: 'success' | 'error' | 'info' = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, tone, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const isAdmin = useMemo(() => {
    if (!firebaseUser || !firebaseUser.emailVerified) return false;
    const isBootstrapped =
      (firebaseUser.email || '').toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
    return isBootstrapped || isAdminDoc;
  }, [firebaseUser, isAdminDoc]);

  const ensureUserProfile = useCallback(
    async (user: User, referralCodeToApply?: string) => {
      if (!user.emailVerified) return;
      const userRef = doc(db, 'users', user.uid);
      const snap = await getDoc(userRef);
      if (snap.exists()) return;

      const cleanName = (user.displayName || user.email?.split('@')[0] || 'Member').slice(0, 80);
      const myCode = generateReferralCode(user.uid, cleanName);
      const now = serverTimestamp();

      const batch = writeBatch(db);
      batch.set(userRef, {
        uid: user.uid,
        displayName: cleanName,
        email: user.email || '',
        photoURL: user.photoURL || '',
        phone: '',
        address: '',
        referralCode: myCode,
        referredBy: '',
        walletBalance: 0,
        totalEarned: 0,
        totalSpent: 0,
        tasksCompleted: 0,
        dailyTargetProgress: 0,
        role: 'user',
        status: 'active',
        createdAt: now,
        updatedAt: now,
      });

      batch.set(doc(db, 'leaderboard', user.uid), {
        uid: user.uid,
        displayName: cleanName,
        photoURL: user.photoURL || '',
        totalEarned: 0,
        tasksCompleted: 0,
        updatedAt: now,
      });

      batch.set(doc(db, 'referralCodes', myCode), {
        code: myCode,
        ownerUid: user.uid,
        ownerName: cleanName,
        createdAt: now,
      });

      const applied = (referralCodeToApply || pendingReferralInput || '').trim().toUpperCase();
      if (applied && applied !== myCode && /^[A-Z0-9_-]{4,24}$/.test(applied)) {
        try {
          const refLookup = await getDoc(doc(db, 'referralCodes', applied));
          if (refLookup.exists()) {
            const ownerData = refLookup.data() as { ownerUid: string };
            if (ownerData.ownerUid && ownerData.ownerUid !== user.uid) {
              batch.set(doc(db, 'referrals', user.uid), {
                referrerUid: ownerData.ownerUid,
                referrerCode: applied,
                referredUid: user.uid,
                referredName: cleanName,
                bonusAmount: settings.referralBonusAmount || 50,
                status: 'pending',
                createdAt: now,
                updatedAt: now,
              });
            }
          }
        } catch {
          // Ignore invalid referral code silently during signup
        }
      }

      try {
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
      }
    },
    [pendingReferralInput, settings.referralBonusAmount]
  );

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', user.uid));
          setIsAdminDoc(adminSnap.exists());
          await ensureUserProfile(user);
        } catch {
          setIsAdminDoc(false);
        }
      } else {
        setProfile(null);
        setIsAdminDoc(false);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, [ensureUserProfile]);

  // Auto-seed catalog once when bootstrapped admin logs in and settings/global is absent
  useEffect(() => {
    if (!authReady || !isAdmin || !firebaseUser) return;
    void seedInitialPlatformData(firebaseUser.email || BOOTSTRAPPED_ADMIN_EMAIL).then((seeded) => {
      if (seeded) {
        notify('Initial catalog, digital services, micro jobs, and banners published to Firestore.', 'success');
      }
    });
  }, [authReady, isAdmin, firebaseUser, notify]);

  // Public real-time listeners (products, categories, jobs, banners, leaderboard, settings)
  useEffect(() => {
    const unsubs: Array<() => void> = [];

    const productsQuery = isAdmin
      ? query(collection(db, 'products'), orderBy('createdAt', 'desc'))
      : query(collection(db, 'products'), where('active', '==', true));

    unsubs.push(
      onSnapshot(
        productsQuery,
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Product);
          setProducts(list);
          setLoadingCatalog(false);
        },
        (error) => {
          setLoadingCatalog(false);
          handleFirestoreError(error, OperationType.LIST, 'products');
        }
      )
    );

    const catQuery = isAdmin
      ? query(collection(db, 'categories'), orderBy('sortOrder', 'asc'))
      : query(collection(db, 'categories'), where('active', '==', true));

    unsubs.push(
      onSnapshot(
        catQuery,
        (snap) => {
          const list = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }) as Category)
            .sort((a, b) => a.sortOrder - b.sortOrder);
          setCategories(list);
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'categories')
      )
    );

    const jobsQuery = isAdmin
      ? query(collection(db, 'jobs'), orderBy('createdAt', 'desc'))
      : query(collection(db, 'jobs'), where('active', '==', true));

    unsubs.push(
      onSnapshot(
        jobsQuery,
        (snap) => {
          setJobs(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as MicroJob));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'jobs')
      )
    );

    const bannersQuery = isAdmin
      ? query(collection(db, 'banners'), orderBy('displayOrder', 'asc'))
      : query(collection(db, 'banners'), where('enabled', '==', true));

    unsubs.push(
      onSnapshot(
        bannersQuery,
        (snap) => {
          const list = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }) as BannerAd)
            .sort((a, b) => a.displayOrder - b.displayOrder);
          setBanners(list);
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'banners')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'leaderboard'), where('totalEarned', '>=', 0), orderBy('totalEarned', 'desc')),
        (snap) => {
          setLeaderboard(snap.docs.map((d) => d.data() as LeaderboardEntry));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'leaderboard')
      )
    );

    unsubs.push(
      onSnapshot(
        doc(db, 'settings', 'global'),
        (snap) => {
          if (snap.exists()) {
            setSettings({ ...DEFAULT_SETTINGS, ...(snap.data() as SiteSettings) });
          }
        },
        (error) => handleFirestoreError(error, OperationType.GET, 'settings/global')
      )
    );

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [isAdmin]);

  // Authenticated user real-time listeners
  useEffect(() => {
    if (!authReady || !firebaseUser) {
      setOrders([]);
      setTransactions([]);
      setWithdrawals([]);
      setJobSubmissions([]);
      setNotifications([]);
      setPromoCodes([]);
      setReferrals([]);
      setVerificationPayments([]);
      return;
    }

    const uid = firebaseUser.uid;
    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(
        doc(db, 'users', uid),
        (snap) => {
          if (snap.exists()) {
            setProfile(snap.data() as UserProfile);
          }
        },
        (error) => handleFirestoreError(error, OperationType.GET, `users/${uid}`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'orders'), where('userId', '==', uid)),
        (snap) => {
          setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Order));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'orders')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'transactions'), where('userId', '==', uid)),
        (snap) => {
          setTransactions(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as WalletTransaction));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'transactions')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'withdrawals'), where('userId', '==', uid)),
        (snap) => {
          setWithdrawals(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as WithdrawalRequest));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'withdrawals')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'jobSubmissions'), where('userId', '==', uid)),
        (snap) => {
          setJobSubmissions(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as JobSubmission));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'jobSubmissions')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'notifications'), where('userId', 'in', ['all', uid])),
        (snap) => {
          setNotifications(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as NotificationItem));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'notifications')
      )
    );

    unsubs.push(
      onSnapshot(
        isAdmin ? collection(db, 'promoCodes') : query(collection(db, 'promoCodes'), where('active', '==', true)),
        (snap) => {
          setPromoCodes(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as PromoCode));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'promoCodes')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'referrals'), where('referrerUid', '==', uid)),
        (snap) => {
          setReferrals(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ReferralRecord));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'referrals')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'verificationPayments'), where('userId', '==', uid)),
        (snap) => {
          setVerificationPayments(
            snap.docs.map((d) => ({ id: d.id, ...d.data() }) as VerificationPayment)
          );
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'verificationPayments')
      )
    );

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, firebaseUser, isAdmin]);

  // Admin real-time listeners
  useEffect(() => {
    if (!authReady || !firebaseUser || !isAdmin) {
      setAllUsers([]);
      setAllOrders([]);
      setAllWithdrawals([]);
      setAllSubmissions([]);
      setAllReferrals([]);
      setAllVerificationPayments([]);
      setReleases([]);
      return;
    }

    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(
        collection(db, 'users'),
        (snap) => setAllUsers(snap.docs.map((d) => d.data() as UserProfile)),
        (error) => handleFirestoreError(error, OperationType.LIST, 'users')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'orders'),
        (snap) => setAllOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Order)),
        (error) => handleFirestoreError(error, OperationType.LIST, 'orders')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'withdrawals'),
        (snap) => setAllWithdrawals(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as WithdrawalRequest)),
        (error) => handleFirestoreError(error, OperationType.LIST, 'withdrawals')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'jobSubmissions'),
        (snap) => setAllSubmissions(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as JobSubmission)),
        (error) => handleFirestoreError(error, OperationType.LIST, 'jobSubmissions')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'referrals'),
        (snap) => setAllReferrals(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ReferralRecord)),
        (error) => handleFirestoreError(error, OperationType.LIST, 'referrals')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'verificationPayments'),
        (snap) =>
          setAllVerificationPayments(
            snap.docs.map((d) => ({ id: d.id, ...d.data() }) as VerificationPayment)
          ),
        (error) => handleFirestoreError(error, OperationType.LIST, 'verificationPayments')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'releases'),
        (snap) => setReleases(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ReleaseRecord)),
        (error) => handleFirestoreError(error, OperationType.LIST, 'releases')
      )
    );

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, firebaseUser, isAdmin]);

  const addToCart = useCallback(
    (product: Product, qty = 1) => {
      setCart((prev) => {
        const existing = prev.find((item) => item.product.id === product.id);
        if (existing) {
          return prev.map((item) =>
            item.product.id === product.id
              ? { ...item, quantity: Math.min(99, item.quantity + qty) }
              : item
          );
        }
        return [...prev, { product, quantity: qty }];
      });
      notify(`Added "${product.title}" to cart.`, 'success');
    },
    [notify]
  );

  const updateCartQty = useCallback((productId: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((item) => item.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity: Math.min(99, qty) } : item
      )
    );
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [cart]
  );
  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const unreadNotificationCount = useMemo(() => {
    if (!firebaseUser) return 0;
    return notifications.filter((n) => !(n.readBy || []).includes(firebaseUser.uid)).length;
  }, [notifications, firebaseUser]);

  const openDashboardTab = useCallback((tab: DashTab) => {
    setDashboardTab(tab);
    setActiveSection('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openJobsTab = useCallback((tab: JobsTab) => {
    setJobsTab(tab);
    setActiveSection(tab === 'leaderboard' ? 'leaderboard' : 'jobs');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openServiceGroup = useCallback((group: string) => {
    setServiceGroupFilter(group);
    setActiveSection('services');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const signInWithGoogle = useCallback(
    async (referralCode?: string) => {
      if (referralCode) setPendingReferralInput(referralCode.trim().toUpperCase());
      const cred = await signInWithPopup(auth, googleProvider);
      await ensureUserProfile(cred.user, referralCode);
      setAuthModalOpen(false);
      notify(`Signed in as ${cred.user.displayName || cred.user.email}.`, 'success');
    },
    [ensureUserProfile, notify]
  );

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      if (!cred.user.emailVerified) {
        await sendEmailVerification(cred.user);
        notify('Verification email sent. Please verify your inbox to unlock wallet and checkout actions.', 'info');
      } else {
        notify(`Welcome back, ${cred.user.displayName || cred.user.email}.`, 'success');
      }
      setAuthModalOpen(false);
    },
    [notify]
  );

  const registerWithEmail = useCallback(
    async (name: string, email: string, password: string, referralCode?: string) => {
      if (referralCode) setPendingReferralInput(referralCode.trim().toUpperCase());
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: name.trim().slice(0, 80) });
      await sendEmailVerification(cred.user);
      setAuthModalOpen(false);
      notify('Account created! Verify the link sent to your email, or use Google Sign-In for instant access.', 'info');
    },
    [notify]
  );

  const logout = useCallback(async () => {
    await signOut(auth);
    setActiveSection('home');
    notify('Signed out.', 'info');
  }, [notify]);

  const getIdToken = useCallback(async () => {
    if (!auth.currentUser) throw new Error('Please sign in first.');
    return auth.currentUser.getIdToken();
  }, []);

  const triggerSeedCatalog = useCallback(async () => {
    if (!isAdmin || !firebaseUser) return;
    const seeded = await seedInitialPlatformData(firebaseUser.email || BOOTSTRAPPED_ADMIN_EMAIL);
    if (seeded) {
      notify('Starter catalog, services, and jobs published.', 'success');
    } else {
      notify('Database already initialized with settings.', 'info');
    }
  }, [isAdmin, firebaseUser, notify]);

  return (
    <PlatformContext.Provider
      value={{
        authReady,
        firebaseUser,
        profile,
        isAdmin,
        activeSection,
        setActiveSection,
        dashboardTab,
        setDashboardTab,
        openDashboardTab,
        jobsTab,
        setJobsTab,
        openJobsTab,
        serviceGroupFilter,
        setServiceGroupFilter,
        openServiceGroup,
        unreadNotificationCount,
        authModalOpen,
        setAuthModalOpen,
        cartDrawerOpen,
        setCartDrawerOpen,
        supportModalOpen,
        setSupportModalOpen,
        paymentProofOpen,
        setPaymentProofOpen,
        policyModalOpen,
        setPolicyModalOpen,
        selectedProduct,
        setSelectedProduct,
        cart,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        cartTotal,
        cartCount,
        products,
        categories,
        jobs,
        banners,
        leaderboard,
        settings,
        orders,
        transactions,
        withdrawals,
        jobSubmissions,
        notifications,
        promoCodes,
        referrals,
        verificationPayments,
        allUsers,
        allOrders,
        allWithdrawals,
        allSubmissions,
        allReferrals,
        allVerificationPayments,
        releases,
        loadingCatalog,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        logout,
        getIdToken,
        toasts,
        notify,
        dismissToast,
        triggerSeedCatalog,
      }}
    >
      {children}
    </PlatformContext.Provider>
  );
}

export function usePlatform(): PlatformContextValue {
  const ctx = useContext(PlatformContext);
  if (!ctx) throw new Error('usePlatform must be used within PlatformProvider');
  return ctx;
}
