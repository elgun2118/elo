import { useEffect, useState } from 'react';
import { Clock, ClipboardCheck, RotateCcw } from 'lucide-react';
import type { ClinicalCase, Difficulty, Language, SimulationRecord } from '../types/medsim';
import { getT } from '../i18n/translations';
import { SPECIALTIES } from '../data/medicalCatalog';
import { SimulationWorkspace } from './SimulationWorkspace';

interface ExamModeProps {
  language: Language;
  darkMode: boolean;
  cases: ClinicalCase[];
  onRecordComplete: (r: SimulationRecord) => void;
  onGoDashboard: () => void;
}

export function ExamMode({ language, darkMode, cases, onRecordComplete, onGoDashboard }: ExamModeProps) {
  const t = getT(language);
  const [specialty, setSpecialty] = useState<string>('all');
  const [difficulty, setDifficulty] = useState<Difficulty | 'all'>('all');
  const [count, setCount] = useState<number>(2);
  const [durationMin, setDurationMin] = useState<number>(20);

  const [examQueue, setExamQueue] = useState<ClinicalCase[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [timeLeftSec, setTimeLeftSec] = useState<number>(0);
  const [results, setResults] = useState<SimulationRecord[]>([]);
  const [inExam, setInExam] = useState(false);
  const [showSummary, setShowSummary] = useState(false);

  useEffect(() => {
    if (!inExam || showSummary) return;
    const id = setInterval(() => {
      setTimeLeftSec((prev) => {
        if (prev <= 1) {
          setShowSummary(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [inExam, showSummary]);

  const startExam = () => {
    let pool = [...cases];
    if (specialty !== 'all') {
      const f = pool.filter((c) => c.specialtyId === specialty);
      if (f.length > 0) pool = f;
    }
    if (difficulty !== 'all') {
      const f = pool.filter((c) => c.difficulty === difficulty);
      if (f.length > 0) pool = f;
    }
    const shuffled = pool.sort(() => Math.random() - 0.5).slice(0, Math.min(count, pool.length));
    setExamQueue(shuffled);
    setCurrentIdx(0);
    setResults([]);
    setTimeLeftSec(durationMin * 60);
    setShowSummary(false);
    setInExam(true);
  };

  if (showSummary) {
    const avg = results.length
      ? Math.round(results.reduce((acc, r) => acc + r.score, 0) / results.length)
      : 0;
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">{t.examReportTitle}</h2>
              <p className="text-xs text-slate-500 mt-1">
                {results.length}/{examQueue.length} {t.casesAvailable}
              </p>
            </div>
            <div className="text-right font-mono tabular-nums">
              <p className="text-xs text-slate-500">{t.kpiAvgScore}</p>
              <p className="text-3xl font-bold text-[#0B2341] dark:text-[#529CE0]">{avg}/100</p>
            </div>
          </div>

          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {results.map((r) => (
              <li key={r.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {r.caseTitle[language]}
                  </p>
                  <p className="text-xs text-slate-500">
                    {r.isCorrect ? t.correctBadge : t.incorrectBadge}
                  </p>
                </div>
                <span className="font-mono font-semibold tabular-nums text-sm text-slate-900 dark:text-white">
                  {r.score}/100
                </span>
              </li>
            ))}
          </ul>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setInExam(false);
                setShowSummary(false);
              }}
              className="px-4 py-2 rounded-lg bg-[#0D5AA6] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.startExam}</span>
            </button>
            <button
              type="button"
              onClick={onGoDashboard}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              {t.backToDashboard}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (inExam && examQueue[currentIdx]) {
    const mins = String(Math.floor(timeLeftSec / 60)).padStart(2, '0');
    const secs = String(timeLeftSec % 60).padStart(2, '0');

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center gap-3 text-sm font-semibold text-slate-900 dark:text-white">
            <ClipboardCheck className="w-4 h-4 text-[#0D5AA6]" />
            <span>
              {currentIdx + 1} / {examQueue.length}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums font-bold text-sm text-slate-900 dark:text-white">
              <Clock className="w-4 h-4 text-slate-400" />
              {mins}:{secs}
            </span>
            <button
              type="button"
              onClick={() => setShowSummary(true)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer"
            >
              {t.finishExam}
            </button>
          </div>
        </div>

        <SimulationWorkspace
          key={examQueue[currentIdx].id}
          language={language}
          darkMode={darkMode}
          cases={examQueue}
          activeCase={examQueue[currentIdx]}
          onSelectCase={() => {}}
          onComplete={onRecordComplete}
          onGoDashboard={onGoDashboard}
          examMode
          onExamCaseDone={(rec) => {
            setResults((prev) => [...prev, rec]);
            if (currentIdx + 1 < examQueue.length) {
              setCurrentIdx((i) => i + 1);
            } else {
              setShowSummary(true);
            }
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t.examModeTitle}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{t.examModeSubtitle}</p>
      </div>

      <div className="max-w-2xl p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          {t.examConfigTitle}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              {t.nav.specialties}
            </label>
            <select
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            >
              <option value="all">{t.all}</option>
              {SPECIALTIES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name[language]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              {t.filterDifficulty}
            </label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Difficulty | 'all')}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            >
              <option value="all">{t.all}</option>
              <option value="beginner">{t.difficulty.beginner}</option>
              <option value="intermediate">{t.difficulty.intermediate}</option>
              <option value="advanced">{t.difficulty.advanced}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              {t.caseCount}
            </label>
            <input
              type="number"
              min={1}
              max={Math.max(1, cases.length)}
              value={count}
              onChange={(e) => setCount(Math.max(1, Math.min(cases.length, Number(e.target.value) || 1)))}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              {t.examDuration}
            </label>
            <input
              type="number"
              min={5}
              max={120}
              value={durationMin}
              onChange={(e) => setDurationMin(Math.max(5, Math.min(120, Number(e.target.value) || 20)))}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={startExam}
          className="px-6 py-2.5 rounded-lg bg-[#0D5AA6] hover:bg-[#0B4A8A] text-white text-sm font-semibold cursor-pointer"
        >
          {t.startExam}
        </button>
      </div>
    </div>
  );
}
