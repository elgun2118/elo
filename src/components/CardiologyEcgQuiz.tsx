import { CheckCircle2, XCircle, Activity } from 'lucide-react';
import type { Language } from '../types/medsim';
import type { EcgAnswerKey } from '../data/cardiologyCategories';

export type EcgQuizAnswers = Partial<EcgAnswerKey>;

interface CardiologyEcgQuizProps {
  language: Language;
  answerKey: EcgAnswerKey;
  answers: EcgQuizAnswers;
  onChange: (next: EcgQuizAnswers) => void;
  revealFeedback: boolean;
  onSubmit?: () => void;
  submitted?: boolean;
  description?: string;
}

const LABELS = {
  az: {
    title: 'İnteraktiv EKQ təhlili',
    subtitle: '7 əsas EKQ parametrini qiymətləndirin.',
    check: 'EKQ təhlilini yoxla',
    score: 'EKQ balı',
    savedExam: 'Cavabınız imtahan rejimində yadda saxlanıldı. Nəticə yekun hesabatda göstəriləcək.',
    correct: 'Doğru',
    expected: 'Doğru cavab',
    fields: {
      hrRange: {
        label: 'Ürək vurğuları sayı (ÜVS)',
        options: {
          brady: 'Bradikardiya (< 60/dəq)',
          normal: 'Normal (60–100/dəq)',
          tachy: 'Taxikardiya (101–150/dəq)',
          very_tachy: 'Ağır taxikardiya (> 150/dəq)',
        },
      },
      rhythm: {
        label: 'Ritm',
        options: {
          sinus: 'Sinus ritmi',
          afib: 'Qulaqcıq fibrilyasiyası (AF)',
          flutter: 'Qulaqcıq flutteri',
          vtach: 'Mədəcik taxikardiyası (VT)',
          vfib: 'Mədəcik fibrilyasiyası (VF)',
          av_block: 'AV blokada',
          junctional: 'Qovşaq (junctional) ritmi',
        },
      },
      axis: {
        label: 'Ürəyin elektrik oxu',
        options: {
          normal: 'Normal ox',
          left: 'Sola meyl (LAD)',
          right: 'Sağa meyl (RAD)',
          extreme: 'Ekstremal ox',
        },
      },
      stChange: {
        label: 'ST seqmenti',
        options: {
          none: 'İzoelektrik (dəyişiklik yox)',
          elevation: 'Regional ST elevasiyası',
          depression: 'ST depressiyası',
          diffuse_concave: 'Diffuz konkav ST elevasiyası',
        },
      },
      tWave: {
        label: 'T dalğası',
        options: {
          normal: 'Normal',
          inverted: 'İnversiya (mənfi T)',
          peaked: 'Sivri (çadırvari) T',
          hyperacute: 'Hiperakut hündür T',
        },
      },
      qWaves: {
        label: 'Patoloji Q dalğaları',
        options: {
          absent: 'Yoxdur',
          pathological: 'Var (patoloji Q)',
        },
      },
      conduction: {
        label: 'Keçiricilik pozuntusu',
        options: {
          normal: 'Normal keçiricilik',
          pr_prolonged: 'Uzanmış PR (> 200 ms)',
          mobitz_2: 'Mobitz II (sabit PR, düşən QRS)',
          complete_avb: 'Tam AV blok (dissosiasiya)',
          lbbb: 'Sol ayaqçıq bloku (LBBB)',
          wide_qrs: 'Geniş QRS (elektrolit/mədəcik)',
        },
      },
    },
  },
  tr: {
    title: 'İnteraktif EKG değerlendirmesi',
    subtitle: '7 temel EKG parametresini yorumlayın.',
    check: 'EKG yorumunu kontrol et',
    score: 'EKG puanı',
    savedExam: 'Yanıtınız sınav modunda kaydedildi. Sonuç final raporda gösterilecektir.',
    correct: 'Doğru',
    expected: 'Doğru yanıt',
    fields: {
      hrRange: {
        label: 'Kalp hızı (KH)',
        options: {
          brady: 'Bradikardi (< 60/dk)',
          normal: 'Normal (60–100/dk)',
          tachy: 'Taşikardi (101–150/dk)',
          very_tachy: 'Ağır taşikardi (> 150/dk)',
        },
      },
      rhythm: {
        label: 'Ritim',
        options: {
          sinus: 'Sinüs ritmi',
          afib: 'Atriyal fibrilasyon (AF)',
          flutter: 'Atriyal flutter',
          vtach: 'Ventriküler taşikardi (VT)',
          vfib: 'Ventriküler fibrilasyon (VF)',
          av_block: 'AV blok',
          junctional: 'Junctional (kavşak) ritim',
        },
      },
      axis: {
        label: 'Elektriksel aks',
        options: {
          normal: 'Normal aks',
          left: 'Sol aks deviasyonu',
          right: 'Sağ aks deviasyonu',
          extreme: 'Ekstrem aks',
        },
      },
      stChange: {
        label: 'ST segmenti',
        options: {
          none: 'İzoelektrik (değişiklik yok)',
          elevation: 'Bölgesel ST elevasyonu',
          depression: 'ST depresyonu',
          diffuse_concave: 'Diffüz konkav ST elevasyonu',
        },
      },
      tWave: {
        label: 'T dalgası',
        options: {
          normal: 'Normal',
          inverted: 'T negatifliği (inversiyon)',
          peaked: 'Sivri (çadır) T',
          hyperacute: 'Hiperakut yüksek T',
        },
      },
      qWaves: {
        label: 'Patolojik Q dalgaları',
        options: {
          absent: 'Yok',
          pathological: 'Var (patolojik Q)',
        },
      },
      conduction: {
        label: 'İletim bozukluğu',
        options: {
          normal: 'Normal iletim',
          pr_prolonged: 'Uzamış PR (> 200 ms)',
          mobitz_2: 'Mobitz II (sabit PR, düşen QRS)',
          complete_avb: 'Tam AV blok (dissosiyasyon)',
          lbbb: 'Sol dal bloğu (LBBB)',
          wide_qrs: 'Geniş QRS (elektrolit/ventriküler)',
        },
      },
    },
  },
};

export function scoreEcgQuiz(answers: EcgQuizAnswers, key: EcgAnswerKey): { correct: number; total: number } {
  const keys: (keyof EcgAnswerKey)[] = ['hrRange', 'rhythm', 'axis', 'stChange', 'tWave', 'qWaves', 'conduction'];
  let correct = 0;
  for (const k of keys) {
    if (answers[k] && answers[k] === key[k]) correct += 1;
  }
  return { correct, total: keys.length };
}

export function CardiologyEcgQuiz({
  language,
  answerKey,
  answers,
  onChange,
  revealFeedback,
  onSubmit,
  submitted,
  description,
}: CardiologyEcgQuizProps) {
  const copy = LABELS[language];
  const keys: (keyof EcgAnswerKey)[] = ['hrRange', 'rhythm', 'axis', 'stChange', 'tWave', 'qWaves', 'conduction'];
  const { correct, total } = scoreEcgQuiz(answers, answerKey);
  const allAnswered = keys.every((k) => Boolean(answers[k]));

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#1E72C6]" />
          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{copy.title}</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">{copy.subtitle}</p>
          </div>
        </div>
        {submitted && revealFeedback && (
          <div className="font-mono tabular-nums text-sm font-semibold text-[#0B2341] dark:text-[#60A5FA]">
            {copy.score}: {correct}/{total}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {keys.map((fieldKey) => {
          const field = copy.fields[fieldKey];
          const val = answers[fieldKey] ?? '';
          const isMatch = submitted && revealFeedback && val === answerKey[fieldKey];
          const isMismatch = submitted && revealFeedback && val !== answerKey[fieldKey];

          return (
            <div key={fieldKey} className="space-y-1">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {field.label}
              </label>
              <select
                value={val}
                onChange={(e) => onChange({ ...answers, [fieldKey]: e.target.value as never })}
                className={`w-full rounded-lg border px-3 py-2 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1E72C6] ${
                  isMatch
                    ? 'border-emerald-500'
                    : isMismatch
                    ? 'border-rose-500'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                <option value="">—</option>
                {Object.entries(field.options).map(([optKey, optLabel]) => (
                  <option key={optKey} value={optKey}>
                    {optLabel}
                  </option>
                ))}
              </select>
              {isMatch && (
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {copy.correct}
                </p>
              )}
              {isMismatch && (
                <p className="text-[11px] text-rose-700 dark:text-rose-400 inline-flex items-center gap-1">
                  <XCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {copy.expected}:{' '}
                    {(field.options as Record<string, string>)[answerKey[fieldKey]]}
                  </span>
                </p>
              )}
            </div>
          );
        })}
      </div>

      {onSubmit && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            disabled={!allAnswered}
            onClick={onSubmit}
            className="px-4 py-2 rounded-lg bg-[#0B2341] hover:bg-[#13355f] dark:bg-[#1E72C6] dark:hover:bg-[#1860a8] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
          >
            {copy.check}
          </button>
          {submitted && !revealFeedback && (
            <p className="text-xs text-slate-500 dark:text-slate-400">{copy.savedExam}</p>
          )}
        </div>
      )}

      {submitted && revealFeedback && description && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-3 py-2.5 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
          {description}
        </div>
      )}
    </div>
  );
}
