import { useEffect, useRef, useState } from 'react';
import { Siren, Clock, AlertTriangle, CheckCircle2, RotateCcw, ArrowRight } from 'lucide-react';
import type { EmergencyAction, EmergencyScenario, Language, SimulationRecord, VitalSigns } from '../types/medsim';
import { EMERGENCY_SCENARIOS } from '../data/knowledgeBase';
import { getT } from '../i18n/translations';
import { buildNormalizedBreakdown } from '../utils/scoringEngine';

interface EmergencyModeProps {
  language: Language;
  onComplete: (record: SimulationRecord) => void;
}

export function EmergencyMode({ language, onComplete }: EmergencyModeProps) {
  const t = getT(language);
  const [scenario, setScenario] = useState<EmergencyScenario | null>(null);
  const [vitals, setVitals] = useState<VitalSigns | null>(null);
  const [timeLeft, setTimeLeft] = useState(180);
  const [elapsed, setElapsed] = useState(0);
  const [doneActions, setDoneActions] = useState<Set<string>>(new Set());
  const [criticalErrors, setCriticalErrors] = useState<string[]>([]);
  const [logs, setLogs] = useState<{ text: string; type: 'ok' | 'err' | 'warn'; sec: number }[]>([]);
  const [finished, setFinished] = useState(false);
  const savedRef = useRef(false);

  useEffect(() => {
    if (!scenario || finished) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setFinished(true);
          return 0;
        }
        return prev - 1;
      });
      setElapsed((prev) => {
        const next = prev + 1;
        if (next % 15 === 0) {
          setVitals((v) => {
            if (!v) return v;
            const d = scenario.deteriorationPer15s;
            return {
              ...v,
              bpSys: Math.max(40, Math.min(220, v.bpSys + d.bpSys)),
              bpDia: Math.max(25, Math.min(130, v.bpDia + Math.round(d.bpSys * 0.5))),
              hr: Math.max(30, Math.min(190, v.hr + d.hr)),
              rr: Math.max(6, Math.min(48, v.rr + d.rr)),
              spo2: Math.max(55, Math.min(100, v.spo2 + d.spo2)),
            };
          });
          setLogs((l) => [
            {
              sec: next,
              type: 'warn',
              text:
                language === 'tr'
                  ? 'Klinik kötüleşme: tedavi gecikmesi nedeniyle vital bulgular bozuldu.'
                  : 'Klinik pisləşmə: müdaxilə gecikdiyi üçün həyati göstəricilər dəyişdi.',
            },
            ...l,
          ]);
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [scenario, finished, language]);

  const startScenario = (sc: EmergencyScenario) => {
    setScenario(sc);
    setVitals({ ...sc.initialVitals });
    setTimeLeft(sc.timeLimitSec);
    setElapsed(0);
    setDoneActions(new Set());
    setCriticalErrors([]);
    setLogs([
      {
        sec: 0,
        type: 'warn',
        text: sc.presentation[language],
      },
    ]);
    setFinished(false);
    savedRef.current = false;
  };

  const applyAction = (action: EmergencyAction) => {
    if (!scenario || !vitals || finished || doneActions.has(action.id)) return;
    const nextDone = new Set(doneActions).add(action.id);
    setDoneActions(nextDone);

    const nextVitals: VitalSigns = {
      ...vitals,
      bpSys: Math.max(40, Math.min(220, vitals.bpSys + (action.vitalDelta.bpSys ?? 0))),
      bpDia: Math.max(25, Math.min(130, vitals.bpDia + (action.vitalDelta.bpDia ?? 0))),
      hr: Math.max(30, Math.min(190, vitals.hr + (action.vitalDelta.hr ?? 0))),
      rr: Math.max(6, Math.min(48, vitals.rr + (action.vitalDelta.rr ?? 0))),
      spo2: Math.max(55, Math.min(100, vitals.spo2 + (action.vitalDelta.spo2 ?? 0))),
    };
    setVitals(nextVitals);

    if (action.isCriticalError) {
      setCriticalErrors((prev) => [...prev, action.feedback[language]]);
    }

    setLogs((l) => [
      {
        sec: elapsed,
        type: action.isCriticalError ? 'err' : 'ok',
        text: action.feedback[language],
      },
      ...l,
    ]);

    const requiredIds = scenario.actions.filter((a) => a.isRequired).map((a) => a.id);
    if (requiredIds.every((id) => nextDone.has(id))) {
      setFinished(true);
    }
  };

  useEffect(() => {
    if (!finished || !scenario || savedRef.current) return;
    savedRef.current = true;

    const req = scenario.actions.filter((a) => a.isRequired);
    const hits = req.filter((a) => doneActions.has(a.id)).length;
    const hitRatio = hits / Math.max(1, req.length);
    const isPerfect = hits === req.length && criticalErrors.length === 0;

    const breakdown = buildNormalizedBreakdown(
      {
        anamnesis: Math.round(hitRatio * 20),
        physicalExam: Math.round(hitRatio * 15),
        diagnostics: Math.round(hitRatio * 15),
        differential: Math.round(hitRatio * 15),
        finalDiagnosis: hits === req.length ? 20 : Math.round(hitRatio * 16),
        treatment: Math.max(0, Math.round(hitRatio * 15) - criticalErrors.length * 4),
      },
      {
        criticalSafetyPenalty: 0,
        missedOpportunities: req.filter((a) => !doneActions.has(a.id)).map((a) => a.label[language]),
        unnecessaryTests: [],
        diagnosticErrors: [],
        treatmentErrors: [],
        criticalSafetyErrors: criticalErrors,
        improvementAreas: [scenario.summaryTeaching[language]],
        strengths: hits > 0 ? [scenario.title[language]] : [],
        isCorrect: isPerfect,
        formulaVerified: true,
      }
    );

    onComplete({
      id: `em-${Date.now()}`,
      caseId: scenario.id,
      caseTitle: scenario.title,
      specialtyId: scenario.specialtyId,
      completedAt: new Date().toISOString(),
      durationSec: Math.max(10, elapsed),
      score: breakdown.total,
      isCorrect: isPerfect,
      mode: 'emergency',
      breakdown,
    });
  }, [finished, scenario, doneActions, criticalErrors, elapsed, language, onComplete]);

  if (!scenario || !vitals) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.emergencyTitle}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {t.emergencySubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {EMERGENCY_SCENARIOS.map((sc) => (
            <article
              key={sc.id}
              className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
                  <span>{t.difficulty[sc.difficulty]}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {sc.age} {t.yearsOld}, {sc.sex === 'male' ? t.male : t.female}
                  </span>
                </div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-2">
                  <Siren className="w-4 h-4 text-red-600 dark:text-red-400" />
                  {sc.title[language]}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {sc.presentation[language]}
                </p>
              </div>
              <button
                type="button"
                onClick={() => startScenario(sc)}
                className="self-start px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>{t.startEmergency}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </article>
          ))}
        </div>
      </div>
    );
  }

  const requiredActions = scenario.actions.filter((a) => a.isRequired);
  const completedReq = requiredActions.filter((a) => doneActions.has(a.id)).length;
  const isStabilized = completedReq === requiredActions.length && criticalErrors.length === 0;
  const isCritical = vitals.bpSys < 85 || vitals.spo2 < 90;

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-xs font-semibold text-red-700 dark:text-red-400 flex items-center gap-1.5">
              {isStabilized ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4" />}
              <span className={isStabilized ? 'text-emerald-700 dark:text-emerald-400' : ''}>
                {isStabilized ? t.patientStabilized : isCritical ? t.patientCritical : t.patientStable}
              </span>
            </p>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              {scenario.title[language]} — {scenario.patientName} ({scenario.age})
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-white">
              <Clock className="w-4 h-4 text-slate-400" />
              {String(Math.floor(timeLeft / 60)).padStart(2, '0')}:{String(timeLeft % 60).padStart(2, '0')}
            </div>
            <button
              type="button"
              onClick={() => setScenario(null)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              {t.stopEmergency}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pt-4">
          {[
            { label: t.bp, val: `${vitals.bpSys}/${vitals.bpDia}`, unit: 'mmHg', bad: vitals.bpSys < 90 },
            { label: t.hr, val: `${vitals.hr}`, unit: '/dəq', bad: vitals.hr > 110 || vitals.hr < 55 },
            { label: t.rr, val: `${vitals.rr}`, unit: '/dəq', bad: vitals.rr > 24 },
            { label: t.spo2, val: `${vitals.spo2}%`, unit: 'O₂', bad: vitals.spo2 < 92 },
            { label: t.temp, val: `${vitals.temp.toFixed(1)}`, unit: '°C', bad: vitals.temp >= 38.5 },
          ].map((v) => (
            <div key={v.label}>
              <p className="text-xs text-slate-500 dark:text-slate-400">{v.label}</p>
              <p
                className={`text-2xl font-mono font-bold tabular-nums mt-0.5 ${
                  v.bad ? 'text-red-700 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {v.val} <span className="text-xs font-normal text-slate-500">{v.unit}</span>
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.interventionsTitle}
            </h3>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {completedReq}/{requiredActions.length}
            </span>
          </div>

          <div className="space-y-2.5">
            {scenario.actions.map((action) => {
              const applied = doneActions.has(action.id);
              return (
                <button
                  key={action.id}
                  type="button"
                  disabled={applied || finished}
                  onClick={() => applyAction(action)}
                  className={`w-full p-3.5 rounded-lg border text-left text-sm flex items-center justify-between gap-3 transition-colors cursor-pointer disabled:cursor-default ${
                    applied
                      ? action.isCriticalError
                        ? 'border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/30 text-red-800 dark:text-red-200'
                        : 'border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200'
                      : 'border-slate-200 dark:border-slate-700 hover:border-[#0D5AA6] text-slate-800 dark:text-slate-100'
                  }`}
                >
                  <span className="font-medium">{action.label[language]}</span>
                  {applied && (
                    action.isCriticalError ? (
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    )
                  )}
                </button>
              );
            })}
          </div>

          {finished && (
            <div className="mt-4 p-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 space-y-2">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {scenario.targetDiagnosis[language]}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {scenario.summaryTeaching[language]}
              </p>
              <button
                type="button"
                onClick={() => startScenario(scenario)}
                className="mt-2 px-4 py-2 rounded-lg bg-[#0D5AA6] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t.restartCase}</span>
              </button>
            </div>
          )}
        </section>

        <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
            {t.eventLogTitle}
          </h3>
          <ul className="space-y-2.5 max-h-[380px] overflow-y-auto">
            {logs.map((entry, i) => (
              <li
                key={`${entry.sec}-${i}`}
                className={`p-3 rounded-lg text-xs leading-relaxed border ${
                  entry.type === 'err'
                    ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200'
                    : entry.type === 'ok'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                      : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300'
                }`}
              >
                <span className="font-mono tabular-nums font-semibold mr-2">
                  +{entry.sec}s
                </span>
                {entry.text}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
