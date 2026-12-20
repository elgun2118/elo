import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  FileText,
  ListChecks,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import type { Language, ScoreBreakdown } from '../types/medsim';
import type { CardiologyCase } from '../data/cardiologyCategories';
import {
  CARDIO_INSTRUMENTAL_CATALOG,
  CARDIO_LAB_CATALOG,
} from '../data/cardiologyCategories';
import type { DetailedEvaluationReport } from '../utils/scoringEngine';
import type { CardioSessionState } from './CardiologySimulation';

interface CardiologyDetailedReportProps {
  language: Language;
  clinicalCase: CardiologyCase;
  session: CardioSessionState;
  breakdown: ScoreBreakdown;
  details: DetailedEvaluationReport;
}

const COPY = {
  az: {
    reportTitle: 'Ətraflı Klinik Qiymətləndirmə Hesabatı',
    groundTruth: 'İstinad diaqnoz',
    totalScore: 'Ümumi bal',
    formulaNote: 'Ümumi bal = 6 kateqoriya balının dəqiq cəmi (maks. 100)',
    correctDecisions: 'Doğru qərarlar',
    missedOpps: 'Buraxılmış imkanlar',
    mistakes: 'Yanlış qərarlar',
    whyWrong: 'Niyə yanlışdır / risklidir',
    shouldDo: 'Nə etməli idiniz',
    correctApproach: 'Düzgün klinik yanaşma',
    anamnesisChecklist: '15-bəndlik Kardioloji Anamnez Qiymətləndirməsi',
    treatmentMatrix: 'Müalicə və İdarəetmə Qərarlarının Təhlili',
    statusLabel: {
      correct: 'Doğru',
      incorrect: 'Yanlış',
      missing: 'Buraxılıb',
      dangerous: 'Potensial təhlükəli',
    },
    criticalSafety: 'Kritik təhlükəsizlik xətaları (ayrıca qeyd)',
    criticalNote: 'Bu təhlükəsizlik xətaları Müalicə kateqoriyasında nəzərə alınıb; ümumi bal həmişə kateqoriya ballarının dəqiq cəmidir.',
    reasoningTitle: 'Düzgün diaqnostik düşüncə',
    treatmentExplainTitle: 'Düzgün müalicə izahı',
    studyTopics: 'Tövsiyə olunan tədris mövzuları',
    ecgAccuracy: 'EKQ təhlili dəqiqliyi',
    references: 'Klinik mənbələr',
    stepReviewBtn: 'Bütün simulyasiyanı addım-addım nəzərdən keçir',
    hideReviewBtn: 'Addım-addım baxışı gizlət',
    stepsTitle: 'Addım-addım Simulyasiya İcmalı',
    diagPriority: 'Test prioriteti',
    essential: 'Zəruri (prioritet)',
    optional: 'Əlavə (opsional)',
    unnecessary: 'Zəruri olmayan',
  },
  tr: {
    reportTitle: 'Ayrıntılı Klinik Değerlendirme Raporu',
    groundTruth: 'Referans tanı',
    totalScore: 'Toplam puan',
    formulaNote: 'Toplam puan = 6 kategori puanının kesin toplamı (maks. 100)',
    correctDecisions: 'Doğru kararlar',
    missedOpps: 'Kaçırılan fırsatlar',
    mistakes: 'Yanlış kararlar',
    whyWrong: 'Neden yanlış / riskli',
    shouldDo: 'Ne yapılmalıydı',
    correctApproach: 'Doğru klinik yaklaşım',
    anamnesisChecklist: '15 Maddelik Kardiyoloji Anamnez Değerlendirmesi',
    treatmentMatrix: 'Tedavi ve Yönetim Kararları Analizi',
    statusLabel: {
      correct: 'Doğru',
      incorrect: 'Yanlış',
      missing: 'Eksik',
      dangerous: 'Potansiyel tehlikeli',
    },
    criticalSafety: 'Kritik güvenlik hataları (ayrı uyarı)',
    criticalNote: 'Bu güvenlik hataları Tedavi kategorisinde değerlendirilmiştir; toplam puan her zaman kategori puanlarının tam toplamıdır.',
    reasoningTitle: 'Doğru tanısal akıl yürütme',
    treatmentExplainTitle: 'Doğru tedavi açıklaması',
    studyTopics: 'Önerilen çalışma konuları',
    ecgAccuracy: 'EKG yorum doğruluğu',
    references: 'Klinik kaynaklar',
    stepReviewBtn: 'Tüm simülasyonu adım adım incele',
    hideReviewBtn: 'Adım adım incelemeyi gizle',
    stepsTitle: 'Adım Adım Simülasyon İncelemesi',
    diagPriority: 'Test önceliği',
    essential: 'Zorunlu (öncelikli)',
    optional: 'Ek (opsiyonel)',
    unnecessary: 'Gereksiz',
  },
};

export function CardiologyDetailedReport({
  language,
  clinicalCase: c,
  session,
  breakdown,
  details,
}: CardiologyDetailedReportProps) {
  const ui = COPY[language];
  const [expandedCat, setExpandedCat] = useState<string | null>('finalDiagnosis');
  const [showStepReview, setShowStepReview] = useState(false);

  const computedCheck =
    breakdown.anamnesis +
    breakdown.physicalExam +
    breakdown.diagnostics +
    breakdown.differential +
    breakdown.finalDiagnosis +
    breakdown.treatment;

  return (
    <div className="space-y-5">
      {/* Summary Header Card */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="space-y-1">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">{ui.reportTitle}</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {ui.groundTruth}:{' '}
              <span className="font-semibold text-slate-900 dark:text-white">
                {c.answerKey.primaryDiagnosis[language]} ({c.answerKey.icd10})
              </span>
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {ui.formulaNote}: {breakdown.anamnesis}+{breakdown.physicalExam}+{breakdown.diagnostics}+{breakdown.differential}+{breakdown.finalDiagnosis}+{breakdown.treatment} = {computedCheck}
            </p>
          </div>

          <div className="text-right">
            <p className="text-xs text-slate-500 dark:text-slate-400">{ui.totalScore}</p>
            <p className="font-mono tabular-nums text-4xl font-bold text-[#0B2341] dark:text-[#60A5FA]">
              {breakdown.total}/100
            </p>
          </div>
        </div>

        {/* 6 Category Bars */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {details.categories.map((cat) => {
            const pct = Math.round((cat.score / cat.maxScore) * 100);
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setExpandedCat(expandedCat === cat.key ? null : cat.key)}
                className="text-left rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-3 bg-slate-50/50 dark:bg-slate-800/30 hover:border-[#1E72C6] transition-colors cursor-pointer space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate">{cat.title}</p>
                  <span className="font-mono tabular-nums text-sm font-bold text-slate-900 dark:text-white shrink-0">
                    {cat.score}/{cat.maxScore}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      pct >= 75 ? 'bg-emerald-600' : pct >= 45 ? 'bg-amber-500' : 'bg-rose-600'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Quick ECG & Step Review Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="text-xs text-slate-700 dark:text-slate-300 flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#1E72C6]" />
            <span>
              {ui.ecgAccuracy}: <strong className="font-mono">{details.ecgAccuracy.correct}/{details.ecgAccuracy.total}</strong>
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowStepReview((v) => !v)}
            className="px-4 py-2 rounded-lg bg-[#0B2341] hover:bg-[#13355f] dark:bg-[#1E72C6] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            {showStepReview ? ui.hideReviewBtn : ui.stepReviewBtn}
          </button>
        </div>
      </div>

      {/* Critical Safety Errors Banner */}
      {breakdown.criticalSafetyErrors.length > 0 && (
        <div className="rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50/80 dark:bg-rose-950/40 p-5 space-y-2">
          <h4 className="text-sm font-bold text-rose-900 dark:text-rose-200 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5" />
            {ui.criticalSafety}
          </h4>
          <ul className="list-disc pl-5 space-y-1 text-xs text-rose-800 dark:text-rose-200">
            {breakdown.criticalSafetyErrors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
          <p className="text-[11px] text-rose-700/90 dark:text-rose-300/90">{ui.criticalNote}</p>
        </div>
      )}

      {/* Detailed Category-by-Category Educational Breakdown */}
      <div className="space-y-2.5">
        {details.categories.map((cat) => {
          const isOpen = expandedCat === cat.key;
          return (
            <div
              key={cat.key}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setExpandedCat(isOpen ? null : cat.key)}
                className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono tabular-nums text-sm font-bold text-[#0B2341] dark:text-[#60A5FA] shrink-0">
                    {cat.score}/{cat.maxScore}
                  </span>
                  <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {cat.title}
                  </span>
                </div>
                {isOpen ? (
                  <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                )}
              </button>

              {isOpen && (
                <div className="px-5 pb-5 pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1.5">
                    <p className="font-semibold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {ui.correctDecisions}
                    </p>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                      {cat.doneCorrectly.length > 0 ? cat.doneCorrectly.join(' · ') : '—'}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <p className="font-semibold text-amber-700 dark:text-amber-400 inline-flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {ui.missedOpps}
                    </p>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                      {cat.missed.length > 0 ? cat.missed.join(' · ') : '—'}
                    </p>
                  </div>

                  {cat.incorrect.length > 0 && (
                    <div className="space-y-1.5 md:col-span-2">
                      <p className="font-semibold text-rose-700 dark:text-rose-400 inline-flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5" />
                        {ui.mistakes}
                      </p>
                      <p className="text-rose-800 dark:text-rose-200 leading-relaxed">
                        {cat.incorrect.join(' · ')}
                      </p>
                    </div>
                  )}

                  {cat.whyIncorrect && (
                    <div className="space-y-1 md:col-span-2">
                      <p className="font-semibold text-slate-800 dark:text-slate-200">{ui.whyWrong}</p>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{cat.whyIncorrect}</p>
                    </div>
                  )}

                  <div className="space-y-1">
                    <p className="font-semibold text-slate-800 dark:text-slate-200">{ui.shouldDo}</p>
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{cat.shouldHaveDone}</p>
                  </div>

                  <div className="space-y-1">
                    <p className="font-semibold text-[#0B2341] dark:text-[#60A5FA]">{ui.correctApproach}</p>
                    <p className="text-slate-700 dark:text-slate-200 leading-relaxed">{cat.correctApproach}</p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Diagnostic Priority Classification + Chest Pain Differential Note */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-3 text-xs">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ListChecks className="w-4 h-4 text-[#1E72C6]" />
            {ui.anamnesisChecklist}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {details.anamnesisChecklist.map((item) => (
              <div
                key={item.id}
                className={`flex items-center gap-1.5 ${
                  item.covered
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {item.covered ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-3 text-xs">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">{ui.diagPriority}</h4>
          <div className="space-y-2">
            <p>
              <strong className="text-emerald-700 dark:text-emerald-400">{ui.essential}:</strong>{' '}
              {details.essentialDiagnosticsCovered.length > 0 ? details.essentialDiagnosticsCovered.join(', ') : '—'}
            </p>
            <p>
              <strong className="text-slate-700 dark:text-slate-200">{ui.optional}:</strong>{' '}
              {details.optionalDiagnosticsOrdered.length > 0 ? details.optionalDiagnosticsOrdered.join(', ') : '—'}
            </p>
            <p>
              <strong className="text-amber-700 dark:text-amber-400">{ui.unnecessary}:</strong>{' '}
              {details.unnecessaryDiagnosticsOrdered.length > 0 ? details.unnecessaryDiagnosticsOrdered.join(', ') : '—'}
            </p>
          </div>
          {details.chestPainDifferentialNote && (
            <div className="rounded-md border border-blue-200 dark:border-blue-900 bg-blue-50/50 dark:bg-blue-950/30 p-3 text-blue-900 dark:text-blue-200">
              {details.chestPainDifferentialNote}
            </div>
          )}
        </div>
      </div>

      {/* Itemized Treatment Evaluation Matrix */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">{ui.treatmentMatrix}</h4>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {details.treatmentDecisions.map((item, idx) => (
            <div key={idx} className="px-5 py-3 flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-0.5 flex-1 min-w-[200px]">
                <p className="font-semibold text-slate-900 dark:text-white">{item.label}</p>
                <p className="text-slate-600 dark:text-slate-300">{item.explanation}</p>
              </div>
              <span
                className={`inline-flex items-center gap-1 font-semibold shrink-0 ${
                  item.status === 'correct'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : item.status === 'dangerous'
                    ? 'text-rose-700 dark:text-rose-400'
                    : item.status === 'incorrect'
                    ? 'text-orange-700 dark:text-orange-400'
                    : 'text-amber-700 dark:text-amber-400'
                }`}
              >
                {item.status === 'correct' ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : item.status === 'dangerous' ? (
                  <ShieldAlert className="w-3.5 h-3.5" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5" />
                )}
                {ui.statusLabel[item.status]}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Diagnostic Reasoning + Treatment Explanation + Recommended Study Topics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-2">
          <h4 className="font-bold text-slate-900 dark:text-white">{ui.reasoningTitle}</h4>
          <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{details.correctDiagnosticReasoning}</p>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-2">
          <h4 className="font-bold text-slate-900 dark:text-white">{ui.treatmentExplainTitle}</h4>
          <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{details.correctTreatmentExplanation}</p>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-2">
          <h4 className="font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-[#1E72C6]" />
            {ui.studyTopics}
          </h4>
          <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
            {details.recommendedStudyTopics.map((topic, i) => (
              <li key={i}>{topic}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Full Step-by-Step Simulation Review */}
      {showStepReview && (
        <div className="rounded-lg border border-[#1E72C6]/40 bg-white dark:bg-slate-900 p-5 space-y-4">
          <h4 className="text-base font-bold text-slate-900 dark:text-white">{ui.stepsTitle}</h4>
          <div className="space-y-4 text-xs">
            <div className="border-l-2 border-[#1E72C6] pl-3.5 space-y-1">
              <p className="font-bold text-slate-900 dark:text-white">
                1. {language === 'tr' ? 'Kabul' : 'Qəbul'} — {c.patientId}
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                {c.age}y · {c.chiefComplaint[language]} · TA {c.vitals.bpSys}/{c.vitals.bpDia} · HR {c.vitals.hr} · SpO2 {c.vitals.spo2}%
              </p>
            </div>

            <div className="border-l-2 border-[#1E72C6] pl-3.5 space-y-1">
              <p className="font-bold text-slate-900 dark:text-white">
                2. {language === 'tr' ? 'Anamnez' : 'Anamnez'} ({session.chatMessages.filter((m) => m.role === 'doctor').length} {language === 'tr' ? 'soru' : 'sual'})
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                {details.anamnesisChecklist.filter((x) => x.covered).map((x) => x.label).join(', ') || '—'}
              </p>
            </div>

            <div className="border-l-2 border-[#1E72C6] pl-3.5 space-y-1">
              <p className="font-bold text-slate-900 dark:text-white">
                3. {language === 'tr' ? 'Fizik Muayene' : 'Fiziki Müayinə'} ({session.performedExams.length}/8)
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                {session.performedExams.length > 0
                  ? session.performedExams
                      .map((sys) => {
                        const labels: Record<string, { az: string; tr: string }> = {
                          general: { az: 'Ümumi baxış', tr: 'Genel inspeksiyon' },
                          pulse: { az: 'Nəbz', tr: 'Nabız' },
                          blood_pressure: { az: 'Arterial təzyiq', tr: 'Kan basıncı' },
                          heart_auscultation: { az: 'Ürək auskultasiyası', tr: 'Kalp oskültasyonu' },
                          lung_auscultation: { az: 'Ağciyər auskultasiyası', tr: 'Akciğer oskültasyonu' },
                          jvp: { az: 'Boyun venaları (JVP)', tr: 'JVP' },
                          peripheral_edema: { az: 'Periferik ödem', tr: 'Periferik ödem' },
                          cardiac_percussion: { az: 'Ürək perkussiyası', tr: 'Kalp perküsyonu' },
                        };
                        return labels[sys]?.[language] ?? sys;
                      })
                      .join(', ')
                  : '—'}
              </p>
            </div>

            <div className="border-l-2 border-[#1E72C6] pl-3.5 space-y-1">
              <p className="font-bold text-slate-900 dark:text-white">
                4. {language === 'tr' ? 'Tetkikler ve EKG' : 'Diaqnostika və EKQ'}
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                {[
                  ...session.orderedLabs.map((id) => CARDIO_LAB_CATALOG.find((x) => x.id === id)?.shortName ?? id),
                  ...session.orderedInstrumental.map((id) => CARDIO_INSTRUMENTAL_CATALOG.find((x) => x.id === id)?.shortName ?? id),
                ].join(', ') || '—'}
              </p>
            </div>

            <div className="border-l-2 border-[#1E72C6] pl-3.5 space-y-1">
              <p className="font-bold text-slate-900 dark:text-white">
                5. {language === 'tr' ? 'Ayırıcı ve Final Tanı' : 'Diferensial və Yekun Diaqnoz'}
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                {session.primaryDiagnosis || '—'} · {language === 'tr' ? 'Referans' : 'İstinad'}: {c.answerKey.primaryDiagnosis[language]}
              </p>
            </div>

            <div className="border-l-2 border-[#1E72C6] pl-3.5 space-y-1">
              <p className="font-bold text-slate-900 dark:text-white">
                6. {language === 'tr' ? 'Tedavi Planı' : 'Müalicə Planı'}
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                {session.treatment.immediateActions || session.treatment.medications || '—'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Footer References */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 px-1">
        <span className="inline-flex items-center gap-1.5">
          <FileText className="w-3.5 h-3.5" />
          {ui.references}: {c.medicalReferences.join(' · ')}
        </span>
      </div>
    </div>
  );
}
