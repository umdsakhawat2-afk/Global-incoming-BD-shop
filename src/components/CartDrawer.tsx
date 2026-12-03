import React, { useState } from 'react';
import { collection, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { Minus, Plus, ShoppingBag, Trash2, Wallet, X } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { SmartImage } from './SmartImage';

export function CartDrawer() {
  const {
    cartDrawerOpen,
    setCartDrawerOpen,
    cart,
    updateCartQty,
    removeFromCart,
    clearCart,
    cartTotal,
    firebaseUser,
    profile,
    settings,
    setAuthModalOpen,
    setActiveSection,
    notify,
  } = usePlatform();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [serviceTargetLink, setServiceTargetLink] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'wallet' | 'mobile_banking'>('cod');
  const [paymentTrxId, setPaymentTrxId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!cartDrawerOpen) return null;

  const sym = settings.currencySymbol || '৳';
  const hasService = cart.some((item) => item.product.kind === 'service');
  const hasPhysical = cart.some((item) => item.product.kind === 'product');
  const walletBalance = profile?.walletBalance ?? 0;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile) {
      setCartDrawerOpen(false);
      setAuthModalOpen(true);
      notify('Please sign in to place your order.', 'info');
      return;
    }
    if (!firebaseUser.emailVerified) {
      notify('Please verify your email or sign in with Google to place orders.', 'error');
      return;
    }
    if (cart.length === 0) return;
    if (cart.length > 25) {
      notify('Maximum 25 distinct line items per order.', 'error');
      return;
    }

    const nameVal = (customerName || profile.displayName || '').trim().slice(0, 100);
    const phoneVal = (customerPhone || profile.phone || '').trim().slice(0, 24);
    if (nameVal.length < 2 || phoneVal.length < 6) {
      notify('Enter a valid recipient name and phone number.', 'error');
      return;
    }

    if (paymentMethod === 'wallet' && walletBalance < cartTotal) {
      notify('Insufficient wallet balance for this checkout.', 'error');
      return;
    }

    if (paymentMethod === 'mobile_banking' && paymentTrxId.trim().length < 4) {
      notify('Enter your bKash or Binance Transaction ID.', 'error');
      return;
    }

    setSubmitting(true);
    const orderRef = doc(collection(db, 'orders'));
    const now = serverTimestamp();

    try {
      const batch = writeBatch(db);
      const orderPayload: Record<string, unknown> = {
        userId: firebaseUser.uid,
        customerName: nameVal,
        customerPhone: phoneVal,
        items: cart.map((entry) => ({
          productId: entry.product.id,
          title: entry.product.title.slice(0, 120),
          kind: entry.product.kind,
          price: entry.product.price,
          quantity: entry.quantity,
          imageUrl: entry.product.imageUrl.slice(0, 600),
        })),
        subtotal: cartTotal,
        totalAmount: cartTotal,
        paymentMethod,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      };

      if (shippingAddress.trim() || profile.address) {
        orderPayload.shippingAddress = (shippingAddress || profile.address || '').trim().slice(0, 300);
      }
      if (serviceTargetLink.trim()) {
        orderPayload.serviceTargetLink = serviceTargetLink.trim().slice(0, 300);
      }
      if (paymentTrxId.trim()) {
        orderPayload.paymentTrxId = paymentTrxId.trim().slice(0, 64);
      }

      batch.set(orderRef, orderPayload);

      if (paymentMethod === 'wallet') {
        batch.update(doc(db, 'users', firebaseUser.uid), {
          walletBalance: Number((walletBalance - cartTotal).toFixed(2)),
          totalSpent: Number(((profile.totalSpent ?? 0) + cartTotal).toFixed(2)),
          lastOrderId: orderRef.id,
          updatedAt: now,
        });

        batch.set(doc(collection(db, 'transactions')), {
          userId: firebaseUser.uid,
          type: 'purchase',
          amount: cartTotal,
          description: `Order checkout (${cart.length} item${cart.length > 1 ? 's' : ''})`.slice(0, 200),
          referenceId: orderRef.id,
          status: 'completed',
          createdAt: now,
        });
      }

      await batch.commit();
      clearCart();
      setCartDrawerOpen(false);
      setActiveSection('dashboard');
      notify(`Order #${orderRef.id.slice(0, 8).toUpperCase()} placed successfully!`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `orders/${orderRef.id}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex justify-end">
      <div className="w-full max-w-md bg-white border-l border-slate-200 h-full flex flex-col text-slate-900 shadow-2xl">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[var(--brand-primary)]" />
            <h2 className="text-base font-bold text-slate-900">Shopping Cart</h2>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close cart drawer"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {cart.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">Your cart is currently empty</p>
              <p className="text-xs text-slate-500">
                Browse products or digital service packages to get started.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-4">
                {cart.map(({ product, quantity }) => (
                  <div
                    key={product.id}
                    className="flex gap-3.5 pb-4 border-b border-slate-100 items-start"
                  >
                    <div className="w-16 shrink-0 rounded-xl overflow-hidden bg-slate-50 border border-slate-200/70">
                      <SmartImage src={product.imageUrl} alt={product.title} aspectClassName="aspect-[4/3]" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <h3 className="text-sm font-semibold text-slate-900 truncate">{product.title}</h3>
                      <p className="text-xs font-mono tabular-nums text-[var(--brand-text)] font-semibold">
                        {sym}
                        {product.price.toLocaleString()} each
                      </p>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => updateCartQty(product.id, quantity - 1)}
                          className="p-1 rounded-md border border-slate-200 text-slate-600 hover:text-slate-900 bg-slate-50"
                          aria-label="Decrease item quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-mono tabular-nums text-slate-900 w-6 text-center font-semibold">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(product.id, quantity + 1)}
                          className="p-1 rounded-md border border-slate-200 text-slate-600 hover:text-slate-900 bg-slate-50"
                          aria-label="Increase item quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFromCart(product.id)}
                          className="ml-auto p-1 text-slate-400 hover:text-rose-600"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleCheckout} className="space-y-4 pt-2">
                <h3 className="text-sm font-bold text-slate-900">Checkout Details</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={customerName || profile?.displayName || ''}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Recipient name"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Phone Number</label>
                    <input
                      type="tel"
                      required
                      maxLength={24}
                      value={customerPhone || profile?.phone || ''}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)]"
                    />
                  </div>
                </div>

                {hasPhysical && (
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Delivery Address</label>
                    <input
                      type="text"
                      required={hasPhysical}
                      maxLength={300}
                      value={shippingAddress || profile?.address || ''}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      placeholder="House, Road, Area, Dhaka / City"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)]"
                    />
                  </div>
                )}

                {hasService && (
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">
                      Page / Channel / Brief URL (Authorized Public Link Only)
                    </label>
                    <input
                      type="text"
                      required={hasService}
                      maxLength={300}
                      value={serviceTargetLink}
                      onChange={(e) => setServiceTargetLink(e.target.value)}
                      placeholder="https://facebook.com/yourbrandpage"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)]"
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <label className="block text-xs text-slate-600">Payment Method</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'cod', label: 'Cash / COD' },
                        { id: 'mobile_banking', label: 'bKash / Binance' },
                        { id: 'wallet', label: 'Wallet' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPaymentMethod(m.id)}
                        className={`py-2 px-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                          paymentMethod === m.id
                            ? 'bg-[var(--brand-soft)] border-[var(--brand-primary)] text-[var(--brand-text)]'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                  {paymentMethod === 'wallet' && (
                    <p className="text-xs text-slate-600 flex items-center gap-1.5">
                      <Wallet className="w-3.5 h-3.5 text-[var(--brand-primary)]" />
                      Available Balance:{' '}
                      <span className="font-mono tabular-nums font-bold text-slate-900">
                        {sym}
                        {walletBalance.toLocaleString()}
                      </span>
                    </p>
                  )}
                  {paymentMethod === 'mobile_banking' && (
                    <div className="space-y-2">
                      {(settings.payoutBkashNumber || settings.payoutBinanceId) && (
                        <div className="p-2.5 rounded-xl bg-[var(--brand-soft)] border border-[var(--brand-border)] text-[11px] text-slate-700 space-y-1">
                          {settings.payoutBkashNumber && (
                            <div>
                              bKash: <span className="font-mono font-bold text-slate-900">{settings.payoutBkashNumber}</span>
                            </div>
                          )}
                          {settings.payoutBinanceId && (
                            <div>
                              Binance Pay: <span className="font-mono font-bold text-slate-900">{settings.payoutBinanceId}</span>
                            </div>
                          )}
                        </div>
                      )}
                      <input
                        type="text"
                        required
                        maxLength={64}
                        value={paymentTrxId}
                        onChange={(e) => setPaymentTrxId(e.target.value)}
                        placeholder="Enter bKash TrxID or Binance Order ID"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)]"
                      />
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">Total Payable</span>
                    <span className="text-lg font-bold font-mono tabular-nums text-[var(--brand-text)]">
                      {sym}
                      {cartTotal.toLocaleString()}
                    </span>
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 px-4 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? 'Confirming Order...' : 'Complete Checkout'}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
