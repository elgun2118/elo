import { useMemo, useState } from 'react';
import { Search, Trash2 } from 'lucide-react';
import type { EcgPattern, ImagingKey, Language, SimulationRecord } from '../types/medsim';
import { LAB_TESTS, SPECIALTIES } from '../data/medicalCatalog';
import { KNOWLEDGE_MONOGRAPHS } from '../data/knowledgeBase';
import { getT } from '../i18n/translations';
import { EcgViewer } from './EcgViewer';
import { ImagingViewer } from './ImagingViewer';

export function RadiologyLab({ language, darkMode }: { language: Language; darkMode: boolean }) {
  const t = getT(language);
  const [pattern, setPattern] = useState<EcgPattern>('stemi_anterior');
  const [imgKey, setImgKey] = useState<Exclude<ImagingKey, 'none'>>('xray_congestion');

  const ecgOptions: { id: EcgPattern; label: { az: string; tr: string }; note: { az: string; tr: string } }[] = [
    {
      id: 'stemi_anterior',
      label: { az: 'Ön divar STEMI (LAD)', tr: 'Anterior STEMI (LAD)' },
      note: {
        az: 'V1–V4 kanallarında konveks ST elevasiyası, II/III/aVF resiprok ST depressiyası.',
        tr: 'V1–V4 derivasyonlarında konveks ST elevasyonu, II/III/aVF resiprokal depresyon.',
      },
    },
    {
      id: 'stemi_inferior',
      label: { az: 'Aşağı divar STEMI (RCA)', tr: 'İnferior STEMI (RCA)' },
      note: {
        az: 'II, III, aVF kanallarında ST elevasiyası, sinus bradikardiyası, I/aVL depressiya.',
        tr: 'II, III, aVF ST elevasyonu, sinüs bradikardisi, I/aVL resiprokal depresyon.',
      },
    },
    {
      id: 'nstemi',
      label: { az: 'NSTEMI / Subendokardial işemiya', tr: 'NSTEMI / Subendokardiyal iskemi' },
      note: {
        az: 'V3–V6, I, aVL kanallarında horizontal ST depressiyası və T-dişi inversiyası.',
        tr: 'V3–V6, I, aVL derivasyonlarında horizontal ST depresyonu ve T negatifliği.',
      },
    },
    {
      id: 'pe_s1q3t3',
      label: { az: 'Ağciyər emboliyası (S1Q3T3)', tr: 'Pulmoner emboli (S1Q3T3)' },
      note: {
        az: 'Sinus taxikardiyası, I-də dərin S, III-də Q və mənfi T dişi.',
        tr: 'Sinüs taşikardisi, D1’de derin S, D3’te Q ve negatif T dalgası.',
      },
    },
    {
      id: 'afib',
      label: { az: 'Qulaqcıq fibrilyasiyası (AF)', tr: 'Atriyal fibrilasyon (AF)' },
      note: {
        az: 'P dişləri yoxdur, RR intervalları qeyri-müntəzəmdir.',
        tr: 'P dalgası yok, RR mesafeleri düzensiz.',
      },
    },
    {
      id: 'normal',
      label: { az: 'Normal sinus ritmi', tr: 'Normal sinüs ritmi' },
      note: {
        az: 'Müntəzəm ritm, izoelektrik ST seqmenti, normal P-QRS-T.',
        tr: 'Düzenli ritim, izoelektrik ST segmenti, normal P-QRS-T.',
      },
    },
  ];

  const activeEcg = ecgOptions.find((e) => e.id === pattern)!;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t.radiologyTitle}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{t.radiologySubtitle}</p>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {ecgOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPattern(opt.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                pattern === opt.id
                  ? 'bg-[#0B2341] text-white dark:bg-[#1E72C6]'
                  : 'bg-white border border-slate-200 text-slate-700 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              {opt.label[language]}
            </button>
          ))}
        </div>

        <EcgViewer
          pattern={pattern}
          interpretation={activeEcg.note[language]}
          language={language}
          darkMode={darkMode}
        />
      </div>

      <div className="space-y-3 pt-2">
        <div className="flex flex-wrap gap-1.5">
          {([
            ['xray_normal', language === 'tr' ? 'Normal Akciğer Grafisi' : 'Normal döş rentgeni'],
            ['xray_congestion', language === 'tr' ? 'Pulmoner Konjesyon (PA)' : 'Ağciyər durğunluğu (PA)'],
            ['ct_chest_pe', language === 'tr' ? 'BT Pulmoner Anjiyografi (PE)' : 'KT Pulmoner angioqrafiya (PE)'],
            ['ct_head_stroke', language === 'tr' ? 'Beyin BT (İskemik İnme)' : 'Beyin KT (İşemik insult)'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setImgKey(key)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                imgKey === key
                  ? 'bg-[#0B2341] text-white dark:bg-[#1E72C6]'
                  : 'bg-white border border-slate-200 text-slate-700 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <ImagingViewer
          imagingKey={imgKey}
          title={
            imgKey === 'xray_normal'
              ? language === 'tr'
                ? 'Normal PA Akciğer Grafisi'
                : 'Normal PA döş qəfəsi rentgeni'
              : imgKey === 'xray_congestion'
                ? language === 'tr'
                  ? 'Kardiyomegali ve Pulmoner Konjesyon'
                  : 'Kardiomeqaliya və ağciyər durğunluğu'
                : imgKey === 'ct_chest_pe'
                  ? language === 'tr'
                    ? 'BT Pulmoner Anjiyografi'
                    : 'KT Pulmoner angioqrafiya'
                  : language === 'tr'
                    ? 'Aksiyal Kontrastsız Beyin BT'
                    : 'Aksial kontrastsız beyin KT'
          }
          language={language}
        />
      </div>
    </div>
  );
}

export function LaboratoryCenter({ language }: { language: Language }) {
  const t = getT(language);
  const [query, setQuery] = useState('');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return LAB_TESTS;
    return LAB_TESTS.filter(
      (x) =>
        x.name[language].toLowerCase().includes(q) ||
        x.shortName.toLowerCase().includes(q) ||
        x.description[language].toLowerCase().includes(q)
    );
  }, [query, language]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.laboratoryTitle}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{t.laboratorySubtitle}</p>
        </div>
        <div className="relative w-full sm:w-64">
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

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-xs text-slate-500 text-left">
                <th className="py-3 px-4 font-semibold">{t.testName}</th>
                <th className="py-3 px-4 font-semibold">Kod</th>
                <th className="py-3 px-4 font-semibold">{t.referenceRange}</th>
                <th className="py-3 px-4 font-semibold">{t.unit}</th>
                <th className="py-3 px-4 font-semibold">{t.interpretation}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((test) => (
                <tr key={test.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">
                    {test.name[language]}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-500">{test.shortName}</td>
                  <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-800 dark:text-slate-200">
                    {test.referenceRange}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-500">{test.unit}</td>
                  <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                    {test.description[language]}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function KnowledgeBaseView({ language }: { language: Language }) {
  const t = getT(language);
  const [selectedId, setSelectedId] = useState(KNOWLEDGE_MONOGRAPHS[0].id);
  const active = KNOWLEDGE_MONOGRAPHS.find((m) => m.id === selectedId) ?? KNOWLEDGE_MONOGRAPHS[0];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t.knowledgeTitle}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{t.knowledgeSubtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <aside className="lg:col-span-4 space-y-2">
          {KNOWLEDGE_MONOGRAPHS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedId(m.id)}
              className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                m.id === active.id
                  ? 'border-[#0B2341] bg-[#0B2341] text-white dark:border-[#1E72C6] dark:bg-[#1E72C6]'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white hover:border-[#0D5AA6]/50'
              }`}
            >
              <p className={`text-[11px] font-mono ${m.id === active.id ? 'text-sky-200' : 'text-slate-500'}`}>
                ICD-10: {m.icd10} · {t.difficulty[m.difficulty]}
              </p>
              <p className="text-sm font-semibold mt-0.5">{m.name[language]}</p>
            </button>
          ))}
        </aside>

        <article className="lg:col-span-8 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
          <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500 font-mono">
              {t.verifiedLabel} · ICD-10: {active.icd10}
            </p>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
              {active.name[language]}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 text-sm">
            {([
              [t.kbSections.definition, active.definition[language]],
              [t.kbSections.etiology, active.etiology[language]],
              [t.kbSections.pathophysiology, active.pathophysiology[language]],
              [t.kbSections.prognosis, active.prognosis[language]],
            ] as const).map(([label, text]) => (
              <section key={label}>
                <h3 className="text-xs font-semibold text-[#0D5AA6] dark:text-[#529CE0] mb-1">
                  {label}
                </h3>
                <p className="text-slate-700 dark:text-slate-200 leading-relaxed">{text}</p>
              </section>
            ))}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-slate-100 dark:border-slate-800">
              {([
                [t.kbSections.riskFactors, active.riskFactors[language]],
                [t.kbSections.clinicalManifestations, active.clinicalManifestations[language]],
                [t.kbSections.anamnesisFindings, active.anamnesisFindings[language]],
                [t.kbSections.physicalExamFindings, active.physicalExamFindings[language]],
                [t.kbSections.laboratoryFindings, active.laboratoryFindings[language]],
                [t.kbSections.instrumentalFindings, active.instrumentalFindings[language]],
                [t.kbSections.diagnosticCriteria, active.diagnosticCriteria[language]],
                [t.kbSections.differentialDiagnosis, active.differentialDiagnosis[language]],
                [t.kbSections.treatmentPrinciples, active.treatmentPrinciples[language]],
                [t.kbSections.complications, active.complications[language]],
              ] as const).map(([label, list]) => (
                <section key={label}>
                  <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-100 mb-1.5">
                    {label}
                  </h3>
                  <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                    {list.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                {t.kbSections.referenceSources}
              </h3>
              <p className="text-xs text-slate-500">{active.referenceSources.join(' · ')}</p>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}

export function PerformanceView({
  language,
  history,
  onClear,
}: {
  language: Language;
  history: SimulationRecord[];
  onClear: () => void;
}) {
  const t = getT(language);

  const avgCat = useMemo(() => {
    if (history.length === 0) return null;
    const sum = history.reduce(
      (acc, r) => ({
        anamnesis: acc.anamnesis + r.breakdown.anamnesis,
        physicalExam: acc.physicalExam + r.breakdown.physicalExam,
        diagnostics: acc.diagnostics + r.breakdown.diagnostics,
        differential: acc.differential + r.breakdown.differential,
        finalDiagnosis: acc.finalDiagnosis + r.breakdown.finalDiagnosis,
        treatment: acc.treatment + r.breakdown.treatment,
      }),
      { anamnesis: 0, physicalExam: 0, diagnostics: 0, differential: 0, finalDiagnosis: 0, treatment: 0 }
    );
    const n = history.length;
    return [
      { label: t.catAnamnesis, val: Math.round(sum.anamnesis / n), max: 20 },
      { label: t.catPhysical, val: Math.round(sum.physicalExam / n), max: 15 },
      { label: t.catDiagnostics, val: Math.round(sum.diagnostics / n), max: 15 },
      { label: t.catDifferential, val: Math.round(sum.differential / n), max: 15 },
      { label: t.catFinalDiagnosis, val: Math.round(sum.finalDiagnosis / n), max: 20 },
      { label: t.catTreatment, val: Math.round(sum.treatment / n), max: 15 },
    ];
  }, [history, t]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.perfTitle}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{t.perfSubtitle}</p>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-red-600 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t.clearHistory}</span>
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="p-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center text-sm text-slate-500">
          {t.noRecentCases}
        </div>
      ) : (
        <>
          {avgCat && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              {avgCat.map((c) => (
                <div key={c.label}>
                  <p className="text-xs text-slate-500 truncate">{c.label}</p>
                  <p className="text-xl font-mono font-bold tabular-nums text-slate-900 dark:text-white mt-0.5">
                    {c.val}/{c.max}
                  </p>
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 mt-2 overflow-hidden">
                    <div
                      className="h-full bg-[#0D5AA6]"
                      style={{ width: `${Math.round((c.val / c.max) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 text-left bg-slate-50/70 dark:bg-slate-950/40">
                    <th className="py-3 px-4 font-semibold">{t.nav.simulation}</th>
                    <th className="py-3 px-4 font-semibold">{t.nav.specialties}</th>
                    <th className="py-3 px-4 font-semibold">{t.modeColumn}</th>
                    <th className="py-3 px-4 font-semibold">{t.resultColumn}</th>
                    <th className="py-3 px-4 font-semibold text-right">{t.scoreColumn}</th>
                    <th className="py-3 px-4 font-semibold text-right">{t.dateColumn}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {history.map((r) => {
                    const spec = SPECIALTIES.find((s) => s.id === r.specialtyId);
                    return (
                      <tr key={r.id}>
                        <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">
                          {r.caseTitle[language]}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500">{spec?.name[language]}</td>
                        <td className="py-3 px-4 text-xs text-slate-500">{t.modeLabels[r.mode]}</td>
                        <td className="py-3 px-4 text-xs font-medium">
                          {r.isCorrect ? (
                            <span className="text-emerald-700 dark:text-emerald-400">{t.correctBadge}</span>
                          ) : (
                            <span className="text-amber-700 dark:text-amber-400">{t.incorrectBadge}</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                          {r.score}/100
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs text-slate-500 tabular-nums">
                          {new Date(r.completedAt).toLocaleDateString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
