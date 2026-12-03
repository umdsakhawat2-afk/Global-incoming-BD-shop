import { useEffect, useMemo, useState } from 'react';
import { Clock, ShieldCheck, ShoppingBag } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { DIGITAL_SERVICE_GROUPS } from '../types/domain';
import { SmartImage } from './SmartImage';

export function DigitalServicesView() {
  const {
    products,
    settings,
    serviceGroupFilter,
    setServiceGroupFilter,
    addToCart,
    setSelectedProduct,
  } = usePlatform();

  const [activeGroup, setActiveGroup] = useState<string>(serviceGroupFilter || 'All');
  const sym = settings.currencySymbol || '৳';

  useEffect(() => {
    if (serviceGroupFilter) {
      setActiveGroup(serviceGroupFilter);
    }
  }, [serviceGroupFilter]);

  const serviceItems = useMemo(
    () => products.filter((p) => p.kind === 'service'),
    [products]
  );

  const visibleGroups = useMemo(
    () =>
      activeGroup === 'All'
        ? DIGITAL_SERVICE_GROUPS
        : DIGITAL_SERVICE_GROUPS.filter((g) => g === activeGroup),
    [activeGroup]
  );

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-5 pb-28 space-y-7">
      <div className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-7 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Digital Services Hub</h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Professional campaign setup, content optimization, graphic design, and video post-production.
            We strictly deliver authorized, policy-compliant services—never personal accounts, credentials, or unauthorized access.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-violet-700 bg-violet-50 border border-violet-200 px-4 py-2.5 rounded-xl shrink-0">
          <ShieldCheck className="w-4 h-4 text-violet-600 shrink-0" />
          100% Authorized Brand &amp; Creator Services
        </div>
      </div>

      {/* Group Selector Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {['All', ...DIGITAL_SERVICE_GROUPS].map((group) => (
          <button
            key={group}
            type="button"
            onClick={() => {
              setActiveGroup(group);
              setServiceGroupFilter(group);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeGroup === group
                ? 'bg-[var(--brand-deep)] text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            {group}
          </button>
        ))}
      </div>

      {/* Separate Sections per Digital Service Group */}
      <div className="space-y-8">
        {visibleGroups.map((group) => {
          const items = serviceItems.filter(
            (s) => (s.serviceGroup || 'Other Digital Services') === group
          );
          return (
            <section key={group} className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">{group}</h2>
                <span className="text-xs font-mono text-slate-500">
                  {items.length} package{items.length === 1 ? '' : 's'}
                </span>
              </div>

              {items.length === 0 ? (
                <div className="p-5 rounded-2xl bg-white border border-slate-200 text-xs sm:text-sm text-slate-500">
                  No active packages currently listed under {group}. Administrators can publish packages in real time from Product Management.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {items.map((item) => (
                    <article
                      key={item.id}
                      className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden flex flex-col shadow-sm hover:border-[var(--brand-primary)] transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedProduct(item)}
                        className="block w-full bg-slate-50 cursor-pointer"
                      >
                        <SmartImage src={item.imageUrl} alt={item.title} aspectClassName="aspect-[16/9]" />
                      </button>

                      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <Clock className="w-3.5 h-3.5 text-[var(--brand-text)]" />
                            <span>Turnaround: {item.deliveryTime || '3 Business Days'}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedProduct(item)}
                            className="text-left block w-full cursor-pointer"
                          >
                            <h3 className="text-base font-bold text-slate-900 hover:text-[var(--brand-text)] transition-colors">
                              {item.title}
                            </h3>
                          </button>
                          <p className="text-xs text-slate-600 line-clamp-2">{item.description}</p>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                          <span className="text-lg font-extrabold font-mono tabular-nums text-[var(--brand-text)]">
                            {sym}
                            {item.price.toLocaleString()}
                          </span>
                          <button
                            type="button"
                            onClick={() => addToCart(item, 1)}
                            className="px-3.5 py-2 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            Order Service
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
