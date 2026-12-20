import {
  CARDIO_LAB_CATALOG,
  CARDIO_INSTRUMENTAL_CATALOG,
  CARDIOLOGY_CATEGORIES,
  type CardiologyCase,
  type CardioLabItem,
} from '../data/cardiologyCategories';
import type { Difficulty } from '../types/medsim';

export const STORAGE_KEYS = {
  overrides: 'medsim_cardio_db_overrides',
  progress: 'medsim_cardio_progress',
  labRefs: 'medsim_lab_refs',
  filters: 'medsim_cardio_filters',
} as const;

export type Phase4BucketId =
  | 'ihd'
  | 'ami'
  | 'hf'
  | 'arrhythmia'
  | 'htn'
  | 'valvular'
  | 'cardiomyopathy'
  | 'myopericarditis'
  | 'endocarditis'
  | 'emergencies';

export const PHASE4_BUCKETS: { id: Phase4BucketId; target: number; categoryIds: string[]; name: { az: string; tr: string } }[] = [
  { id: 'ihd', target: 20, categoryIds: ['ihd', 'angina'], name: { az: 'İşemik ürək xəstəliyi və angina', tr: 'İskemik kalp hastalığı ve anjina' } },
  { id: 'ami', target: 20, categoryIds: ['ami'], name: { az: 'Kəskin miokard infarktı', tr: 'Akut miyokard infarktüsü' } },
  { id: 'hf', target: 10, categoryIds: ['hf'], name: { az: 'Ürək çatışmazlığı', tr: 'Kalp yetersizliği' } },
  { id: 'arrhythmia', target: 15, categoryIds: ['arrhythmia'], name: { az: 'Ürək aritmiyaları', tr: 'Kardiyak aritmiler' } },
  { id: 'htn', target: 8, categoryIds: ['htn'], name: { az: 'Arterial hipertenziya', tr: 'Hipertansiyon' } },
  { id: 'valvular', target: 8, categoryIds: ['valvular'], name: { az: 'Qapaq xəstəlikləri', tr: 'Kapak hastalıkları' } },
  { id: 'cardiomyopathy', target: 5, categoryIds: ['cardiomyopathy'], name: { az: 'Kardiomiopatiyalar', tr: 'Kardiyomiyopatiler' } },
  { id: 'myopericarditis', target: 5, categoryIds: ['myocarditis', 'pericarditis'], name: { az: 'Miokardit və perikardit', tr: 'Miyokardit ve perikardit' } },
  { id: 'endocarditis', target: 4, categoryIds: ['endocarditis'], name: { az: 'İnfeksion endokardit', tr: 'Enfektif endokardit' } },
  { id: 'emergencies', target: 5, categoryIds: ['congenital', 'aortic', 'pulm_htn', 'tamponade', 'pad'], name: { az: 'Digər kardioloji təcili hallar', tr: 'Diğer kardiyovasküler aciller' } },
];

export function mapCategoryToBucket(categoryId: string): Phase4BucketId {
  const found = PHASE4_BUCKETS.find((b) => b.categoryIds.includes(categoryId));
  return found ? found.id : 'emergencies';
}

export interface CaseValidationIssue {
  code: string;
  severity: 'error' | 'warning';
  message: { az: string; tr: string };
}

export interface CaseValidationResult {
  caseId: string;
  valid: boolean;
  issues: CaseValidationIssue[];
}

export interface DuplicateGroup {
  reason: 'id' | 'patientId' | 'clinical_signature';
  key: string;
  caseIds: string[];
}

export interface CardioDbOverrides {
  added: CardiologyCase[];
  edited: Record<string, CardiologyCase>;
  deletedIds: string[];
}

export interface CaseCompletionRecord {
  caseId: string;
  attempts: number;
  bestScore: number;
  lastScore: number;
  lastCompletedAt: string;
}

export interface CardioProgressState {
  completed: Record<string, CaseCompletionRecord>;
  recentIds: string[];
}

export interface RandomCaseFilters {
  categoryId?: string;
  bucketId?: Phase4BucketId | 'all';
  difficulty?: Difficulty | 'all' | 'random';
  emergencyOnly?: boolean;
  poolIds?: string[];
}

const VALID_LAB_IDS = new Set(CARDIO_LAB_CATALOG.map((l) => l.id));
const VALID_INST_IDS = new Set(CARDIO_INSTRUMENTAL_CATALOG.map((i) => i.id));
const VALID_CAT_IDS = new Set(CARDIOLOGY_CATEGORIES.map((c) => c.id));
const VALID_ANAMNESIS_KEYS = new Set([
  'hpi', 'pain', 'pmh', 'medications', 'allergies', 'family', 'social', 'risk_factors', 'ros',
]);
const VALID_IMAGING_KEYS = new Set([
  'xray_normal', 'xray_congestion', 'ct_head_stroke', 'ct_chest_pe', 'none',
]);

export function expectedHrRange(hr: number): 'brady' | 'normal' | 'tachy' | 'very_tachy' {
  if (hr === 0) return 'very_tachy';
  if (hr < 60) return 'brady';
  if (hr <= 100) return 'normal';
  if (hr <= 150) return 'tachy';
  return 'very_tachy';
}

export function validateCardiologyCase(c: CardiologyCase): CaseValidationResult {
  const issues: CaseValidationIssue[] = [];
  const push = (code: string, severity: 'error' | 'warning', az: string, tr: string) => {
    issues.push({ code, severity, message: { az, tr } });
  };

  if (!c.id?.trim()) push('missing_id', 'error', 'Hal ID-si yoxdur.', 'Vaka ID eksik.');
  if (!c.patientId?.trim()) push('missing_patient_id', 'error', 'Pasiyent ID-si yoxdur.', 'Hasta ID eksik.');
  if (!VALID_CAT_IDS.has(c.categoryId)) push('invalid_category', 'error', `Yanlış kateqoriya: ${c.categoryId}`, `Geçersiz kategori: ${c.categoryId}`);
  if (!c.patientName?.trim()) push('missing_name', 'error', 'Pasiyent adı boşdur.', 'Hasta adı boş.');
  if (typeof c.age !== 'number' || c.age < 1 || c.age > 110) push('invalid_age', 'error', `Qeyri-real yaş: ${c.age}`, `Geçersiz yaş: ${c.age}`);
  if (c.sex !== 'male' && c.sex !== 'female') push('invalid_sex', 'error', 'Cins yanlışdır.', 'Cinsiyet geçersiz.');

  const textChecks: [string, { az: string; tr: string } | undefined][] = [
    ['diseaseName', c.diseaseName],
    ['title', c.title],
    ['chiefComplaint', c.chiefComplaint],
    ['initialSummary', c.initialSummary],
    ['ecgDescription', c.ecgDescription],
    ['primaryDiagnosis', c.answerKey?.primaryDiagnosis],
    ['explanation', c.answerKey?.explanation],
  ];
  for (const [field, val] of textChecks) {
    if (!val?.az?.trim() || !val?.tr?.trim()) {
      push(`bilingual_${field}`, 'error', `${field} sahəsi AZ və TR dillərində doldurulmalıdır.`, `${field} alanı AZ ve TR dillerinde doldurulmalıdır.`);
    }
  }

  // Vitals sanity (allow SpO2 0 in cardiac arrest when HR is 0)
  const v = c.vitals;
  const validSpo2 = !!v && ((v.hr === 0 && v.spo2 >= 0 && v.spo2 <= 100) || (v.spo2 >= 40 && v.spo2 <= 100));
  if (!v || v.bpSys < 0 || v.bpSys > 300 || v.bpDia < 0 || v.bpDia > 200 || v.hr < 0 || v.hr > 300 || !validSpo2) {
    push('invalid_vitals', 'error', 'Həyati göstəricilər fizioloji sərhəddən kənardadır.', 'Vital bulgular fizyolojik sınırların dışında.');
  }

  // ECG HR range consistency
  if (c.ecgAnswerKey && v) {
    const exp = expectedHrRange(v.hr);
    if (c.ecgAnswerKey.hrRange !== exp) {
      push(
        'ecg_hr_mismatch',
        'error',
        `EKQ ürək vurğusu diapazonu uyğunsuzdur: HR=${v.hr} üçün "${exp}" olmalıdır, "${c.ecgAnswerKey.hrRange}" yazılıb.`,
        `EKG kalp hızı aralığı uyumsuz: HR=${v.hr} için "${exp}" olmalı, "${c.ecgAnswerKey.hrRange}" yazılmış.`,
      );
    }
  }

  // Essential anamnesis keys
  if (!c.essentialAnamnesis?.length) {
    push('empty_anamnesis', 'error', 'Vacib anamnez sualları siyahısı boşdur.', 'Temel anamnez listesi boş.');
  } else {
    for (const k of c.essentialAnamnesis) {
      if (!VALID_ANAMNESIS_KEYS.has(k)) {
        push('invalid_anamnesis_key', 'error', `Naməlum anamnez açarı: ${k}`, `Geçersiz anamnez anahtarı: ${k}`);
      }
    }
  }

  // Labs consistency
  if (!c.essentialLabs?.length) {
    push('empty_labs', 'error', 'Vacib laboratoriya testləri boşdur.', 'Temel laboratuvar testleri boş.');
  } else {
    for (const labId of c.essentialLabs) {
      if (!VALID_LAB_IDS.has(labId)) {
        push('invalid_lab_id', 'error', `Kataloqda olmayan laboratoriya ID-si: ${labId}`, `Katalogda olmayan laboratuvar ID: ${labId}`);
      }
    }
  }
  if (c.labResults) {
    for (const labId of Object.keys(c.labResults)) {
      if (!VALID_LAB_IDS.has(labId)) {
        push('invalid_lab_result_id', 'warning', `Kataloqdan kənar nəticə ID-si: ${labId}`, `Katalog dışı sonuç ID: ${labId}`);
      }
    }
  }

  // Instrumental results consistency
  if (!c.essentialInstrumental?.length) {
    push('empty_instrumental', 'error', 'Vacib instrumental müayinələr boşdur.', 'Temel enstrümantal tetkikler boş.');
  } else {
    for (const instId of c.essentialInstrumental) {
      if (!VALID_INST_IDS.has(instId)) {
        push('invalid_inst_id', 'error', `Naməlum instrumental müayinə: ${instId}`, `Geçersiz enstrümantal tetkik: ${instId}`);
      }
      if (!c.instrumentalResults?.[instId]) {
        push('missing_inst_result', 'error', `Vacib müayinənin nəticəsi yoxdur: ${instId}`, `Temel tetkik sonucu eksik: ${instId}`);
      }
    }
  }
  if (c.instrumentalResults) {
    for (const [k, res] of Object.entries(c.instrumentalResults)) {
      if (res.imagingKey && !VALID_IMAGING_KEYS.has(res.imagingKey)) {
        push('invalid_imaging_key', 'error', `${k} üçün yanlış imagingKey: ${res.imagingKey}`, `${k} için geçersiz imagingKey: ${res.imagingKey}`);
      }
    }
  }

  // Answer key & treatment plan
  if (!c.answerKey?.icd10?.trim()) push('missing_icd10', 'warning', 'ICD-10 kodu qeyd edilməyib.', 'ICD-10 kodu belirtilmemiş.');
  if (!c.answerKey?.differentials?.az?.length || !c.answerKey?.differentials?.tr?.length) {
    push('missing_differentials', 'error', 'Diferensial diaqnozlar boşdur.', 'Ayırıcı tanılar boş.');
  }
  if (!c.referencePlan?.medications?.az?.length || !c.referencePlan?.immediateActions?.az?.length) {
    push('incomplete_plan', 'error', 'Müalicə planı tam deyil.', 'Tedavi planı eksik.');
  }
  if (!c.medicalReferences?.length) {
    push('missing_references', 'warning', 'Tibbi mənbə (guideline) göstərilməyib.', 'Tıbbi kaynak (kılavuz) belirtilmemiş.');
  }

  const hasError = issues.some((i) => i.severity === 'error');
  return { caseId: c.id || '(no-id)', valid: !hasError, issues };
}

export function findDuplicateCases(cases: CardiologyCase[]): DuplicateGroup[] {
  const groups: DuplicateGroup[] = [];
  const byId = new Map<string, string[]>();
  const byPid = new Map<string, string[]>();
  const bySig = new Map<string, string[]>();

  for (const c of cases) {
    byId.set(c.id, [...(byId.get(c.id) || []), c.id]);
    byPid.set(c.patientId, [...(byPid.get(c.patientId) || []), c.id]);
    const sig = `${c.categoryId}|${c.age}|${c.sex}|${c.ecgPattern}|${(c.answerKey?.primaryDiagnosis?.az || '').toLowerCase().trim()}`;
    bySig.set(sig, [...(bySig.get(sig) || []), c.id]);
  }

  for (const [key, ids] of byId) {
    if (ids.length > 1) groups.push({ reason: 'id', key, caseIds: ids });
  }
  for (const [key, ids] of byPid) {
    if (ids.length > 1) groups.push({ reason: 'patientId', key, caseIds: ids });
  }
  for (const [key, ids] of bySig) {
    if (ids.length > 1) groups.push({ reason: 'clinical_signature', key, caseIds: ids });
  }
  return groups;
}

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues safely
  }
}

export function loadCardioOverrides(): CardioDbOverrides {
  return readStorage<CardioDbOverrides>(STORAGE_KEYS.overrides, {
    added: [],
    edited: {},
    deletedIds: [],
  });
}

export function saveCardioOverrides(overrides: CardioDbOverrides): void {
  writeStorage(STORAGE_KEYS.overrides, overrides);
}

export function mergeCardioDatabase(seedCases: CardiologyCase[], overrides: CardioDbOverrides): CardiologyCase[] {
  const deletedSet = new Set(overrides.deletedIds || []);
  const result: CardiologyCase[] = [];

  for (const sc of seedCases) {
    if (deletedSet.has(sc.id)) continue;
    const edited = overrides.edited?.[sc.id];
    result.push(edited ? edited : sc);
  }
  for (const ac of overrides.added || []) {
    if (deletedSet.has(ac.id)) continue;
    result.push(overrides.edited?.[ac.id] || ac);
  }
  return result;
}

export function loadCardioDatabase(seedCases: CardiologyCase[]): CardiologyCase[] {
  return mergeCardioDatabase(seedCases, loadCardioOverrides());
}

export function loadCardioProgress(): CardioProgressState {
  return readStorage<CardioProgressState>(STORAGE_KEYS.progress, { completed: {}, recentIds: [] });
}

export function saveCardioProgress(progress: CardioProgressState): void {
  writeStorage(STORAGE_KEYS.progress, progress);
}

export function recordCardioCompletion(
  progress: CardioProgressState,
  caseId: string,
  score: number,
  nowIso: string = new Date().toISOString(),
): CardioProgressState {
  const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
  const prev = progress.completed[caseId];
  const updatedRecord: CaseCompletionRecord = {
    caseId,
    attempts: (prev?.attempts || 0) + 1,
    bestScore: prev ? Math.max(prev.bestScore, clampedScore) : clampedScore,
    lastScore: clampedScore,
    lastCompletedAt: nowIso,
  };
  const recentIds = [caseId, ...progress.recentIds.filter((id) => id !== caseId)].slice(0, 50);
  const next: CardioProgressState = {
    completed: { ...progress.completed, [caseId]: updatedRecord },
    recentIds,
  };
  saveCardioProgress(next);
  return next;
}

export function resetCardioProgress(): CardioProgressState {
  const empty: CardioProgressState = { completed: {}, recentIds: [] };
  saveCardioProgress(empty);
  return empty;
}

export function loadLabRefRanges(): CardioLabItem[] {
  const stored = readStorage<Record<string, { referenceRange: string; unit: string }> | null>(STORAGE_KEYS.labRefs, null);
  if (!stored) return CARDIO_LAB_CATALOG;
  return CARDIO_LAB_CATALOG.map((item) => {
    const ov = stored[item.id];
    if (!ov) return item;
    return {
      ...item,
      referenceRange: ov.referenceRange?.trim() || item.referenceRange,
      unit: ov.unit?.trim() || item.unit,
    };
  });
}

export function saveLabRefRanges(items: CardioLabItem[]): void {
  const map: Record<string, { referenceRange: string; unit: string }> = {};
  for (const item of items) {
    map[item.id] = { referenceRange: item.referenceRange, unit: item.unit };
  }
  writeStorage(STORAGE_KEYS.labRefs, map);
}

export function resetLabRefRanges(): CardioLabItem[] {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.removeItem(STORAGE_KEYS.labRefs);
  }
  return CARDIO_LAB_CATALOG;
}

export interface CardioSelectionPrefs {
  mode: 'practice' | 'exam';
  difficulty: 'all' | 'random' | Difficulty;
  selectedCategory: string;
  emergencyOnly: boolean;
  unsolvedOnly: boolean;
  blindCards: boolean;
  rangePreset: string;
  customStart: string;
  customEnd: string;
  subsetIds: string[] | null;
  subsetRequested: number | null;
  sessionSeenIds: string[];
}

export const DEFAULT_SELECTION_PREFS: CardioSelectionPrefs = {
  mode: 'practice',
  difficulty: 'all',
  selectedCategory: 'all',
  emergencyOnly: false,
  unsolvedOnly: false,
  blindCards: true,
  rangePreset: 'all',
  customStart: '1',
  customEnd: '20',
  subsetIds: null,
  subsetRequested: null,
  sessionSeenIds: [],
};

export function loadCardioSelectionPrefs(): CardioSelectionPrefs {
  const stored = readStorage<Partial<CardioSelectionPrefs> | null>(STORAGE_KEYS.filters, null);
  if (!stored || typeof stored !== 'object') return { ...DEFAULT_SELECTION_PREFS };
  return {
    ...DEFAULT_SELECTION_PREFS,
    ...stored,
    sessionSeenIds: Array.isArray(stored.sessionSeenIds) ? stored.sessionSeenIds : [],
    subsetIds: Array.isArray(stored.subsetIds) ? stored.subsetIds : null,
  };
}

export function saveCardioSelectionPrefs(prefs: CardioSelectionPrefs): void {
  writeStorage(STORAGE_KEYS.filters, prefs);
}

export interface RangeSelectionResult {
  cases: CardiologyCase[];
  requestedCount: number;
  actualCount: number;
  effectiveStart: number;
  effectiveEnd: number;
  warning?: 'invalid_order' | 'out_of_bounds' | 'shortage';
}

export function selectCasesByRangeStrict(
  cases: CardiologyCase[],
  start1Based: number,
  end1Based: number,
): RangeSelectionResult {
  const rawStart = Math.floor(Number(start1Based));
  const rawEnd = Math.floor(Number(end1Based));
  if (!cases.length || !Number.isFinite(rawStart) || !Number.isFinite(rawEnd)) {
    return { cases: [], requestedCount: 0, actualCount: 0, effectiveStart: 0, effectiveEnd: 0, warning: 'out_of_bounds' };
  }
  if (rawStart > rawEnd) {
    return { cases: [], requestedCount: 0, actualCount: 0, effectiveStart: rawStart, effectiveEnd: rawEnd, warning: 'invalid_order' };
  }
  const requestedCount = Math.max(0, rawEnd - rawStart + 1);
  if (rawStart > cases.length || rawEnd < 1) {
    return { cases: [], requestedCount, actualCount: 0, effectiveStart: rawStart, effectiveEnd: rawEnd, warning: 'out_of_bounds' };
  }
  const effectiveStart = Math.max(1, rawStart);
  const effectiveEnd = Math.min(cases.length, rawEnd);
  const sliced = cases.slice(effectiveStart - 1, effectiveEnd);
  const warning = sliced.length < requestedCount ? 'shortage' : undefined;
  return {
    cases: sliced,
    requestedCount,
    actualCount: sliced.length,
    effectiveStart,
    effectiveEnd,
    warning,
  };
}

export function selectCasesByRange(cases: CardiologyCase[], start1Based: number, end1Based: number): CardiologyCase[] {
  return selectCasesByRangeStrict(cases, start1Based, end1Based).cases;
}

export function selectRandomSubset(cases: CardiologyCase[], count: number, completedIds: Set<string> = new Set()): CardiologyCase[] {
  const uncompleted = cases.filter((c) => !completedIds.has(c.id));
  const completed = cases.filter((c) => completedIds.has(c.id));
  const shuffle = <T,>(arr: T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };
  return [...shuffle(uncompleted), ...shuffle(completed)].slice(0, Math.max(0, Math.min(count, cases.length)));
}

export function filterCases(cases: CardiologyCase[], filters: RandomCaseFilters): CardiologyCase[] {
  let pool = cases;
  if (filters.poolIds && filters.poolIds.length > 0) {
    const set = new Set(filters.poolIds);
    pool = pool.filter((c) => set.has(c.id));
  }
  if (filters.bucketId && filters.bucketId !== 'all') {
    const bucket = PHASE4_BUCKETS.find((b) => b.id === filters.bucketId);
    if (bucket) {
      pool = pool.filter((c) => bucket.categoryIds.includes(c.categoryId));
    }
  } else if (filters.categoryId && filters.categoryId !== 'all') {
    pool = pool.filter((c) => c.categoryId === filters.categoryId);
  }
  if (filters.emergencyOnly) {
    pool = pool.filter((c) => c.isEmergency);
  }
  if (filters.difficulty && filters.difficulty !== 'all' && filters.difficulty !== 'random') {
    pool = pool.filter((c) => c.difficulty === filters.difficulty);
  }
  return pool;
}

export function pickRandomCaseBlind(
  cases: CardiologyCase[],
  filters: RandomCaseFilters,
  completedIds: Set<string> = new Set(),
  recentIds: string[] = [],
  rng: () => number = Math.random,
  options?: { sessionSeenIds?: Set<string>; disallowReuse?: boolean },
): { selected: CardiologyCase | null; reusedCompleted: boolean; sessionReset?: boolean; poolSize: number } {
  const pool = filterCases(cases, filters);
  if (pool.length === 0) {
    return { selected: null, reusedCompleted: false, poolSize: 0 };
  }

  const seenSet = options?.sessionSeenIds ?? new Set<string>();
  const freshUncompleted = pool.filter((c) => !completedIds.has(c.id) && !seenSet.has(c.id));
  if (freshUncompleted.length > 0) {
    const idx = Math.floor(rng() * freshUncompleted.length);
    return { selected: freshUncompleted[idx], reusedCompleted: false, poolSize: pool.length };
  }

  const uncompleted = pool.filter((c) => !completedIds.has(c.id));
  if (uncompleted.length > 0) {
    // All uncompleted cases were already shown in this session; reset session cycle only if allowed
    if (options?.disallowReuse) {
      return { selected: null, reusedCompleted: false, poolSize: pool.length };
    }
    const idx = Math.floor(rng() * uncompleted.length);
    return { selected: uncompleted[idx], reusedCompleted: false, sessionReset: true, poolSize: pool.length };
  }

  if (options?.disallowReuse) {
    return { selected: null, reusedCompleted: false, poolSize: pool.length };
  }

  // All cases in pool completed -> avoid the most recently seen/completed ones if possible
  const freshCompleted = pool.filter((c) => !seenSet.has(c.id));
  if (freshCompleted.length > 0) {
    const idx = Math.floor(rng() * freshCompleted.length);
    return { selected: freshCompleted[idx], reusedCompleted: true, poolSize: pool.length };
  }
  const recentSet = new Set(recentIds.slice(0, Math.min(5, Math.max(0, pool.length - 1))));
  const lessRecent = pool.filter((c) => !recentSet.has(c.id));
  const finalPool = lessRecent.length > 0 ? lessRecent : pool;
  const idx = Math.floor(rng() * finalPool.length);
  return { selected: finalPool[idx], reusedCompleted: true, sessionReset: true, poolSize: pool.length };
}

export function getBlindCaseTitle(c: CardiologyCase, lang: 'az' | 'tr'): string {
  const sexLabel = c.sex === 'male'
    ? (lang === 'az' ? 'Kişi' : 'Erkek')
    : (lang === 'az' ? 'Qadın' : 'Kadın');
  return lang === 'az'
    ? `Klinik hal · ${c.age} yaş, ${sexLabel}`
    : `Klinik vaka · ${c.age} yaş, ${sexLabel}`;
}

export function getBlindAdmissionSummary(c: CardiologyCase, lang: 'az' | 'tr'): string {
  const sexLabel = c.sex === 'male'
    ? (lang === 'az' ? 'kişi' : 'erkek')
    : (lang === 'az' ? 'qadın' : 'kadın');
  const complaint = c.chiefComplaint[lang];
  return lang === 'az'
    ? `${c.age} yaşlı ${sexLabel} pasiyent. Əsas şikayət: "${complaint}"`
    : `${c.age} yaşında ${sexLabel} hasta. Başvuru şikayeti: "${complaint}"`;
}

export interface DatabaseStats {
  total: number;
  completedCount: number;
  invalidCount: number;
  duplicateGroupCount: number;
  emergencyCount: number;
  verifiedCount: number;
  aiGeneratedCount: number;
  byBucket: { id: Phase4BucketId; name: { az: string; tr: string }; count: number; target: number }[];
  byDifficulty: Record<Difficulty, number>;
}

export function getCaseDatabaseStats(cases: CardiologyCase[], completedIds: Set<string> = new Set()): DatabaseStats {
  const byDifficulty: Record<Difficulty, number> = { beginner: 0, intermediate: 0, advanced: 0, expert: 0 };
  const bucketCounts = new Map<Phase4BucketId, number>();
  for (const b of PHASE4_BUCKETS) bucketCounts.set(b.id, 0);

  let completedCount = 0;
  let invalidCount = 0;
  let emergencyCount = 0;
  let verifiedCount = 0;
  let aiGeneratedCount = 0;

  for (const c of cases) {
    byDifficulty[c.difficulty] = (byDifficulty[c.difficulty] || 0) + 1;
    const bId = mapCategoryToBucket(c.categoryId);
    bucketCounts.set(bId, (bucketCounts.get(bId) || 0) + 1);
    if (completedIds.has(c.id)) completedCount++;
    if (!validateCardiologyCase(c).valid) invalidCount++;
    if (c.isEmergency) emergencyCount++;
    if (c.source === 'ai_generated') aiGeneratedCount++;
    else verifiedCount++;
  }

  return {
    total: cases.length,
    completedCount,
    invalidCount,
    duplicateGroupCount: findDuplicateCases(cases).length,
    emergencyCount,
    verifiedCount,
    aiGeneratedCount,
    byBucket: PHASE4_BUCKETS.map((b) => ({
      id: b.id,
      name: b.name,
      count: bucketCounts.get(b.id) || 0,
      target: b.target,
    })),
    byDifficulty,
  };
}

export function exportCardioDbJson(cases: CardiologyCase[]): string {
  return JSON.stringify(
    {
      schemaVersion: 'medsim-cardio-v4',
      exportedAt: new Date().toISOString(),
      totalCases: cases.length,
      cases,
    },
    null,
    2,
  );
}

export function importCardioDbJson(
  rawJson: string,
  existingIds: Set<string>,
): { imported: CardiologyCase[]; rejected: { index: number; id?: string; reasons: string[] }[]; parseError?: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch (e) {
    return { imported: [], rejected: [], parseError: (e as Error).message };
  }

  const list = Array.isArray(parsed)
    ? parsed
    : (parsed && typeof parsed === 'object' && Array.isArray((parsed as { cases?: unknown[] }).cases))
      ? (parsed as { cases: unknown[] }).cases
      : null;

  if (!list) {
    return { imported: [], rejected: [], parseError: 'JSON must be an array or an object with a "cases" array.' };
  }

  const imported: CardiologyCase[] = [];
  const rejected: { index: number; id?: string; reasons: string[] }[] = [];
  const seen = new Set(existingIds);

  list.forEach((item, index) => {
    if (!item || typeof item !== 'object') {
      rejected.push({ index, reasons: ['Invalid case object'] });
      return;
    }
    const candidate = item as CardiologyCase;
    const validation = validateCardiologyCase(candidate);
    if (seen.has(candidate.id)) {
      rejected.push({ index, id: candidate.id, reasons: ['Duplicate ID'] });
      return;
    }
    if (!validation.valid) {
      rejected.push({
        index,
        id: candidate.id,
        reasons: validation.issues.filter((i) => i.severity === 'error').map((i) => i.code),
      });
      return;
    }
    seen.add(candidate.id);
    imported.push({ ...candidate, source: candidate.source || 'ai_generated' });
  });

  return { imported, rejected };
}
