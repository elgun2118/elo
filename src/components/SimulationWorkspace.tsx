import { useMemo, useState } from 'react';
import {
  Send,
  CheckCircle2,
  AlertTriangle,
  FlaskConical,
  Stethoscope,
  Activity,
  Plus,
  Trash2,
  ArrowRight,
  RotateCcw,
  FileCheck2,
  ClipboardList,
  Info,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import type {
  AnamnesisDomain,
  ChatMessage,
  ClinicalCase,
  DifferentialItem,
  Language,
  PhysicalExamSystem,
  ScoreBreakdown,
  SimulationRecord,
} from '../types/medsim';
import { getT } from '../i18n/translations';
import { INSTRUMENTAL_EXAMS, LAB_TESTS, SPECIALTIES } from '../data/medicalCatalog';
import { EcgViewer } from './EcgViewer';
import { ImagingViewer } from './ImagingViewer';
import { buildNormalizedBreakdown, CATEGORY_LIMITS, clampCategoryScore } from '../utils/scoringEngine';

type SimStep =
  | 'interview'
  | 'exam'
  | 'diagnostics'
  | 'differential'
  | 'diagnosis'
  | 'treatment'
  | 'report';

interface SimulationWorkspaceProps {
  language: Language;
  darkMode: boolean;
  cases: ClinicalCase[];
  activeCase: ClinicalCase | null;
  onSelectCase: (c: ClinicalCase | null) => void;
  onComplete: (record: SimulationRecord) => void;
  onGoDashboard: () => void;
  examMode?: boolean;
  onExamCaseDone?: (record: SimulationRecord) => void;
}

const ALL_DOMAINS: AnamnesisDomain[] = [
  'hpi',
  'pain',
  'pmh',
  'surgical',
  'medications',
  'allergies',
  'family',
  'social',
  'risk_factors',
  'ros',
];

const ALL_SYSTEMS: PhysicalExamSystem[] = [
  'general',
  'cardiovascular',
  'respiratory',
  'abdominal',
  'neurological',
  'skin',
  'musculoskeletal',
];

export function SimulationWorkspace({
  language,
  darkMode,
  cases,
  activeCase,
  onSelectCase,
  onComplete,
  onGoDashboard,
  examMode = false,
  onExamCaseDone,
}: SimulationWorkspaceProps) {
  const t = getT(language);
  const [step, setStep] = useState<SimStep>('interview');
  const [startTime, setStartTime] = useState<number>(() => Date.now());
  const [specialtyFilter, setSpecialtyFilter] = useState<string>('all');

  // Step 1: Interview / Anamnesis
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [questionInput, setQuestionInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [coveredDomains, setCoveredDomains] = useState<Set<AnamnesisDomain>>(new Set());

  // Step 2: Physical Exam
  const [performedExams, setPerformedExams] = useState<Set<PhysicalExamSystem>>(new Set());

  // Step 3: Labs & Instrumental
  const [diagTab, setDiagTab] = useState<'lab' | 'inst'>('lab');
  const [orderedLabs, setOrderedLabs] = useState<Set<string>>(new Set());
  const [orderedInst, setOrderedInst] = useState<Set<string>>(new Set());

  // Step 4: Differential
  const [differentials, setDifferentials] = useState<DifferentialItem[]>([]);
  const [diffName, setDiffName] = useState('');
  const [diffProb, setDiffProb] = useState<'high' | 'medium' | 'low'>('high');
  const [diffReason, setDiffReason] = useState('');
  const [primaryDiffId, setPrimaryDiffId] = useState<string | null>(null);

  // Step 5: Final Diagnosis
  const [finalPrimary, setFinalPrimary] = useState('');
  const [finalEvidence, setFinalEvidence] = useState('');
  const [finalCriteria, setFinalCriteria] = useState('');
  const [finalSeverity, setFinalSeverity] = useState('');
  const [finalComplications, setFinalComplications] = useState('');
  const [diagEvalLoading, setDiagEvalLoading] = useState(false);
  const [diagEvalError, setDiagEvalError] = useState<string | null>(null);
  const [diagEvaluation, setDiagEvaluation] = useState<{
    differentialScore: number;
    finalDiagnosisScore: number;
    isPrimaryCorrect: boolean;
    summary: string;
    keyFindingsHighlight: string[];
    missedPoints: string[];
    diagnosticErrors: string[];
  } | null>(null);

  // Step 6: Treatment
  const [treatStabilization, setTreatStabilization] = useState('');
  const [treatMeds, setTreatMeds] = useState('');
  const [treatContra, setTreatContra] = useState('');
  const [treatMonitoring, setTreatMonitoring] = useState('');
  const [treatDisposition, setTreatDisposition] = useState('');
  const [treatFollowUp, setTreatFollowUp] = useState('');
  const [treatEvalLoading, setTreatEvalLoading] = useState(false);
  const [treatEvalError, setTreatEvalError] = useState<string | null>(null);
  const [finalReport, setFinalReport] = useState<ScoreBreakdown | null>(null);

  const resetSession = (newCase: ClinicalCase | null) => {
    setStep('interview');
    setStartTime(Date.now());
    setMessages([]);
    setQuestionInput('');
    setChatError(null);
    setCoveredDomains(new Set());
    setPerformedExams(new Set());
    setDiagTab('lab');
    setOrderedLabs(new Set());
    setOrderedInst(new Set());
    setDifferentials([]);
    setDiffName('');
    setDiffReason('');
    setPrimaryDiffId(null);
    setFinalPrimary('');
    setFinalEvidence('');
    setFinalCriteria('');
    setFinalSeverity('');
    setFinalComplications('');
    setDiagEvaluation(null);
    setDiagEvalError(null);
    setTreatStabilization('');
    setTreatMeds('');
    setTreatContra('');
    setTreatMonitoring('');
    setTreatDisposition('');
    setTreatFollowUp('');
    setTreatEvalError(null);
    setFinalReport(null);
    onSelectCase(newCase);
  };

  const filteredCases = useMemo(() => {
    if (specialtyFilter === 'all') return cases;
    return cases.filter((c) => c.specialtyId === specialtyFilter);
  }, [cases, specialtyFilter]);

  const askPatient = async (rawQuestion: string, hintDomain?: AnamnesisDomain) => {
    if (!activeCase || !rawQuestion.trim() || chatLoading) return;
    const text = rawQuestion.trim();
    const docMsg: ChatMessage = {
      id: `doc-${Date.now()}`,
      role: 'doctor',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = [...messages, docMsg];
    setMessages(nextHistory);
    setQuestionInput('');
    setChatError(null);
    setChatLoading(true);

    try {
      const caseContext = {
        patientName: activeCase.patientName,
        age: activeCase.age,
        sex: activeCase.sex,
        chiefComplaint: activeCase.chiefComplaint[language],
        facts: Object.fromEntries(
          ALL_DOMAINS.map((d) => [d, activeCase.patientFacts[d][language]])
        ),
      };

      const res = await fetch('/api/patient-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          question: text,
          history: messages.map((m) => ({ role: m.role, text: m.text })),
          caseContext,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || t.errorPrefix);
      }

      const patientMsg: ChatMessage = {
        id: `pat-${Date.now()}`,
        role: 'patient',
        text: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, patientMsg]);
      setCoveredDomains((prev) => {
        const next = new Set(prev);
        if (hintDomain) next.add(hintDomain);
        if (Array.isArray(data.coveredDomains)) {
          for (const d of data.coveredDomains) {
            if (ALL_DOMAINS.includes(d)) next.add(d);
          }
        }
        return next;
      });
    } catch (err) {
      setChatError(err instanceof Error ? err.message : t.errorPrefix);
    } finally {
      setChatLoading(false);
    }
  };

  const addDifferential = () => {
    if (!diffName.trim()) return;
    const item: DifferentialItem = {
      id: `diff-${Date.now()}`,
      diagnosis: diffName.trim(),
      probability: diffProb,
      reasoning: diffReason.trim(),
    };
    setDifferentials((prev) => [...prev, item]);
    if (!primaryDiffId) {
      setPrimaryDiffId(item.id);
      if (!finalPrimary) setFinalPrimary(item.diagnosis);
    }
    setDiffName('');
    setDiffReason('');
  };

  const computeRubricBaselines = (c: ClinicalCase) => {
    const anamnesisHit = c.essentialAnamnesis.filter((d) => coveredDomains.has(d)).length;
    const anamnesisScore = Math.round((anamnesisHit / Math.max(1, c.essentialAnamnesis.length)) * 20);
    const missedAnamnesis = c.essentialAnamnesis
      .filter((d) => !coveredDomains.has(d))
      .map((d) => `${t.catAnamnesis}: ${t.domains[d]}`);

    const examHit = c.essentialExams.filter((s) => performedExams.has(s)).length;
    const physicalExamScore = Math.round((examHit / Math.max(1, c.essentialExams.length)) * 15);
    const missedExams = c.essentialExams
      .filter((s) => !performedExams.has(s))
      .map((s) => `${t.catPhysical}: ${t.examSystems[s]}`);

    const essentialDiagTotal = c.essentialLabs.length + c.essentialInstrumental.length;
    const labHit = c.essentialLabs.filter((id) => orderedLabs.has(id)).length;
    const instHit = c.essentialInstrumental.filter((id) => orderedInst.has(id)).length;
    const diagnosticsScore = Math.round(
      ((labHit + instHit) / Math.max(1, essentialDiagTotal)) * 15
    );

    const unnecessaryTests: string[] = [];
    orderedLabs.forEach((id) => {
      if (!c.essentialLabs.includes(id) && !c.labOverrides[id]) {
        const def = LAB_TESTS.find((x) => x.id === id);
        if (def) unnecessaryTests.push(def.name[language]);
      }
    });
    orderedInst.forEach((id) => {
      if (!c.essentialInstrumental.includes(id) && !c.instrumentalResults[id]) {
        const def = INSTRUMENTAL_EXAMS.find((x) => x.id === id);
        if (def) unnecessaryTests.push(def.name[language]);
      }
    });

    const missedDiag: string[] = [];
    c.essentialLabs.forEach((id) => {
      if (!orderedLabs.has(id)) {
        const def = LAB_TESTS.find((x) => x.id === id);
        if (def) missedDiag.push(def.shortName);
      }
    });
    c.essentialInstrumental.forEach((id) => {
      if (!orderedInst.has(id)) {
        const def = INSTRUMENTAL_EXAMS.find((x) => x.id === id);
        if (def) missedDiag.push(def.shortName);
      }
    });

    return {
      anamnesisScore,
      physicalExamScore,
      diagnosticsScore,
      missedOpportunities: [...missedAnamnesis, ...missedExams, ...missedDiag],
      unnecessaryTests,
    };
  };

  const evaluateDiagnosis = async () => {
    if (!activeCase || !finalPrimary.trim() || diagEvalLoading) return;
    setDiagEvalLoading(true);
    setDiagEvalError(null);

    try {
      const res = await fetch('/api/evaluate-diagnosis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          answerKey: {
            primaryDiagnosis: activeCase.answerKey.primaryDiagnosis[language],
            icd10: activeCase.answerKey.icd10,
            differentials: activeCase.answerKey.differentials[language],
            diagnosticCriteria: activeCase.answerKey.diagnosticCriteria[language],
            keyFindings: activeCase.answerKey.keyFindings[language],
            explanation: activeCase.answerKey.explanation[language],
          },
          submission: {
            primaryDiagnosis: finalPrimary,
            differentials,
            evidence: finalEvidence,
            criteria: finalCriteria,
            severity: finalSeverity,
            complications: finalComplications,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.errorPrefix);
      setDiagEvaluation(data);
    } catch (err) {
      setDiagEvalError(err instanceof Error ? err.message : t.errorPrefix);
    } finally {
      setDiagEvalLoading(false);
    }
  };

  const evaluateTreatment = async () => {
    if (!activeCase || treatEvalLoading) return;
    setTreatEvalLoading(true);
    setTreatEvalError(null);

    const base = computeRubricBaselines(activeCase);

    try {
      const res = await fetch('/api/evaluate-treatment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          referencePlan: {
            initialStabilization: activeCase.referencePlan.initialStabilization[language],
            keyMedications: activeCase.referencePlan.keyMedications[language],
            contraindications: activeCase.referencePlan.contraindications[language],
            monitoring: activeCase.referencePlan.monitoring[language],
            disposition: activeCase.referencePlan.disposition[language],
            followUp: activeCase.referencePlan.followUp[language],
          },
          submission: {
            stabilization: treatStabilization,
            medications: treatMeds,
            contraindications: treatContra,
            monitoring: treatMonitoring,
            disposition: treatDisposition,
            followUp: treatFollowUp,
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.errorPrefix);

      const diffScore = clampCategoryScore(
        diagEvaluation ? diagEvaluation.differentialScore : Math.min(10, differentials.length * 4),
        CATEGORY_LIMITS.differential
      );
      const finalDiagScore = clampCategoryScore(
        diagEvaluation
          ? diagEvaluation.finalDiagnosisScore
          : finalPrimary.toLowerCase().includes(activeCase.answerKey.primaryDiagnosis[language].toLowerCase().split(' ')[0])
            ? 14
            : 4,
        CATEGORY_LIMITS.finalDiagnosis
      );
      const safetyErrors = Array.isArray(data.criticalSafetyErrors) ? data.criticalSafetyErrors : [];
      const treatmentScore = clampCategoryScore(
        Number(data.treatmentScore ?? 0) - Math.min(8, safetyErrors.length * 4),
        CATEGORY_LIMITS.treatment
      );

      const breakdown: ScoreBreakdown = buildNormalizedBreakdown(
        {
          anamnesis: base.anamnesisScore,
          physicalExam: base.physicalExamScore,
          diagnostics: base.diagnosticsScore,
          differential: diffScore,
          finalDiagnosis: finalDiagScore,
          treatment: treatmentScore,
        },
        {
          criticalSafetyPenalty: 0,
          missedOpportunities: [
            ...base.missedOpportunities,
            ...(diagEvaluation?.missedPoints ?? []),
          ],
          unnecessaryTests: base.unnecessaryTests,
          diagnosticErrors: diagEvaluation?.diagnosticErrors ?? [],
          treatmentErrors: data.treatmentErrors ?? [],
          criticalSafetyErrors: safetyErrors,
          improvementAreas: data.improvementAreas ?? [],
          strengths: data.strengths ?? [],
          isCorrect: diagEvaluation ? diagEvaluation.isPrimaryCorrect : finalDiagScore >= 14,
          aiSummary: diagEvaluation?.summary,
          treatmentFeedback: data.feedback,
          formulaVerified: true,
        }
      );

      const record: SimulationRecord = {
        id: `sim-${Date.now()}`,
        caseId: activeCase.id,
        caseTitle: activeCase.title,
        specialtyId: activeCase.specialtyId,
        completedAt: new Date().toISOString(),
        durationSec: Math.max(30, Math.round((Date.now() - startTime) / 1000)),
        score: breakdown.total,
        isCorrect: breakdown.isCorrect,
        mode: examMode ? 'exam' : 'clinical',
        breakdown,
      };

      setFinalReport(breakdown);
      onComplete(record);
      if (examMode && onExamCaseDone) {
        onExamCaseDone(record);
      } else {
        setStep('report');
      }
    } catch (err) {
      setTreatEvalError(err instanceof Error ? err.message : t.errorPrefix);
    } finally {
      setTreatEvalLoading(false);
    }
  };

  // CASE SELECTION VIEW
  if (!activeCase) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t.simSelectTitle}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              {t.simSelectSubtitle}
            </p>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setSpecialtyFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                specialtyFilter === 'all'
                  ? 'bg-[#0B2341] text-white dark:bg-[#1E72C6]'
                  : 'text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              {t.all}
            </button>
            {['cardiology', 'pulmonology', 'neurology'].map((specId) => {
              const spec = SPECIALTIES.find((s) => s.id === specId);
              if (!spec) return null;
              return (
                <button
                  key={specId}
                  type="button"
                  onClick={() => setSpecialtyFilter(specId)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    specialtyFilter === specId
                      ? 'bg-[#0B2341] text-white dark:bg-[#1E72C6]'
                      : 'text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  {spec.name[language]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCases.map((c) => {
            const spec = SPECIALTIES.find((s) => s.id === c.specialtyId);
            return (
              <article
                key={c.id}
                className="flex flex-col justify-between p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#0D5AA6]/50 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
                    <span>{spec?.name[language]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{t.difficulty[c.difficulty]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{c.source === 'ai_generated' ? t.aiLabel : t.verifiedLabel}</span>
                  </div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-2">
                    {c.title[language]}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                    {c.initialSummary[language]}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {c.patientId} · {c.age} {t.yearsOld} · {c.sex === 'male' ? t.male : t.female}
                  </span>
                  <button
                    type="button"
                    onClick={() => resetSession(c)}
                    className="px-4 py-2 rounded-lg bg-[#0D5AA6] hover:bg-[#0B4A8A] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    <span>{t.startCase}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  const steps: { id: SimStep; label: string }[] = [
    { id: 'interview', label: t.simSteps.interview },
    { id: 'exam', label: t.simSteps.exam },
    { id: 'diagnostics', label: t.simSteps.diagnostics },
    { id: 'differential', label: t.simSteps.differential },
    { id: 'diagnosis', label: t.simSteps.diagnosis },
    { id: 'treatment', label: t.simSteps.treatment },
    { id: 'report', label: t.simSteps.report },
  ];

  const vitals = activeCase.vitalSigns;

  return (
    <div className="space-y-5 animate-fade-in">
      {examMode && (
        <div className="px-4 py-2.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-xs font-medium text-amber-900 dark:text-amber-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{t.examActiveNotice}</span>
        </div>
      )}

      {/* Patient Chart + Vitals Header */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
              <span className="font-mono">{activeCase.patientId}</span>
              <span aria-hidden="true">·</span>
              <span>{t.simulatedLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{t.difficulty[activeCase.difficulty]}</span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {activeCase.patientName} — {activeCase.age} {t.yearsOld},{' '}
              {activeCase.sex === 'male' ? t.male : t.female}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              <strong className="font-semibold text-slate-800 dark:text-slate-100">
                {t.chiefComplaint}:
              </strong>{' '}
              {activeCase.chiefComplaint[language]}
            </p>
          </div>

          {!examMode && (
            <button
              type="button"
              onClick={() => resetSession(null)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
            >
              {t.back}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pt-4">
          {[
            { label: t.bp, value: `${vitals.bpSys}/${vitals.bpDia}`, unit: 'mmHg', abnormal: vitals.bpSys < 95 || vitals.bpSys >= 140 },
            { label: t.hr, value: `${vitals.hr}`, unit: '/dəq', abnormal: vitals.hr > 100 || vitals.hr < 60 },
            { label: t.rr, value: `${vitals.rr}`, unit: '/dəq', abnormal: vitals.rr > 20 },
            { label: t.spo2, value: `${vitals.spo2}%`, unit: 'O₂', abnormal: vitals.spo2 < 94 },
            { label: t.temp, value: `${vitals.temp.toFixed(1)}`, unit: '°C', abnormal: vitals.temp >= 37.8 },
          ].map((v) => (
            <div key={v.label}>
              <p className="text-xs text-slate-500 dark:text-slate-400">{v.label}</p>
              <p
                className={`text-lg font-mono font-semibold tabular-nums mt-0.5 ${
                  v.abnormal
                    ? 'text-red-700 dark:text-red-400'
                    : 'text-slate-900 dark:text-white'
                }`}
              >
                {v.value}{' '}
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  {v.unit}
                </span>
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Stepper Bar */}
      <nav className="flex items-center gap-1 overflow-x-auto pb-1">
        {steps.map((s, idx) => {
          const disabled = s.id === 'report' && !finalReport;
          const active = step === s.id;
          return (
            <button
              key={s.id}
              type="button"
              disabled={disabled}
              onClick={() => setStep(s.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                active
                  ? 'bg-[#0B2341] text-white dark:bg-[#1E72C6]'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {idx + 1}. {s.label}
            </button>
          );
        })}
      </nav>

      {/* STEP 1: AI Patient Chat + Structured Anamnesis */}
      {step === 'interview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section className="lg:col-span-8 flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden min-h-[480px]">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{t.chatTitle}</h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">{t.aiLabel}</span>
            </div>

            <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[380px]">
              <div className="px-4 py-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#0D5AA6] dark:text-[#529CE0]" />
                <span>{t.hiddenInfoHint}</span>
              </div>

              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === 'doctor' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[82%] px-4 py-2.5 rounded-xl text-sm leading-relaxed ${
                      m.role === 'doctor'
                        ? 'bg-[#0B2341] text-white dark:bg-[#1E72C6]'
                        : 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                    }`}
                  >
                    <p>{m.text}</p>
                    <p
                      className={`text-[11px] font-mono tabular-nums mt-1 ${
                        m.role === 'doctor' ? 'text-sky-200' : 'text-slate-400'
                      }`}
                    >
                      {m.role === 'doctor' ? (language === 'tr' ? 'Hekim' : 'Həkim') : activeCase.patientName} · {m.timestamp}
                    </p>
                  </div>
                </div>
              ))}

              {chatLoading && (
                <div className="flex justify-start">
                  <div className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-500 inline-flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{t.loading}</span>
                  </div>
                </div>
              )}

              {chatError && (
                <div className="px-4 py-3 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{chatError}</span>
                </div>
              )}
            </div>

            <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 space-y-3 bg-slate-50/50 dark:bg-slate-950/30">
              {!examMode && (
                <div>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                    {t.quickQuestionsLabel}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {t.quickQuestions.map((q) => (
                      <button
                        key={q.domain}
                        type="button"
                        disabled={chatLoading}
                        onClick={() => askPatient(q.text, q.domain as AnamnesisDomain)}
                        className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-200 hover:border-[#0D5AA6] hover:text-[#0D5AA6] transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {q.text}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  askPatient(questionInput);
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={questionInput}
                  onChange={(e) => setQuestionInput(e.target.value)}
                  placeholder={t.chatPlaceholder}
                  className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D5AA6]/40"
                />
                <button
                  type="submit"
                  disabled={chatLoading || !questionInput.trim()}
                  className="px-4 py-2 rounded-lg bg-[#0D5AA6] hover:bg-[#0B4A8A] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{t.sendQuestion}</span>
                </button>
              </form>
            </div>
          </section>

          <aside className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {t.anamnesisChecklistTitle}
                </h3>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {coveredDomains.size}/{ALL_DOMAINS.length}
                </span>
              </div>

              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {ALL_DOMAINS.map((dom) => {
                  const done = coveredDomains.has(dom);
                  return (
                    <li key={dom} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                      <span className={done ? 'text-slate-900 dark:text-white font-medium' : 'text-slate-500 dark:text-slate-400'}>
                        {t.domains[dom]}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 shrink-0 font-medium ${
                          done ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400'
                        }`}
                      >
                        {done && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {done ? t.collected : t.pending}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => setStep('exam')}
              className="mt-5 w-full py-2.5 rounded-lg bg-[#0B2341] hover:bg-[#11325C] dark:bg-[#1E72C6] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>{t.simSteps.exam}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </aside>
        </div>
      )}

      {/* STEP 2: Physical Examination */}
      {step === 'exam' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">{t.examTitle}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t.examSubtitle}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {ALL_SYSTEMS.map((sys) => {
              const done = performedExams.has(sys);
              return (
                <div
                  key={sys}
                  className="p-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/30 flex flex-col gap-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Stethoscope className="w-4 h-4 text-[#0D5AA6] dark:text-[#529CE0]" />
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                        {t.examSystems[sys]}
                      </h4>
                    </div>
                    <button
                      type="button"
                      disabled={done}
                      onClick={() => setPerformedExams((prev) => new Set(prev).add(sys))}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                        done
                          ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 cursor-default'
                          : 'bg-[#0D5AA6] text-white hover:bg-[#0B4A8A]'
                      }`}
                    >
                      {done ? t.performed : t.performExam}
                    </button>
                  </div>

                  {done ? (
                    <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed pt-1 border-t border-slate-200 dark:border-slate-800">
                      {activeCase.physicalExam[sys][language]}
                    </p>
                  ) : (
                    <p className="text-xs text-slate-400 dark:text-slate-500">
                      {language === 'tr'
                        ? 'Bulguları görmek için muayeneyi uygulayın.'
                        : 'Tapıntıları görmək üçün müayinəni icra edin.'}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setStep('interview')}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              {t.back}
            </button>
            <button
              type="button"
              onClick={() => setStep('diagnostics')}
              className="px-5 py-2 rounded-lg bg-[#0D5AA6] hover:bg-[#0B4A8A] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>{t.simSteps.diagnostics}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Laboratory & Instrumental Diagnostics */}
      {step === 'diagnostics' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">{t.labTitle}</h3>
              <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-950">
                <button
                  type="button"
                  onClick={() => setDiagTab('lab')}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    diagTab === 'lab'
                      ? 'bg-[#0B2341] text-white dark:bg-[#1E72C6]'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t.labTab} ({orderedLabs.size})
                </button>
                <button
                  type="button"
                  onClick={() => setDiagTab('inst')}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    diagTab === 'inst'
                      ? 'bg-[#0B2341] text-white dark:bg-[#1E72C6]'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t.instrumentalTab} ({orderedInst.size})
                </button>
              </div>
            </div>

            {diagTab === 'lab' ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {LAB_TESTS.map((test) => {
                    const isOrd = orderedLabs.has(test.id);
                    return (
                      <button
                        key={test.id}
                        type="button"
                        disabled={isOrd}
                        onClick={() => setOrderedLabs((prev) => new Set(prev).add(test.id))}
                        className={`p-3 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          isOrd
                            ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20 cursor-default'
                            : 'border-slate-200 dark:border-slate-700 hover:border-[#0D5AA6]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {test.name[language]}
                          </p>
                          <p className="text-[11px] font-mono text-slate-500">{test.shortName}</p>
                        </div>
                        <span className="text-[11px] font-semibold shrink-0 text-[#0D5AA6] dark:text-[#529CE0]">
                          {isOrd ? t.ordered : t.orderTest}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="overflow-x-auto border-t border-slate-200 dark:border-slate-800 pt-4">
                  {orderedLabs.size === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                      {t.noTestsOrdered}
                    </p>
                  ) : (
                    <table className="w-full text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 text-left">
                          <th className="py-2 pr-3 font-medium">{t.testName}</th>
                          <th className="py-2 px-3 font-medium text-right">{t.result}</th>
                          <th className="py-2 px-3 font-medium">{t.unit}</th>
                          <th className="py-2 px-3 font-medium">{t.referenceRange}</th>
                          <th className="py-2 px-3 font-medium">{t.status}</th>
                          <th className="py-2 pl-3 font-medium">{t.interpretation}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {Array.from(orderedLabs).map((id) => {
                          const def = LAB_TESTS.find((x) => x.id === id);
                          if (!def) return null;
                          const ov = activeCase.labOverrides[id];
                          const status = ov?.status ?? 'normal';
                          const val = ov?.value ?? def.defaultNormalValue;
                          const interp =
                            ov?.interpretation[language] ??
                            (language === 'tr' ? 'Referans aralığında normal sonuç.' : 'Referans aralığında normal nəticə.');

                          return (
                            <tr key={id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                              <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-white text-xs">
                                {def.name[language]}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-xs text-slate-900 dark:text-white">
                                {val}
                              </td>
                              <td className="py-2.5 px-3 text-xs text-slate-500 font-mono">
                                {def.unit}
                              </td>
                              <td className="py-2.5 px-3 text-xs text-slate-500 font-mono tabular-nums">
                                {def.referenceRange}
                              </td>
                              <td className="py-2.5 px-3 text-xs font-semibold whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1 ${
                                    status === 'critical'
                                      ? 'text-red-700 dark:text-red-400'
                                      : status === 'high' || status === 'low'
                                        ? 'text-amber-700 dark:text-amber-400'
                                        : 'text-emerald-700 dark:text-emerald-400'
                                  }`}
                                >
                                  {status !== 'normal' ? (
                                    <AlertTriangle className="w-3.5 h-3.5" />
                                  ) : (
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  )}
                                  {t[status]}
                                </span>
                              </td>
                              <td className="py-2.5 pl-3 text-xs text-slate-600 dark:text-slate-300 max-w-xs">
                                {interp}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              </>
            ) : (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {INSTRUMENTAL_EXAMS.map((ex) => {
                    const isOrd = orderedInst.has(ex.id);
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        disabled={isOrd}
                        onClick={() => setOrderedInst((prev) => new Set(prev).add(ex.id))}
                        className={`p-3 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          isOrd
                            ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20 cursor-default'
                            : 'border-slate-200 dark:border-slate-700 hover:border-[#0D5AA6]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {ex.name[language]}
                          </p>
                          <p className="text-[11px] font-mono text-slate-500">{ex.shortName}</p>
                        </div>
                        <span className="text-[11px] font-semibold shrink-0 text-[#0D5AA6] dark:text-[#529CE0]">
                          {isOrd ? t.ordered : t.orderTest}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {Array.from(orderedInst).map((id) => {
                  const def = INSTRUMENTAL_EXAMS.find((x) => x.id === id);
                  if (!def) return null;
                  const res = activeCase.instrumentalResults[id];

                  if (id === 'ecg') {
                    return (
                      <EcgViewer
                        key={id}
                        pattern={res?.ecgPattern ?? 'normal'}
                        interpretation={
                          res?.summary[language] ??
                          (language === 'tr' ? 'Normal sinüs ritmi, akut iskemik değişiklik izlenmedi.' : 'Normal sinus ritmi, kəskin işemik dəyişiklik yoxdur.')
                        }
                        language={language}
                        darkMode={darkMode}
                        hr={activeCase.vitalSigns.hr}
                      />
                    );
                  }

                  if (res?.imagingKey && res.imagingKey !== 'none') {
                    return (
                      <ImagingViewer
                        key={id}
                        imagingKey={res.imagingKey}
                        title={def.name[language]}
                        finding={res.summary[language]}
                        language={language}
                      />
                    );
                  }

                  return (
                    <div
                      key={id}
                      className="p-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <h4 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                          <Activity className="w-4 h-4 text-[#0D5AA6] dark:text-[#529CE0]" />
                          {def.name[language]}
                        </h4>
                        <span
                          className={`text-xs font-semibold ${
                            res?.status === 'critical'
                              ? 'text-red-700 dark:text-red-400'
                              : res?.status === 'abnormal'
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {res ? t[res.status] : t.normal}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                        {res?.summary[language] ??
                          (language === 'tr'
                            ? 'Bu vaka için belirgin akut patolojik bulgu saptanmadı.'
                            : 'Bu hal üçün kəskin patoloji dəyişiklik aşkarlanmadı.')}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setStep('exam')}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                {t.back}
              </button>
              <button
                type="button"
                onClick={() => setStep('differential')}
                className="px-5 py-2 rounded-lg bg-[#0D5AA6] hover:bg-[#0B4A8A] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>{t.simSteps.differential}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 4: Differential Diagnosis */}
      {step === 'differential' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">{t.diffTitle}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t.diffSubtitle}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <input
              type="text"
              value={diffName}
              onChange={(e) => setDiffName(e.target.value)}
              placeholder={t.diffDiagnosisPlaceholder}
              className="md:col-span-4 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            />
            <select
              value={diffProb}
              onChange={(e) => setDiffProb(e.target.value as 'high' | 'medium' | 'low')}
              className="md:col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            >
              <option value="high">{t.probHigh}</option>
              <option value="medium">{t.probMedium}</option>
              <option value="low">{t.probLow}</option>
            </select>
            <input
              type="text"
              value={diffReason}
              onChange={(e) => setDiffReason(e.target.value)}
              placeholder={t.diffReasoningPlaceholder}
              className="md:col-span-4 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            />
            <button
              type="button"
              onClick={addDifferential}
              className="md:col-span-2 px-4 py-2 rounded-lg bg-[#0B2341] hover:bg-[#11325C] dark:bg-[#1E72C6] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.addDifferential}</span>
            </button>
          </div>

          {differentials.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">{t.noDifferentials}</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {differentials.map((item) => {
                const isPrimary = primaryDiffId === item.id;
                return (
                  <li key={item.id} className="py-3.5 flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-sm text-slate-900 dark:text-white">
                          {item.diagnosis}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {item.probability === 'high'
                            ? t.probHigh
                            : item.probability === 'medium'
                              ? t.probMedium
                              : t.probLow}
                        </span>
                      </div>
                      {item.reasoning && (
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          {item.reasoning}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPrimaryDiffId(item.id);
                          setFinalPrimary(item.diagnosis);
                        }}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                          isPrimary
                            ? 'bg-emerald-700 text-white'
                            : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {isPrimary ? t.primarySelected : t.selectPrimary}
                      </button>
                      <button
                        type="button"
                        aria-label="Remove"
                        onClick={() => setDifferentials((prev) => prev.filter((x) => x.id !== item.id))}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="flex justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setStep('diagnostics')}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              {t.back}
            </button>
            <button
              type="button"
              onClick={() => setStep('diagnosis')}
              className="px-5 py-2 rounded-lg bg-[#0D5AA6] hover:bg-[#0B4A8A] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>{t.simSteps.diagnosis}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 5: Final Diagnosis */}
      {step === 'diagnosis' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">{t.finalTitle}</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                {t.finalPrimaryLabel}
              </label>
              <input
                type="text"
                value={finalPrimary}
                onChange={(e) => setFinalPrimary(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                {t.finalEvidenceLabel}
              </label>
              <textarea
                rows={3}
                value={finalEvidence}
                onChange={(e) => setFinalEvidence(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                {t.finalCriteriaLabel}
              </label>
              <textarea
                rows={3}
                value={finalCriteria}
                onChange={(e) => setFinalCriteria(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                {t.finalSeverityLabel}
              </label>
              <input
                type="text"
                value={finalSeverity}
                onChange={(e) => setFinalSeverity(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                {t.finalComplicationsLabel}
              </label>
              <input
                type="text"
                value={finalComplications}
                onChange={(e) => setFinalComplications(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {diagEvalError && (
            <div className="px-4 py-3 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
              {diagEvalError}
            </div>
          )}

          {!examMode && (
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={diagEvalLoading || !finalPrimary.trim()}
                onClick={evaluateDiagnosis}
                className="px-5 py-2.5 rounded-lg bg-[#0D5AA6] hover:bg-[#0B4A8A] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                {diagEvalLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{diagEvalLoading ? t.evaluating : t.submitDiagnosis}</span>
              </button>
            </div>
          )}

          {!examMode && diagEvaluation && (
            <div className="p-5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t.correctDiagnosisLabel}</p>
                  <p className="text-base font-bold text-slate-900 dark:text-white">
                    {activeCase.answerKey.primaryDiagnosis[language]}{' '}
                    <span className="font-mono text-xs font-normal text-slate-500">
                      ({activeCase.answerKey.icd10})
                    </span>
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                    diagEvaluation.isPrimaryCorrect
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {diagEvaluation.isPrimaryCorrect ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <AlertTriangle className="w-4 h-4" />
                  )}
                  {diagEvaluation.isPrimaryCorrect ? t.correctBadge : t.incorrectBadge}
                </span>
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {diagEvaluation.summary}
              </p>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <strong className="font-semibold">{t.diagnosticExplanation}:</strong>{' '}
                {activeCase.answerKey.explanation[language]}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-slate-700">
                <div>
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                    {t.supportingFindings}
                  </p>
                  <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                    {activeCase.answerKey.keyFindings[language].map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </div>
                <div className="flex items-end justify-end">
                  <div className="text-right font-mono tabular-nums">
                    <p className="text-xs text-slate-500">
                      {t.catDifferential}: {diagEvaluation.differentialScore}/15
                    </p>
                    <p className="text-xs text-slate-500">
                      {t.catFinalDiagnosis}: {diagEvaluation.finalDiagnosisScore}/20
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setStep('differential')}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              {t.back}
            </button>
            <button
              type="button"
              onClick={() => setStep('treatment')}
              className="px-5 py-2 rounded-lg bg-[#0B2341] hover:bg-[#11325C] dark:bg-[#1E72C6] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>{t.simSteps.treatment}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 6: Treatment & Management Plan */}
      {step === 'treatment' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">{t.treatmentTitle}</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                {t.stabilizationLabel}
              </label>
              <textarea
                rows={3}
                value={treatStabilization}
                onChange={(e) => setTreatStabilization(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                {t.medicationsLabel}
              </label>
              <textarea
                rows={3}
                value={treatMeds}
                onChange={(e) => setTreatMeds(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                {t.contraindicationsLabel}
              </label>
              <textarea
                rows={2}
                value={treatContra}
                onChange={(e) => setTreatContra(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                {t.monitoringLabel}
              </label>
              <textarea
                rows={2}
                value={treatMonitoring}
                onChange={(e) => setTreatMonitoring(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                {t.dispositionLabel}
              </label>
              <input
                type="text"
                value={treatDisposition}
                onChange={(e) => setTreatDisposition(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                {t.followUpLabel}
              </label>
              <input
                type="text"
                value={treatFollowUp}
                onChange={(e) => setTreatFollowUp(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {treatEvalError && (
            <div className="px-4 py-3 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
              {treatEvalError}
            </div>
          )}

          <div className="flex justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setStep('diagnosis')}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              {t.back}
            </button>
            <button
              type="button"
              disabled={treatEvalLoading}
              onClick={evaluateTreatment}
              className="px-5 py-2.5 rounded-lg bg-[#0D5AA6] hover:bg-[#0B4A8A] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              {treatEvalLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileCheck2 className="w-4 h-4" />}
              <span>{treatEvalLoading ? t.evaluating : t.submitTreatment}</span>
            </button>
          </div>
        </div>
      )}

      {/* STEP 7: Final 100-Point Performance Report */}
      {step === 'report' && finalReport && (
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.reportTitle}</p>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                  {activeCase.answerKey.primaryDiagnosis[language]}
                </h3>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.totalScoreLabel}</p>
                <p className="text-4xl font-mono font-bold tabular-nums text-[#0B2341] dark:text-[#529CE0]">
                  {finalReport.total}
                  <span className="text-base font-normal text-slate-400">/100</span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 py-5 border-b border-slate-200 dark:border-slate-800">
              {[
                { label: t.catAnamnesis, score: finalReport.anamnesis, max: 20 },
                { label: t.catPhysical, score: finalReport.physicalExam, max: 15 },
                { label: t.catDiagnostics, score: finalReport.diagnostics, max: 15 },
                { label: t.catDifferential, score: finalReport.differential, max: 15 },
                { label: t.catFinalDiagnosis, score: finalReport.finalDiagnosis, max: 20 },
                { label: t.catTreatment, score: finalReport.treatment, max: 15 },
              ].map((cat) => (
                <div key={cat.label}>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{cat.label}</p>
                  <p className="text-lg font-mono font-semibold tabular-nums text-slate-900 dark:text-white mt-0.5">
                    {cat.score}/{cat.max}
                  </p>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 mt-2 overflow-hidden">
                    <div
                      className="h-full bg-[#0D5AA6] dark:bg-[#529CE0]"
                      style={{ width: `${Math.round((cat.score / cat.max) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {finalReport.treatmentFeedback && (
              <div className="py-4 border-b border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                <strong className="font-semibold text-slate-900 dark:text-white">{t.catTreatment}:</strong>{' '}
                {finalReport.treatmentFeedback}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-5">
              <div>
                <h4 className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-2 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  {t.strengthsTitle}
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                  {finalReport.strengths.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-2 flex items-center gap-1.5">
                  <ClipboardList className="w-4 h-4" />
                  {t.missedTitle}
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                  {finalReport.missedOpportunities.length > 0 ? (
                    finalReport.missedOpportunities.map((m) => <li key={m}>{m}</li>)
                  ) : (
                    <li>—</li>
                  )}
                </ul>
              </div>

              {finalReport.criticalSafetyErrors.length > 0 && (
                <div className="md:col-span-2 p-4 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30">
                  <h4 className="text-xs font-semibold text-red-700 dark:text-red-400 mb-1.5 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    {t.safetyErrorsTitle}
                  </h4>
                  <ul className="space-y-1 text-xs text-red-800 dark:text-red-200 list-disc pl-4">
                    {finalReport.criticalSafetyErrors.map((e) => (
                      <li key={e}>{e}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2 flex items-center gap-1.5">
                  <FlaskConical className="w-4 h-4" />
                  {t.unnecessaryTitle}
                </h4>
                <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                  {finalReport.unnecessaryTests.length > 0 ? (
                    finalReport.unnecessaryTests.map((u) => <li key={u}>{u}</li>)
                  ) : (
                    <li>—</li>
                  )}
                </ul>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
                  {t.referenceProtocolTitle}
                </h4>
                <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                  {activeCase.referencePlan.keyMedications[language].map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={onGoDashboard}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                {t.backToDashboard}
              </button>
              <button
                type="button"
                onClick={() => resetSession(null)}
                className="px-5 py-2 rounded-lg bg-[#0D5AA6] hover:bg-[#0B4A8A] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t.restartCase}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
