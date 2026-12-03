import React, { useState } from 'react';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { Check, Eye, EyeOff, Info, Mail, Pencil, Plus, Trash2, X } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import type {
  JobSubmission,
  MicroJob,
  PromoCode,
  UserProfile,
  WithdrawalRequest,
} from '../../types/domain';

export function AdminJobsAndQuizPanel({ mode }: { mode: 'jobs' | 'quiz' }) {
  const { jobs, allSubmissions, promoCodes, settings, notify } = usePlatform();
  const sym = settings.currencySymbol || '৳';

  const [editingJob, setEditingJob] = useState<MicroJob | null>(null);
  const [title, setTitle] = useState('');
  const [moduleType, setModuleType] = useState<'typing' | 'math' | 'micro_task'>('typing');
  const [description, setDescription] = useState('');
  const [rewardAmount, setRewardAmount] = useState('25');
  const [maxCompletions, setMaxCompletions] = useState('500');
  const [jobActive, setJobActive] = useState(true);
  const [targetText, setTargetText] = useState('');
  const [mathExpression, setMathExpression] = useState('');
  const [mathAnswer, setMathAnswer] = useState('');

  // Quiz state
  const [quizQuestion, setQuizQuestion] = useState('');
  const [opt1, setOpt1] = useState('');
  const [opt2, setOpt2] = useState('');
  const [opt3, setOpt3] = useState('');
  const [opt4, setOpt4] = useState('');
  const [correctIdx, setCorrectIdx] = useState('0');

  // Give Code state
  const [editingPromo, setEditingPromo] = useState<PromoCode | null>(null);
  const [promoCode, setPromoCode] = useState('');
  const [promoTitle, setPromoTitle] = useState('');
  const [promoReward, setPromoReward] = useState('30');
  const [promoMaxUses, setPromoMaxUses] = useState('200');

  const resetJobForm = () => {
    setEditingJob(null);
    setTitle('');
    setModuleType('typing');
    setDescription('');
    setRewardAmount('25');
    setMaxCompletions('500');
    setJobActive(true);
    setTargetText('');
    setMathExpression('');
    setMathAnswer('');
    setQuizQuestion('');
    setOpt1('');
    setOpt2('');
    setOpt3('');
    setOpt4('');
    setCorrectIdx('0');
  };

  const startEditJob = (job: MicroJob) => {
    setEditingJob(job);
    setTitle(job.title);
    if (job.moduleType !== 'quiz') {
      setModuleType(job.moduleType);
    }
    setDescription(job.description);
    setRewardAmount(String(job.rewardAmount));
    setMaxCompletions(String(job.maxCompletions));
    setJobActive(Boolean(job.active));
    setTargetText(job.targetText || '');
    setMathExpression(job.mathExpression || '');
    setMathAnswer(job.mathAnswer || '');
    setQuizQuestion(job.quizQuestion || '');
    setOpt1(job.quizOptions?.[0] || '');
    setOpt2(job.quizOptions?.[1] || '');
    setOpt3(job.quizOptions?.[2] || '');
    setOpt4(job.quizOptions?.[3] || '');
    setCorrectIdx(String(job.correctOptionIndex ?? 0));
  };

  const resetPromoForm = () => {
    setEditingPromo(null);
    setPromoCode('');
    setPromoTitle('');
    setPromoReward('30');
    setPromoMaxUses('200');
  };

  const startEditPromo = (c: PromoCode) => {
    setEditingPromo(c);
    setPromoCode(c.code);
    setPromoTitle(c.title);
    setPromoReward(String(c.rewardAmount));
    setPromoMaxUses(String(c.maxUses));
  };

  const handleCreateOrUpdateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim().slice(0, 120);
    const cleanDesc = description.trim().slice(0, 1000) || 'Complete this task accurately.';
    if (cleanTitle.length < 2 || cleanDesc.length < 4) {
      notify('Enter a valid task title and description (min 4 characters).', 'error');
      return;
    }

    const now = serverTimestamp();
    const reward = Math.min(5000, Math.max(1, Number(rewardAmount || 10)));
    const maxComp = Math.min(1000000, Math.max(1, Number(maxCompletions || 500)));
    const effectiveType = mode === 'quiz' ? 'quiz' : moduleType;

    if (editingJob) {
      const updatePayload: Record<string, unknown> = {
        title: cleanTitle,
        moduleType: effectiveType,
        description: cleanDesc,
        rewardAmount: reward,
        maxCompletions: maxComp,
        active: jobActive,
        updatedAt: now,
        targetText: effectiveType === 'typing' ? targetText.trim().slice(0, 600) : deleteField(),
        mathExpression: effectiveType === 'math' ? mathExpression.trim().slice(0, 120) : deleteField(),
        mathAnswer: effectiveType === 'math' ? mathAnswer.trim().slice(0, 40) : deleteField(),
        quizQuestion: effectiveType === 'quiz' ? quizQuestion.trim().slice(0, 300) : deleteField(),
        quizOptions:
          effectiveType === 'quiz'
            ? [opt1, opt2, opt3, opt4].map((s) => s.trim()).filter(Boolean)
            : deleteField(),
        correctOptionIndex: effectiveType === 'quiz' ? Number(correctIdx) : deleteField(),
      };

      try {
        await updateDoc(doc(db, 'jobs', editingJob.id), updatePayload);
        resetJobForm();
        notify('Task updated.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `jobs/${editingJob.id}`);
      }
      return;
    }

    const jobRef = doc(collection(db, 'jobs'));
    const payload: Record<string, unknown> = {
      title: cleanTitle,
      moduleType: effectiveType,
      description: cleanDesc,
      rewardAmount: reward,
      maxCompletions: maxComp,
      completedCount: 0,
      active: true,
      createdAt: now,
      updatedAt: now,
    };

    if (effectiveType === 'quiz') {
      payload.quizQuestion = quizQuestion.trim().slice(0, 300);
      payload.quizOptions = [opt1, opt2, opt3, opt4].map((s) => s.trim()).filter(Boolean);
      payload.correctOptionIndex = Number(correctIdx);
    } else if (effectiveType === 'typing') {
      payload.targetText = targetText.trim().slice(0, 600);
    } else if (effectiveType === 'math') {
      payload.mathExpression = mathExpression.trim().slice(0, 120);
      payload.mathAnswer = mathAnswer.trim().slice(0, 40);
    }

    try {
      await setDoc(jobRef, payload);
      resetJobForm();
      notify(mode === 'quiz' ? 'Quiz published.' : 'Micro job published.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `jobs/${jobRef.id}`);
    }
  };

  const handleReviewSubmission = async (sub: JobSubmission, approve: boolean) => {
    try {
      const now = serverTimestamp();
      const batch = writeBatch(db);
      batch.update(doc(db, 'jobSubmissions', sub.id), {
        status: approve ? 'approved' : 'rejected',
        reviewNote: approve ? 'Verified by admin' : 'Submission did not meet task criteria',
        updatedAt: now,
      });

      if (approve) {
        const userSnap = await getDoc(doc(db, 'users', sub.userId));
        if (userSnap.exists()) {
          const u = userSnap.data() as UserProfile;
          const newBal = Number(((u.walletBalance ?? 0) + sub.rewardAmount).toFixed(2));
          const newEarned = Number(((u.totalEarned ?? 0) + sub.rewardAmount).toFixed(2));
          const newTasks = (u.tasksCompleted ?? 0) + 1;
          batch.update(doc(db, 'users', sub.userId), {
            walletBalance: newBal,
            totalEarned: newEarned,
            tasksCompleted: newTasks,
            dailyTargetProgress: (u.dailyTargetProgress ?? 0) + 1,
            updatedAt: now,
          });
          batch.update(doc(db, 'leaderboard', sub.userId), {
            totalEarned: newEarned,
            tasksCompleted: newTasks,
            updatedAt: now,
          });
        }
        batch.set(doc(collection(db, 'transactions')), {
          userId: sub.userId,
          type: 'reward',
          amount: sub.rewardAmount,
          description: `Task Approved: ${sub.jobTitle}`.slice(0, 200),
          referenceId: sub.id,
          status: 'completed',
          createdAt: now,
        });
      }

      await batch.commit();
      notify(`Submission ${approve ? 'approved and credited' : 'rejected'}.`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `jobSubmissions/${sub.id}`);
    }
  };

  const handleSavePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = promoCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32);
    if (clean.length < 3) {
      notify('Code must be at least 3 characters (A-Z, 0-9).', 'error');
      return;
    }
    const cleanTitle = promoTitle.trim().slice(0, 100) || `${clean} Bonus`;
    const reward = Math.min(2000, Math.max(1, Number(promoReward || 20)));
    const uses = Math.min(1000000, Math.max(1, Number(promoMaxUses || 100)));

    if (editingPromo) {
      try {
        await updateDoc(doc(db, 'promoCodes', editingPromo.id), {
          title: cleanTitle,
          rewardAmount: reward,
          maxUses: uses,
        });
        resetPromoForm();
        notify(`Work Code "${editingPromo.code}" updated.`, 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `promoCodes/${editingPromo.id}`);
      }
      return;
    }

    try {
      await setDoc(doc(db, 'promoCodes', clean), {
        code: clean,
        title: cleanTitle,
        rewardAmount: reward,
        maxUses: uses,
        usedCount: 0,
        active: true,
        createdAt: serverTimestamp(),
      });
      resetPromoForm();
      notify(`Work Code "${clean}" created.`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `promoCodes/${clean}`);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleCreateOrUpdateJob}
        className={`bg-white border rounded-2xl p-6 space-y-4 shadow-sm ${
          editingJob ? 'border-[var(--brand-primary)]' : 'border-slate-200/80'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">
            {editingJob
              ? `Edit Task: ${editingJob.title}`
              : mode === 'quiz'
                ? 'Create Quiz Job'
                : 'Create Micro Job (Typing / Math / Micro Task)'}
          </h2>
          {editingJob && (
            <button
              type="button"
              onClick={resetJobForm}
              className="px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-medium text-slate-700 inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Cancel
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className={mode === 'quiz' ? 'md:col-span-2' : ''}>
            <label className="block text-xs font-medium text-slate-600 mb-1">Task Title</label>
            <input
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          {mode === 'jobs' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Module Type</label>
              <select
                value={moduleType}
                onChange={(e) => setModuleType(e.target.value as typeof moduleType)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
              >
                <option value="typing">Typing Job</option>
                <option value="math">Mathematics Job</option>
                <option value="micro_task">Micro Task</option>
              </select>
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Reward ({sym})</label>
            <input
              type="number"
              required
              min={1}
              max={5000}
              value={rewardAmount}
              onChange={(e) => setRewardAmount(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Max Completions</label>
            <input
              type="number"
              required
              min={1}
              max={1000000}
              value={maxCompletions}
              onChange={(e) => setMaxCompletions(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
        </div>

        <input
          type="text"
          required
          minLength={4}
          maxLength={400}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Task description and instructions..."
          className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
        />

        {mode === 'quiz' ? (
          <div className="space-y-3">
            <input
              type="text"
              required
              maxLength={300}
              value={quizQuestion}
              onChange={(e) => setQuizQuestion(e.target.value)}
              placeholder="Quiz question..."
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input type="text" required value={opt1} onChange={(e) => setOpt1(e.target.value)} placeholder="Option 1" className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white" />
              <input type="text" required value={opt2} onChange={(e) => setOpt2(e.target.value)} placeholder="Option 2" className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white" />
              <input type="text" value={opt3} onChange={(e) => setOpt3(e.target.value)} placeholder="Option 3 (optional)" className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white" />
              <input type="text" value={opt4} onChange={(e) => setOpt4(e.target.value)} placeholder="Option 4 (optional)" className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white" />
            </div>
            <select
              value={correctIdx}
              onChange={(e) => setCorrectIdx(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            >
              <option value="0">Correct: Option 1</option>
              <option value="1">Correct: Option 2</option>
              <option value="2">Correct: Option 3</option>
              <option value="3">Correct: Option 4</option>
            </select>
          </div>
        ) : moduleType === 'typing' ? (
          <textarea
            rows={2}
            required
            maxLength={600}
            value={targetText}
            onChange={(e) => setTargetText(e.target.value)}
            placeholder="Exact passage users must transcribe..."
            className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
        ) : moduleType === 'math' ? (
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={mathExpression}
              onChange={(e) => setMathExpression(e.target.value)}
              placeholder="Expression e.g. 125 * 4"
              className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
            <input
              type="text"
              required
              value={mathAnswer}
              onChange={(e) => setMathAnswer(e.target.value)}
              placeholder="Answer e.g. 500"
              className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3">
          {editingJob && (
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={jobActive}
                onChange={(e) => setJobActive(e.target.checked)}
                className="accent-[var(--brand-primary)]"
              />
              Task Active / Visible to Members
            </label>
          )}
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            {editingJob ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {editingJob ? 'Save Task Changes' : 'Publish Task'}
          </button>
        </div>
      </form>

      {mode === 'jobs' ? (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4 shadow-sm">
          <h3 className="text-base font-bold text-slate-900">
            Submitted Work Review Queue ({allSubmissions.length})
          </h3>
          {allSubmissions.length === 0 ? (
            <p className="text-sm text-slate-500">No task submissions pending review.</p>
          ) : (
            <div className="space-y-3">
              {allSubmissions.map((sub) => (
                <div
                  key={sub.id}
                  className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1 max-w-xl">
                    <div className="text-slate-900 font-semibold">
                      {sub.jobTitle} · <span className="text-purple-600">{sub.userName}</span>
                    </div>
                    <p className="text-slate-600 break-words">{sub.proofText}</p>
                    {sub.proofUrl && <p className="text-[var(--brand-text)] break-all">{sub.proofUrl}</p>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-bold text-slate-900 mr-2">
                      {sym}
                      {sub.rewardAmount}
                    </span>
                    {sub.status === 'pending' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleReviewSubmission(sub, true)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleReviewSubmission(sub, false)}
                          className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" /> Reject
                        </button>
                      </>
                    ) : (
                      <span className="capitalize text-slate-500 font-semibold">{sub.status}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900">
              {editingPromo ? `Edit Work Code: ${editingPromo.code}` : 'Work Code Reward Campaigns'}
            </h3>
            {editingPromo && (
              <button
                type="button"
                onClick={resetPromoForm}
                className="px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-medium text-slate-700 inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Cancel
              </button>
            )}
          </div>
          <form onSubmit={handleSavePromo} className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <input
              type="text"
              required
              disabled={Boolean(editingPromo)}
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
              placeholder="CODE (e.g. WORK100)"
              className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white disabled:opacity-60"
            />
            <input
              type="text"
              required
              value={promoTitle}
              onChange={(e) => setPromoTitle(e.target.value)}
              placeholder="Campaign title"
              className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
            <input
              type="number"
              required
              min={1}
              max={2000}
              value={promoReward}
              onChange={(e) => setPromoReward(e.target.value)}
              placeholder="Reward"
              className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
            <input
              type="number"
              required
              min={1}
              max={1000000}
              value={promoMaxUses}
              onChange={(e) => setPromoMaxUses(e.target.value)}
              placeholder="Max uses"
              className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-semibold cursor-pointer shadow-sm"
            >
              {editingPromo ? 'Save Code' : 'Add Code'}
            </button>
          </form>
          <div className="space-y-2">
            {promoCodes.map((c) => (
              <div key={c.id} className="flex items-center justify-between py-2.5 border-b border-slate-100 text-xs gap-2">
                <div className="min-w-0">
                  <span className="font-mono font-bold text-[var(--brand-text)]">{c.code}</span>
                  <span className="text-slate-600 ml-2">{c.title}</span>
                  {!c.active && <span className="text-slate-400 ml-2">(Paused)</span>}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-mono font-semibold text-slate-900 mr-1">
                    {sym}{c.rewardAmount} ({c.usedCount}/{c.maxUses})
                  </span>
                  <button
                    type="button"
                    onClick={() => startEditPromo(c)}
                    className="p-1.5 rounded-lg bg-[var(--brand-soft)] border border-[var(--brand-border)] text-[var(--brand-text)] cursor-pointer"
                    title={`Edit ${c.code}`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void updateDoc(doc(db, 'promoCodes', c.id), { active: !c.active })}
                    className="p-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-600 cursor-pointer"
                    title={c.active ? 'Pause code' : 'Activate code'}
                  >
                    {c.active ? <Eye className="w-3.5 h-3.5 text-emerald-600" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteDoc(doc(db, 'promoCodes', c.id))}
                    className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-3 shadow-sm">
        <h3 className="text-base font-bold text-slate-900">Published Tasks</h3>
        {jobs
          .filter((j) => (mode === 'quiz' ? j.moduleType === 'quiz' : j.moduleType !== 'quiz'))
          .map((j) => (
            <div key={j.id} className="flex items-center justify-between py-2.5 border-b border-slate-100 text-xs gap-2">
              <div className="min-w-0">
                <span className="text-slate-900 font-semibold">{j.title}</span>
                <span className="text-slate-500 ml-2 capitalize">
                  · {j.moduleType} · {sym}{j.rewardAmount} · {j.active ? 'Live' : 'Hidden'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => startEditJob(j)}
                  className="p-1.5 rounded-lg bg-[var(--brand-soft)] border border-[var(--brand-border)] text-[var(--brand-text)] hover:bg-[var(--brand-deep)] hover:text-white cursor-pointer"
                  title={`Edit ${j.title}`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void updateDoc(doc(db, 'jobs', j.id), {
                      active: !j.active,
                      updatedAt: serverTimestamp(),
                    })
                  }
                  className="p-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-600 cursor-pointer"
                  title={j.active ? 'Hide task' : 'Show task'}
                >
                  {j.active ? <Eye className="w-3.5 h-3.5 text-emerald-600" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
                </button>
                <button
                  type="button"
                  onClick={() => void deleteDoc(doc(db, 'jobs', j.id))}
                  className="p-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-600 hover:text-white cursor-pointer"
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

export function AdminUsersAndWalletPanel({ mode }: { mode: 'users' | 'wallet' | 'withdrawals' }) {
  const { allUsers, allWithdrawals, settings, notify } = usePlatform();
  const sym = settings.currencySymbol || '৳';
  const [search, setSearch] = useState('');
  const [targetUid, setTargetUid] = useState('');
  const [adjustType, setAdjustType] = useState<'credit' | 'debit'>('credit');
  const [adjustAmount, setAdjustAmount] = useState('100');
  const [adjustNote, setAdjustNote] = useState('Admin balance adjustment');
  const [payoutRefs, setPayoutRefs] = useState<Record<string, string>>({});

  const filteredUsers = allUsers.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return u.displayName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
  });

  const handleWalletAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    const uid = targetUid || filteredUsers[0]?.uid;
    const user = allUsers.find((u) => u.uid === uid);
    const amount = Math.max(1, Number(adjustAmount || 0));
    if (!user) {
      notify('Select a user first.', 'error');
      return;
    }
    if (adjustType === 'debit' && user.walletBalance < amount) {
      notify('Debit amount exceeds user balance.', 'error');
      return;
    }

    const now = serverTimestamp();
    const batch = writeBatch(db);
    const newBal =
      adjustType === 'credit'
        ? Number((user.walletBalance + amount).toFixed(2))
        : Number((user.walletBalance - amount).toFixed(2));
    const newEarned =
      adjustType === 'credit' ? Number((user.totalEarned + amount).toFixed(2)) : user.totalEarned;

    batch.update(doc(db, 'users', user.uid), {
      walletBalance: newBal,
      totalEarned: newEarned,
      updatedAt: now,
    });
    if (adjustType === 'credit') {
      batch.update(doc(db, 'leaderboard', user.uid), {
        totalEarned: newEarned,
        updatedAt: now,
      });
    }
    batch.set(doc(collection(db, 'transactions')), {
      userId: user.uid,
      type: adjustType,
      amount,
      description: adjustNote.trim().slice(0, 200) || 'Admin wallet update',
      status: 'completed',
      createdAt: now,
    });

    try {
      await batch.commit();
      notify(`Wallet ${adjustType}ed by ${sym}${amount}.`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
    }
  };

  const handleWithdrawalDecision = async (w: WithdrawalRequest, approve: boolean) => {
    const trxRef = (payoutRefs[w.id] || '').trim().slice(0, 180);
    try {
      const now = serverTimestamp();
      const batch = writeBatch(db);
      if (approve) {
        const userSnap = await getDoc(doc(db, 'users', w.userId));
        if (!userSnap.exists()) return;
        const u = userSnap.data() as UserProfile;
        if (u.walletBalance < w.amount) {
          notify('User balance is now lower than withdrawal amount.', 'error');
          return;
        }
        batch.update(doc(db, 'users', w.userId), {
          walletBalance: Number((u.walletBalance - w.amount).toFixed(2)),
          updatedAt: now,
        });
      }

      const noteText = approve
        ? trxRef
          ? `Paid via ${w.method} · TrxID: ${trxRef}`.slice(0, 240)
          : `Paid out via ${w.method} by administrator`
        : trxRef
          ? `Rejected: ${trxRef}`.slice(0, 240)
          : 'Rejected by administrator';

      batch.update(doc(db, 'withdrawals', w.id), {
        status: approve ? 'approved' : 'rejected',
        adminNote: noteText,
        updatedAt: now,
      });

      batch.set(doc(collection(db, 'transactions')), {
        userId: w.userId,
        type: 'withdrawal',
        amount: w.amount,
        description: approve && trxRef
          ? `Withdrawal Paid (${w.method}) · Ref: ${trxRef}`.slice(0, 200)
          : `Withdrawal ${approve ? 'Approved' : 'Rejected'} (${w.method})`,
        referenceId: w.id,
        status: approve ? 'completed' : 'rejected',
        createdAt: now,
      });

      batch.set(doc(collection(db, 'notifications')), {
        userId: w.userId,
        title: approve ? 'Withdrawal Paid' : 'Withdrawal Declined',
        message: approve
          ? `Your ${w.method} withdrawal of ${sym}${w.amount.toLocaleString()} to ${w.accountNumber} is paid.${trxRef ? ` Ref: ${trxRef}` : ''}`.slice(0, 400)
          : `Your ${w.method} withdrawal of ${sym}${w.amount.toLocaleString()} was declined.${trxRef ? ` Reason: ${trxRef}` : ''}`.slice(0, 400),
        type: 'withdrawal',
        readBy: [],
        createdAt: now,
      });

      await batch.commit();
      setPayoutRefs((prev) => {
        const next = { ...prev };
        delete next[w.id];
        return next;
      });
      notify(`Withdrawal ${approve ? 'approved & user notified' : 'rejected'}.`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `withdrawals/${w.id}`);
    }
  };

  if (mode === 'users') {
    return (
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">User Management ({allUsers.length})</h2>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email..."
            className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 w-full sm:w-64 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-4 font-semibold">Member</th>
                <th className="py-2 pr-4 font-semibold">Email</th>
                <th className="py-2 pr-4 text-right font-semibold">Balance</th>
                <th className="py-2 pr-4 font-semibold">Status</th>
                <th className="py-2 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((u) => (
                <tr key={u.uid} className="border-b border-slate-100">
                  <td className="py-3 pr-4 text-slate-900 font-semibold">{u.displayName}</td>
                  <td className="py-3 pr-4 text-slate-600">{u.email}</td>
                  <td className="py-3 pr-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {sym}
                    {u.walletBalance.toLocaleString()}
                  </td>
                  <td className="py-3 pr-4 capitalize text-slate-600">{u.status}</td>
                  <td className="py-3 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        void updateDoc(doc(db, 'users', u.uid), {
                          status: u.status === 'active' ? 'suspended' : 'active',
                          updatedAt: serverTimestamp(),
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 hover:border-[var(--brand-primary)] hover:text-[var(--brand-text)] font-medium cursor-pointer"
                    >
                      {u.status === 'active' ? 'Suspend' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (mode === 'wallet') {
    return (
      <form
        onSubmit={handleWalletAdjust}
        className="max-w-xl bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4 shadow-sm"
      >
        <h2 className="text-base font-bold text-slate-900">Admin Wallet Adjustment</h2>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Select Member</label>
          <select
            value={targetUid || allUsers[0]?.uid || ''}
            onChange={(e) => setTargetUid(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          >
            {allUsers.map((u) => (
              <option key={u.uid} value={u.uid}>
                {u.displayName} ({u.email}) — {sym}
                {u.walletBalance}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <select
            value={adjustType}
            onChange={(e) => setAdjustType(e.target.value as 'credit' | 'debit')}
            className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          >
            <option value="credit">Credit (+)</option>
            <option value="debit">Debit (-)</option>
          </select>
          <input
            type="number"
            required
            min={1}
            value={adjustAmount}
            onChange={(e) => setAdjustAmount(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
        </div>
        <input
          type="text"
          required
          maxLength={200}
          value={adjustNote}
          onChange={(e) => setAdjustNote(e.target.value)}
          placeholder="Ledger reason..."
          className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[var(--brand-primary)] focus:bg-white"
        />
        <button
          type="submit"
          className="px-4 py-2.5 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-semibold cursor-pointer shadow-sm"
        >
          Apply Wallet Update
        </button>
      </form>
    );
  }

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-6 space-y-4 shadow-sm">
      <div className="space-y-2">
        <h2 className="text-base font-bold text-slate-900">
          Withdrawal Management ({allWithdrawals.length})
        </h2>
        <div className="p-3.5 rounded-xl bg-purple-50 border border-purple-200 text-xs text-purple-900 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
          <span>
            Wallet balances are funded by platform earnings and order/fee revenue. To complete a real payout, send the money from your bKash or Binance account to the member&apos;s account below, enter the real Payout TrxID, and click <strong className="font-bold">Approve &amp; Mark Paid</strong>.
          </span>
        </div>
      </div>

      {allWithdrawals.length === 0 ? (
        <p className="text-sm text-slate-500">No withdrawal requests recorded.</p>
      ) : (
        <div className="space-y-3">
          {allWithdrawals.map((w) => {
            const member = allUsers.find((u) => u.uid === w.userId);
            return (
              <div
                key={w.id}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="text-slate-900 font-bold">
                      {w.userName} · {w.method}
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-600 break-all">
                      <Mail className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                      <span>{member?.email || 'No email linked'}</span>
                    </div>
                    <div className="font-mono text-slate-500">
                      Account: <span className="text-slate-900 font-semibold">{w.accountNumber}</span>
                    </div>
                    {member && (
                      <div className="text-[11px] text-slate-500">
                        Current Wallet: <span className="font-mono font-semibold text-slate-800">{sym}{member.walletBalance.toLocaleString()}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                      {sym}
                      {w.amount.toLocaleString()}
                    </span>
                    <span
                      className={`capitalize font-semibold px-2.5 py-1 rounded-lg ${
                        w.status === 'approved'
                          ? 'bg-emerald-100 text-emerald-700'
                          : w.status === 'rejected'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {w.status}
                    </span>
                  </div>
                </div>

                {w.adminNote && (
                  <div className="text-[11px] text-slate-500 border-t border-slate-200 pt-2">
                    Payout Note: <span className="text-slate-800 font-mono">{w.adminNote}</span>
                  </div>
                )}

                {w.status === 'pending' && (
                  <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-200">
                    <input
                      type="text"
                      maxLength={180}
                      value={payoutRefs[w.id] || ''}
                      onChange={(e) =>
                        setPayoutRefs((prev) => ({ ...prev, [w.id]: e.target.value }))
                      }
                      placeholder={`Enter ${w.method} Payout TrxID / Order ID (or rejection reason)`}
                      className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[var(--brand-primary)]"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleWithdrawalDecision(w, true)}
                        className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Approve &amp; Mark Paid
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleWithdrawalDecision(w, false)}
                        className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
