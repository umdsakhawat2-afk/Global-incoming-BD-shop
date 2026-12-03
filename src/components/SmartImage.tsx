import { useState } from 'react';
import { Package } from 'lucide-react';

interface SmartImageProps {
  src?: string;
  alt: string;
  className?: string;
  aspectClassName?: string;
}

export function SmartImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  aspectClassName = 'aspect-[4/3]',
}: SmartImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${aspectClassName} w-full bg-gradient-to-br from-[var(--brand-soft)] via-slate-50 to-amber-50 flex flex-col items-center justify-center p-4 text-center border border-slate-200/70`}
      >
        <Package className="w-8 h-8 text-[var(--brand-primary)]/80 mb-2" />
        <span className="text-xs font-medium text-slate-600 line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <div className={`${aspectClassName} w-full overflow-hidden bg-slate-100`}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={className}
      />
    </div>
  );
}
