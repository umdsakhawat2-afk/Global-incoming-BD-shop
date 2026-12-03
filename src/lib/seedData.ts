import { doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export const ASSET_IMAGES = {
  heroStudio: '/src/assets/images/hero_commerce_studio_1796199101653.jpg',
  smartwatch: '/src/assets/images/product_smartwatch_pro_1796199102261.jpg',
  headphones: '/src/assets/images/product_wireless_audio_1796199101264.jpg',
  creatorKit: '/src/assets/images/product_creator_bundle_1796199102470.jpg',
  digitalAgency: '/src/assets/images/service_digital_agency_1796199103339.jpg',
  partnerBanner: '/src/assets/images/banner_partner_showcase_1796199104652.jpg',
} as const;

export async function seedInitialPlatformData(adminEmail: string): Promise<boolean> {
  try {
    const settingsRef = doc(db, 'settings', 'global');
    const existing = await getDoc(settingsRef);
    if (existing.exists()) {
      return false;
    }

    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.set(settingsRef, {
      siteName: 'GLOBAL INCOMING BD SHOP',
      tagline: 'SHOP • EARN • DIGITAL SERVICES',
      announcementText: 'Verified micro-task payouts every 24 hours · Free Dhaka delivery on orders above ৳3,000',
      announcementEnabled: true,
      referralBonusAmount: 50,
      dailyTargetCount: 3,
      dailyTargetBonus: 60,
      minWithdrawalAmount: 100,
      verificationSubscriptionEnabled: false,
      homeTheme: 'emerald',
      currencySymbol: '৳',
      supportEmail: adminEmail,
      supportPhone: '+880 1700-000000',
      maintenanceMode: false,
      updatedAt: now,
    });

    const categories = [
      { id: 'cat_wearables', name: 'Smart Wearables', slug: 'smart-wearables', type: 'product', description: 'Precision watches and everyday connected tech', sortOrder: 1, active: true },
      { id: 'cat_audio', name: 'Studio Audio', slug: 'studio-audio', type: 'product', description: 'Wireless headphones and acoustic hardware', sortOrder: 2, active: true },
      { id: 'cat_creator_gear', name: 'Creator Gear', slug: 'creator-gear', type: 'product', description: 'Cameras, microphones, and desk workstations', sortOrder: 3, active: true },
      { id: 'cat_digital_growth', name: 'Social & Growth Services', slug: 'social-growth-services', type: 'service', description: 'Authorized social media strategy, optimization, and ads management', sortOrder: 4, active: true },
      { id: 'cat_creative_studio', name: 'Creative & Video Studio', slug: 'creative-video-studio', type: 'service', description: 'Graphic design, brand identity, and 4K video editing', sortOrder: 5, active: true },
    ];

    for (const { id, ...categoryData } of categories) {
      batch.set(doc(db, 'categories', id), { ...categoryData, createdAt: now });
    }

    const products = [
      {
        id: 'prod_chrono_titanium',
        title: 'Apex Titanium Smartwatch Series 4',
        slug: 'apex-titanium-smartwatch-series-4',
        category: 'Smart Wearables',
        kind: 'product',
        price: 8950,
        compareAtPrice: 10500,
        stock: 28,
        deliveryTime: '24–48 Hours',
        imageUrl: ASSET_IMAGES.smartwatch,
        description: 'Brushed obsidian titanium case with woven breathable strap, dual-band GPS, 10-day endurance battery, and crisp AMOLED sapphire display.',
        features: ['Grade-5 Titanium Bezel', '10-Day Battery Life', '5ATM Water Resistance', '1-Year Official Warranty'],
        active: true,
        featured: true,
      },
      {
        id: 'prod_aether_headphones',
        title: 'Aether Studio ANC Wireless Headphones',
        slug: 'aether-studio-anc-headphones',
        category: 'Studio Audio',
        kind: 'product',
        price: 6450,
        compareAtPrice: 7800,
        stock: 34,
        deliveryTime: '24–48 Hours',
        imageUrl: ASSET_IMAGES.headphones,
        description: 'Reference-grade 40mm planar drivers housed in anodized navy aluminum yokes with adaptive hybrid noise cancellation and USB-C lossless audio.',
        features: ['45dB Hybrid ANC', '60-Hour Playback', 'Machined Aluminum Hinges', 'Multi-Device Bluetooth 5.4'],
        active: true,
        featured: true,
      },
      {
        id: 'prod_creator_kit',
        title: 'Creator 4K Mirror & Studio Mic Bundle',
        slug: 'creator-4k-mirror-studio-mic-bundle',
        category: 'Creator Gear',
        kind: 'product',
        price: 44900,
        compareAtPrice: 48500,
        stock: 12,
        deliveryTime: '2–3 Business Days',
        imageUrl: ASSET_IMAGES.creatorKit,
        description: 'Complete content production kit combining an APS-C 4K mirrorless body, 35mm f/1.8 prime lens, and broadcast dynamic USB/XLR microphone.',
        features: ['4K 60fps 10-bit Capture', '35mm f/1.8 Prime Lens', 'Broadcast Dynamic Mic', 'Official Store Warranty'],
        active: true,
        featured: true,
      },
      {
        id: 'prod_workstation_hub',
        title: 'Pro Desk Studio Audio & Control Bundle',
        slug: 'pro-desk-studio-audio-control-bundle',
        category: 'Creator Gear',
        kind: 'product',
        price: 18900,
        compareAtPrice: 21500,
        stock: 16,
        deliveryTime: '2–3 Business Days',
        imageUrl: ASSET_IMAGES.heroStudio,
        description: 'Curated desk setup kit including tactile low-profile mechanical keyboard, 2-channel USB-C audio interface, and heavy felt desk mat.',
        features: ['Low-Latency Audio Interface', 'Hot-Swap Tactile Keyboard', 'Studio Boom Arm Included', '3-Year Hardware Support'],
        active: true,
        featured: false,
      },
      // Legitimate Digital Services across all 8 groups
      {
        id: 'srv_facebook_ads',
        title: 'Facebook Page Optimization & Meta Ads Setup',
        slug: 'facebook-page-optimization-meta-ads',
        category: 'Social & Growth Services',
        kind: 'service',
        serviceGroup: 'Facebook Services',
        price: 2500,
        compareAtPrice: 3200,
        stock: 999,
        deliveryTime: '3 Business Days',
        imageUrl: ASSET_IMAGES.digitalAgency,
        description: 'Authorized Business Manager setup, Pixel conversion tracking, audience segmentation, and 3 ad creative templates tailored for your brand.',
        features: ['Official Meta Pixel Audit', '3 Custom Ad Creatives', 'Target Audience Blueprint', 'Zero Policy Violations'],
        active: true,
        featured: true,
      },
      {
        id: 'srv_youtube_seo',
        title: 'YouTube Channel SEO & Retention Audit',
        slug: 'youtube-channel-seo-retention-audit',
        category: 'Social & Growth Services',
        kind: 'service',
        serviceGroup: 'YouTube Services',
        price: 2200,
        compareAtPrice: 2800,
        stock: 999,
        deliveryTime: '48 Hours',
        imageUrl: ASSET_IMAGES.creatorKit,
        description: 'Comprehensive organic channel growth blueprint covering keyword research, title hooks, chapter structuring, and 4 high-CTR custom thumbnails.',
        features: ['10 Keyword Video Blueprints', '4 High-CTR Thumbnails', 'End-Screen & Card Setup', '100% Organic Compliance'],
        active: true,
        featured: false,
      },
      {
        id: 'srv_tiktok_reels',
        title: 'TikTok Short-Form Editing & Hook Pack (5 Videos)',
        slug: 'tiktok-short-form-editing-hook-pack',
        category: 'Creative & Video Studio',
        kind: 'service',
        serviceGroup: 'TikTok Services',
        price: 1800,
        compareAtPrice: 2400,
        stock: 999,
        deliveryTime: '72 Hours',
        imageUrl: ASSET_IMAGES.digitalAgency,
        description: 'Crisp vertical 9:16 motion editing with animated kinetic captions, sound design, and pacing hooks engineered for organic retention.',
        features: ['5 Edited Vertical Reels', 'Custom Kinetic Captions', 'Licensed Audio Mastering', '2 Revision Rounds'],
        active: true,
        featured: false,
      },
      {
        id: 'srv_tiktok_promo_1k',
        title: 'TikTok Creator Promotion Campaign (1,000 Audience Reach + Likes)',
        slug: 'tiktok-creator-promotion-1000-reach',
        category: 'Social & Growth Services',
        kind: 'service',
        serviceGroup: 'TikTok Services',
        price: 100,
        stock: 999,
        deliveryTime: '24–48 Hours',
        imageUrl: ASSET_IMAGES.digitalAgency,
        description: 'Authorized TikTok content promotion using your public profile link to drive organic reach and engagement—no account access or passwords ever requested.',
        features: ['1,000 Audience Campaign Tier', 'Engagement Optimization', 'Public Profile URL Only', 'No Password Required'],
        active: true,
        featured: false,
      },
      {
        id: 'srv_tiktok_promo_2k',
        title: 'TikTok Creator Promotion Campaign (2,000 Audience Reach Tier)',
        slug: 'tiktok-creator-promotion-2000-reach',
        category: 'Social & Growth Services',
        kind: 'service',
        serviceGroup: 'TikTok Services',
        price: 150,
        stock: 999,
        deliveryTime: '24–48 Hours',
        imageUrl: ASSET_IMAGES.digitalAgency,
        description: 'Expanded TikTok promotional reach package for creators and brands using only your public TikTok link.',
        features: ['2,000 Audience Campaign Tier', 'Targeted Tag & Caption Boost', 'Public Profile URL Only', '24–48h Turnaround'],
        active: true,
        featured: false,
      },
      {
        id: 'srv_instagram_brand',
        title: 'Instagram Brand Grid & Carousel Kit (12 Posts)',
        slug: 'instagram-brand-grid-carousel-kit',
        category: 'Creative & Video Studio',
        kind: 'service',
        serviceGroup: 'Instagram Services',
        price: 2000,
        compareAtPrice: 2600,
        stock: 999,
        deliveryTime: '3 Business Days',
        imageUrl: ASSET_IMAGES.partnerBanner,
        description: 'Cohesive editorial Instagram feed layout with 12 bespoke Canva/Figma post templates, bio optimization, and highlight cover icons.',
        features: ['12 Editable Brand Templates', 'Story Highlight Icons', 'Hashtag & Bio Strategy', 'Source Files Included'],
        active: true,
        featured: false,
      },
      {
        id: 'srv_digital_marketing',
        title: 'Full-Funnel Digital Marketing & Analytics Plan',
        slug: 'full-funnel-digital-marketing-plan',
        category: 'Social & Growth Services',
        kind: 'service',
        serviceGroup: 'Digital Marketing',
        price: 4500,
        compareAtPrice: 5500,
        stock: 999,
        deliveryTime: '5 Business Days',
        imageUrl: ASSET_IMAGES.heroStudio,
        description: 'End-to-end e-commerce growth strategy combining Google Analytics 4 conversion funnels, search keyword mapping, and retention email flows.',
        features: ['GA4 Event Mapping', '30-Day Campaign Calendar', 'Search & Social Funnel', 'Weekly KPI Sheet'],
        active: true,
        featured: true,
      },
      {
        id: 'srv_graphic_design',
        title: 'Complete Brand Identity & Packaging Design',
        slug: 'complete-brand-identity-packaging-design',
        category: 'Creative & Video Studio',
        kind: 'service',
        serviceGroup: 'Graphic Design',
        price: 3800,
        compareAtPrice: 4600,
        stock: 999,
        deliveryTime: '4 Business Days',
        imageUrl: ASSET_IMAGES.partnerBanner,
        description: 'Bespoke vector logo suite, typography system, color specification, and print-ready product packaging dielines for modern retail brands.',
        features: ['Primary & Secondary Marks', 'Print-Ready Vector PDF/SVG', 'Brand Guidelines Deck', 'Commercial License'],
        active: true,
        featured: false,
      },
      {
        id: 'srv_video_editing',
        title: '4K Commercial Product Video & Color Grade',
        slug: '4k-commercial-product-video-color-grade',
        category: 'Creative & Video Studio',
        kind: 'service',
        serviceGroup: 'Video Editing',
        price: 3200,
        compareAtPrice: 4000,
        stock: 999,
        deliveryTime: '3–4 Business Days',
        imageUrl: ASSET_IMAGES.digitalAgency,
        description: 'Studio-grade editing of your raw footage with DaVinci Resolve color grading, motion lower-thirds, and clean multi-platform exports.',
        features: ['Up to 3 Min 4K Master', 'DaVinci Color Grading', 'Motion Lower-Thirds', '16:9 & 9:16 Exports'],
        active: true,
        featured: false,
      },
      {
        id: 'srv_other_web',
        title: 'Custom Storefront Landing Page & Domain Setup',
        slug: 'custom-storefront-landing-page-setup',
        category: 'Social & Growth Services',
        kind: 'service',
        serviceGroup: 'Other Digital Services',
        price: 5500,
        compareAtPrice: 6900,
        stock: 999,
        deliveryTime: '5 Business Days',
        imageUrl: ASSET_IMAGES.heroStudio,
        description: 'High-converting responsive product landing page with SSL configuration, DNS routing, and Speed Insights optimization.',
        features: ['Responsive Mobile Layout', 'SSL & Custom Domain Setup', 'SEO Meta & OpenGraph', '7-Day Post-Launch Support'],
        active: true,
        featured: false,
      },
    ];

    for (const { id, ...productData } of products) {
      batch.set(doc(db, 'products', id), { ...productData, createdAt: now, updatedAt: now });
    }

    const jobs = [
      {
        id: 'job_typing_01',
        title: 'Catalog Product Description Transcription',
        moduleType: 'typing',
        description: 'Transcribe the exact product specification paragraph below with 100% accuracy to qualify for review.',
        instructions: 'Type the passage carefully without extra spaces or typos. Server verifies accuracy before queuing admin approval.',
        rewardAmount: 25,
        targetText: 'Global Incoming BD Shop delivers verified electronics and authorized digital services across Bangladesh.',
        maxCompletions: 500,
        completedCount: 12,
        active: true,
      },
      {
        id: 'job_quiz_01',
        title: 'E-Commerce & Digital Safety Knowledge Quiz',
        moduleType: 'quiz',
        description: 'Answer this short compliance question correctly to earn an instant wallet reward.',
        instructions: 'Select the single accurate option and submit to claim your reward once.',
        rewardAmount: 30,
        quizQuestion: 'Which practice guarantees legitimate digital marketing growth for a business page?',
        quizOptions: [
          'Sharing personal account passwords with third parties',
          'Authorized Meta Business Manager optimization and original content',
          'Using automated spam comments on random profiles',
          'Buying unverified personal login credentials',
        ],
        correctOptionIndex: 1,
        maxCompletions: 1000,
        completedCount: 28,
        active: true,
      },
      {
        id: 'job_math_01',
        title: 'Order Margin & Discount Calculation Challenge',
        moduleType: 'math',
        description: 'Solve the retail pricing equation accurately to claim an instant wallet reward.',
        instructions: 'Compute the exact integer answer and submit.',
        rewardAmount: 20,
        mathExpression: '450 + 275',
        mathAnswer: '725',
        maxCompletions: 1000,
        completedCount: 41,
        active: true,
      },
      {
        id: 'job_micro_01',
        title: 'Storefront UX Review & Product Feedback',
        moduleType: 'micro_task',
        description: 'Browse two product detail pages in our catalog and write a helpful 2-sentence buyer insight.',
        instructions: 'Submit your honest feedback text and optional reference URL. Admin reviews within 24 hours.',
        rewardAmount: 45,
        maxCompletions: 300,
        completedCount: 9,
        active: true,
      },
    ];

    for (const { id, ...jobData } of jobs) {
      batch.set(doc(db, 'jobs', id), { ...jobData, createdAt: now, updatedAt: now });
    }

    const banners = [
      {
        id: 'banner_mid_digital',
        title: 'Authorized Digital Agency Packages',
        subtitle: 'Launch Meta campaigns, 4K brand reels, and SEO-ready channels with transparent turnaround.',
        imageUrl: ASSET_IMAGES.digitalAgency,
        linkUrl: '#services',
        position: 'mid_catalog',
        displayOrder: 1,
        enabled: true,
      },
      {
        id: 'banner_bottom_partner',
        title: 'Partner Brand Showcase — Q4 Studio Collection',
        subtitle: 'Explore curated hardware and bespoke packaging built for modern Bangladeshi creators and retail brands.',
        imageUrl: ASSET_IMAGES.partnerBanner,
        linkUrl: '#shop',
        position: 'bottom_showcase',
        displayOrder: 1,
        enabled: true,
      },
    ];

    for (const { id, ...bannerData } of banners) {
      batch.set(doc(db, 'banners', id), { ...bannerData, createdAt: now, updatedAt: now });
    }

    batch.set(doc(db, 'notifications', 'notif_welcome_all'), {
      userId: 'all',
      title: 'Welcome to GLOBAL INCOMING BD SHOP',
      message: 'Shop electronics, book legitimate digital services, and complete micro jobs to earn directly to your wallet.',
      type: 'info',
      readBy: [],
      createdAt: now,
    });

    batch.set(doc(db, 'releases', 'release_v1_0_0'), {
      version: '1.0.0',
      notes: 'Initial production release with Firestore real-time sync, Micro Jobs, Digital Services, and Admin Source Manager.',
      createdBy: adminEmail,
      createdAt: now,
    });

    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedInitialPlatformData');
  }
}
