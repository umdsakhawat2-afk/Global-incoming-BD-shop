import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Play,
  Rocket,
} from 'lucide-react';
import { usePlatform, type DashTab, type JobsTab } from '../context/PlatformContext';
import { DEFAULT_GUIDE_MODULES } from '../lib/theme';
import type { AppSection, GuideItemConfig } from '../types/domain';

export function GuidesView() {
  const { firebaseUser, settings, setActiveSection, openJobsTab, openDashboardTab, notify } = usePlatform();
  const storageKey = `gibd_guides_${firebaseUser?.uid || 'guest'}`;

  const guides = useMemo<GuideItemConfig[]>(() => {
    const source =
      settings.guideModules && settings.guideModules.length > 0
        ? settings.guideModules
        : DEFAULT_GUIDE_MODULES;
    return source.filter((g) => g.visible !== false);
  }, [settings.guideModules]);

  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [expandedId, setExpandedId] = useState<string>(guides[0]?.id || 'guide_typing');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      setCompletedIds(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      setCompletedIds([]);
    }
  }, [storageKey]);

  const runGuideAction = (g: GuideItemConfig) => {
    if (g.actionType === 'jobs_tab') {
      openJobsTab((g.actionTarget as JobsTab) || 'typing');
      return;
    }
    if (g.actionType === 'dashboard_tab') {
      openDashboardTab((g.actionTarget as DashTab) || 'overview');
      return;
    }
    setActiveSection((g.actionTarget as AppSection) || 'shop');
  };

  const toggleComplete = (id: string) => {
    setCompletedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      if (!prev.includes(id)) {
        notify('Guide marked completed!', 'success');
      }
      return next;
    });
  };

  const totalCount = Math.max(1, guides.length);
  const doneCount = guides.filter((g) => completedIds.includes(g.id)).length;
  const pct = guides.length > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
  const nextGuide = guides.find((g) => !completedIds.includes(g.id)) || guides[0];
  const levelLabel =
    doneCount >= 5 ? 'Pro Member' : doneCount >= 2 ? 'Intermediate' : 'Starter';

  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-28 space-y-6">
      {/* Purple Progress Hero Card */}
      <section className="rounded-2xl bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 text-white p-5 sm:p-7 shadow-md space-y-5 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center mx-auto sm:mx-0">
            <svg className="w-24 h-24 -rotate-90" viewBox="0 0 84 84" aria-hidden="true">
              <circle
                cx="42"
                cy="42"
                r={radius}
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="8"
                fill="none"
              />
              <circle
                cx="42"
                cy="42"
                r={radius}
                stroke="#FACC15"
                strokeWidth="8"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-300"
              />
            </svg>
            <span className="absolute text-lg font-extrabold font-mono tabular-nums">{pct}%</span>
          </div>

          <div className="flex-1 text-center sm:text-left space-y-2">
            <h1 className="text-xl sm:text-2xl font-bold">Your Platform Guides</h1>
            <p className="text-xs sm:text-sm text-purple-100">
              {doneCount} of {guides.length} practical guides completed.
            </p>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-slate-900 text-xs font-bold">
              <Rocket className="w-3.5 h-3.5" />
              Level: {levelLabel}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <div className="rounded-xl bg-white/15 backdrop-blur-sm border border-white/20 p-3 text-center">
            <div className="text-lg font-bold font-mono tabular-nums">{guides.length}</div>
            <div className="text-[11px] text-purple-100">Total Guides</div>
          </div>
          <div className="rounded-xl bg-white/15 backdrop-blur-sm border border-white/20 p-3 text-center">
            <div className="text-lg font-bold font-mono tabular-nums">
              {doneCount}/{guides.length}
            </div>
            <div className="text-[11px] text-purple-100">Completed</div>
          </div>
          <div className="rounded-xl bg-white/15 backdrop-blur-sm border border-white/20 p-3 text-center">
            <div className="text-lg font-bold font-mono tabular-nums">{Math.max(3, guides.length * 3)} min</div>
            <div className="text-[11px] text-purple-100">Est. Reading</div>
          </div>
        </div>
      </section>

      {/* Continue Next Guide Card */}
      {nextGuide && (
        <section className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center gap-4">
          <button
            type="button"
            onClick={() => setExpandedId(nextGuide.id)}
            className="w-full sm:w-40 aspect-[16/9] rounded-xl bg-gradient-to-br from-[var(--brand-soft)] via-white to-purple-50 border border-[var(--brand-border)] flex flex-col items-center justify-center gap-1.5 shrink-0 cursor-pointer hover:border-[var(--brand-primary)] transition-colors"
          >
            <span className="w-10 h-10 rounded-full bg-[var(--brand-deep)] text-white flex items-center justify-center shadow">
              <Play className="w-4 h-4 ml-0.5" />
            </span>
            <span className="text-[11px] font-semibold text-slate-700">{nextGuide.sessionLabel}</span>
          </button>

          <div className="flex-1 space-y-2 min-w-0">
            <div className="text-xs font-semibold text-[var(--brand-text)]">Continue Where You Left Off</div>
            <h2 className="text-base font-bold text-slate-900">{nextGuide.title}</h2>
            <p className="text-xs text-slate-600">{nextGuide.summary}</p>
            <div className="h-2 rounded-full bg-[var(--brand-soft)] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[var(--brand-light)] to-[var(--brand-deep)] rounded-full transition-all duration-300"
                style={{ width: `${Math.max(12, pct)}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => runGuideAction(nextGuide)}
            className="px-4 py-2.5 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {nextGuide.ctaLabel}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </section>
      )}

      {/* All Course / Guide Modules */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold text-slate-900">Workflow Guide Sessions</h2>
          <span className="px-2.5 py-1 rounded-lg bg-[var(--brand-soft)] text-[var(--brand-text)] text-xs font-semibold">
            {guides.length} Sessions
          </span>
        </div>

        <div className="space-y-3">
          {guides.map((g) => {
            const done = completedIds.includes(g.id);
            const open = expandedId === g.id;
            return (
              <div
                key={g.id}
                className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(open ? '' : g.id)}
                  className="w-full p-4 flex items-center gap-3.5 text-left cursor-pointer hover:bg-slate-50/70 transition-colors"
                >
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[var(--brand-light)] to-[var(--brand-deep)] text-white flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span className="font-semibold text-[var(--brand-text)]">{g.sessionLabel}</span>
                      <span>·</span>
                      <span>{g.duration} read</span>
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                      {g.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold font-mono ${
                        done
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-[var(--brand-soft)] text-[var(--brand-text)]'
                      }`}
                    >
                      {done ? '100%' : '0%'}
                    </span>
                    {open ? (
                      <ChevronUp className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {open && (
                  <div className="px-4 pb-4 pt-2 border-t border-slate-100 space-y-3">
                    <p className="text-xs text-slate-600">{g.summary}</p>
                    <ol className="space-y-2 text-xs text-slate-700 list-decimal pl-4">
                      {g.steps.map((step, i) => (
                        <li key={i} className="leading-relaxed">
                          {step}
                        </li>
                      ))}
                    </ol>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => toggleComplete(g.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                          done
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {done ? 'Completed' : 'Mark as Complete'}
                      </button>

                      <button
                        type="button"
                        onClick={() => runGuideAction(g)}
                        className="px-4 py-2 rounded-xl bg-[var(--brand-deep)] hover:bg-[var(--brand-dark)] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {g.ctaLabel}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
