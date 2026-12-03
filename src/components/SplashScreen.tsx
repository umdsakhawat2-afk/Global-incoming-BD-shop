import { useEffect, useState } from 'react';
import { ShieldCheck, Sparkles, TrendingUp } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';

export function BrandEmblem({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const dim =
    size === 'lg' ? 'w-24 h-24' : size === 'sm' ? 'w-11 h-11' : 'w-14 h-14';
  const iconDim =
    size === 'lg' ? 'w-11 h-11' : size === 'sm' ? 'w-5 h-5' : 'w-7 h-7';

  return (
    <div
      className={`${dim} rounded-full bg-gradient-to-br from-[var(--brand-light)] via-[var(--brand-primary)] to-[var(--brand-dark)] p-[3px] shadow-[0_6px_22px_rgba(5,150,105,0.42)] ring-2 ring-amber-300/90 flex items-center justify-center shrink-0`}
    >
      <div className="w-full h-full rounded-full bg-gradient-to-br from-[var(--brand-light)] to-[var(--brand-deep)] flex items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.35),transparent_60%)]" />
        <TrendingUp className={`${iconDim} text-white drop-shadow relative z-10`} strokeWidth={2.6} />
      </div>
    </div>
  );
}

export function SplashScreen() {
  const { settings } = usePlatform();
  const [visible, setVisible] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('gibd_splash_seen') !== '1';
    } catch {
      return false;
    }
  });
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (!visible) return;
    const fadeTimer = window.setTimeout(() => setFading(true), 1150);
    const doneTimer = window.setTimeout(() => {
      setVisible(false);
      try {
        sessionStorage.setItem('gibd_splash_seen', '1');
      } catch {
        // Ignore storage restriction
      }
    }, 1450);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [visible]);

  if (!visible) return null;

  const dismissNow = () => {
    setVisible(false);
    try {
      sessionStorage.setItem('gibd_splash_seen', '1');
    } catch {
      // Ignore storage restriction
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={dismissNow}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') dismissNow();
      }}
      aria-label={`Enter ${settings.siteName}`}
      className={`fixed inset-0 z-[70] bg-gradient-to-b from-[var(--brand-light)] via-[var(--brand-primary)] to-[var(--brand-dark)] flex flex-col items-center justify-center p-6 text-white transition-opacity duration-300 cursor-pointer ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="relative flex flex-col items-center text-center max-w-sm w-full space-y-6">
        <div className="relative flex items-center justify-center">
          <div className="w-36 h-36 rounded-full bg-white/15 blur-xl absolute" />
          <div className="w-32 h-32 rounded-full border border-white/25 flex items-center justify-center bg-white/10 backdrop-blur-sm">
            <BrandEmblem size="lg" />
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow-sm">
            {settings.siteName}
          </h1>
          <div className="w-24 h-0.5 bg-gradient-to-r from-transparent via-amber-200 to-transparent mx-auto" />
          <p className="text-sm font-medium text-white/90">{settings.tagline}</p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 border border-white/25 text-xs font-medium text-white">
            <ShieldCheck className="w-3.5 h-3.5" />
            Secure &amp; Trusted
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 border border-white/25 text-xs font-medium text-white">
            Work-to-Earn
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 border border-white/25 text-xs font-medium text-white">
            <Sparkles className="w-3.5 h-3.5" />
            Digital Services
          </span>
        </div>

        <div className="w-48 h-1.5 rounded-full bg-white/25 overflow-hidden">
          <div className="h-full rounded-full bg-gradient-to-r from-white via-amber-200 to-white animate-splash-progress" />
        </div>
      </div>
    </div>
  );
}
