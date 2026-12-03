import { useState } from 'react';
import { Check, Minus, Plus, ShieldCheck, ShoppingBag, X } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { SmartImage } from './SmartImage';

export function ProductDetailModal() {
  const { selectedProduct, setSelectedProduct, addToCart, setCartDrawerOpen, settings } = usePlatform();
  const [quantity, setQuantity] = useState(1);

  if (!selectedProduct) return null;

  const sym = settings.currencySymbol || '৳';
  const isService = selectedProduct.kind === 'service';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-3xl bg-white border border-slate-200 rounded-2xl overflow-hidden relative my-8 shadow-2xl">
        <button
          type="button"
          onClick={() => {
            setQuantity(1);
            setSelectedProduct(null);
          }}
          aria-label="Close product details"
          className="absolute top-4 right-4 z-10 p-2 rounded-lg bg-white/90 text-slate-600 hover:text-slate-900 border border-slate-200 shadow-sm"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="bg-slate-50 p-6 flex items-center justify-center">
            <SmartImage
              src={selectedProduct.imageUrl}
              alt={selectedProduct.title}
              aspectClassName="aspect-[4/3] rounded-xl overflow-hidden"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>{selectedProduct.serviceGroup || selectedProduct.category}</span>
                <span aria-hidden="true">·</span>
                <span>{isService ? 'Authorized Digital Service' : 'Retail Product'}</span>
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                {selectedProduct.title}
              </h2>

              <div className="flex items-baseline gap-3">
                <span className="text-2xl font-bold font-mono tabular-nums text-[var(--brand-text)]">
                  {sym}
                  {selectedProduct.price.toLocaleString()}
                </span>
                {selectedProduct.compareAtPrice && selectedProduct.compareAtPrice > selectedProduct.price && (
                  <span className="text-sm font-mono tabular-nums text-slate-400 line-through">
                    {sym}
                    {selectedProduct.compareAtPrice.toLocaleString()}
                  </span>
                )}
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">
                {selectedProduct.description}
              </p>

              {selectedProduct.features && selectedProduct.features.length > 0 && (
                <ul className="space-y-2 pt-2 border-t border-slate-100">
                  {selectedProduct.features.map((feat, idx) => (
                    <li key={idx} className="flex items-center gap-2.5 text-xs text-slate-700">
                      <Check className="w-3.5 h-3.5 text-[var(--brand-primary)] shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>
                  {isService ? `Delivery: ${selectedProduct.deliveryTime || '2-3 Days'}` : `Stock: ${selectedProduct.stock} units`}
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Verified Fulfillment
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center border border-slate-200 rounded-xl bg-slate-50">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="p-2.5 text-slate-600 hover:text-slate-900"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-9 text-center text-sm font-mono tabular-nums text-slate-900">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(25, q + 1))}
                    className="p-2.5 text-slate-600 hover:text-slate-900"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    addToCart(selectedProduct, quantity);
                    setSelectedProduct(null);
                    setCartDrawerOpen(true);
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Add to Cart
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
