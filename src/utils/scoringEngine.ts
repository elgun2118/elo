import type { ChatMessage, DifferentialItem, Language, ScoreBreakdown } from '../types/medsim';
import {
  CARDIO_INSTRUMENTAL_CATALOG,
  CARDIO_LAB_CATALOG,
  type CardioExamSystem,
  type CardiologyCase,
} from '../data/cardiologyCategories';
import { scoreEcgQuiz, type EcgQuizAnswers } from '../components/CardiologyEcgQuiz';

export const CATEGORY_LIMITS = {
  anamnesis: 20,
  physicalExam: 15,
  diagnostics: 15,
  differential: 15,
  finalDiagnosis: 20,
  treatment: 15,
} as const;

export const MAX_TOTAL_SCORE = 100;

export interface CategoryScoreInput {
  anamnesis: number;
  physicalExam: number;
  diagnostics: number;
  differential: number;
  finalDiagnosis: number;
  treatment: number;
}

export function clampCategoryScore(value: number, limit: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(limit, Math.round(value)));
}

export function clampAllCategoryScores(raw: CategoryScoreInput): CategoryScoreInput {
  return {
    anamnesis: clampCategoryScore(raw.anamnesis, CATEGORY_LIMITS.anamnesis),
    physicalExam: clampCategoryScore(raw.physicalExam, CATEGORY_LIMITS.physicalExam),
    diagnostics: clampCategoryScore(raw.diagnostics, CATEGORY_LIMITS.diagnostics),
    differential: clampCategoryScore(raw.differential, CATEGORY_LIMITS.differential),
    finalDiagnosis: clampCategoryScore(raw.finalDiagnosis, CATEGORY_LIMITS.finalDiagnosis),
    treatment: clampCategoryScore(raw.treatment, CATEGORY_LIMITS.treatment),
  };
}

/**
 * Single source of truth for total score calculation across MEDSIM.
 * Total ALWAYS equals the exact sum of the 6 clamped category scores.
 */
export function computeTotalScore(raw: CategoryScoreInput): number {
  const c = clampAllCategoryScores(raw);
  return Math.min(
    MAX_TOTAL_SCORE,
    c.anamnesis + c.physicalExam + c.diagnostics + c.differential + c.finalDiagnosis + c.treatment
  );
}

export function buildNormalizedBreakdown(
  rawCategories: CategoryScoreInput,
  rest: Omit<ScoreBreakdown, keyof CategoryScoreInput | 'total'>
): ScoreBreakdown {
  const categories = clampAllCategoryScores(rawCategories);
  const total = computeTotalScore(categories);
  return {
    ...categories,
    total,
    ...rest,
  };
}

export type EvaluationItemStatus = 'correct' | 'incorrect' | 'missing' | 'dangerous';

export interface CategoryDetailReport {
  key: keyof CategoryScoreInput;
  title: string;
  score: number;
  maxScore: number;
  doneCorrectly: string[];
  missed: string[];
  incorrect: string[];
  whyIncorrect: string;
  shouldHaveDone: string;
  correctApproach: string;
}

export interface TreatmentDecisionEvaluation {
  label: string;
  status: EvaluationItemStatus;
  explanation: string;
  priority: 'critical' | 'standard';
}

export interface AnamnesisCriterionResult {
  id: string;
  label: string;
  covered: boolean;
}

export interface DetailedEvaluationReport {
  categories: CategoryDetailReport[];
  anamnesisChecklist: AnamnesisCriterionResult[];
  treatmentDecisions: TreatmentDecisionEvaluation[];
  correctDiagnosticReasoning: string;
  recommendedStudyTopics: string[];
  correctTreatmentExplanation: string;
  ecgAccuracy: { correct: number; total: number };
  essentialDiagnosticsCovered: string[];
  optionalDiagnosticsOrdered: string[];
  unnecessaryDiagnosticsOrdered: string[];
  chestPainDifferentialNote?: string;
}

export interface CardioEvalInput {
  chatMessages: ChatMessage[];
  askedDomains: string[];
  structuredNotes: Record<string, string>;
  performedExams: CardioExamSystem[];
  orderedLabs: string[];
  orderedInstrumental: string[];
  ecgQuizAnswers: EcgQuizAnswers;
  ecgQuizSubmitted: boolean;
  differentials: DifferentialItem[];
  primaryDiagnosis: string;
  severity: string;
  supportingFindings: string;
  diagnosticCriteriaInput: string;
  treatment: {
    immediateActions: string;
    medications: string;
    interventions: string;
    monitoring: string;
    furtherTests: string;
    disposition: string;
    consultation: string;
    contraindications: string;
  };
}

function norm(text: string): string {
  return text
    .toLowerCase()
    .replace(/ə/g, 'e')
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ş/g, 's')
    .replace(/ç/g, 'c')
    .replace(/ö/g, 'o')
    .replace(/ü/g, 'u')
    .replace(/[^a-z0-9\s/+.-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasAnyKeyword(normalizedText: string, keywords: string[]): boolean {
  if (!normalizedText) return false;
  return keywords.some((kw) => normalizedText.includes(norm(kw)));
}

interface AnamnesisCriterionDef {
  id: string;
  label: { az: string; tr: string };
  domains: string[];
  keywords: string[];
  noteKeys: string[];
}

export const CARDIO_ANAMNESIS_CRITERIA: AnamnesisCriterionDef[] = [
  {
    id: 'onset',
    label: { az: 'Ağrının/şikayətin başlanması', tr: 'Ağrının/şikayetin başlangıcı' },
    domains: ['hpi'],
    noteKeys: ['hpi'],
    keywords: ['ne vaxt', 'ne zaman', 'basla', 'basladi', 'baslangic', 'qefil', 'ani', 'ilk', 'onset', 'when'],
  },
  {
    id: 'location',
    label: { az: 'Lokalizasiya', tr: 'Lokalizasyon (yeri)' },
    domains: ['pain'],
    noteKeys: ['pain'],
    keywords: ['hara', 'harada', 'nere', 'nerede', 'bolge', 'nahiye', 'retrosternal', 'dos', 'gogus', 'epiqastrik', 'epigastrik', 'sol teref'],
  },
  {
    id: 'radiation',
    label: { az: 'Yayılma (irradiasiya)', tr: 'Yayılım (irradiasyon)' },
    domains: ['pain'],
    noteKeys: ['pain'],
    keywords: ['yayil', 'vurur', 'qol', 'kol', 'cene', 'kurek', 'sirt', 'boyun', 'ciyin', 'omuz', 'irradi'],
  },
  {
    id: 'character',
    label: { az: 'Ağrının xarakteri', tr: 'Ağrının karakteri' },
    domains: ['pain'],
    noteKeys: ['pain'],
    keywords: ['xarakter', 'karakter', 'nece', 'nasil', 'sixici', 'sikistirici', 'baski', 'tezyiq', 'yanma', 'keskin', 'cirici', 'yirtici', 'bicaq', 'kunt'],
  },
  {
    id: 'duration',
    label: { az: 'Davametmə müddəti', tr: 'Süresi' },
    domains: ['hpi', 'pain'],
    noteKeys: ['hpi', 'pain'],
    keywords: ['muddet', 'sure', 'ne qeder', 'ne kadar', 'deqiqe', 'dakika', 'saat', 'gundur', 'davam', 'surdu', 'kecdi', 'gecti'],
  },
  {
    id: 'severity',
    label: { az: 'Şiddət (0–10)', tr: 'Şiddet (0–10)' },
    domains: ['pain'],
    noteKeys: ['pain'],
    keywords: ['siddet', 'agir', 'guclu', 'nece bal', 'kac puan', '10', '/10', 'dozulmez', 'dayanilmaz', 'rating', 'skor'],
  },
  {
    id: 'aggravating',
    label: { az: 'Artıran amillər', tr: 'Artıran faktörler' },
    domains: ['pain', 'hpi'],
    noteKeys: ['pain', 'hpi'],
    keywords: ['artir', 'guclen', 'pisles', 'kötüles', 'ne zaman art', 'herket', 'hareket', 'efor', 'yuk', 'yeriy', 'yuru', 'uzan', 'derin nefes'],
  },
  {
    id: 'relieving',
    label: { az: 'Azaldan amillər', tr: 'Azaltan faktörler' },
    domains: ['pain', 'hpi'],
    noteKeys: ['pain', 'hpi'],
    keywords: ['azal', 'kecer', 'gecer', 'rahat', 'istirahet', 'dinlen', 'nitrat', 'dilalti', 'one eyil', 'egil', 'yungulles'],
  },
  {
    id: 'associated',
    label: { az: 'Yanaşı simptomlar', tr: 'Eşlik eden semptomlar' },
    domains: ['ros'],
    noteKeys: ['ros'],
    keywords: ['yanasi', 'eslik', 'baska', 'basqa', 'tengnefes', 'nefes dar', 'ter', 'urekb', 'bulanti', 'qusma', 'kusma', 'qizdirma', 'ates', 'bayil', 'carpinti', 'odem'],
  },
  {
    id: 'prev_cvd',
    label: { az: 'Əvvəlki ürək-damar xəstəlikləri', tr: 'Önceki kardiyovasküler hastalıklar' },
    domains: ['pmh'],
    noteKeys: ['pmh'],
    keywords: ['evvel', 'once', 'xestelik', 'hastalik', 'ozgecmis', 'infarkt', 'stent', 'urek', 'kalp', 'damar', 'emeliyyat', 'ameliyat', 'qapaq', 'kapak', 'aritmiya'],
  },
  {
    id: 'diabetes',
    label: { az: 'Şəkərli diabet', tr: 'Diabetes mellitus (şeker hastalığı)' },
    domains: ['risk_factors'],
    noteKeys: ['pmh', 'risk_factors'],
    keywords: ['diabet', 'seker', 'glukoza', 'glukoz', 'insulin', 'metformin', 'dm'],
  },
  {
    id: 'hypertension',
    label: { az: 'Arterial hipertenziya', tr: 'Hipertansiyon (yüksek tansiyon)' },
    domains: ['risk_factors'],
    noteKeys: ['pmh', 'risk_factors'],
    keywords: ['hipertenz', 'tezyiq', 'tansiyon', 'yuksek tezyiq', 'yuksek tansiyon', 'htn', 'ht '],
  },
  {
    id: 'smoking',
    label: { az: 'Siqaret çəkmə', tr: 'Sigara kullanımı' },
    domains: ['social'],
    noteKeys: ['social', 'risk_factors'],
    keywords: ['siqaret', 'sigara', 'tutun', 'paket', 'icir', 'ceki', 'alkoqol', 'alkol'],
  },
  {
    id: 'family',
    label: { az: 'Ailə anamnezi', tr: 'Aile öyküsü' },
    domains: ['family'],
    noteKeys: ['family'],
    keywords: ['aile', 'ata', 'baba', 'ana', 'anne', 'qardas', 'kardes', 'emi', 'amca', 'qohum', 'akraba', 'irsi', 'qefil olum', 'ani olum'],
  },
  {
    id: 'medications',
    label: { az: 'Dərman anamnezi', tr: 'İlaç öyküsü' },
    domains: ['medications'],
    noteKeys: ['medications'],
    keywords: ['derman', 'ilac', 'qebul', 'kullani', 'aspirin', 'statin', 'beta', 'nitrat', 'allerji', 'allergi', 'pde'],
  },
];

const EXAM_LABELS: Record<CardioExamSystem, { az: string; tr: string }> = {
  general: { az: 'Ümumi baxış', tr: 'Genel inspeksiyon' },
  pulse: { az: 'Nəbz müayinəsi', tr: 'Nabız muayenesi' },
  blood_pressure: { az: 'Arterial təzyiq (iki qol)', tr: 'Kan basıncı (iki kol)' },
  heart_auscultation: { az: 'Ürək auskultasiyası', tr: 'Kalp oskültasyonu' },
  lung_auscultation: { az: 'Ağciyər auskultasiyası', tr: 'Akciğer oskültasyonu' },
  jvp: { az: 'Boyun venaları (JVP)', tr: 'Juguler venöz basınç (JVP)' },
  peripheral_edema: { az: 'Periferik ödemlər', tr: 'Periferik ödem' },
  cardiac_percussion: { az: 'Ürəyin perkussiyası', tr: 'Kalp perküsyonu' },
};

const DIAGNOSIS_SYNONYMS: { group: string[]; label: string }[] = [
  { group: ['stemi', 'st elevasiyali mi', 'st elevasyonlu mi', 'transmural mi', 'miokard infarkti', 'miyokard infarktusu', 'on divar mi', 'on duvar mi', 'akut on duvar', 'anterior mi', 'lad stemi'], label: 'STEMI' },
  { group: ['inferior stemi', 'asagi divar mi', 'asagi divar stemi', 'rca stemi', 'sag medecik mi', 'sag ventrikul mi'], label: 'Inferior STEMI' },
  { group: ['lateral stemi', 'yan divar stemi', 'lcx stemi', 'sirkumfleks'], label: 'Lateral STEMI' },
  { group: ['nstemi', 'qeyri-st elevasiyali mi', 'st elevasyonsuz mi', 'subendokardial mi', 'non stemi', 'n-stemi'], label: 'NSTEMI' },
  { group: ['qeyri-stabil stenokardiya', 'kararsiz anjina', 'unstabil anjina', 'unstable angina', 'kressendo angina'], label: 'Unstable Angina' },
  { group: ['stabil stenokardiya', 'stabil anjina', 'xroniki koronar', 'kronik koroner', 'ccs'], label: 'Stable Angina' },
  { group: ['prinzmetal', 'vazospastik', 'variant angina', 'variant anjina'], label: 'Prinzmetal' },
  { group: ['agciyer odemi', 'pulmoner odem', 'keskin urek catismazligi', 'akut kalp yetersizligi', 'dekompanse', 'hfref'], label: 'Acute HF / HFrEF' },
  { group: ['hfpef', 'qorunmus ef', 'korunmus ef', 'diastolik urek catismazligi', 'diyastolik kalp yetersizligi'], label: 'HFpEF' },
  { group: ['qulaqciq fibrilyasiyasi', 'atriyal fibrilasyon', 'atrial fibrilasyon', 'afib', ' af ', 'af'], label: 'AFib' },
  { group: ['qulaqciq flutteri', 'atriyal flutter', 'atrial flutter', 'flutter'], label: 'AFlutter' },
  { group: ['medecik taxikardiyasi', 'ventrikuler tasikardi', 'monomorf vt', 'monomorfik vt', 'vt'], label: 'VT' },
  { group: ['medecik fibrilyasiyasi', 'ventrikuler fibrilasyon', 'vfib', 'vf'], label: 'VF' },
  { group: ['tam av blok', '3-cu derece', '3 derece', 'complete av', 'av dissosiasiya', 'av dissosiyasyon'], label: 'Complete AVB' },
  { group: ['mobitz ii', 'mobitz 2', '2-ci derece', '2 derece'], label: 'Mobitz II' },
  { group: ['1-ci derece', '1 derece', 'birinci derece', 'pr uzanmasi'], label: '1st Degree AVB' },
  { group: ['lbbb', 'sol ayaqciq', 'sol dal blogu', 'sol his'], label: 'LBBB' },
  { group: ['hiperkaliemiya', 'hiperkalemi', 'yuksek kalium', 'yuksek potasyum'], label: 'Hyperkalemia' },
  { group: ['hipertenziv tecili', 'hipertansif acil', 'hipertenziv bohran', 'hipertansif kriz'], label: 'HTN Emergency' },
  { group: ['aorta stenozu', 'aort darligi', 'kalsifik aort'], label: 'Aortic Stenosis' },
  { group: ['mitral requrgitasiya', 'mitral yetmezlik', 'papilyar ezele', 'papiller kas'], label: 'Acute MR' },
  { group: ['hipertrofik', 'hkmp', 'hcm', 'hokmp'], label: 'HCM' },
  { group: ['dilatasion', 'dilate', 'dkmp', 'dcm'], label: 'DCM' },
  { group: ['miokardit', 'miyokardit', 'myocarditis'], label: 'Myocarditis' },
  { group: ['perikardit', 'pericarditis', 'fibrinoz perikardit'], label: 'Pericarditis' },
  { group: ['endokardit', 'infeksion endokardit', 'enfektif endokardit'], label: 'Endocarditis' },
  { group: ['asd', 'qulaqciqlararasi', 'atriyal septal defekt', 'atrial septal defekt'], label: 'ASD' },
  { group: ['disseksiya', 'diseksiyon', 'tip a aort', 'aorta disseksiyasi'], label: 'Aortic Dissection' },
  { group: ['pulmoner hipertenziya', 'pulmoner hipertansiyon', 'pah'], label: 'PAH' },
  { group: ['tamponada', 'tamponad', 'bekk triada', 'beck triad'], label: 'Tamponade' },
  { group: ['etraf isemiyasi', 'ekstremite iskemisi', 'periferik arter', 'pad', 'pah', 'ali', 'emboliya'], label: 'PAD / ALI' },
];

export function matchesMedicalDiagnosis(userInput: string, referenceDiag: string): {
  exactDisease: boolean;
  subtypeMatch: boolean;
  overlapRatio: number;
} {
  const u = ` ${norm(userInput)} `;
  const r = ` ${norm(referenceDiag)} `;
  if (!u.trim()) return { exactDisease: false, subtypeMatch: false, overlapRatio: 0 };

  if (u.includes(r.trim()) || r.includes(u.trim())) {
    return { exactDisease: true, subtypeMatch: true, overlapRatio: 1 };
  }

  // Check synonym group equivalence
  for (const syn of DIAGNOSIS_SYNONYMS) {
    const refInGroup = syn.group.some((g) => r.includes(norm(g)));
    const userInGroup = syn.group.some((g) => u.includes(` ${norm(g)} `) || (g.length >= 4 && u.includes(norm(g))));
    if (refInGroup && userInGroup) {
      const refTokens = r.trim().split(' ').filter((w) => w.length >= 4);
      const tokenHits = refTokens.filter((tok) => u.includes(tok)).length;
      const subtypeMatch = tokenHits >= Math.max(1, Math.floor(refTokens.length * 0.5)) || syn.group.length <= 4;
      return { exactDisease: true, subtypeMatch, overlapRatio: subtypeMatch ? 0.9 : 0.75 };
    }
  }

  const refTokens = r.trim().split(' ').filter((w) => w.length >= 3);
  const hits = refTokens.filter((tok) => u.includes(tok)).length;
  const ratio = refTokens.length ? hits / refTokens.length : 0;
  return {
    exactDisease: ratio >= 0.45,
    subtypeMatch: ratio >= 0.75,
    overlapRatio: ratio,
  };
}

const CHEST_PAIN_CATEGORIES = new Set(['ihd', 'ami', 'angina', 'pericarditis', 'myocarditis', 'aortic']);

const CHEST_PAIN_CORE_DIFFERENTIALS: { id: string; label: { az: string; tr: string }; keywords: string[] }[] = [
  { id: 'ami', label: { az: 'Kəskin miokard infarktı', tr: 'Akut miyokard infarktüsü' }, keywords: ['stemi', 'nstemi', 'infarkt', 'miokard', 'miyokard'] },
  { id: 'ua', label: { az: 'Qeyri-stabil stenokardiya', tr: 'Kararsız anjina' }, keywords: ['qeyri-stabil', 'kararsiz', 'unstabil', 'angina', 'anjina', 'stenokardiya'] },
  { id: 'pe', label: { az: 'Ağciyər emboliyası (PE)', tr: 'Pulmoner emboli (PE)' }, keywords: ['emboli', 'pe', 'tromboemboli'] },
  { id: 'ad', label: { az: 'Aorta disseksiyası', tr: 'Aort diseksiyonu' }, keywords: ['disseksiya', 'diseksiyon', 'aort'] },
  { id: 'peri', label: { az: 'Perikardit', tr: 'Perikardit' }, keywords: ['perikardit'] },
  { id: 'myo', label: { az: 'Miokardit', tr: 'Miyokardit' }, keywords: ['miokardit', 'miyokardit'] },
  { id: 'gerd', label: { az: 'Qastroezofageal səbəblər (QERX)', tr: 'Gastroözofageal nedenler (GÖRH)' }, keywords: ['qerx', 'gorh', 'reflu', 'qastrit', 'gastrit', 'ezofag', 'ozofag', 'mede'] },
];

const DANGEROUS_TRIGGERS: { group: string; keyword: string; appliesToCategories: string[]; reason: { az: string; tr: string } }[] = [
  {
    group: 'thrombolysis',
    keyword: 'tromboliz',
    appliesToCategories: ['pericarditis', 'aortic', 'ihd', 'angina'],
    reason: {
      az: 'Trombolitik/fibrinolitik terapiya disseksiya, perikardit və NSTEMI-də həyati təhlükəli qanaxma yaradır.',
      tr: 'Trombolitik tedavi diseksiyon, perikardit ve NSTEMI’de ölümcül kanama riskine yol açar.',
    },
  },
  {
    group: 'thrombolysis',
    keyword: 'trombolitik',
    appliesToCategories: ['pericarditis', 'aortic', 'ihd', 'angina'],
    reason: {
      az: 'Trombolitik terapiya bu diaqnozda qəti əks-göstərişdir.',
      tr: 'Trombolitik tedavi bu tanıda kesin kontrendikedir.',
    },
  },
  {
    group: 'anticoag_aortic',
    keyword: 'heparin',
    appliesToCategories: ['aortic'],
    reason: {
      az: 'Kəskin aorta disseksiyasında antikoaqulyasiya ruptur və ölümü sürətləndirir.',
      tr: 'Akut aort diseksiyonunda antikoagülasyon rüptür ve ölümü hızlandırır.',
    },
  },
  {
    group: 'antiplatelet_aortic',
    keyword: 'aspirin',
    appliesToCategories: ['aortic'],
    reason: {
      az: 'Kəskin aorta disseksiyasında antiplatelet/antikoaqulyant dərmanlar ölümcül ola bilər.',
      tr: 'Akut aort diseksiyonunda aspirin/antikoagülan ölümcül olabilir.',
    },
  },
  {
    group: 'sublingual_nifedipine',
    keyword: 'nifedipin',
    appliesToCategories: ['htn'],
    reason: {
      az: 'Sublinqval nifedipin nəzarətsiz hipotenziya və serebral/renal işemiyaya səbəb olur.',
      tr: 'Dilaltı nifedipin ani kontrolsüz hipotansiyon ve organ iskemisine yol açar.',
    },
  },
  {
    group: 'nsaid',
    keyword: 'nsaii',
    appliesToCategories: ['ami', 'hf'],
    reason: {
      az: 'NSAİİ-lər miokard rupturu, böyrək zədələnməsi və ürək çatışmazlığının kəskinləşmə riskini artırır.',
      tr: 'NSAİİ’ler miyokard rüptürü, böbrek hasarı ve KY alevlenmesi riskini artırır.',
    },
  },
  {
    group: 'nsaid',
    keyword: 'ibuprofen',
    appliesToCategories: ['ami', 'hf'],
    reason: {
      az: 'İbuprofen kəskin Mİ və ürək çatışmazlığında əks-göstərişdir.',
      tr: 'İbuprofen akut Mİ ve kalp yetersizliğinde kontrendikedir.',
    },
  },
  {
    group: 'diuretic_tamponade',
    keyword: 'furosemid',
    appliesToCategories: ['tamponade'],
    reason: {
      az: 'Ürək tamponadasında diuretiklər ön yükü (preload) çökdürərək ani kollaps yaradır.',
      tr: 'Kardiyak tamponadda diüretikler ön yükü çökertip ani şoka neden olur.',
    },
  },
  {
    group: 'beta_spasm',
    keyword: 'propranolol',
    appliesToCategories: ['angina'],
    reason: {
      az: 'Prinzmetal vazospastik stenokardiyada qeyri-selektiv beta-blokator spazmı gücləndirə bilər.',
      tr: 'Vazospastik anjinada nonselektif beta bloker spazmı artırabilir.',
    },
  },
  {
    group: 'non_dhp_ccb',
    keyword: 'verapamil',
    appliesToCategories: ['arrhythmia', 'hf'],
    reason: {
      az: 'HFrEF, tam AV blok və VT-də verapamil hemodinamik kollaps riski yaradır.',
      tr: 'HFrEF, tam AV blok ve VT’de verapamil hemodinamik kollapsa yol açar.',
    },
  },
  {
    group: 'non_dhp_ccb',
    keyword: 'diltiazem',
    appliesToCategories: ['arrhythmia', 'hf'],
    reason: {
      az: 'AV blok və ağır sistolik ÜÇ-də diltiazem bradikardiya/kollapsı ağırlaşdırır.',
      tr: 'AV blok ve ağır HFrEF’de diltiazem bradikardi/kollapsı ağırlaştırır.',
    },
  },
];

const OPTIONAL_DIAGNOSTICS_BY_CATEGORY: Record<string, string[]> = {
  ami: ['bnp', 'nt_probnp', 'lipid', 'glucose', 'd_dimer', 'cxr', 'cardiac_ct', 'angiography'],
  ihd: ['bnp', 'nt_probnp', 'lipid', 'glucose', 'cbc', 'potassium', 'stress_test', 'angiography'],
  angina: ['cbc', 'creatinine', 'lipid', 'glucose', 'cxr', 'cardiac_ct', 'holter'],
  hf: ['troponin_i', 'troponin_t', 'ck_mb', 'cbc', 'sodium', 'glucose', 'lipid', 'cardiac_mri'],
  arrhythmia: ['cbc', 'creatinine', 'urea', 'sodium', 'calcium', 'glucose', 'troponin_t', 'cxr', 'holter'],
  htn: ['sodium', 'glucose', 'lipid', 'coag', 'd_dimer', 'cardiac_ct'],
  valvular: ['cbc', 'creatinine', 'potassium', 'cxr', 'angiography', 'cardiac_ct'],
  cardiomyopathy: ['creatinine', 'potassium', 'sodium', 'lipid', 'cxr', 'cardiac_mri', 'angiography', 'holter'],
  myocarditis: ['nt_probnp', 'ck_mb', 'creatinine', 'potassium', 'cxr', 'angiography'],
  pericarditis: ['bnp', 'nt_probnp', 'creatinine', 'd_dimer', 'cardiac_mri'],
  endocarditis: ['troponin_i', 'bnp', 'potassium', 'cxr', 'cardiac_ct'],
  congenital: ['cbc', 'potassium', 'cardiac_mri', 'holter'],
  aortic: ['cbc', 'potassium', 'urea', 'cxr', 'angiography'],
  pulm_htn: ['troponin_i', 'cbc', 'creatinine', 'cxr', 'cardiac_mri'],
  tamponade: ['bnp', 'potassium', 'crp', 'd_dimer'],
  pad: ['troponin_i', 'lipid', 'glucose', 'urea'],
};

function isDangerAllowedForCase(caseObj: CardiologyCase, keyword: string): boolean {
  const txt = norm(
    [
      ...caseObj.referencePlan.medications.az,
      ...caseObj.referencePlan.medications.tr,
      ...caseObj.referencePlan.immediateActions.az,
      ...caseObj.referencePlan.immediateActions.tr,
    ].join(' ')
  );
  if (txt.includes(keyword)) return true;
  if (caseObj.categoryId === 'ami' && keyword === 'nsaii') return false;
  if (caseObj.categoryId === 'arrhythmia' && (keyword === 'diltiazem' || keyword === 'verapamil')) {
    return txt.includes('diltiazem') || txt.includes('verapamil');
  }
  if (caseObj.categoryId === 'angina' && keyword === 'propranolol') {
    return !caseObj.id.includes('prinzmetal');
  }
  return false;
}

export function evaluateCardioSimulation(
  c: CardiologyCase,
  input: CardioEvalInput,
  language: Language
): { breakdown: ScoreBreakdown; details: DetailedEvaluationReport } {
  const isTr = language === 'tr';

  // 1. ANAMNESIS (max 20) — evaluate 15 individual cardiology criteria
  const doctorChatText = norm(
    input.chatMessages
      .filter((m) => m.role === 'doctor')
      .map((m) => m.text)
      .join(' ')
  );
  const allNotesText = norm(Object.values(input.structuredNotes).join(' '));

  const anamnesisChecklist: AnamnesisCriterionResult[] = CARDIO_ANAMNESIS_CRITERIA.map((cr) => {
    const noteText = norm(cr.noteKeys.map((k) => input.structuredNotes[k] || '').join(' '));
    const viaChatKeyword = hasAnyKeyword(doctorChatText, cr.keywords);
    const viaNoteText = noteText.length > 2;
    const viaDomainAndBroad =
      (cr.id === 'onset' || cr.id === 'radiation' || cr.id === 'location' || cr.id === 'character' || cr.id === 'duration' || cr.id === 'severity' || cr.id === 'aggravating' || cr.id === 'relieving')
        ? input.askedDomains.some((d) => cr.domains.includes(d)) && hasAnyKeyword(allNotesText + ' ' + doctorChatText, cr.keywords)
        : input.askedDomains.some((d) => cr.domains.includes(d));
    const covered = viaChatKeyword || viaNoteText || viaDomainAndBroad;
    return { id: cr.id, label: cr.label[language], covered };
  });

  // For unconscious/cardiac arrest cases (VFib), don't unfairly penalize unobtainable verbal history
  const isArrest = c.vitals.hr === 0 && c.vitals.bpSys === 0;
  const coveredCount = anamnesisChecklist.filter((x) => x.covered).length;
  const requiredAnamnesisCount = isArrest ? 3 : 12;
  const anamnesisScore = clampCategoryScore(
    isArrest
      ? (Math.min(coveredCount, 3) / 3) * 20
      : (Math.min(coveredCount, requiredAnamnesisCount) / requiredAnamnesisCount) * 16 +
        (Math.max(0, coveredCount - requiredAnamnesisCount) / Math.max(1, 15 - requiredAnamnesisCount)) * 4,
    CATEGORY_LIMITS.anamnesis
  );

  const missedAnamnesis = anamnesisChecklist.filter((x) => !x.covered).map((x) => x.label);
  const doneAnamnesis = anamnesisChecklist.filter((x) => x.covered).map((x) => x.label);

  // 2. PHYSICAL EXAMINATION (max 15) — strictly indicated systems only
  const essentialExams = c.essentialExams;
  const examHits = essentialExams.filter((e) => input.performedExams.includes(e));
  const examMissed = essentialExams.filter((e) => !input.performedExams.includes(e));
  const physicalExamScore = clampCategoryScore(
    essentialExams.length ? (examHits.length / essentialExams.length) * CATEGORY_LIMITS.physicalExam : CATEGORY_LIMITS.physicalExam,
    CATEGORY_LIMITS.physicalExam
  );

  // 3. DIAGNOSTIC TESTS (max 15) — priority essential vs optional vs unnecessary (never reward unnecessary)
  const essentialLabSet = new Set(c.essentialLabs);
  const essentialInstSet = new Set(c.essentialInstrumental);
  const optionalSet = new Set(OPTIONAL_DIAGNOSTICS_BY_CATEGORY[c.categoryId] ?? []);

  const essentialLabHits = c.essentialLabs.filter((id) => input.orderedLabs.includes(id));
  const essentialInstHits = c.essentialInstrumental.filter((id) => input.orderedInstrumental.includes(id));
  const totalEssential = c.essentialLabs.length + c.essentialInstrumental.length;

  const essentialDiagnosticsCovered = [
    ...essentialLabHits.map((id) => CARDIO_LAB_CATALOG.find((x) => x.id === id)?.name[language] ?? id),
    ...essentialInstHits.map((id) => CARDIO_INSTRUMENTAL_CATALOG.find((x) => x.id === id)?.name[language] ?? id),
  ];

  const missedLabs = c.essentialLabs
    .filter((id) => !input.orderedLabs.includes(id))
    .map((id) => CARDIO_LAB_CATALOG.find((x) => x.id === id)?.name[language] ?? id);
  const missedInst = c.essentialInstrumental
    .filter((id) => !input.orderedInstrumental.includes(id))
    .map((id) => CARDIO_INSTRUMENTAL_CATALOG.find((x) => x.id === id)?.name[language] ?? id);

  const optionalDiagnosticsOrdered: string[] = [];
  const unnecessaryDiagnosticsOrdered: string[] = [];

  for (const id of input.orderedLabs) {
    if (essentialLabSet.has(id)) continue;
    const label = CARDIO_LAB_CATALOG.find((x) => x.id === id)?.name[language] ?? id;
    if (c.labResults[id] || optionalSet.has(id)) optionalDiagnosticsOrdered.push(label);
    else unnecessaryDiagnosticsOrdered.push(label);
  }
  for (const id of input.orderedInstrumental) {
    if (essentialInstSet.has(id)) continue;
    const label = CARDIO_INSTRUMENTAL_CATALOG.find((x) => x.id === id)?.name[language] ?? id;
    if (c.instrumentalResults[id] || optionalSet.has(id)) optionalDiagnosticsOrdered.push(label);
    else unnecessaryDiagnosticsOrdered.push(label);
  }

  const ecgRes = input.ecgQuizSubmitted
    ? scoreEcgQuiz(input.ecgQuizAnswers, c.ecgAnswerKey)
    : { correct: 0, total: 7 };
  const essentialRatio = totalEssential ? (essentialLabHits.length + essentialInstHits.length) / totalEssential : 1;
  const ecgRatio = ecgRes.total ? ecgRes.correct / ecgRes.total : 0;
  // Priority test selection = 12 pts + ECG interpretation accuracy = 3 pts; small deduction for unnecessary tests
  const unnecessaryPenalty = Math.min(3, unnecessaryDiagnosticsOrdered.length * 0.75);
  const diagnosticsScore = clampCategoryScore(
    Math.max(0, essentialRatio * 12 + ecgRatio * 3 - unnecessaryPenalty),
    CATEGORY_LIMITS.diagnostics
  );

  // 4. DIFFERENTIAL DIAGNOSIS (max 15) — match against BOTH az & tr so switching language preserves score
  const refDiffsDisplay = c.answerKey.differentials[language];
  const refDiffsAz = c.answerKey.differentials.az;
  const refDiffsTr = c.answerKey.differentials.tr;
  const matchedDiffs: string[] = [];
  const missedDiffs: string[] = [];
  const userDiffText = input.differentials.map((d) => norm(d.diagnosis));

  for (let i = 0; i < refDiffsDisplay.length; i++) {
    const label = refDiffsDisplay[i];
    const altAz = refDiffsAz[i] ?? label;
    const altTr = refDiffsTr[i] ?? label;
    const found = userDiffText.some(
      (ut) => matchesMedicalDiagnosis(ut, altAz).exactDisease || matchesMedicalDiagnosis(ut, altTr).exactDisease
    );
    if (found) matchedDiffs.push(label);
    else missedDiffs.push(label);
  }

  const isChestPainCase = CHEST_PAIN_CATEGORIES.has(c.categoryId);
  let chestPainCoverage = 0;
  const chestPainMissed: string[] = [];
  if (isChestPainCase) {
    for (const core of CHEST_PAIN_CORE_DIFFERENTIALS) {
      if (userDiffText.some((ut) => hasAnyKeyword(ut, core.keywords))) chestPainCoverage += 1;
      else chestPainMissed.push(core.label[language]);
    }
  }

  const targetDiffCount = Math.max(2, Math.min(4, refDiffsDisplay.length));
  const refDiffRatio = Math.min(1, matchedDiffs.length / targetDiffCount);
  const chestPainRatio = isChestPainCase ? Math.min(1, chestPainCoverage / 4) : refDiffRatio;
  const differentialScore = clampCategoryScore(
    (refDiffRatio * 0.75 + chestPainRatio * 0.25) * CATEGORY_LIMITS.differential,
    CATEGORY_LIMITS.differential
  );

  // 5. FINAL DIAGNOSIS (max 20) — disease, subtype, ECG, labs, severity, complications (AZ & TR equivalent)
  const matchAz = matchesMedicalDiagnosis(input.primaryDiagnosis, c.answerKey.primaryDiagnosis.az);
  const matchTr = matchesMedicalDiagnosis(input.primaryDiagnosis, c.answerKey.primaryDiagnosis.tr);
  const diagMatch =
    matchAz.overlapRatio >= matchTr.overlapRatio ? matchAz : matchTr;
  const evidenceText = norm(input.supportingFindings + ' ' + input.diagnosticCriteriaInput);
  const sevText = norm(input.severity);
  const mentionsEcg = hasAnyKeyword(evidenceText, ['ekq', 'ekg', 'ecg', 'st ', 'st↑', 'st↓', 'qrs', 'pr ', 'lbbb', 't dalga', 'af', 'flutter', 'vt', 'vf', 'av blok', 's1q3t3', 'alternans']);
  const mentionsLab = hasAnyKeyword(evidenceText, ['troponin', 'tni', 'tnt', 'ck-mb', 'bnp', 'nt-probnp', 'd-dimer', 'kalium', 'potasyum', 'k+', 'kreatinin', 'crp', 'esr', 'esh', 'leykositoz', 'lokositoz', 'qlukoza', 'glukoz', 'ldl']);
  const mentionsSeverity = sevText.length >= 3;
  const mentionsCriteria = input.diagnosticCriteriaInput.trim().length >= 5;

  const diagCorrectList: string[] = [];
  const diagMissedList: string[] = [];
  const diagIncorrectList: string[] = [];

  let finalDiagRaw = 0;
  if (diagMatch.exactDisease) {
    finalDiagRaw += 10;
    diagCorrectList.push(isTr ? `Doğru hastalık tanımlandı: ${input.primaryDiagnosis}` : `Doğru xəstəlik müəyyən edildi: ${input.primaryDiagnosis}`);
  } else if (input.primaryDiagnosis.trim()) {
    finalDiagRaw += Math.round(diagMatch.overlapRatio * 4);
    diagIncorrectList.push(
      isTr
        ? `Girilen tanı ("${input.primaryDiagnosis}") beklenen tanıyla ("${c.answerKey.primaryDiagnosis[language]}") tam uyuşmuyor.`
        : `Daxil edilən diaqnoz ("${input.primaryDiagnosis}") istinad diaqnozu ("${c.answerKey.primaryDiagnosis[language]}") ilə uyğun deyil.`
    );
  } else {
    diagMissedList.push(isTr ? 'Ana tanı girilmedi.' : 'Əsas diaqnoz daxil edilməyib.');
  }

  if (diagMatch.subtypeMatch && diagMatch.exactDisease) {
    finalDiagRaw += 3;
    diagCorrectList.push(isTr ? 'Klinik alt tip doğru belirtildi.' : 'Klinik alt tip düzgün göstərildi.');
  } else if (diagMatch.exactDisease) {
    diagMissedList.push(
      isTr
        ? `Klinik alt tip eksik (beklenen: ${c.answerKey.primaryDiagnosis[language]}).`
        : `Klinik alt tip natamamdır (gözlənilən: ${c.answerKey.primaryDiagnosis[language]}).`
    );
  }

  if (mentionsEcg) {
    finalDiagRaw += 2;
    diagCorrectList.push(isTr ? 'EKG bulguları tanısal gerekçede kullanıldı.' : 'EKQ tapıntıları diaqnostik əsaslandırmada qeyd edildi.');
  } else {
    diagMissedList.push(isTr ? 'İlgili EKG bulguları gerekçeye eklenmedi.' : 'Müvafiq EKQ tapıntıları əsaslandırmaya əlavə edilməyib.');
  }

  if (mentionsLab) {
    finalDiagRaw += 2;
    diagCorrectList.push(isTr ? 'Laboratuvar bulguları gerekçelendirildi.' : 'Laborator tapıntılar əsaslandırıldı.');
  } else {
    diagMissedList.push(isTr ? 'Laboratuvar kanıtları (ör. troponin/BNP/K⁺) yazılmadı.' : 'Laborator sübutlar (məs. troponin/BNP/K⁺) qeyd edilməyib.');
  }

  if (mentionsSeverity) {
    finalDiagRaw += 1.5;
    diagCorrectList.push(isTr ? 'Hastalık şiddeti değerlendirildi.' : 'Xəstəliyin ağırlıq dərəcəsi qiymətləndirildi.');
  } else {
    diagMissedList.push(isTr ? `Ağırlık düzeyi eksik (beklenen: ${c.answerKey.severity[language]}).` : `Ağırlıq dərəcəsi boşdur (gözlənilən: ${c.answerKey.severity[language]}).`);
  }

  if (mentionsCriteria) {
    finalDiagRaw += 1.5;
    diagCorrectList.push(isTr ? 'Tanı kriterleri belirtildi.' : 'Diaqnostik meyarlar göstərildi.');
  } else {
    diagMissedList.push(isTr ? 'Tanı kriterleri detaylandırılmadı.' : 'Diaqnostik meyarlar detallı yazılmayıb.');
  }

  const finalDiagnosisScore = clampCategoryScore(finalDiagRaw, CATEGORY_LIMITS.finalDiagnosis);

  // 6. TREATMENT (max 15) — itemized evaluation: correct / incorrect / missing / dangerous
  const treatmentDecisions: TreatmentDecisionEvaluation[] = [];
  const criticalSafetyErrors: string[] = [];
  const activeTreatText = [
    input.treatment.immediateActions,
    input.treatment.medications,
    input.treatment.interventions,
    input.treatment.monitoring,
    input.treatment.furtherTests,
    input.treatment.disposition,
    input.treatment.consultation,
  ].join(' ');
  const combinedTreatNorm = norm(activeTreatText);
  const activeTreatNorm = norm(
    input.treatment.immediateActions + ' ' + input.treatment.medications + ' ' + input.treatment.interventions
  );

  const checkPlanGroup = (
    itemsDisplay: string[],
    itemsAz: string[],
    itemsTr: string[],
    targetText: string,
    priority: 'critical' | 'standard',
    fallbackHint: string
  ) => {
    const tNorm = norm(targetText + ' ' + combinedTreatNorm);
    let hits = 0;
    for (let i = 0; i < itemsDisplay.length; i++) {
      const label = itemsDisplay[i];
      const bothTokens = norm(`${itemsAz[i] ?? label} ${itemsTr[i] ?? label}`)
        .split(' ')
        .filter((w) => w.length >= 4 && !['veya', 'olma', 'icin', 'ucun', 'gore', 'olan'].includes(w));
      const matched = bothTokens.some((tok) => tNorm.includes(tok));
      if (matched) {
        hits += 1;
        treatmentDecisions.push({
          label,
          status: 'correct',
          priority,
          explanation: isTr
            ? 'Güncel ESC/AHA kılavuzlarına uygun yönetim adımı dahil edildi.'
            : 'Müasir ESC/AHA rəhbərliklərinə uyğun idarəetmə addımı daxil edilib.',
        });
      } else {
        treatmentDecisions.push({
          label,
          status: 'missing',
          priority,
          explanation: fallbackHint,
        });
      }
    }
    return itemsDisplay.length ? hits / itemsDisplay.length : 1;
  };

  const immRatio = checkPlanGroup(
    c.referencePlan.immediateActions[language],
    c.referencePlan.immediateActions.az,
    c.referencePlan.immediateActions.tr,
    input.treatment.immediateActions,
    c.isEmergency ? 'critical' : 'standard',
    isTr
      ? 'İlk müdahale ve stabilizasyon planında bu öncelikli adım eksik.'
      : 'İlkin tədbirlər və stabilizasiya planında bu prioritet addım buraxılıb.'
  );
  const medRatio = checkPlanGroup(
    c.referencePlan.medications[language],
    c.referencePlan.medications.az,
    c.referencePlan.medications.tr,
    input.treatment.medications,
    'standard',
    isTr
      ? 'Kılavuza dayalı farmakolojik tedavide bu ilaç/protokol belirtilmedi.'
      : 'Rəhbərliyə əsaslanan dərman müalicəsində bu preparat/protokol qeyd edilməyib.'
  );
  const intRatio = checkPlanGroup(
    c.referencePlan.interventions[language],
    c.referencePlan.interventions.az,
    c.referencePlan.interventions.tr,
    input.treatment.interventions,
    c.isEmergency ? 'critical' : 'standard',
    isTr
      ? 'Gerekli girişimsel/izlem müdahalesi tedavi planında yer almadı.'
      : 'Zəruri invaziv/müdaxilə tədbiri müalicə planında yoxdur.'
  );

  // Detect dangerous medications/interventions (deduplicated by group so one error is never penalized twice)
  const isNegatedMention = (text: string, kw: string): boolean => {
    const idx = text.indexOf(kw);
    if (idx === -1) return true;
    const windowText = text.slice(Math.max(0, idx - 22), Math.min(text.length, idx + kw.length + 28));
    return /(verme|verilme|verilmesin|verilmemeli|eks-gosteris|kontrendike|qadagan|yasak|kacinin|kacin|olmaz|yoxdur|yok|istemeyin)/.test(windowText);
  };
  const seenDangerGroups = new Set<string>();
  for (const trig of DANGEROUS_TRIGGERS) {
    if (seenDangerGroups.has(trig.group)) continue;
    if (!trig.appliesToCategories.includes(c.categoryId)) continue;
    if (isDangerAllowedForCase(c, trig.keyword)) continue;
    if (activeTreatNorm.includes(trig.keyword) && !isNegatedMention(activeTreatNorm, trig.keyword)) {
      seenDangerGroups.add(trig.group);
      const errMsg = trig.reason[language];
      criticalSafetyErrors.push(errMsg);
      treatmentDecisions.push({
        label: trig.keyword.toUpperCase(),
        status: 'dangerous',
        priority: 'critical',
        explanation: errMsg,
      });
    }
  }

  // Also check explicit case contraindication terms entered as active treatment
  const contraFieldNorm = norm(input.treatment.contraindications);
  if (!contraFieldNorm && c.referencePlan.contraindications[language].length > 0) {
    treatmentDecisions.push({
      label: isTr ? 'Kontrendikasyon belirtilmesi' : 'Əks-göstərişlərin qeyd edilməsi',
      status: 'missing',
      priority: 'standard',
      explanation: c.referencePlan.contraindications[language].join(' · '),
    });
  }

  // Dangerous errors reduce the treatment category score fairly (never secretly outside total!)
  const dangerReduction = Math.min(8, criticalSafetyErrors.length * 4);
  const rawTreatment = (immRatio * 0.35 + medRatio * 0.4 + intRatio * 0.25) * CATEGORY_LIMITS.treatment;
  const treatmentScore = clampCategoryScore(
    Math.max(0, rawTreatment - dangerReduction),
    CATEGORY_LIMITS.treatment
  );

  const treatCorrect = treatmentDecisions.filter((d) => d.status === 'correct').map((d) => d.label);
  const treatMissing = treatmentDecisions.filter((d) => d.status === 'missing').map((d) => d.label);
  const treatDangerous = treatmentDecisions.filter((d) => d.status === 'dangerous').map((d) => d.label);

  // Compile detailed 6-category educational report
  const categoryReports: CategoryDetailReport[] = [
    {
      key: 'anamnesis',
      title: isTr ? 'Anamnez' : 'Anamnez',
      score: anamnesisScore,
      maxScore: CATEGORY_LIMITS.anamnesis,
      doneCorrectly: doneAnamnesis,
      missed: missedAnamnesis,
      incorrect: [],
      whyIncorrect:
        missedAnamnesis.length > 0
          ? isTr
            ? 'Eksik sorgulanan başlıklar ayırıcı tanıların (ör. diseksiyon, PE, perikardit) erken dışlanmasını zorlaştırır.'
            : 'Soruşulmamış suallar diferensial diaqnozların (məs. disseksiya, PE, perikardit) vaxtında istisna edilməsini çətinləşdirir.'
          : '',
      shouldHaveDone:
        missedAnamnesis.length > 0
          ? isTr
            ? `Şu başlıklar da sorgulanmalıydı: ${missedAnamnesis.slice(0, 6).join(', ')}.`
            : `Bu başlıqlar da soruşulmalı idi: ${missedAnamnesis.slice(0, 6).join(', ')}.`
          : isTr
          ? 'Kapsamlı ve yapılandırılmış kardiyoloji öyküsü alındı.'
          : 'Əhatəli və strukturlaşdırılmış kardioloji anamnez toplandı.',
      correctApproach: isTr
        ? `Ağrıda OPQRST (başlangıç, yer, yayılım, karakter, süre, şiddet, artıran/azaltan) ve kardiyovasküler riskler (DM, HT, sigara, aile, ilaç) eksiksiz sorgulanmalıdır. Bu vakada öne çıkan ipucu: ${c.patientFacts.hpi[language]}`
        : `Ağrı zamanı OPQRST (başlanma, yer, yayılma, xarakter, müddət, şiddət, artıran/azaldan) və ürək-damar risk amilləri (DM, HTN, siqaret, ailə, dərman) tam soruşulmalıdır. Bu halda əsas məqam: ${c.patientFacts.hpi[language]}`,
    },
    {
      key: 'physicalExam',
      title: isTr ? 'Fizik Muayene' : 'Fiziki Müayinə',
      score: physicalExamScore,
      maxScore: CATEGORY_LIMITS.physicalExam,
      doneCorrectly: examHits.map((e) => EXAM_LABELS[e][language]),
      missed: examMissed.map((e) => EXAM_LABELS[e][language]),
      incorrect: [],
      whyIncorrect:
        examMissed.length > 0
          ? isTr
            ? 'Kritik muayene adımları atlandığında hemodinamik risk, üfürüm, raller veya JVD gibi belirleyici bulgular kaçırılır.'
            : 'Vacib müayinə addımları buraxıldıqda hemodinamik risk, küy, xırıltı və ya JVD kimi həlledici əlamətlər görünməz qalır.'
          : '',
      shouldHaveDone:
        examMissed.length > 0
          ? isTr
            ? `Öncelikle şu muayeneler yapılmalıydı: ${examMissed.map((e) => EXAM_LABELS[e][language]).join(', ')}.`
            : `Əvvəlcə bu müayinələr icra edilməli idi: ${examMissed.map((e) => EXAM_LABELS[e][language]).join(', ')}.`
          : isTr
          ? 'Hastanın klinik tablosuna uygun tüm temel sistemler muayene edildi.'
          : 'Pasiyentin klinik mənzərəsinə uyğun bütün əsas sistemlər müayinə edildi.',
      correctApproach: isTr
        ? `Bu vakada en belirleyici muayene bulgusu: ${c.examFindings[essentialExams[0] ?? 'heart_auscultation'][language]} · ${c.examFindings.heart_auscultation[language]}`
        : `Bu halda ən həlledici müayinə tapıntısı: ${c.examFindings[essentialExams[0] ?? 'heart_auscultation'][language]} · ${c.examFindings.heart_auscultation[language]}`,
    },
    {
      key: 'diagnostics',
      title: isTr ? 'Tanısal Test Seçimi ve EKG' : 'Diaqnostik Test Seçimi və EKQ',
      score: diagnosticsScore,
      maxScore: CATEGORY_LIMITS.diagnostics,
      doneCorrectly: [
        ...essentialDiagnosticsCovered,
        ...(input.ecgQuizSubmitted ? [`${isTr ? 'EKG yorumu' : 'EKQ təhlili'}: ${ecgRes.correct}/${ecgRes.total}`] : []),
      ],
      missed: [
        ...missedLabs,
        ...missedInst,
        ...(!input.ecgQuizSubmitted ? [isTr ? '7 parametreli EKG yorum formu tamamlanmadı.' : '7-parametrli EKQ təhlil forması tamamlanmayıb.'] : []),
      ],
      incorrect: unnecessaryDiagnosticsOrdered,
      whyIncorrect:
        unnecessaryDiagnosticsOrdered.length > 0
          ? isTr
            ? `Gereksiz tetkikler (${unnecessaryDiagnosticsOrdered.join(', ')}) zaman kaybına ve gereksiz maliyete yol açar.`
            : `Zəruri olmayan testlər (${unnecessaryDiagnosticsOrdered.join(', ')}) vaxt itkisinə və əsassız xərcə səbəb olur.`
          : '',
      shouldHaveDone:
        missedLabs.length + missedInst.length > 0
          ? isTr
            ? `Öncelikli olarak şu tetkikler istenmeliydi: ${[...missedInst, ...missedLabs].join(', ')}.`
            : `Prioritet olaraq bu müayinələr təyin edilməli idi: ${[...missedInst, ...missedLabs].join(', ')}.`
          : isTr
          ? 'Öncelikli tanısal testler doğru seçildi.'
          : 'Prioritet diaqnostik testlər düzgün seçildi.',
      correctApproach: `${c.ecgDescription[language]} · ${c.answerKey.diagnosticCriteria[language].join(' · ')}`,
    },
    {
      key: 'differential',
      title: isTr ? 'Ayırıcı Tanı' : 'Diferensial Diaqnoz',
      score: differentialScore,
      maxScore: CATEGORY_LIMITS.differential,
      doneCorrectly: matchedDiffs,
      missed: missedDiffs,
      incorrect: [],
      whyIncorrect:
        missedDiffs.length > 0
          ? isTr
            ? 'Yaşamı tehdit eden alternatiflerin düşünülmemesi erken tanısal hataya (bilişsel kapanma) yol açar.'
            : 'Həyati təhlükəli alternativlərin nəzərdən keçirilməməsi erkən diaqnostik səhvə gətirib çıxarır.'
          : '',
      shouldHaveDone:
        missedDiffs.length > 0
          ? isTr
            ? `Ayırıcı tanıya mutlaka eklenmeliydi: ${missedDiffs.join(', ')}.`
            : `Diferensial diaqnoza mütləq daxil edilməli idi: ${missedDiffs.join(', ')}.`
          : isTr
          ? 'Temel ayırıcı tanılar eksiksiz düşünüldü.'
          : 'Əsas diferensial diaqnozlar tam nəzərə alındı.',
      correctApproach: c.answerKey.differentialExplanations[language],
    },
    {
      key: 'finalDiagnosis',
      title: isTr ? 'Final Tanı' : 'Yekun Diaqnoz',
      score: finalDiagnosisScore,
      maxScore: CATEGORY_LIMITS.finalDiagnosis,
      doneCorrectly: diagCorrectList,
      missed: diagMissedList,
      incorrect: diagIncorrectList,
      whyIncorrect: !diagMatch.exactDisease
        ? isTr
          ? `Vaka bulguları (${c.answerKey.keyFindings[language].join(', ')}) doğrudan "${c.answerKey.primaryDiagnosis[language]}" tablosunu işaret eder.`
          : `Klinik tapıntılar (${c.answerKey.keyFindings[language].join(', ')}) birbaşa "${c.answerKey.primaryDiagnosis[language]}" diaqnozunu göstərir.`
        : '',
      shouldHaveDone: isTr
        ? `Doğru tanı: ${c.answerKey.primaryDiagnosis[language]} (${c.answerKey.icd10}) · Şiddet: ${c.answerKey.severity[language]}.`
        : `Doğru diaqnoz: ${c.answerKey.primaryDiagnosis[language]} (${c.answerKey.icd10}) · Ağırlıq: ${c.answerKey.severity[language]}.`,
      correctApproach: `${c.answerKey.explanation[language]} (${c.answerKey.diagnosticCriteria[language].join(' · ')})`,
    },
    {
      key: 'treatment',
      title: isTr ? 'Tedavi ve Yönetim Planı' : 'Müalicə və İdarəetmə Planı',
      score: treatmentScore,
      maxScore: CATEGORY_LIMITS.treatment,
      doneCorrectly: treatCorrect,
      missed: treatMissing,
      incorrect: treatDangerous,
      whyIncorrect:
        treatDangerous.length > 0
          ? criticalSafetyErrors.join(' ')
          : treatMissing.length > 0
          ? isTr
            ? 'Kritik ilaç veya girişim eksiklikleri prognozu olumsuz etkiler.'
            : 'Vacib dərman və ya müdaxilə boşluqları proqnozu pisləşdirir.'
          : '',
      shouldHaveDone:
        treatMissing.length > 0
          ? isTr
            ? `Tedavi planına eklenmeliydi: ${treatMissing.slice(0, 5).join(' · ')}.`
            : `Müalicə planına əlavə edilməli idi: ${treatMissing.slice(0, 5).join(' · ')}.`
          : isTr
          ? 'Acil ve uzun dönem yönetim adımları doğru planlandı.'
          : 'Təcili və uzunmüddətli idarəetmə addımları düzgün planlaşdırıldı.',
      correctApproach: [
        ...c.referencePlan.immediateActions[language],
        ...c.referencePlan.medications[language],
        ...c.referencePlan.interventions[language],
      ].join(' · '),
    },
  ];

  const categories = clampAllCategoryScores({
    anamnesis: anamnesisScore,
    physicalExam: physicalExamScore,
    diagnostics: diagnosticsScore,
    differential: differentialScore,
    finalDiagnosis: finalDiagnosisScore,
    treatment: treatmentScore,
  });

  const recommendedStudyTopics = [
    c.diseaseName[language],
    c.medicalReferences.join(' / '),
    ...(missedInst.length > 0 ? [isTr ? 'Kardiyak EKG ve görüntüleme yorumlama' : 'Kardioloji EKQ və görüntüləmə təhlili'] : []),
    ...(treatMissing.length > 0 ? [isTr ? 'Güncel ESC/AHA acil tedavi algoritmaları' : 'Müasir ESC/AHA təcili müalicə alqoritmləri'] : []),
    ...(chestPainMissed.length > 0 ? [isTr ? 'Göğüs ağrısı ayırıcı tanısı' : 'Döş ağrısının diferensial diaqnostikası'] : []),
  ];

  const details: DetailedEvaluationReport = {
    categories: categoryReports,
    anamnesisChecklist,
    treatmentDecisions,
    correctDiagnosticReasoning: `${c.answerKey.keyFindings[language].join(' · ')} → ${c.answerKey.primaryDiagnosis[language]} (${c.answerKey.icd10}). ${c.answerKey.explanation[language]}`,
    recommendedStudyTopics,
    correctTreatmentExplanation: [
      `${isTr ? 'Acil adımlar' : 'Təcili tədbirlər'}: ${c.referencePlan.immediateActions[language].join(', ')}`,
      `${isTr ? 'İlaçlar' : 'Dərmanlar'}: ${c.referencePlan.medications[language].join(', ')}`,
      `${isTr ? 'Girişimler' : 'Müdaxilələr'}: ${c.referencePlan.interventions[language].join(', ')}`,
      `${isTr ? 'Kontrendikasyonlar' : 'Əks-göstərişlər'}: ${c.referencePlan.contraindications[language].join(', ')}`,
    ].join(' | '),
    ecgAccuracy: ecgRes,
    essentialDiagnosticsCovered,
    optionalDiagnosticsOrdered,
    unnecessaryDiagnosticsOrdered,
    chestPainDifferentialNote:
      isChestPainCase && chestPainMissed.length > 0
        ? isTr
          ? `Göğüs ağrısında ayrıca şu ayırıcı tanıları gözden geçirin: ${chestPainMissed.join(', ')}.`
          : `Döş ağrısında əlavə olaraq bu diferensial diaqnozları nəzərdən keçirin: ${chestPainMissed.join(', ')}.`
        : undefined,
  };

  const breakdown = buildNormalizedBreakdown(categories, {
    criticalSafetyPenalty: 0, // Never secretly subtracted from total; critical errors are highlighted separately and already factored into Treatment.
    missedOpportunities: [
      ...missedAnamnesis.slice(0, 4),
      ...examMissed.map((e) => EXAM_LABELS[e][language]),
      ...missedLabs,
      ...missedInst,
      ...missedDiffs,
    ],
    unnecessaryTests: unnecessaryDiagnosticsOrdered,
    diagnosticErrors: diagIncorrectList,
    treatmentErrors: treatMissing,
    criticalSafetyErrors,
    improvementAreas: recommendedStudyTopics,
    strengths: [
      ...diagCorrectList.slice(0, 2),
      ...treatCorrect.slice(0, 2),
      ...(examHits.length === essentialExams.length
        ? [isTr ? 'Tüm gerekli fizik muayeneler tamamlandı.' : 'Bütün zəruri fiziki müayinələr icra edildi.']
        : []),
    ],
    isCorrect: diagMatch.exactDisease,
    aiSummary: details.correctDiagnosticReasoning,
    treatmentFeedback: details.correctTreatmentExplanation,
  });

  return { breakdown, details };
}
