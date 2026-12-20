import { useState } from 'react';
import { Sparkles, Loader2, ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react';
import type { ClinicalCase, Difficulty, Language } from '../types/medsim';
import { SPECIALTIES } from '../data/medicalCatalog';
import { getT } from '../i18n/translations';

interface CaseGeneratorProps {
  language: Language;
  onCaseCreated: (newCase: ClinicalCase) => void;
  onLaunchCase: (c: ClinicalCase) => void;
}

export function CaseGenerator({ language, onCaseCreated, onLaunchCase }: CaseGeneratorProps) {
  const t = getT(language);
  const [specialtyId, setSpecialtyId] = useState('cardiology');
  const [diseaseCategory, setDiseaseCategory] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('intermediate');
  const [age, setAge] = useState(55);
  const [sex, setSex] = useState<'male' | 'female'>('male');
  const [presentation, setPresentation] = useState<'classic' | 'atypical' | 'elderly' | 'diabetic' | 'complicated'>('classic');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<ClinicalCase | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setCreated(null);

    const spec = SPECIALTIES.find((s) => s.id === specialtyId);
    try {
      const res = await fetch('/api/generate-case', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          specialtyId,
          specialtyLabel: spec?.name[language] ?? specialtyId,
          diseaseCategory,
          difficulty,
          age,
          sex,
          presentation: t.genPresentationOptions[presentation],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.errorPrefix);

      const g = data.generated;
      const loc = (text: string) => ({ az: text, tr: text });
      const locArr = (arr: string[]) => ({ az: Array.isArray(arr) ? arr : [], tr: Array.isArray(arr) ? arr : [] });

      const labOverrides: ClinicalCase['labOverrides'] = {};
      if (Array.isArray(g.abnormalLabs)) {
        for (const item of g.abnormalLabs) {
          if (item?.testId) {
            labOverrides[item.testId] = {
              value: String(item.value ?? ''),
              status: item.status ?? 'high',
              interpretation: loc(String(item.interpretation ?? '')),
            };
          }
        }
      }

      const newCase: ClinicalCase = {
        id: `ai-${Date.now()}`,
        patientId: `MED-AI-${Math.floor(1000 + Math.random() * 9000)}`,
        specialtyId,
        difficulty,
        source: 'ai_generated',
        title: loc(String(g.title || diseaseCategory || spec?.name[language] || 'AI Case')),
        presentationType: loc(t.genPresentationOptions[presentation]),
        patientName: String(g.patientName || (language === 'tr' ? 'Simüle Hasta' : 'Simulyasiya Pasiyenti')),
        age: Math.max(18, Math.min(95, age)),
        sex,
        chiefComplaint: loc(String(g.chiefComplaint ?? '')),
        initialSummary: loc(String(g.summary ?? '')),
        vitalSigns: {
          bpSys: Number(g.vitalSigns?.bpSys) || 120,
          bpDia: Number(g.vitalSigns?.bpDia) || 80,
          hr: Number(g.vitalSigns?.hr) || 84,
          rr: Number(g.vitalSigns?.rr) || 18,
          spo2: Number(g.vitalSigns?.spo2) || 97,
          temp: Number(g.vitalSigns?.temp) || 36.8,
        },
        patientFacts: {
          hpi: loc(String(g.patientFacts?.hpi ?? '')),
          pain: loc(String(g.patientFacts?.pain ?? '')),
          pmh: loc(String(g.patientFacts?.pmh ?? '')),
          surgical: loc(String(g.patientFacts?.surgical ?? '')),
          medications: loc(String(g.patientFacts?.medications ?? '')),
          allergies: loc(String(g.patientFacts?.allergies ?? '')),
          family: loc(String(g.patientFacts?.family ?? '')),
          social: loc(String(g.patientFacts?.social ?? '')),
          risk_factors: loc(String(g.patientFacts?.riskFactors ?? '')),
          ros: loc(String(g.patientFacts?.ros ?? '')),
        },
        essentialAnamnesis: ['hpi', 'pain', 'pmh', 'medications', 'allergies', 'ros'],
        physicalExam: {
          general: loc(String(g.physicalExam?.general ?? '')),
          cardiovascular: loc(String(g.physicalExam?.cardiovascular ?? '')),
          respiratory: loc(String(g.physicalExam?.respiratory ?? '')),
          abdominal: loc(String(g.physicalExam?.abdominal ?? '')),
          neurological: loc(String(g.physicalExam?.neurological ?? '')),
          skin: loc(String(g.physicalExam?.skin ?? '')),
          musculoskeletal: loc(String(g.physicalExam?.musculoskeletal ?? '')),
        },
        essentialExams: ['general', 'cardiovascular', 'respiratory'],
        labOverrides,
        essentialLabs: Array.isArray(g.essentialLabs) && g.essentialLabs.length ? g.essentialLabs : ['cbc', 'crp'],
        instrumentalResults: {
          ecg: {
            status: g.ecgPattern === 'normal' ? 'normal' : 'abnormal',
            ecgPattern: g.ecgPattern || 'normal',
            summary: loc(String(g.ecgInterpretation ?? '')),
          },
          ...(g.imagingType && g.imagingType !== 'none'
            ? {
                [g.imagingType.startsWith('ct_') ? 'ct' : 'cxr']: {
                  status: g.imagingType === 'xray_normal' ? 'normal' : 'abnormal',
                  imagingKey: g.imagingType,
                  summary: loc(String(g.imagingFinding ?? '')),
                },
              }
            : {}),
        },
        essentialInstrumental: g.imagingType && g.imagingType !== 'none'
          ? ['ecg', g.imagingType.startsWith('ct_') ? 'ct' : 'cxr']
          : ['ecg'],
        answerKey: {
          primaryDiagnosis: loc(String(g.correctDiagnosis ?? '')),
          icd10: String(g.icd10 ?? 'R69'),
          severity: loc(t.difficulty[difficulty]),
          differentials: locArr(g.differentials),
          diagnosticCriteria: locArr(g.keyDiagnosticCriteria),
          keyFindings: locArr(g.keyDiagnosticCriteria),
          explanation: loc(String(g.explanation ?? '')),
          complications: locArr(g.complications),
        },
        referencePlan: {
          initialStabilization: locArr([String(g.managementSummary ?? '')]),
          keyMedications: locArr(g.keyMedications),
          contraindications: locArr(g.contraindications),
          monitoring: loc(String(g.monitoring ?? '')),
          disposition: loc(String(g.managementSummary ?? '')),
          followUp: loc(String(g.monitoring ?? '')),
        },
      };

      onCaseCreated(newCase);
      setCreated(newCase);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.errorPrefix);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t.generatorTitle}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{t.generatorSubtitle}</p>
      </div>

      <form
        onSubmit={handleGenerate}
        className="max-w-3xl p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              {t.nav.specialties}
            </label>
            <select
              value={specialtyId}
              onChange={(e) => setSpecialtyId(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            >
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
              onChange={(e) => setDifficulty(e.target.value as Difficulty)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            >
              <option value="beginner">{t.difficulty.beginner}</option>
              <option value="intermediate">{t.difficulty.intermediate}</option>
              <option value="advanced">{t.difficulty.advanced}</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              {t.genDiseaseLabel}
            </label>
            <input
              type="text"
              value={diseaseCategory}
              onChange={(e) => setDiseaseCategory(e.target.value)}
              placeholder={t.genDiseasePlaceholder}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              {t.genAgeLabel}
            </label>
            <input
              type="number"
              min={18}
              max={95}
              value={age}
              onChange={(e) => setAge(Math.max(18, Math.min(95, Number(e.target.value) || 55)))}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              {t.genSexLabel}
            </label>
            <select
              value={sex}
              onChange={(e) => setSex(e.target.value as 'male' | 'female')}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            >
              <option value="male">{t.male}</option>
              <option value="female">{t.female}</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              {t.genPresentationLabel}
            </label>
            <select
              value={presentation}
              onChange={(e) => setPresentation(e.target.value as typeof presentation)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            >
              {Object.entries(t.genPresentationOptions).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2.5 rounded-lg bg-[#0D5AA6] hover:bg-[#0B4A8A] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span>{loading ? t.loading : t.generateBtn}</span>
        </button>

        {error && (
          <div className="px-4 py-3 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {created && (
          <div className="p-4 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 space-y-3">
            <div className="flex items-start gap-2 text-xs text-emerald-800 dark:text-emerald-200 font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{t.generatedSuccess}</span>
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">{created.title[language]}</p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{created.initialSummary[language]}</p>
            </div>
            <button
              type="button"
              onClick={() => onLaunchCase(created)}
              className="px-4 py-2 rounded-lg bg-[#0B2341] dark:bg-[#1E72C6] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>{t.openGeneratedCase}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
