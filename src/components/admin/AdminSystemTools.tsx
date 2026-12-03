import React, { useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Send,
  Smartphone,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { db, handleFirestoreError, OperationType, storage, testConnection } from '../../lib/firebase';
import { ASSET_IMAGES } from '../../lib/seedData';
import { HOME_THEME_PALETTES } from '../../lib/theme';
import type { BannerAd, HomeThemeId, ReferralRecord, UserProfile, VerificationPayment } from '../../types/domain';

export function AdminReferralsPanel() {
  const { allReferrals, allVerificationPayments, allUsers, settings, notify } = usePlatform();
  const sym = settings.currencySymbol || '৳';
  const [refBonus, setRefBonus] = useState(String(settings.referralBonusAmount));
  const [dailyCount, setDailyCount] = useState(String(settings.dailyTargetCount));
  const [dailyBonus, setDailyBonus] = useState(String(settings.dailyTargetBonus));
  const [verifSuggested, setVerifSuggested] = useState(String(settings.verificationFeeSuggested ?? 100));
  const [verificationEnabled, setVerificationEnabled] = useState(
    settings.verificationSubscriptionEnabled === true
  );

  useEffect(() => {
    setRefBonus(String(settings.referralBonusAmount));
    setDailyCount(String(settings.dailyTargetCount));
    setDailyBonus(String(settings.dailyTargetBonus));
    setVerifSuggested(String(settings.verificationFeeSuggested ?? 100));
    setVerificationEnabled(settings.verificationSubscriptionEnabled === true);
  }, [settings]);

  const saveReferralSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateDoc(doc(db, 'settings', 'global'), {
        referralBonusAmount: Math.max(0, Number(refBonus || 0)),
        dailyTargetCount: Math.max(1, Number(dailyCount || 1)),
        dailyTargetBonus: Math.max(0, Number(dailyBonus || 0)),
        verificationFeeSuggested: Math.max(0, Number(verifSuggested || 0)),
        verificationSubscriptionEnabled: verificationEnabled,
        updatedAt: serverTimestamp(),
      });
      notify('Referral, daily target & verification subscription settings updated.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'settings/global');
    }
  };

  const approveReferral = async (r: ReferralRecord) => {
    try {
      const now = serverTimestamp();
      const batch = writeBatch(db);
      const userSnap = await getDoc(doc(db, 'users', r.referrerUid));
      if (userSnap.exists()) {
        const u = userSnap.data() as UserProfile;
        const newBal = Number(((u.walletBalance ?? 0) + r.bonusAmount).toFixed(2));
        const newEarned = Number(((u.totalEarned ?? 0) + r.bonusAmount).toFixed(2));
        batch.update(doc(db, 'users', r.referrerUid), {
          walletBalance: newBal,
          totalEarned: newEarned,
          updatedAt: now,
        });
        batch.update(doc(db, 'leaderboard', r.referrerUid), {
          totalEarned: newEarned,
          updatedAt: now,
        });
      }
      batch.update(doc(db, 'referrals', r.id), {
        status: 'credited',
        updatedAt: now,
      });
      batch.set(doc(collection(db, 'transactions')), {
        userId: r.referrerUid,
        type: 'referral',
        amount: r.bonusAmount,
        description: `Referral bonus for ${r.referredName}`,
        referenceId: r.id,
        status: 'completed',
        createdAt: now,
      });
      await batch.commit();
      notify('Referral bonus credited.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `referrals/${r.id}`);
    }
  };

  const reviewVerificationPayment = async (vp: VerificationPayment, approve: boolean) => {
    try {
      const now = serverTimestamp();
      const batch = writeBatch(db);
      batch.update(doc(db, 'verificationPayments', vp.id), {
        status: approve ? 'approved' : 'rejected',
        updatedAt: now,
      });
      const userSnap = await getDoc(doc(db, 'users', vp.userId));
      if (userSnap.exists()) {
        const u = userSnap.data() as UserProfile;
        if (approve) {
          const newPaid = Number(((u.verificationFeePaid ?? 0) + vp.amount).toFixed(2));
          batch.update(doc(db, 'users', vp.userId), {
            verificationStatus: 'verified',
            verificationFeePaid: newPaid,
            updatedAt: now,
          });
        } else if (u.verificationStatus !== 'verified') {
          batch.update(doc(db, 'users', vp.userId), {
            verificationStatus: 'unverified',
            updatedAt: now,
          });
        }
      }
      batch.set(doc(collection(db, 'notifications')), {
        userId: vp.userId,
        title: approve ? 'Verification Fee Approved' : 'Verification Fee Rejected',
        message: approve
          ? `Your verification payment of ${sym}${vp.amount} has been confirmed. Your account is now verified.`
          : `Your verification payment of ${sym}${vp.amount} was declined. Please check your transaction ID and retry.`,
        type: 'info',
        readBy: [],
        createdAt: now,
      });
      await batch.commit();
      notify(approve ? 'Verification payment approved.' : 'Verification payment rejected.', 'info');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `verificationPayments/${vp.id}`);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={saveReferralSettings}
        className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4 shadow-sm"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Referral Bonus ({sym})</label>
            <input
              type="number"
              min={0}
              value={refBonus}
              onChange={(e) => setRefBonus(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Daily Target Tasks</label>
            <input
              type="number"
              min={1}
              value={dailyCount}
              onChange={(e) => setDailyCount(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Daily Bonus ({sym})</label>
            <input
              type="number"
              min={0}
              value={dailyBonus}
              onChange={(e) => setDailyBonus(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Suggested Verif. Fee ({sym})</label>
            <input
              type="number"
              min={0}
              value={verifSuggested}
              onChange={(e) => setVerifSuggested(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={verificationEnabled}
              onChange={(e) => setVerificationEnabled(e.target.checked)}
              className="w-4 h-4 accent-[var(--brand-primary)]"
            />
            <span>
              Enable Verify / Verification Fee Subscription for Users{' '}
              <span className="font-normal text-slate-500">
                ({verificationEnabled ? 'ON — shown in member dashboard' : 'OFF — hidden until turned on'})
              </span>
            </span>
          </label>

          <button
            type="submit"
            className="py-2.5 px-4 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-semibold cursor-pointer shadow-sm"
          >
            Save Rules
          </button>
        </div>
      </form>

      {(verificationEnabled || allVerificationPayments.length > 0) && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-3 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900">
              Verification Fee Payments ({allVerificationPayments.length})
            </h3>
            <span
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                verificationEnabled
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-100 text-slate-600 border border-slate-200'
              }`}
            >
              {verificationEnabled ? 'Subscription Active' : 'Subscription Turned Off'}
            </span>
          </div>
          {allVerificationPayments.length === 0 ? (
            <p className="text-sm text-slate-500">No verification fee submissions yet.</p>
          ) : (
            allVerificationPayments.map((vp) => {
              const member = allUsers.find((u) => u.uid === vp.userId);
              return (
                <div key={vp.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 border-b border-slate-100 text-xs">
                  <div className="min-w-0">
                    <div className="text-slate-900 font-semibold">
                      {vp.userName}
                      {member?.email && <span className="text-slate-500 font-normal ml-2">({member.email})</span>}
                    </div>
                    <div className="text-slate-500">
                      {vp.paymentMethod}
                      {vp.paymentTrxId ? ` · TrxID: ${vp.paymentTrxId}` : ''}
                      {vp.note ? ` · ${vp.note}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-bold text-slate-900">
                      {sym}
                      {vp.amount.toLocaleString()}
                    </span>
                    {vp.status === 'pending' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void reviewVerificationPayment(vp, true)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => void reviewVerificationPayment(vp, false)}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
                        >
                          Reject
                        </button>
                      </>
                    ) : (
                      <span
                        className={`capitalize font-semibold ${
                          vp.status === 'approved' ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {vp.status}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-3 shadow-sm">
        <h3 className="text-base font-bold text-slate-900">Referral Payout Queue ({allReferrals.length})</h3>
        {allReferrals.length === 0 ? (
          <p className="text-sm text-slate-500">No referrals recorded yet.</p>
        ) : (
          allReferrals.map((r) => (
            <div key={r.id} className="flex items-center justify-between py-2.5 border-b border-slate-100 text-xs">
              <div>
                <span className="text-slate-900 font-semibold">{r.referredName}</span>
                <span className="text-slate-500 ml-2 font-mono">via {r.referrerCode}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono font-bold text-slate-900">
                  {sym}
                  {r.bonusAmount}
                </span>
                {r.status === 'pending' ? (
                  <button
                    type="button"
                    onClick={() => void approveReferral(r)}
                    className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
                  >
                    Credit Bonus
                  </button>
                ) : (
                  <span className="capitalize text-slate-500 font-medium">{r.status}</span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function AdminBannersPanel() {
  const { banners, notify } = usePlatform();
  const [editingBanner, setEditingBanner] = useState<BannerAd | null>(null);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [imageUrl, setImageUrl] = useState<string>(ASSET_IMAGES.partnerBanner);
  const [linkUrl, setLinkUrl] = useState('#shop');
  const [position, setPosition] = useState<'hero' | 'mid_catalog' | 'bottom_showcase'>('bottom_showcase');
  const [displayOrder, setDisplayOrder] = useState('1');

  const startEditBanner = (b: BannerAd) => {
    setEditingBanner(b);
    setTitle(b.title);
    setSubtitle(b.subtitle || '');
    setImageUrl(b.imageUrl);
    setLinkUrl(b.linkUrl || '#shop');
    setPosition(b.position);
    setDisplayOrder(String(b.displayOrder));
  };

  const resetForm = () => {
    setEditingBanner(null);
    setTitle('');
    setSubtitle('');
    setImageUrl(ASSET_IMAGES.partnerBanner);
    setLinkUrl('#shop');
    setPosition('bottom_showcase');
    setDisplayOrder('1');
  };

  const handleUpload = async (file: File) => {
    try {
      const storageRef = ref(storage, `banners/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '')}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setImageUrl(url);
      notify('Banner uploaded to Firebase Storage.', 'success');
    } catch {
      notify('Storage unavailable — paste an image URL instead.', 'info');
    }
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = serverTimestamp();
    const cleanPayload = {
      title: title.trim().slice(0, 120),
      subtitle: subtitle.trim().slice(0, 200),
      imageUrl: imageUrl.trim().slice(0, 600),
      linkUrl: linkUrl.trim().slice(0, 500),
      position,
      displayOrder: Math.max(0, Math.min(100, Number(displayOrder || 1))),
      updatedAt: now,
    };

    if (editingBanner) {
      try {
        await updateDoc(doc(db, 'banners', editingBanner.id), {
          ...cleanPayload,
          enabled: editingBanner.enabled,
        });
        resetForm();
        notify('Banner updated.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `banners/${editingBanner.id}`);
      }
      return;
    }

    const bRef = doc(collection(db, 'banners'));
    try {
      await setDoc(bRef, {
        ...cleanPayload,
        enabled: true,
        createdAt: now,
      });
      resetForm();
      notify('Banner published.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `banners/${bRef.id}`);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSaveBanner}
        className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4 shadow-sm"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">
            {editingBanner ? `Edit Banner: ${editingBanner.title}` : 'Banner Advertisement Manager'}
          </h2>
          {editingBanner && (
            <button
              type="button"
              onClick={resetForm}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Cancel Edit
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            required
            minLength={2}
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Banner headline"
            className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
          <input
            type="text"
            maxLength={200}
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="Subtitle (optional)"
            className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex gap-2">
            <input
              type="text"
              required
              minLength={4}
              maxLength={600}
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Image URL"
              className="flex-1 px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
            <label className="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs text-slate-700 inline-flex items-center gap-1 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleUpload(f);
                }}
              />
            </label>
          </div>
          <input
            type="text"
            maxLength={500}
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="Link (#shop, #services, or https://...)"
            className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
          <div className="flex gap-2">
            <select
              value={position}
              onChange={(e) => setPosition(e.target.value as typeof position)}
              className="flex-1 px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            >
              <option value="bottom_showcase">Bottom Showcase</option>
              <option value="mid_catalog">Mid Catalog</option>
              <option value="hero">Hero Slot</option>
            </select>
            <input
              type="number"
              min={0}
              max={100}
              value={displayOrder}
              onChange={(e) => setDisplayOrder(e.target.value)}
              className="w-16 px-2 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
        </div>
        <button
          type="submit"
          className="px-4 py-2.5 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
        >
          {editingBanner ? <Edit3 className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          {editingBanner ? 'Save Banner Changes' : 'Publish Banner'}
        </button>
      </form>

      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-3 shadow-sm">
        <h3 className="text-base font-bold text-slate-900">Configured Banners ({banners.length})</h3>
        {banners.map((b) => (
          <div key={b.id} className="flex items-center justify-between py-2.5 border-b border-slate-100 text-xs gap-3">
            <div className="min-w-0">
              <div className="text-slate-900 font-semibold truncate">{b.title}</div>
              <div className="text-slate-500 truncate">
                {b.position} · Order {b.displayOrder} · {b.linkUrl}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => startEditBanner(b)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-[var(--brand-soft)] hover:text-[var(--brand-text)] border border-slate-200 text-slate-600 cursor-pointer"
                title="Edit banner"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => void updateDoc(doc(db, 'banners', b.id), { enabled: !b.enabled, updatedAt: serverTimestamp() })}
                className="p-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-600 cursor-pointer"
                title={b.enabled ? 'Hide banner' : 'Show banner'}
              >
                {b.enabled ? <Eye className="w-3.5 h-3.5 text-emerald-600" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
              </button>
              <button
                type="button"
                onClick={() => void deleteDoc(doc(db, 'banners', b.id))}
                className="p-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-600 hover:text-white cursor-pointer"
                title="Delete banner"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminNotificationsPanel() {
  const { allUsers, notify } = usePlatform();
  const [targetUser, setTargetUser] = useState('all');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState<'info' | 'order' | 'reward' | 'withdrawal'>('info');

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const nRef = doc(collection(db, 'notifications'));
    try {
      await setDoc(nRef, {
        userId: targetUser,
        title: title.trim().slice(0, 120),
        message: message.trim().slice(0, 400),
        type,
        readBy: [],
        createdAt: serverTimestamp(),
      });
      setTitle('');
      setMessage('');
      notify('Notification dispatched.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `notifications/${nRef.id}`);
    }
  };

  return (
    <form onSubmit={handleSend} className="max-w-xl bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4 shadow-sm">
      <h2 className="text-base font-bold text-slate-900">Send Notification</h2>
      <div className="grid grid-cols-2 gap-3">
        <select
          value={targetUser}
          onChange={(e) => setTargetUser(e.target.value)}
          className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
        >
          <option value="all">All Members (Broadcast)</option>
          {allUsers.map((u) => (
            <option key={u.uid} value={u.uid}>
              {u.displayName}
            </option>
          ))}
        </select>
        <select
          value={type}
          onChange={(e) => setType(e.target.value as typeof type)}
          className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
        >
          <option value="info">Announcement</option>
          <option value="reward">Reward</option>
          <option value="order">Order Update</option>
          <option value="withdrawal">Payout</option>
        </select>
      </div>
      <input
        type="text"
        required
        maxLength={120}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Title"
        className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
      />
      <textarea
        rows={3}
        required
        maxLength={400}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Notification message..."
        className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
      />
      <button
        type="submit"
        className="px-4 py-2.5 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
      >
        <Send className="w-3.5 h-3.5" /> Dispatch Alert
      </button>
    </form>
  );
}

export function AdminSettingsAndDatabasePanel({ mode }: { mode: 'settings' | 'database' | 'source' }) {
  const {
    settings,
    products,
    categories,
    jobs,
    allUsers,
    allOrders,
    allWithdrawals,
    releases,
    firebaseUser,
    getIdToken,
    triggerSeedCatalog,
    notify,
  } = usePlatform();

  const [siteName, setSiteName] = useState(settings.siteName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [homeTheme, setHomeTheme] = useState<HomeThemeId>(settings.homeTheme || 'emerald');
  const [heroTitle, setHeroTitle] = useState(
    settings.heroTitle || 'Shop Quality Products, Digital Services & Verified Work'
  );
  const [heroSubtitle, setHeroSubtitle] = useState(
    settings.heroSubtitle ||
      'Explore real-time storefront inventory, order authorized creator services, and earn through verified typing, quiz, math, and micro tasks.'
  );
  const [announcementText, setAnnouncementText] = useState(settings.announcementText || '');
  const [announcementEnabled, setAnnouncementEnabled] = useState(settings.announcementEnabled);
  const [minWithdrawal, setMinWithdrawal] = useState(String(settings.minWithdrawalAmount));
  const [currencySymbol, setCurrencySymbol] = useState(settings.currencySymbol);
  const [payoutBkashNumber, setPayoutBkashNumber] = useState(settings.payoutBkashNumber || '');
  const [payoutBinanceId, setPayoutBinanceId] = useState(settings.payoutBinanceId || '');
  const [supportEmail, setSupportEmail] = useState(settings.supportEmail || '');
  const [supportPhone, setSupportPhone] = useState(settings.supportPhone || '');
  const [verificationEnabled, setVerificationEnabled] = useState(
    settings.verificationSubscriptionEnabled === true
  );
  const [maintenanceMode, setMaintenanceMode] = useState(settings.maintenanceMode === true);
  const [dbCheckResult, setDbCheckResult] = useState<string | null>(null);

  const [version, setVersion] = useState(`1.0.${releases.length + 1}`);
  const [releaseNotes, setReleaseNotes] = useState(
    'Official release build with full e-commerce, digital services, micro jobs, PWA support, and Firestore rules.'
  );
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    setSiteName(settings.siteName);
    setTagline(settings.tagline);
    setHomeTheme(settings.homeTheme || 'emerald');
    setHeroTitle(settings.heroTitle || 'Shop Quality Products, Digital Services & Verified Work');
    setHeroSubtitle(
      settings.heroSubtitle ||
        'Explore real-time storefront inventory, order authorized creator services, and earn through verified typing, quiz, math, and micro tasks.'
    );
    setAnnouncementText(settings.announcementText || '');
    setAnnouncementEnabled(settings.announcementEnabled);
    setMinWithdrawal(String(settings.minWithdrawalAmount));
    setCurrencySymbol(settings.currencySymbol);
    setPayoutBkashNumber(settings.payoutBkashNumber || '');
    setPayoutBinanceId(settings.payoutBinanceId || '');
    setSupportEmail(settings.supportEmail || '');
    setSupportPhone(settings.supportPhone || '');
    setVerificationEnabled(settings.verificationSubscriptionEnabled === true);
    setMaintenanceMode(settings.maintenanceMode === true);
  }, [settings]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateDoc(doc(db, 'settings', 'global'), {
        siteName: siteName.trim().slice(0, 80),
        tagline: tagline.trim().slice(0, 120),
        homeTheme,
        heroTitle: heroTitle.trim().slice(0, 120),
        heroSubtitle: heroSubtitle.trim().slice(0, 240),
        announcementText: announcementText.trim().slice(0, 200),
        announcementEnabled,
        minWithdrawalAmount: Math.max(50, Math.min(50000, Number(minWithdrawal || 100))),
        currencySymbol: currencySymbol.trim().slice(0, 8) || '৳',
        payoutBkashNumber: payoutBkashNumber.trim().slice(0, 40),
        payoutBinanceId: payoutBinanceId.trim().slice(0, 80),
        supportEmail: supportEmail.trim().slice(0, 120),
        supportPhone: supportPhone.trim().slice(0, 32),
        verificationSubscriptionEnabled: verificationEnabled,
        maintenanceMode,
        updatedAt: serverTimestamp(),
      });
      notify('Website settings & theme updated.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'settings/global');
    }
  };

  const handleDownloadZip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    const cleanVersion = version.trim().replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 24) || '1.0.1';
    setDownloading(true);
    try {
      const token = await getIdToken();
      const resp = await fetch('/api/admin/source-zip', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          version: cleanVersion,
          notes: releaseNotes.trim().slice(0, 400),
        }),
      });
      if (!resp.ok) {
        const err = (await resp.json().catch(() => ({}))) as { error?: string };
        notify(err.error || 'Failed to generate ZIP archive.', 'error');
        return;
      }

      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `global-incoming-bd-shop-v${cleanVersion}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      const relRef = doc(collection(db, 'releases'));
      await setDoc(relRef, {
        version: cleanVersion,
        notes: releaseNotes.trim().slice(0, 400),
        createdBy: firebaseUser.email || firebaseUser.uid,
        createdAt: serverTimestamp(),
      });

      notify(`Release v${cleanVersion} archive downloaded and logged.`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'releases');
    } finally {
      setDownloading(false);
    }
  };

  if (mode === 'settings') {
    return (
      <form onSubmit={handleSaveSettings} className="max-w-2xl bg-white border border-slate-200/80 rounded-2xl p-6 space-y-5 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">Website Settings &amp; Branding</h2>

        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700">Home Color Palette</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {Object.values(HOME_THEME_PALETTES).map((pal) => {
              const selected = homeTheme === pal.id;
              return (
                <button
                  key={pal.id}
                  type="button"
                  onClick={() => setHomeTheme(pal.id)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                    selected
                      ? 'border-slate-900 bg-slate-50 ring-2 ring-slate-200'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <span
                    className="w-5 h-5 rounded-md shrink-0 border border-black/10"
                    style={{ backgroundColor: pal.primary }}
                  />
                  <span className="text-[11px] font-semibold text-slate-800 truncate">{pal.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Platform Title</label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Brand Tagline</label>
            <input
              type="text"
              required
              maxLength={120}
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
        </div>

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

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Top Announcement Banner</label>
          <input
            type="text"
            maxLength={200}
            value={announcementText}
            onChange={(e) => setAnnouncementText(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Min Withdrawal</label>
            <input
              type="number"
              min={50}
              max={50000}
              value={minWithdrawal}
              onChange={(e) => setMinWithdrawal(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Currency Symbol</label>
            <input
              type="text"
              maxLength={8}
              value={currencySymbol}
              onChange={(e) => setCurrencySymbol(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Receiving bKash Number (Public Payments)</label>
            <input
              type="text"
              maxLength={40}
              value={payoutBkashNumber}
              onChange={(e) => setPayoutBkashNumber(e.target.value)}
              placeholder="017XXXXXXXX (Send Money / Merchant)"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Receiving Binance Pay ID / UID</label>
            <input
              type="text"
              maxLength={80}
              value={payoutBinanceId}
              onChange={(e) => setPayoutBinanceId(e.target.value)}
              placeholder="Binance Pay ID or UID"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Support Email</label>
            <input
              type="email"
              maxLength={120}
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              placeholder="support@example.com"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Support Phone / WhatsApp</label>
            <input
              type="text"
              maxLength={32}
              value={supportPhone}
              onChange={(e) => setSupportPhone(e.target.value)}
              placeholder="+8801XXXXXXXXX"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-5 pt-1">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={announcementEnabled}
              onChange={(e) => setAnnouncementEnabled(e.target.checked)}
              className="accent-[var(--brand-primary)]"
            />
            Show Announcement Bar
          </label>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={verificationEnabled}
              onChange={(e) => setVerificationEnabled(e.target.checked)}
              className="accent-[var(--brand-primary)]"
            />
            Enable Account Verification Fee (Verify)
          </label>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={maintenanceMode}
              onChange={(e) => setMaintenanceMode(e.target.checked)}
              className="accent-[var(--brand-primary)]"
            />
            Maintenance Mode
          </label>
        </div>

        <div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-semibold cursor-pointer shadow-sm"
          >
            Save Configuration
          </button>
        </div>
      </form>
    );
  }

  if (mode === 'database') {
    return (
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Cloud Firestore Database Status</h2>
            <p className="text-xs text-slate-500">Real-time collection counts and initialization tools.</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                void testConnection().then((ok) =>
                  setDbCheckResult(ok ? 'Connected to Cloud Firestore server.' : 'Connection check failed.')
                )
              }
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:border-[var(--brand-primary)] cursor-pointer"
            >
              Verify Connection
            </button>
            <button
              type="button"
              onClick={() => void triggerSeedCatalog()}
              className="px-3.5 py-2 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-xs font-semibold text-white cursor-pointer shadow-sm"
            >
              Initialize Starter Catalog
            </button>
          </div>
        </div>

        {dbCheckResult && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            {dbCheckResult}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {[
            { name: 'Users', count: allUsers.length },
            { name: 'Products & Services', count: products.length },
            { name: 'Categories', count: categories.length },
            { name: 'Orders', count: allOrders.length },
            { name: 'Micro Jobs & Quizzes', count: jobs.length },
            { name: 'Withdrawals', count: allWithdrawals.length },
          ].map((col) => (
            <div key={col.name} className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500">{col.name}</div>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">{col.count}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-3 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Google Play Store (TWA) Readiness Checklist</h2>
            <p className="text-xs text-slate-500">
              Web App Manifest, Service Worker, adaptive maskable icons, and assetlinks.json are pre-configured.
            </p>
          </div>
        </div>
        <ol className="text-xs text-slate-600 space-y-1.5 list-decimal pl-5 leading-relaxed">
          <li>
            Deploy your app on a verified <strong className="text-slate-900">HTTPS domain</strong> using{' '}
            <code className="px-1.5 py-0.5 rounded bg-slate-100 font-mono text-[11px]">npm run build</code> and{' '}
            <code className="px-1.5 py-0.5 rounded bg-slate-100 font-mono text-[11px]">npm start</code>.
          </li>
          <li>
            Package your live HTTPS URL into an Android App Bundle (
            <code className="px-1.5 py-0.5 rounded bg-slate-100 font-mono text-[11px]">.aab</code>) using{' '}
            <strong className="text-slate-900">PWABuilder</strong> or{' '}
            <strong className="text-slate-900">Bubblewrap CLI</strong>.
          </li>
          <li>
            Replace the placeholder SHA-256 signing fingerprint inside{' '}
            <code className="px-1.5 py-0.5 rounded bg-slate-100 font-mono text-[11px]">
              public/.well-known/assetlinks.json
            </code>{' '}
            with your Play App Signing key so the app opens full-screen without a browser bar.
          </li>
        </ol>
      </div>

      <form onSubmit={handleDownloadZip} className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4 shadow-sm">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-slate-900">Source Code Manager &amp; Release Packager</h2>
          <p className="text-xs text-slate-500">
            Generates a complete downloadable ZIP containing frontend, Express backend, Firebase rules, `.env.example`, and `DEPLOYMENT_GUIDE.md` — excluding all private keys and production secrets.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Release Version</label>
            <input
              type="text"
              required
              maxLength={24}
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              placeholder="1.0.1"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">Release Notes</label>
            <input
              type="text"
              required
              maxLength={400}
              value={releaseNotes}
              onChange={(e) => setReleaseNotes(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={downloading}
          className="px-5 py-2.5 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer shadow-sm"
        >
          <Download className="w-4 h-4" />
          {downloading ? 'Packaging Release ZIP...' : `Generate & Download v${version} Source ZIP`}
        </button>
      </form>

      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-3 shadow-sm">
        <h3 className="text-base font-bold text-slate-900">Official Release History ({releases.length})</h3>
        {releases.length === 0 ? (
          <p className="text-sm text-slate-500">No releases logged yet.</p>
        ) : (
          releases.map((rel) => (
            <div key={rel.id} className="flex items-start justify-between py-2.5 border-b border-slate-100 text-xs gap-4">
              <div>
                <div className="font-mono font-bold text-[var(--brand-text)]">v{rel.version}</div>
                <div className="text-slate-600 mt-0.5">{rel.notes}</div>
              </div>
              <span className="text-slate-400 shrink-0">{rel.createdBy}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
