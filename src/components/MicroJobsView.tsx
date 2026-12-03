import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  Award,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Gift,
  HelpCircle,
  Keyboard,
  Target,
  Trophy,
  Users,
} from 'lucide-react';
import { usePlatform, type JobsTab } from '../context/PlatformContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { MicroJob } from '../types/domain';

export function MicroJobsView({ initialTab }: { initialTab?: JobsTab }) {
  const {
    firebaseUser,
    profile,
    jobs,
    jobSubmissions,
    promoCodes,
    referrals,
    leaderboard,
    settings,
    jobsTab,
    setJobsTab,
    setAuthModalOpen,
    getIdToken,
    notify,
  } = usePlatform();

  const [tab, setTab] = useState<JobsTab>(initialTab || jobsTab || 'typing');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [typingInputs, setTypingInputs] = useState<Record<string, string>>({});
  const [quizSelections, setQuizSelections] = useState<Record<string, number>>({});
  const [mathInputs, setMathInputs] = useState<Record<string, string>>({});
  const [proofTexts, setProofTexts] = useState<Record<string, string>>({});
  const [proofUrls, setProofUrls] = useState<Record<string, string>>({});
  const [promoInput, setPromoInput] = useState('');
  const [claimedTargets, setClaimedTargets] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (initialTab) {
      setTab(initialTab);
    } else if (jobsTab) {
      setTab(jobsTab);
    }
  }, [initialTab, jobsTab]);

  const sym = settings.currencySymbol || '৳';
  const todayKey = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const dailyTargetId = `daily_${todayKey}`;

  // Check which instant jobs / daily target are already redeemed by current user
  useEffect(() => {
    if (!firebaseUser) {
      setClaimedTargets({});
      return;
    }
    const instantJobs = jobs.filter((j) => j.moduleType === 'quiz' || j.moduleType === 'math');
    const targets = [...instantJobs.map((j) => j.id), dailyTargetId];
    void Promise.all(
      targets.map(async (targetId) => {
        try {
          const snap = await getDoc(doc(db, 'codeRedemptions', `${firebaseUser.uid}_${targetId}`));
          return [targetId, snap.exists()] as const;
        } catch {
          return [targetId, false] as const;
        }
      })
    ).then((results) => {
      const next: Record<string, boolean> = {};
      results.forEach(([id, exists]) => {
        next[id] = exists;
      });
      setClaimedTargets(next);
    });
  }, [firebaseUser, jobs, dailyTargetId]);

  const requireSignedInVerified = (): boolean => {
    if (!firebaseUser || !profile) {
      setAuthModalOpen(true);
      notify('Please sign in to earn rewards.', 'info');
      return false;
    }
    if (!firebaseUser.emailVerified) {
      notify('Verify your email or sign in with Google to claim rewards.', 'error');
      return false;
    }
    return true;
  };

  const applyInstantRewardBatch = async (
    targetId: string,
    targetType: 'promo_code' | 'quiz' | 'math' | 'daily_target',
    rewardAmount: number,
    description: string,
    extraWrites?: (batch: ReturnType<typeof writeBatch>) => void
  ) => {
    if (!firebaseUser || !profile) return;
    const now = serverTimestamp();
    const redemptionId = `${firebaseUser.uid}_${targetId}`;
    const batch = writeBatch(db);

    batch.set(doc(db, 'codeRedemptions', redemptionId), {
      userId: firebaseUser.uid,
      targetId,
      targetType,
      rewardAmount,
      createdAt: now,
    });

    batch.set(doc(collection(db, 'transactions')), {
      userId: firebaseUser.uid,
      type: 'reward',
      amount: rewardAmount,
      description: description.slice(0, 200),
      referenceId: targetId,
      status: 'completed',
      createdAt: now,
    });

    const newBalance = Number(((profile.walletBalance ?? 0) + rewardAmount).toFixed(2));
    const newEarned = Number(((profile.totalEarned ?? 0) + rewardAmount).toFixed(2));
    const newTasks = (profile.tasksCompleted ?? 0) + 1;
    const newDaily =
      targetType === 'daily_target'
        ? profile.dailyTargetProgress ?? 0
        : (profile.dailyTargetProgress ?? 0) + 1;

    batch.update(doc(db, 'users', firebaseUser.uid), {
      walletBalance: newBalance,
      totalEarned: newEarned,
      tasksCompleted: newTasks,
      dailyTargetProgress: newDaily,
      lastRewardRef: targetId,
      updatedAt: now,
    });

    batch.update(doc(db, 'leaderboard', firebaseUser.uid), {
      displayName: profile.displayName,
      photoURL: profile.photoURL || '',
      totalEarned: newEarned,
      tasksCompleted: newTasks,
      updatedAt: now,
    });

    if (extraWrites) extraWrites(batch);

    try {
      await batch.commit();
      setClaimedTargets((prev) => ({ ...prev, [targetId]: true }));
      notify(`+${sym}${rewardAmount} credited to your wallet!`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `codeRedemptions/${redemptionId}`);
    }
  };

  const handleTypingSubmit = async (job: MicroJob) => {
    if (!requireSignedInVerified() || !firebaseUser || !profile) return;
    const typed = (typingInputs[job.id] || '').trim();
    if (!typed) {
      notify('Please type the target passage before submitting.', 'error');
      return;
    }

    setBusyId(job.id);
    try {
      const token = await getIdToken();
      const resp = await fetch('/api/verify-reward', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          moduleType: 'typing',
          targetText: job.targetText || '',
          submittedText: typed,
        }),
      });
      const data = (await resp.json()) as { valid?: boolean; error?: string };
      if (!resp.ok || !data.valid) {
        notify(data.error || 'Passage accuracy check failed.', 'error');
        return;
      }

      const subRef = doc(collection(db, 'jobSubmissions'));
      const now = serverTimestamp();
      const batch = writeBatch(db);
      batch.set(subRef, {
        jobId: job.id,
        jobTitle: job.title,
        userId: firebaseUser.uid,
        userName: profile.displayName,
        moduleType: 'typing',
        proofText: typed.slice(0, 1000),
        status: 'pending',
        rewardAmount: job.rewardAmount,
        createdAt: now,
        updatedAt: now,
      });
      await batch.commit();
      setTypingInputs((prev) => ({ ...prev, [job.id]: '' }));
      notify('Typing job verified and queued for admin payout!', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'jobSubmissions');
    } finally {
      setBusyId(null);
    }
  };

  const handleQuizSubmit = async (job: MicroJob) => {
    if (!requireSignedInVerified()) return;
    const selected = quizSelections[job.id];
    if (selected === undefined) {
      notify('Select an answer option first.', 'error');
      return;
    }
    if (claimedTargets[job.id]) {
      notify('You already claimed the reward for this quiz.', 'info');
      return;
    }
    if (selected !== job.correctOptionIndex) {
      notify('Incorrect option selected. Review the question and try again.', 'error');
      return;
    }

    setBusyId(job.id);
    try {
      await applyInstantRewardBatch(
        job.id,
        'quiz',
        job.rewardAmount,
        `Quiz Reward: ${job.title}`,
        (batch) => {
          batch.update(doc(db, 'jobs', job.id), {
            completedCount: (job.completedCount || 0) + 1,
            updatedAt: serverTimestamp(),
          });
        }
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleMathSubmit = async (job: MicroJob) => {
    if (!requireSignedInVerified()) return;
    const answer = (mathInputs[job.id] || '').trim();
    if (!answer) {
      notify('Enter your calculated answer.', 'error');
      return;
    }
    if (claimedTargets[job.id]) {
      notify('You already completed this math challenge.', 'info');
      return;
    }

    setBusyId(job.id);
    try {
      const token = await getIdToken();
      const resp = await fetch('/api/verify-reward', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          moduleType: 'math',
          mathExpression: job.mathExpression || '',
          submittedAnswer: answer,
        }),
      });
      const data = (await resp.json()) as { valid?: boolean; error?: string };
      if (!resp.ok || !data.valid) {
        notify(data.error || 'Incorrect answer. Check your arithmetic.', 'error');
        return;
      }

      await applyInstantRewardBatch(
        job.id,
        'math',
        job.rewardAmount,
        `Math Challenge: ${job.title}`,
        (batch) => {
          batch.update(doc(db, 'jobs', job.id), {
            completedCount: (job.completedCount || 0) + 1,
            updatedAt: serverTimestamp(),
          });
        }
      );
      setMathInputs((prev) => ({ ...prev, [job.id]: '' }));
    } finally {
      setBusyId(null);
    }
  };

  const handleMicroTaskSubmit = async (job: MicroJob) => {
    if (!requireSignedInVerified() || !firebaseUser || !profile) return;
    const proof = (proofTexts[job.id] || '').trim();
    const url = (proofUrls[job.id] || '').trim();
    if (proof.length < 5) {
      notify('Provide a clear summary of your completed work (min 5 characters).', 'error');
      return;
    }

    setBusyId(job.id);
    try {
      const subRef = doc(collection(db, 'jobSubmissions'));
      const now = serverTimestamp();
      const batch = writeBatch(db);
      const payload: Record<string, unknown> = {
        jobId: job.id,
        jobTitle: job.title,
        userId: firebaseUser.uid,
        userName: profile.displayName,
        moduleType: 'micro_task',
        proofText: proof.slice(0, 1000),
        status: 'pending',
        rewardAmount: job.rewardAmount,
        createdAt: now,
        updatedAt: now,
      };
      if (url) payload.proofUrl = url.slice(0, 400);
      batch.set(subRef, payload);
      await batch.commit();
      setProofTexts((prev) => ({ ...prev, [job.id]: '' }));
      setProofUrls((prev) => ({ ...prev, [job.id]: '' }));
      notify('Work proof submitted! Admin review updates your wallet in real time.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'jobSubmissions');
    } finally {
      setBusyId(null);
    }
  };

  const handleRedeemCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireSignedInVerified() || !firebaseUser) return;
    const cleanCode = promoInput.trim().toUpperCase();
    if (!cleanCode) return;

    const matched = promoCodes.find((c) => c.code === cleanCode && c.active);
    if (!matched) {
      notify('Invalid or expired reward code.', 'error');
      return;
    }
    if (matched.usedCount >= matched.maxUses) {
      notify('This work code has reached its maximum redemptions.', 'error');
      return;
    }

    setBusyId('promo');
    try {
      const existingSnap = await getDoc(
        doc(db, 'codeRedemptions', `${firebaseUser.uid}_${matched.id}`)
      );
      if (existingSnap.exists()) {
        notify('You have already redeemed this code.', 'info');
        return;
      }

      await applyInstantRewardBatch(
        matched.id,
        'promo_code',
        matched.rewardAmount,
        `Work Code Redeemed: ${matched.code}`,
        (batch) => {
          batch.update(doc(db, 'promoCodes', matched.id), {
            usedCount: matched.usedCount + 1,
          });
        }
      );
      setPromoInput('');
    } finally {
      setBusyId(null);
    }
  };

  const handleClaimDailyTarget = async () => {
    if (!requireSignedInVerified() || !profile) return;
    if ((profile.dailyTargetProgress ?? 0) < settings.dailyTargetCount) {
      notify(`Complete ${settings.dailyTargetCount} tasks first to unlock your daily bonus.`, 'info');
      return;
    }
    if (claimedTargets[dailyTargetId]) {
      notify('Daily target bonus already claimed today.', 'info');
      return;
    }
    setBusyId('daily');
    try {
      await applyInstantRewardBatch(
        dailyTargetId,
        'daily_target',
        settings.dailyTargetBonus,
        `Daily Target Bonus (${settings.dailyTargetCount} tasks)`
      );
    } finally {
      setBusyId(null);
    }
  };

  const tabs: Array<{ id: JobsTab; label: string; icon: React.ReactNode }> = [
    { id: 'typing', label: 'Typing Jobs', icon: <Keyboard className="w-3.5 h-3.5" /> },
    { id: 'quiz', label: 'Quiz Jobs', icon: <HelpCircle className="w-3.5 h-3.5" /> },
    { id: 'math', label: 'Math Jobs', icon: <Calculator className="w-3.5 h-3.5" /> },
    { id: 'micro_task', label: 'Micro Tasks', icon: <ClipboardCheck className="w-3.5 h-3.5" /> },
    { id: 'give_code', label: 'Work Code', icon: <Gift className="w-3.5 h-3.5" /> },
    { id: 'daily_targets', label: 'Daily Targets', icon: <Target className="w-3.5 h-3.5" /> },
    { id: 'referrals', label: 'Referral Rewards', icon: <Users className="w-3.5 h-3.5" /> },
    { id: 'leaderboard', label: 'Leaderboard', icon: <Trophy className="w-3.5 h-3.5" /> },
  ];

  const moduleJobs = useMemo(
    () => jobs.filter((j) => j.moduleType === tab),
    [jobs, tab]
  );

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-5 pb-28 space-y-6">
      <div className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Micro Jobs &amp; Work-to-Earn Hub
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            Earn strictly by completing verified work—typing, quizzes, math, and micro tasks. No free-money giveaways.
          </p>
        </div>

        {profile && (
          <div className="flex items-center gap-5 bg-gradient-to-r from-[var(--brand-primary)] to-[var(--brand-dark)] text-white px-5 py-3 rounded-xl shadow-sm shrink-0">
            <div>
              <div className="text-[11px] text-white/80">Wallet Balance</div>
              <div className="text-lg font-extrabold font-mono tabular-nums">
                {sym}
                {(profile.walletBalance ?? 0).toLocaleString()}
              </div>
            </div>
            <div className="h-8 w-px bg-white/25" />
            <div>
              <div className="text-[11px] text-white/80">Tasks Done</div>
              <div className="text-lg font-extrabold font-mono tabular-nums">
                {profile.tasksCompleted ?? 0}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 8-Module Navigation Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTab(item.id);
              setJobsTab(item.id);
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === item.id
                ? 'bg-[var(--brand-deep)] text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:text-slate-900'
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </div>

      {/* Typing / Quiz / Math / Micro Tasks */}
      {(tab === 'typing' || tab === 'quiz' || tab === 'math' || tab === 'micro_task') && (
        <div className="space-y-6">
          {moduleJobs.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white border border-slate-200 text-sm text-slate-500">
              No active tasks in this module right now. Administrators can create new tasks from Job Management.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {moduleJobs.map((job) => {
                const alreadyClaimed = claimedTargets[job.id];
                const userSubs = jobSubmissions.filter((s) => s.jobId === job.id);
                const latestSub = userSubs[0];

                return (
                  <div
                    key={job.id}
                    className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 space-y-4 flex flex-col justify-between shadow-sm"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h2 className="text-base sm:text-lg font-bold text-slate-900">{job.title}</h2>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {job.completedCount} / {job.maxCompletions} completed
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-[var(--brand-soft)] text-sm font-extrabold font-mono tabular-nums text-[var(--brand-text)] shrink-0">
                          +{sym}
                          {job.rewardAmount}
                        </span>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-600">{job.description}</p>
                      {job.instructions && (
                        <p className="text-xs text-slate-500">{job.instructions}</p>
                      )}

                      {tab === 'typing' && (
                        <div className="space-y-3 pt-1">
                          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-mono text-slate-800 select-none">
                            {job.targetText}
                          </div>
                          <textarea
                            rows={3}
                            maxLength={600}
                            value={typingInputs[job.id] || ''}
                            onChange={(e) =>
                              setTypingInputs((prev) => ({ ...prev, [job.id]: e.target.value }))
                            }
                            placeholder="Type the exact passage above..."
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[var(--brand-primary)]"
                          />
                        </div>
                      )}

                      {tab === 'quiz' && (
                        <div className="space-y-2.5 pt-1">
                          <p className="text-sm font-semibold text-slate-900">{job.quizQuestion}</p>
                          <div className="space-y-2">
                            {(job.quizOptions || []).map((opt, idx) => (
                              <button
                                key={idx}
                                type="button"
                                disabled={alreadyClaimed}
                                onClick={() =>
                                  setQuizSelections((prev) => ({ ...prev, [job.id]: idx }))
                                }
                                className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                                  quizSelections[job.id] === idx
                                    ? 'bg-[var(--brand-soft)] border-[var(--brand-primary)] text-[var(--brand-text)]'
                                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                                }`}
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {tab === 'math' && (
                        <div className="space-y-3 pt-1">
                          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center text-xl font-bold font-mono text-slate-900">
                            {job.mathExpression} = ?
                          </div>
                          <input
                            type="text"
                            maxLength={40}
                            disabled={alreadyClaimed}
                            value={mathInputs[job.id] || ''}
                            onChange={(e) =>
                              setMathInputs((prev) => ({ ...prev, [job.id]: e.target.value }))
                            }
                            placeholder="Enter exact answer"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)]"
                          />
                        </div>
                      )}

                      {tab === 'micro_task' && (
                        <div className="space-y-3 pt-1">
                          <textarea
                            rows={2}
                            maxLength={1000}
                            value={proofTexts[job.id] || ''}
                            onChange={(e) =>
                              setProofTexts((prev) => ({ ...prev, [job.id]: e.target.value }))
                            }
                            placeholder="Describe your completed action or feedback..."
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[var(--brand-primary)]"
                          />
                          <input
                            type="url"
                            maxLength={400}
                            value={proofUrls[job.id] || ''}
                            onChange={(e) =>
                              setProofUrls((prev) => ({ ...prev, [job.id]: e.target.value }))
                            }
                            placeholder="Proof link (optional)"
                            className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)]"
                          />
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                      {alreadyClaimed ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="w-4 h-4" />
                          Completed &amp; Rewarded
                        </span>
                      ) : latestSub && (tab === 'typing' || tab === 'micro_task') ? (
                        <span className="text-xs text-slate-500">
                          Last submission:{' '}
                          <strong className="text-slate-900 capitalize">{latestSub.status}</strong>
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500">
                          {tab === 'quiz' || tab === 'math' ? 'Instant credit' : 'Admin reviewed'}
                        </span>
                      )}

                      {!alreadyClaimed && (
                        <button
                          type="button"
                          disabled={busyId === job.id}
                          onClick={() => {
                            if (tab === 'typing') void handleTypingSubmit(job);
                            if (tab === 'quiz') void handleQuizSubmit(job);
                            if (tab === 'math') void handleMathSubmit(job);
                            if (tab === 'micro_task') void handleMicroTaskSubmit(job);
                          }}
                          className="px-4 py-2 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-semibold transition-colors disabled:opacity-60 cursor-pointer"
                        >
                          {busyId === job.id ? 'Processing...' : 'Submit & Earn'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* User's Recent Submissions */}
          {jobSubmissions.length > 0 && (
            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
              <h3 className="text-base font-bold text-slate-900">Your Recent Task Submissions</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 pr-4 font-semibold">Task</th>
                      <th className="py-2.5 pr-4 font-semibold">Module</th>
                      <th className="py-2.5 pr-4 font-semibold">Status</th>
                      <th className="py-2.5 text-right font-semibold">Reward</th>
                    </tr>
                  </thead>
                  <tbody>
                    {jobSubmissions.map((sub) => (
                      <tr key={sub.id} className="border-b border-slate-100">
                        <td className="py-3 pr-4 text-slate-900 font-semibold">{sub.jobTitle}</td>
                        <td className="py-3 pr-4 text-slate-500 capitalize">{sub.moduleType.replace('_', ' ')}</td>
                        <td className="py-3 pr-4">
                          <span
                            className={`font-semibold capitalize ${
                              sub.status === 'approved'
                                ? 'text-emerald-600'
                                : sub.status === 'rejected'
                                  ? 'text-rose-600'
                                  : 'text-amber-600'
                            }`}
                          >
                            {sub.status}
                          </span>
                        </td>
                        <td className="py-3 text-right font-mono tabular-nums font-bold text-slate-900">
                          {sym}
                          {sub.rewardAmount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Work Verification Bonus Code */}
      {tab === 'give_code' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleRedeemCode}
            className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm"
          >
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900">Redeem Admin Work Bonus Code</h2>
              <p className="text-xs text-slate-500">
                No free money giveaways. Only enter a private work bonus code issued directly by an administrator for completed verified tasks.
              </p>
            </div>
            <input
              type="text"
              required
              maxLength={32}
              value={promoInput}
              onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
              placeholder="Enter admin-issued work code"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)]"
            />
            <button
              type="submit"
              disabled={busyId === 'promo'}
              className="w-full py-2.5 px-4 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-sm font-semibold cursor-pointer"
            >
              {busyId === 'promo' ? 'Verifying...' : 'Redeem Work Code'}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 space-y-3 shadow-sm">
            <h3 className="text-base font-bold text-slate-900">Work-Earned Policy</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Every taka earned on {settings.siteName} comes from verified work, completed tasks, or legitimate client orders—never free handouts.
            </p>
            {promoCodes.length > 0 && (
              <p className="text-xs text-slate-500">
                Administrators have {promoCodes.length} private work-reward code(s) configured for verified task payouts.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Daily Targets */}
      {tab === 'daily_targets' && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 space-y-6 max-w-2xl shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-slate-900">Daily Task Milestone</h2>
              <p className="text-sm text-slate-600">
                Complete {settings.dailyTargetCount} verified tasks to unlock your bonus reward.
              </p>
            </div>
            <span className="px-3 py-1 rounded-xl bg-[var(--brand-soft)] text-lg font-extrabold font-mono tabular-nums text-[var(--brand-text)]">
              +{sym}
              {settings.dailyTargetBonus}
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs text-slate-600">
              <span>Progress</span>
              <span className="font-mono tabular-nums font-bold">
                {Math.min(profile?.dailyTargetProgress ?? 0, settings.dailyTargetCount)} /{' '}
                {settings.dailyTargetCount}
              </span>
            </div>
            <div className="h-3 rounded-full bg-[var(--brand-soft)] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[var(--brand-light)] to-[var(--brand-deep)] transition-all duration-300"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round(
                      ((profile?.dailyTargetProgress ?? 0) / Math.max(1, settings.dailyTargetCount)) *
                        100
                    )
                  )}%`,
                }}
              />
            </div>
          </div>

          <button
            type="button"
            disabled={busyId === 'daily' || claimedTargets[dailyTargetId]}
            onClick={() => void handleClaimDailyTarget()}
            className="px-5 py-2.5 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
          >
            {claimedTargets[dailyTargetId]
              ? 'Today Bonus Claimed'
              : busyId === 'daily'
                ? 'Claiming...'
                : 'Claim Daily Target Bonus'}
          </button>
        </div>
      )}

      {/* Referral Rewards */}
      {tab === 'referrals' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">Invite &amp; Earn Referral Bonus</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Share your unique code with new members. Earn{' '}
              <span className="text-[var(--brand-text)] font-bold font-mono">
                {sym}
                {settings.referralBonusAmount}
              </span>{' '}
              per verified referral approved by administration.
            </p>
            {profile ? (
              <div className="flex items-center gap-2">
                <div className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-mono text-sm font-bold text-slate-900">
                  {profile.referralCode}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(profile.referralCode);
                    notify('Referral code copied!', 'success');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-semibold cursor-pointer"
              >
                Sign In to Get Your Referral Code
              </button>
            )}
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
            <h3 className="text-base font-bold text-slate-900">Your Referred Members</h3>
            {referrals.length === 0 ? (
              <p className="text-sm text-slate-500">No referred members recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-4">Member</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2 text-right">Bonus</th>
                    </tr>
                  </thead>
                  <tbody>
                    {referrals.map((r) => (
                      <tr key={r.id} className="border-b border-slate-100">
                        <td className="py-3 pr-4 text-slate-900 font-medium">{r.referredName}</td>
                        <td className="py-3 pr-4 capitalize text-slate-600">{r.status}</td>
                        <td className="py-3 text-right font-mono tabular-nums font-bold text-[var(--brand-text)]">
                          {sym}
                          {r.bonusAmount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Public Leaderboard */}
      {tab === 'leaderboard' && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-[var(--brand-text)]" />
              <h2 className="text-lg font-bold text-slate-900">Top Contributors Leaderboard</h2>
            </div>
            <span className="text-xs text-slate-500">Live Rankings</span>
          </div>

          {leaderboard.length === 0 ? (
            <p className="text-sm text-slate-500 py-6">
              Leaderboard rankings populate as members sign in and complete tasks.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-3 pr-4 font-semibold">Rank</th>
                    <th className="py-3 pr-4 font-semibold">Member</th>
                    <th className="py-3 pr-4 font-semibold text-right">Tasks Done</th>
                    <th className="py-3 font-semibold text-right">Total Earned</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.slice(0, 25).map((entry, idx) => (
                    <tr
                      key={entry.uid}
                      className={`border-b border-slate-100 ${
                        entry.uid === firebaseUser?.uid ? 'bg-[var(--brand-soft)]' : ''
                      }`}
                    >
                      <td className="py-3.5 pr-4 font-mono tabular-nums text-slate-500">
                        #{idx + 1}
                      </td>
                      <td className="py-3.5 pr-4 font-semibold text-slate-900">{entry.displayName}</td>
                      <td className="py-3.5 pr-4 text-right font-mono tabular-nums text-slate-700">
                        {entry.tasksCompleted}
                      </td>
                      <td className="py-3.5 text-right font-mono tabular-nums font-bold text-[var(--brand-text)]">
                        {sym}
                        {entry.totalEarned.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
