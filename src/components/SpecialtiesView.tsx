import { useMemo, useState } from 'react';
import { Search, ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
import type { ClinicalCase, Difficulty, Language, SpecialtyDefinition } from '../types/medsim';
import { INSTRUMENTAL_EXAMS, LAB_TESTS, SPECIALTIES } from '../data/medicalCatalog';
import { getT } from '../i18n/translations';

interface SpecialtiesViewProps {
  language: Language;
  cases: ClinicalCase[];
  onStartCase: (c: ClinicalCase) => void;
  onOpenGenerator: () => void;
}

export function SpecialtiesView({
  language,
  cases,
  onStartCase,
  onOpenGenerator,
}: SpecialtiesViewProps) {
  const t = getT(language);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<SpecialtyDefinition | null>(null);
  const [diffFilter, setDiffFilter] = useState<Difficulty | 'all'>('all');

  const filteredSpecialties = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SPECIALTIES;
    return SPECIALTIES.filter(
      (s) =>
        s.name[language].toLowerCase().includes(q) ||
        s.description[language].toLowerCase().includes(q) ||
        s.coreDiseases[language].some((d) => d.toLowerCase().includes(q))
    );
  }, [query, language]);

  if (selected) {
    const specCases = cases.filter(
      (c) =>
        c.specialtyId === selected.id &&
        (diffFilter === 'all' || c.difficulty === diffFilter)
    );

    return (
      <div className="space-y-6 animate-fade-in">
        <button
          type="button"
          onClick={() => setSelected(null)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D5AA6] dark:text-[#529CE0] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t.back}</span>
        </button>

        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
            {t.guidelineLabel}: {selected.guidelineRef}
          </p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {selected.name[language]}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 max-w-3xl">
            {selected.description[language]}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6 pt-5 border-t border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
                {t.diseasesLabel}
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                {selected.coreDiseases[language].map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
                {t.recommendedLabs}
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                {selected.commonLabs.map((id) => {
                  const def = LAB_TESTS.find((x) => x.id === id);
                  return def ? <li key={id}>{def.name[language]}</li> : null;
                })}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
                {t.recommendedImaging}
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                {selected.commonInstrumental.map((id) => {
                  const def = INSTRUMENTAL_EXAMS.find((x) => x.id === id);
                  return def ? <li key={id}>{def.name[language]}</li> : null;
                })}
              </ul>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {t.nav.simulation} ({specCases.length})
          </h2>
          <div className="flex items-center gap-1.5">
            {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setDiffFilter(lvl)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  diffFilter === lvl
                    ? 'bg-[#0B2341] text-white dark:bg-[#1E72C6]'
                    : 'bg-white border border-slate-200 text-slate-600 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                {lvl === 'all' ? t.all : t.difficulty[lvl]}
              </button>
            ))}
          </div>
        </div>

        {specCases.length === 0 ? (
          <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-300">{t.noCasesInSpecialty}</p>
            <button
              type="button"
              onClick={onOpenGenerator}
              className="px-4 py-2 rounded-lg bg-[#0D5AA6] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t.generateNewCaseCta}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {specCases.map((c) => (
              <article
                key={c.id}
                className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-4"
              >
                <div>
                  <p className="text-xs text-slate-500 mb-1">
                    {t.difficulty[c.difficulty]} · {c.presentationType[language]}
                  </p>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    {c.title[language]}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5">
                    {c.initialSummary[language]}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onStartCase(c)}
                  className="self-start px-4 py-2 rounded-lg bg-[#0D5AA6] hover:bg-[#0B4A8A] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{t.startCase}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </article>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.specialtiesTitle}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {t.specialtiesSubtitle}
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.search}
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredSpecialties.map((spec) => {
          const count = cases.filter((c) => c.specialtyId === spec.id).length;
          return (
            <button
              key={spec.id}
              type="button"
              onClick={() => setSelected(spec)}
              className="text-left p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#0D5AA6]/60 transition-colors cursor-pointer flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    {spec.name[language]}
                  </h2>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {count} {count === 1 ? 'hal' : language === 'tr' ? 'vaka' : 'hal'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {spec.description[language]}
                </p>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800 truncate">
                {spec.guidelineRef}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
