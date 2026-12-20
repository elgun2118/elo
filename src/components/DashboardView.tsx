import { ArrowRight, HeartPulse, Siren, GraduationCap, Sparkles } from 'lucide-react';
import type { AppRoute, ClinicalCase, Language, SimulationRecord, UserProfile } from '../types/medsim';
import { getT } from '../i18n/translations';
import { SPECIALTIES } from '../data/medicalCatalog';

interface DashboardViewProps {
  language: Language;
  user: UserProfile;
  cases: ClinicalCase[];
  history: SimulationRecord[];
  onNavigate: (route: AppRoute) => void;
  onStartCase: (c: ClinicalCase) => void;
}

export function DashboardView({
  language,
  user,
  cases,
  history,
  onNavigate,
  onStartCase,
}: DashboardViewProps) {
  const t = getT(language);
  const primaryCase = cases.find((c) => c.id === 'cardio-stemi-anterior-01') ?? cases[0];

  const totalCompleted = history.length;
  const correctCount = history.filter((r) => r.isCorrect).length;
  const avgScore = totalCompleted
    ? Math.round(history.reduce((s, r) => s + r.score, 0) / totalCompleted)
    : 0;
  const totalMinutes = Math.round(history.reduce((s, r) => s + r.durationSec, 0) / 60);

  const specialtyStats = ['cardiology', 'pulmonology', 'neurology', 'emergency'].map((id) => {
    const spec = SPECIALTIES.find((s) => s.id === id);
    const items = history.filter((r) => r.specialtyId === id);
    const score = items.length
      ? Math.round(items.reduce((s, r) => s + r.score, 0) / items.length)
      : null;
    return {
      id,
      name: spec?.name[language] ?? id,
      count: items.length,
      score,
    };
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <p className="text-xs font-medium text-[#0D5AA6] dark:text-[#529CE0]">
          {user.name} · {t.levels[user.level]}
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-0.5">
          {t.dashboardTitle}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          {t.dashboardSubtitle}
        </p>
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t.kpiCompleted, value: `${totalCompleted}`, suffix: '' },
          { label: t.kpiCorrect, value: `${correctCount}`, suffix: totalCompleted ? `/${totalCompleted}` : '' },
          { label: t.kpiAvgScore, value: `${avgScore}`, suffix: '/100' },
          { label: t.kpiTime, value: `${totalMinutes}`, suffix: ` ${t.minutes}` },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</p>
            <p className="text-2xl font-mono font-bold tabular-nums text-slate-900 dark:text-white mt-1.5">
              {kpi.value}
              <span className="text-xs font-normal text-slate-400">{kpi.suffix}</span>
            </p>
          </div>
        ))}
      </div>

      {/* Featured Acute MI Simulation Anchor */}
      {primaryCase && (
        <section className="p-6 rounded-xl bg-[#0B2341] text-white flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-sky-300 flex items-center gap-1.5">
              <HeartPulse className="w-4 h-4" />
              <span>
                {t.featuredCaseLabel} · {primaryCase.patientId}
              </span>
            </p>
            <h2 className="text-xl font-bold leading-snug">{primaryCase.title[language]}</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              {primaryCase.initialSummary[language]}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onStartCase(primaryCase)}
            className="self-start lg:self-center px-6 py-3 rounded-lg bg-[#1E72C6] hover:bg-[#1963AE] text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <span>{t.launchPrimaryCase}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      )}

      {/* Middle 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {t.recentCases}
          </h2>

          {history.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
              {t.noRecentCases}
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {history.slice(0, 5).map((r) => (
                <li key={r.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      {r.caseTitle[language]}
                    </p>
                    <p className="text-xs text-slate-500">
                      {t.modeLabels[r.mode]} · {r.isCorrect ? t.correctBadge : t.incorrectBadge}
                    </p>
                  </div>
                  <span className="font-mono font-semibold tabular-nums text-sm text-slate-900 dark:text-white">
                    {r.score}/100
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="lg:col-span-5 p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {t.specialtyPerformance}
          </h2>
          <div className="space-y-3.5">
            {specialtyStats.map((st) => (
              <div key={st.id}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-slate-700 dark:text-slate-200">{st.name}</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {st.score !== null ? `${st.score}/100` : '—'}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-[#0D5AA6] dark:bg-[#529CE0]"
                    style={{ width: `${st.score ?? 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Quick Action Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('emergency')}
          className="text-left p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-red-300 transition-colors cursor-pointer flex items-start gap-3"
        >
          <Siren className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">{t.nav.emergency}</p>
            <p className="text-xs text-slate-500 mt-1">{t.emergencySubtitle}</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('professor')}
          className="text-left p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#0D5AA6]/60 transition-colors cursor-pointer flex items-start gap-3"
        >
          <GraduationCap className="w-5 h-5 text-[#0D5AA6] dark:text-[#529CE0] shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">{t.nav.professor}</p>
            <p className="text-xs text-slate-500 mt-1">{t.professorSubtitle}</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('generator')}
          className="text-left p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#0D5AA6]/60 transition-colors cursor-pointer flex items-start gap-3"
        >
          <Sparkles className="w-5 h-5 text-[#0D5AA6] dark:text-[#529CE0] shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">{t.generateNewCaseCta}</p>
            <p className="text-xs text-slate-500 mt-1">{t.generatorSubtitle}</p>
          </div>
        </button>
      </div>
    </div>
  );
}
