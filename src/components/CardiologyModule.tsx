import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  HeartPulse,
  Play,
  RotateCcw,
  Search,
  Shuffle,
  Trash2,
} from 'lucide-react';
import type { Difficulty, EcgPattern, Language, SimulationRecord } from '../types/medsim';
import {
  CARDIOLOGY_CATEGORIES,
  type CardiologyCase,
  type CardioLabItem,
  type EcgAnswerKey,
} from '../data/cardiologyCategories';
import { CARDIOLOGY_CASES } from '../data/cardiologyCases';
import { EcgViewer } from './EcgViewer';
import { CardiologyEcgQuiz, type EcgQuizAnswers } from './CardiologyEcgQuiz';
import { CardiologyDbManager } from './CardiologyDbManager';
import {
  CardiologySimulation,
  createInitialCardioSession,
  type CardioMode,
  type CardioSessionState,
} from './CardiologySimulation';
import {
  getBlindCaseTitle,
  loadCardioOverrides,
  loadCardioProgress,
  loadCardioSelectionPrefs,
  loadLabRefRanges,
  mergeCardioDatabase,
  pickRandomCaseBlind,
  recordCardioCompletion,
  resetCardioProgress,
  resetLabRefRanges,
  saveCardioOverrides,
  saveCardioSelectionPrefs,
  saveLabRefRanges,
  selectCasesByRangeStrict,
  selectRandomSubset,
  type CardioDbOverrides,
  type CardioProgressState,
  type CardioSelectionPrefs,
} from '../utils/cardioCaseDb';

const SESSION_KEY = 'medsim_cardio_session';

interface CardiologyModuleProps {
  language: Language;
  darkMode: boolean;
  onCompleteRecord: (record: SimulationRecord) => void;
}

interface EcgLabPreset {
  pattern: EcgPattern;
  hr: number;
  label: { az: string; tr: string };
  note: { az: string; tr: string };
  answerKey: EcgAnswerKey;
}

const ECG_LAB_PRESETS: EcgLabPreset[] = [
  {
    pattern: 'normal',
    hr: 74,
    label: { az: 'Normal sinus ritmi', tr: 'Normal sinüs ritmi' },
    note: { az: 'Müntəzəm P–QRS, PR 120–200 ms, izoelektrik ST seqmenti.', tr: 'Düzenli P–QRS, PR 120–200 ms, izoelektrik ST segmenti.' },
    answerKey: { hrRange: 'normal', rhythm: 'sinus', axis: 'normal', stChange: 'none', tWave: 'normal', qWaves: 'absent', conduction: 'normal' },
  },
  {
    pattern: 'stemi_anterior',
    hr: 102,
    label: { az: 'Anterior STEMI (V1–V4)', tr: 'Anterior STEMI (V1–V4)' },
    note: { az: 'V1–V4 konveks ST elevasiyası, II/III/aVF resiprok depressiya (LAD).', tr: 'V1–V4 konveks ST elevasyonu, inferior resiprokal depresyon (LAD).' },
    answerKey: { hrRange: 'tachy', rhythm: 'sinus', axis: 'normal', stChange: 'elevation', tWave: 'hyperacute', qWaves: 'absent', conduction: 'normal' },
  },
  {
    pattern: 'stemi_inferior',
    hr: 58,
    label: { az: 'İnferior STEMI (II, III, aVF)', tr: 'İnferior STEMI (II, III, aVF)' },
    note: { az: 'II/III/aVF ST elevasiyası, I/aVL resiprok depressiya (RCA).', tr: 'II/III/aVF ST elevasyonu, I/aVL resiprokal depresyon (RCA).' },
    answerKey: { hrRange: 'brady', rhythm: 'sinus', axis: 'normal', stChange: 'elevation', tWave: 'hyperacute', qWaves: 'absent', conduction: 'normal' },
  },
  {
    pattern: 'nstemi',
    hr: 92,
    label: { az: 'NSTEMI / Subendokardial işemiya', tr: 'NSTEMI / Subendokardiyal iskemi' },
    note: { az: 'Lateral/precordial ST depressiyası və T dalğa inversiyası.', tr: 'Lateral/prekordiyal ST depresyonu ve T negatifliği.' },
    answerKey: { hrRange: 'normal', rhythm: 'sinus', axis: 'normal', stChange: 'depression', tWave: 'inverted', qWaves: 'absent', conduction: 'normal' },
  },
  {
    pattern: 'afib',
    hr: 124,
    label: { az: 'Qulaqcıq fibrilyasiyası (AF)', tr: 'Atriyal fibrilasyon (AF)' },
    note: { az: 'P dalğası yoxdur, R–R intervalları qeyri-müntəzəmdir.', tr: 'P dalgası yok, R–R aralıkları düzensizdir.' },
    answerKey: { hrRange: 'tachy', rhythm: 'afib', axis: 'normal', stChange: 'none', tWave: 'normal', qWaves: 'absent', conduction: 'normal' },
  },
  {
    pattern: 'atrial_flutter',
    hr: 150,
    label: { az: 'Qulaqcıq flutteri (2:1)', tr: 'Atriyal flutter (2:1)' },
    note: { az: 'II/III/aVF aparmalarında mişar dişli F dalğaları (~300/dəq).', tr: 'İnferior derivasyonlarda testere dişi F dalgaları (~300/dk).' },
    answerKey: { hrRange: 'tachy', rhythm: 'flutter', axis: 'normal', stChange: 'none', tWave: 'normal', qWaves: 'absent', conduction: 'normal' },
  },
  {
    pattern: 'vtach',
    hr: 180,
    label: { az: 'Mədəcik taxikardiyası (VT)', tr: 'Ventriküler taşikardi (VT)' },
    note: { az: 'Sürətli geniş monomorf QRS kompleksləri (~180/dəq), P dalğası görünmür.', tr: 'Hızlı geniş monomorfik QRS (~180/dk), P dalgası yok.' },
    answerKey: { hrRange: 'very_tachy', rhythm: 'vtach', axis: 'extreme', stChange: 'none', tWave: 'normal', qWaves: 'absent', conduction: 'wide_qrs' },
  },
  {
    pattern: 'vfib',
    hr: 0,
    label: { az: 'Mədəcik fibrilyasiyası (VF)', tr: 'Ventriküler fibrilasyon (VF)' },
    note: { az: 'Xaoslu dalğalanma, nəbzsiz ürək dayanması — dərhal defibrilyasiya!', tr: 'Kaotik dalgalar, nabızsız arest — derhal defibrilasyon!' },
    answerKey: { hrRange: 'very_tachy', rhythm: 'vfib', axis: 'extreme', stChange: 'none', tWave: 'normal', qWaves: 'absent', conduction: 'wide_qrs' },
  },
  {
    pattern: 'av_block_1',
    hr: 62,
    label: { az: '1-ci dərəcə AV blok', tr: '1. derece AV blok' },
    note: { az: 'Hər P dalğasını QRS izləyir, lakin PR > 200 ms sabit uzanıb.', tr: 'Her P dalgası iletilir ancak PR > 200 ms sabittir.' },
    answerKey: { hrRange: 'normal', rhythm: 'av_block', axis: 'normal', stChange: 'none', tWave: 'normal', qWaves: 'absent', conduction: 'pr_prolonged' },
  },
  {
    pattern: 'av_block_2',
    hr: 44,
    label: { az: '2-ci dərəcə AV blok (Mobitz II)', tr: '2. derece AV blok (Mobitz II)' },
    note: { az: 'Sabit PR fonunda qəfil ötürülməyən P dalğaları və düşən QRS.', tr: 'Sabit PR zemininde ani düşen QRS kompleksleri.' },
    answerKey: { hrRange: 'brady', rhythm: 'av_block', axis: 'normal', stChange: 'none', tWave: 'normal', qWaves: 'absent', conduction: 'mobitz_2' },
  },
  {
    pattern: 'av_block_3',
    hr: 34,
    label: { az: 'Tam AV blok (3-cü dərəcə)', tr: 'Tam AV blok (3. derece)' },
    note: { az: 'P dalğaları və geniş qaçış QRS ritmi arasında tam AV dissosiasiya.', tr: 'P ve geniş kaçış QRS arasında tam AV dissosiyasyon.' },
    answerKey: { hrRange: 'brady', rhythm: 'av_block', axis: 'left', stChange: 'none', tWave: 'normal', qWaves: 'absent', conduction: 'complete_avb' },
  },
  {
    pattern: 'bbb_lbbb',
    hr: 84,
    label: { az: 'Sol ayaqçıq bloku (LBBB)', tr: 'Sol dal bloğu (LBBB)' },
    note: { az: 'QRS > 120 ms, I/V5–V6 geniş çəntikli R, V1–V2 dərin S.', tr: 'QRS > 120 ms, I/V5–V6 çentikli R, V1–V2 derin S.' },
    answerKey: { hrRange: 'normal', rhythm: 'sinus', axis: 'left', stChange: 'none', tWave: 'inverted', qWaves: 'absent', conduction: 'lbbb' },
  },
  {
    pattern: 'pericarditis',
    hr: 96,
    label: { az: 'Kəskin perikardit', tr: 'Akut perikardit' },
    note: { az: 'Diffuz konkav ST elevasiyası + PR depressiyası (aVR istisna).', tr: 'Diffüz konkav ST elevasyonu + PR depresyonu (aVR hariç).' },
    answerKey: { hrRange: 'normal', rhythm: 'sinus', axis: 'normal', stChange: 'diffuse_concave', tWave: 'normal', qWaves: 'absent', conduction: 'normal' },
  },
  {
    pattern: 'hyperkalemia',
    hr: 54,
    label: { az: 'Ağır hiperkaliemiya', tr: 'Ağır hiperkalemi' },
    note: { az: 'Hündür sivri (çadırvari) T dalğaları, yastı P və geniş QRS.', tr: 'Sivri (çadır) T dalgaları, düz P ve geniş QRS.' },
    answerKey: { hrRange: 'brady', rhythm: 'sinus', axis: 'normal', stChange: 'none', tWave: 'peaked', qWaves: 'absent', conduction: 'wide_qrs' },
  },
  {
    pattern: 'pe_s1q3t3',
    hr: 112,
    label: { az: 'Sağ mədəcik yükü (S1Q3T3)', tr: 'Sağ ventrikül yükü (S1Q3T3)' },
    note: { az: 'I-də dərin S, III-də Q və mənfi T, sağa ox meyli.', tr: 'I’de derin S, III’te Q ve negatif T, sağ aks.' },
    answerKey: { hrRange: 'tachy', rhythm: 'sinus', axis: 'right', stChange: 'none', tWave: 'inverted', qWaves: 'pathological', conduction: 'normal' },
  },
  {
    pattern: 'sinus_tachy',
    hr: 120,
    label: { az: 'Sinus taxikardiyası', tr: 'Sinüs taşikardisi' },
    note: { az: 'Hər QRS önündə normal P dalğası, sürət > 100/dəq.', tr: 'Her QRS önünde normal P dalgası, hız > 100/dk.' },
    answerKey: { hrRange: 'tachy', rhythm: 'sinus', axis: 'normal', stChange: 'none', tWave: 'normal', qWaves: 'absent', conduction: 'normal' },
  },
];

const COPY = {
  az: {
    title: 'Kardiologiya Klinik Simulyasiya Mərkəzi',
    subtitle: '16 xəstəlik kateqoriyası, 100 klinik hal bazası, kor təsadüfi seçim və 16-pattern EKQ laboratoriyası.',
    hubTab: 'Kateqoriyalar və hallar',
    ecgTab: 'EKQ Laboratoriyası',
    dbTab: 'Baza idarəetməsi',
    randomBtn: 'Təsadüfi kor hal başlat',
    continueBtn: 'Əvvəlki simulyasiyaya davam et',
    practiceMode: 'Təcrübə rejimi (ipucu və izahlı)',
    examMode: 'İmtahan rejimi (ipucusuz)',
    searchPlaceholder: 'Xəstəlik, simptom və ya hal axtar...',
    allCategories: 'Bütün kateqoriyalar (16)',
    allDifficulties: 'Bütün səviyyələr',
    randomDifficulty: 'Təsadüfi çətinlik',
    emergencyOnly: 'Yalnız təcili',
    unsolvedOnly: 'Yalnız həll edilməmiş',
    blindCardsOn: 'Diaqnoz gizlidir',
    blindCardsOff: 'Diaqnoz açıqdır',
    resetHistory: 'Tarixçəni sıfırla',
    resetSessionSeen: 'Sessiya sırasını sıfırla',
    sessionSeenLabel: 'Sessiyada baxılıb',
    rangeAll: 'Hamısı',
    customRange: 'Xüsusi aralıq',
    applyRange: 'Tətbiq et',
    subsetLabel: 'Təsadüfi seçmə:',
    completedLabel: 'Tamamlanmış',
    replayBtn: 'Təkrar et',
    reusedNotice: 'Bu filtrdəki bütün hallar tamamlanıb; əvvəllər həll edilmiş hal yenidən seçildi.',
    sessionResetNotice: 'Cari sessiyada bütün uyğun hallar göstərildi; sessiya sırası yenidən başladıldı.',
    noUnsolvedNotice: 'Seçilmiş filtrdə həll edilməmiş hal qalmadı. Yenidən işləmək üçün "Yalnız həll edilməmiş" filtrini söndürün və ya "Təkrar et" düyməsindən istifadə edin.',
    invalidRangeWarning: 'Başlanğıc nömrəsi bitiş nömrəsindən böyük ola bilməz. Düzgün aralıq daxil edin.',
    oobRangeWarning: 'Seçilmiş aralıq bazadakı halların sərhədindən kənardadır.',
    shortageWarning: (req: number, actual: number) =>
      `Tələb olunan ${req} hal əvəzinə yalnız ${actual} uyğun hal tapıldı. Kənar hallar əlavə edilmədi.`,
    diffLabels: {
      beginner: 'Başlanğıc',
      intermediate: 'Orta',
      advanced: 'İrəli',
      expert: 'Ekspert',
    },
    categoriesTitle: 'Kardiologiya kateqoriyaları',
    casesCount: 'hal',
    browseCases: 'Klinik hallar',
    startCase: 'Başlat',
    emergency: 'Təcili',
    noResults: 'Axtarışa uyğun klinik hal tapılmadı.',
    ecgLabTitle: 'İnteraktiv EKQ Laboratoriyası (16 pattern)',
    ecgLabSubtitle: 'Ritmi seçin, 12-kanal izləməni araşdırın və 7-parametrli EKQ təhlilini məşq edin.',
    guideline: 'Rəhbər',
    diseases: 'Xəstəlik kitabxanası',
  },
  tr: {
    title: 'Kardiyoloji Klinik Simülasyon Merkezi',
    subtitle: '16 hastalık kategorisi, 100 klinik vaka veritabanı, kör rastgele seçim ve 16-pattern EKG laboratuvarı.',
    hubTab: 'Kategoriler ve vakalar',
    ecgTab: 'EKG Laboratuvarı',
    dbTab: 'Veritabanı yönetimi',
    randomBtn: 'Rastgele kör vaka başlat',
    continueBtn: 'Önceki simülasyona devam et',
    practiceMode: 'Pratik modu (ipucu ve açıklamalı)',
    examMode: 'Sınav modu (ipucusuz)',
    searchPlaceholder: 'Hastalık, semptom veya vaka ara...',
    allCategories: 'Tüm kategoriler (16)',
    allDifficulties: 'Tüm seviyeler',
    randomDifficulty: 'Rastgele zorluk',
    emergencyOnly: 'Sadece acil',
    unsolvedOnly: 'Sadece çözülmemiş',
    blindCardsOn: 'Tanı gizli',
    blindCardsOff: 'Tanı görünür',
    resetHistory: 'Geçmişi sıfırla',
    resetSessionSeen: 'Oturum sırasını sıfırla',
    sessionSeenLabel: 'Oturumda görüldü',
    rangeAll: 'Tümü',
    customRange: 'Özel aralık',
    applyRange: 'Uygula',
    subsetLabel: 'Rastgele alt küme:',
    completedLabel: 'Tamamlanan',
    replayBtn: 'Tekrar çöz',
    reusedNotice: 'Bu filtredeki tüm vakalar tamamlandı; daha önce çözülen bir vaka yeniden seçildi.',
    sessionResetNotice: 'Bu oturumdaki tüm uygun vakalar gösterildi; oturum sırası yeniden başlatıldı.',
    noUnsolvedNotice: 'Seçili filtrede çözülmemiş vaka kalmadı. Tekrar çözmek için "Sadece çözülmemiş" filtresini kapatın veya "Tekrar çöz" düğmesini kullanın.',
    invalidRangeWarning: 'Başlangıç numarası bitiş numarasından büyük olamaz. Geçerli bir aralık girin.',
    oobRangeWarning: 'Seçilen aralık veritabanındaki vaka sınırlarının dışındadır.',
    shortageWarning: (req: number, actual: number) =>
      `İstenen ${req} vaka yerine yalnızca ${actual} uygun vaka bulundu. Dışarıdan vaka eklenmedi.`,
    diffLabels: {
      beginner: 'Başlangıç',
      intermediate: 'Orta',
      advanced: 'İleri',
      expert: 'Uzman',
    },
    categoriesTitle: 'Kardiyoloji kategorileri',
    casesCount: 'vaka',
    browseCases: 'Klinik vakalar',
    startCase: 'Başlat',
    emergency: 'Acil',
    noResults: 'Aramaya uygun klinik vaka bulunamadı.',
    ecgLabTitle: 'İnteraktif EKG Laboratuvarı (16 pattern)',
    ecgLabSubtitle: 'Ritmi seçin, 12 derivasyonu inceleyin ve 7 parametreli EKG yorumlamayı pratik edin.',
    guideline: 'Kılavuz',
    diseases: 'Hastalık kütüphanesi',
  },
};

function loadSavedSession(dbCases: CardiologyCase[]): CardioSessionState | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CardioSessionState;
    if (parsed && parsed.caseId && dbCases.some((x) => x.id === parsed.caseId)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function CardiologyModule({ language, darkMode, onCompleteRecord }: CardiologyModuleProps) {
  const copy = COPY[language];
  const [initialPrefs] = useState<CardioSelectionPrefs>(() => loadCardioSelectionPrefs());
  const [viewTab, setViewTab] = useState<'hub' | 'ecg' | 'db'>('hub');
  const [mode, setMode] = useState<CardioMode>(initialPrefs.mode);
  const [difficulty, setDifficulty] = useState<'all' | 'random' | Difficulty>(initialPrefs.difficulty);
  const [emergencyOnly, setEmergencyOnly] = useState(initialPrefs.emergencyOnly);
  const [unsolvedOnly, setUnsolvedOnly] = useState(initialPrefs.unsolvedOnly);
  const [blindCards, setBlindCards] = useState(initialPrefs.blindCards);
  const [selectedCategory, setSelectedCategory] = useState<string>(initialPrefs.selectedCategory);
  const [search, setSearch] = useState('');

  // Phase 4 persistent DB, overrides, lab references & anti-repetition progress
  const [overrides, setOverrides] = useState<CardioDbOverrides>(() => loadCardioOverrides());
  const [progress, setProgress] = useState<CardioProgressState>(() => loadCardioProgress());
  const [labRefs, setLabRefs] = useState<CardioLabItem[]>(() => loadLabRefRanges());

  const allCases = useMemo(() => mergeCardioDatabase(CARDIOLOGY_CASES, overrides), [overrides]);
  const completedIds = useMemo(() => new Set(Object.keys(progress.completed)), [progress.completed]);

  // Range / subset selection state (persisted across reloads)
  const [rangePreset, setRangePreset] = useState<string>(initialPrefs.rangePreset);
  const [customStart, setCustomStart] = useState(initialPrefs.customStart);
  const [customEnd, setCustomEnd] = useState(initialPrefs.customEnd);
  const [subsetIds, setSubsetIds] = useState<string[] | null>(initialPrefs.subsetIds);
  const [subsetRequested, setSubsetRequested] = useState<number | null>(initialPrefs.subsetRequested);
  const [sessionSeenIds, setSessionSeenIds] = useState<string[]>(initialPrefs.sessionSeenIds);
  const [randomNotice, setRandomNotice] = useState<string | null>(null);

  const [savedSession, setSavedSession] = useState<CardioSessionState | null>(() => loadSavedSession(allCases));
  const [activeSession, setActiveSession] = useState<CardioSessionState | null>(null);

  const [labPreset, setLabPreset] = useState<EcgLabPreset>(ECG_LAB_PRESETS[0]);
  const [labAnswers, setLabAnswers] = useState<EcgQuizAnswers>({});
  const [labSubmitted, setLabSubmitted] = useState(false);

  useEffect(() => {
    const current = activeSession ?? savedSession;
    if (current) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(current));
    }
  }, [activeSession, savedSession]);

  useEffect(() => {
    saveCardioSelectionPrefs({
      mode,
      difficulty,
      selectedCategory,
      emergencyOnly,
      unsolvedOnly,
      blindCards,
      rangePreset,
      customStart,
      customEnd,
      subsetIds,
      subsetRequested,
      sessionSeenIds,
    });
  }, [
    mode,
    difficulty,
    selectedCategory,
    emergencyOnly,
    unsolvedOnly,
    blindCards,
    rangePreset,
    customStart,
    customEnd,
    subsetIds,
    subsetRequested,
    sessionSeenIds,
  ]);

  const matchNonRangeFilters = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (c: CardiologyCase) => {
      if (selectedCategory !== 'all' && c.categoryId !== selectedCategory) return false;
      if (difficulty !== 'all' && difficulty !== 'random' && c.difficulty !== difficulty) return false;
      if (emergencyOnly && !c.isEmergency) return false;
      if (unsolvedOnly && completedIds.has(c.id)) return false;
      if (!q) return true;
      return (
        c.chiefComplaint[language].toLowerCase().includes(q) ||
        c.patientId.toLowerCase().includes(q) ||
        (!blindCards && c.diseaseName[language].toLowerCase().includes(q)) ||
        (!blindCards && c.title[language].toLowerCase().includes(q))
      );
    };
  }, [search, selectedCategory, difficulty, emergencyOnly, unsolvedOnly, completedIds, language, blindCards]);

  const rangeResult = useMemo(() => {
    if (subsetIds) {
      const byId = new Map(allCases.map((c) => [c.id, c]));
      const resolved = subsetIds.map((id) => byId.get(id)).filter((c): c is CardiologyCase => Boolean(c));
      const req = subsetRequested ?? subsetIds.length;
      return {
        cases: resolved,
        requestedCount: req,
        actualCount: resolved.length,
        effectiveStart: 1,
        effectiveEnd: resolved.length,
        warning: resolved.length < req ? ('shortage' as const) : undefined,
      };
    }
    if (rangePreset === 'all') {
      return {
        cases: allCases,
        requestedCount: allCases.length,
        actualCount: allCases.length,
        effectiveStart: 1,
        effectiveEnd: allCases.length,
        warning: undefined,
      };
    }
    if (rangePreset === 'custom') {
      return selectCasesByRangeStrict(allCases, Number(customStart), Number(customEnd));
    }
    const [s, e] = rangePreset.split('-').map(Number);
    return selectCasesByRangeStrict(allCases, s, e);
  }, [allCases, rangePreset, customStart, customEnd, subsetIds, subsetRequested]);

  const rangedCases = rangeResult.cases;

  const selectionWarning = useMemo(() => {
    if (!rangeResult.warning) return null;
    if (rangeResult.warning === 'invalid_order') return copy.invalidRangeWarning;
    if (rangeResult.warning === 'out_of_bounds') return copy.oobRangeWarning;
    return copy.shortageWarning(rangeResult.requestedCount, rangeResult.actualCount);
  }, [rangeResult.warning, rangeResult.requestedCount, rangeResult.actualCount, copy]);

  const filteredCases = useMemo(() => {
    return rangedCases.filter(matchNonRangeFilters);
  }, [rangedCases, matchNonRangeFilters]);

  const startCase = (c: CardiologyCase, forceBlind?: boolean, preserveNotice?: boolean) => {
    const useBlind = forceBlind !== undefined ? forceBlind : (blindCards || mode === 'exam');
    const next = createInitialCardioSession(c, mode, useBlind);
    setActiveSession(next);
    setSavedSession(next);
    if (!preserveNotice) {
      setRandomNotice(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startRandom = () => {
    const pool = filteredCases;
    const { selected, reusedCompleted, sessionReset } = pickRandomCaseBlind(
      pool,
      {
        categoryId: selectedCategory,
        difficulty,
        emergencyOnly,
      },
      completedIds,
      progress.recentIds,
      Math.random,
      {
        sessionSeenIds: new Set(sessionSeenIds),
        disallowReuse: unsolvedOnly,
      },
    );
    if (!selected) {
      setRandomNotice(unsolvedOnly ? copy.noUnsolvedNotice : (selectionWarning || copy.noResults));
      return;
    }
    setSessionSeenIds((prev) => {
      if (sessionReset) return [selected.id];
      return prev.includes(selected.id) ? prev : [...prev, selected.id];
    });
    if (reusedCompleted) {
      setRandomNotice(copy.reusedNotice);
    } else if (sessionReset) {
      setRandomNotice(copy.sessionResetNotice);
    } else {
      setRandomNotice(null);
    }
    startCase(selected, true, true);
  };

  const handleApplySubset = (count: number) => {
    const activePool = allCases.filter(matchNonRangeFilters);
    const picked = selectRandomSubset(activePool, count, completedIds);
    setSubsetIds(picked.map((c) => c.id));
    setSubsetRequested(count);
    setRangePreset(`subset-${count}`);
    setRandomNotice(null);
  };

  const handleResetSessionSeen = () => {
    setSessionSeenIds([]);
    setRandomNotice(null);
  };

  const handleResetProgress = () => {
    const next = resetCardioProgress();
    setProgress(next);
    setSessionSeenIds([]);
    setRandomNotice(null);
  };

  const handleSaveOverrides = (next: CardioDbOverrides) => {
    saveCardioOverrides(next);
    setOverrides(next);
  };

  const handleSaveLabRefs = (next: CardioLabItem[]) => {
    saveLabRefRanges(next);
    setLabRefs(next);
  };

  const handleResetLabRefs = () => {
    setLabRefs(resetLabRefRanges());
  };

  const handleCompleteWithProgress = (record: SimulationRecord) => {
    setProgress((prev) => recordCardioCompletion(prev, record.caseId, record.score, record.completedAt));
    onCompleteRecord(record);
  };

  const handleUpdateSession = (updater: (prev: CardioSessionState) => CardioSessionState) => {
    setActiveSession((prev) => {
      if (!prev) return prev;
      const updated = updater(prev);
      setSavedSession(updated);
      return updated;
    });
  };

  if (activeSession) {
    const foundCase = allCases.find((c) => c.id === activeSession.caseId);
    if (foundCase) {
      return (
        <CardiologySimulation
          language={language}
          darkMode={darkMode}
          clinicalCase={foundCase}
          session={activeSession}
          labRefs={labRefs}
          onUpdateSession={handleUpdateSession}
          onExit={() => setActiveSession(null)}
          onCompleteRecord={handleCompleteWithProgress}
        />
      );
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Primary Controls */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[#1E72C6]">
              <HeartPulse className="w-5 h-5" />
              <span className="text-xs font-semibold uppercase tracking-wide">
                {language === 'tr' ? `Modül · Faz 4 · ${allCases.length} vaka` : `Modul · Faza 4 · ${allCases.length} hal`}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              {copy.title}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">{copy.subtitle}</p>
          </div>

          <div className="inline-flex flex-wrap rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-950">
            <button
              type="button"
              onClick={() => setViewTab('hub')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                viewTab === 'hub'
                  ? 'bg-[#0B2341] text-white dark:bg-[#1E72C6]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {copy.hubTab}
            </button>
            <button
              type="button"
              onClick={() => setViewTab('ecg')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                viewTab === 'ecg'
                  ? 'bg-[#0B2341] text-white dark:bg-[#1E72C6]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {copy.ecgTab}
            </button>
            <button
              type="button"
              onClick={() => setViewTab('db')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors inline-flex items-center gap-1.5 ${
                viewTab === 'db'
                  ? 'bg-[#0B2341] text-white dark:bg-[#1E72C6]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              {copy.dbTab}
            </button>
          </div>
        </div>

        {viewTab === 'hub' && (
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-950">
              <button
                type="button"
                onClick={() => setMode('practice')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  mode === 'practice'
                    ? 'bg-emerald-700 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {copy.practiceMode}
              </button>
              <button
                type="button"
                onClick={() => setMode('exam')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  mode === 'exam'
                    ? 'bg-rose-700 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {copy.examMode}
              </button>
            </div>

            <button
              type="button"
              onClick={startRandom}
              className="px-4 py-2 rounded-lg bg-[#0B2341] hover:bg-[#13355f] dark:bg-[#1E72C6] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              {copy.randomBtn}
            </button>

            {savedSession && (
              <button
                type="button"
                onClick={() => setActiveSession(savedSession)}
                className="px-4 py-2 rounded-lg border border-[#1E72C6] text-[#0B2341] dark:text-[#60A5FA] hover:bg-blue-50 dark:hover:bg-blue-950/30 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {copy.continueBtn}
              </button>
            )}
            <button
              type="button"
              onClick={() => setBlindCards((b) => !b)}
              className={`px-3 py-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                blindCards
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {blindCards ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {blindCards ? copy.blindCardsOn : copy.blindCardsOff}
            </button>

            <div className="ml-auto flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
              <span className="font-mono font-semibold">
                {copy.completedLabel}: {completedIds.size}/{allCases.length}
              </span>
              {sessionSeenIds.length > 0 && (
                <>
                  <span className="font-mono text-indigo-700 dark:text-indigo-300">
                    {copy.sessionSeenLabel}: {sessionSeenIds.length}
                  </span>
                  <button
                    type="button"
                    onClick={handleResetSessionSeen}
                    className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-300 hover:underline font-semibold cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    {copy.resetSessionSeen}
                  </button>
                </>
              )}
              {completedIds.size > 0 && (
                <button
                  type="button"
                  onClick={handleResetProgress}
                  className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 hover:underline font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {copy.resetHistory}
                </button>
              )}
            </div>
          </div>
        )}
        {randomNotice && viewTab === 'hub' && (
          <div className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">
            {randomNotice}
          </div>
        )}
      </div>

      {viewTab === 'hub' ? (
        <>
          {/* Filters + Case Number Ranges + Random Subsets */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={copy.searchPlaceholder}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1E72C6]"
                />
              </div>

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                <option value="all">{copy.allCategories}</option>
                {CARDIOLOGY_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name[language]}
                  </option>
                ))}
              </select>

              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as 'all' | 'random' | Difficulty)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                <option value="all">{copy.allDifficulties}</option>
                <option value="random">{copy.randomDifficulty}</option>
                <option value="beginner">{copy.diffLabels.beginner}</option>
                <option value="intermediate">{copy.diffLabels.intermediate}</option>
                <option value="advanced">{copy.diffLabels.advanced}</option>
                <option value="expert">{copy.diffLabels.expert}</option>
              </select>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-rose-700 dark:text-rose-400 cursor-pointer px-2">
                <input
                  type="checkbox"
                  checked={emergencyOnly}
                  onChange={(e) => setEmergencyOnly(e.target.checked)}
                />
                {copy.emergencyOnly}
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 cursor-pointer px-2">
                <input
                  type="checkbox"
                  checked={unsolvedOnly}
                  onChange={(e) => setUnsolvedOnly(e.target.checked)}
                />
                {copy.unsolvedOnly}
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              {['all', '1-20', '20-50', '51-75', '76-100'].map((rp) => {
                const active = rangePreset === rp && !subsetIds;
                return (
                  <button
                    key={rp}
                    type="button"
                    onClick={() => {
                      setSubsetIds(null);
                      setSubsetRequested(null);
                      setRangePreset(rp);
                      setRandomNotice(null);
                    }}
                    className={`px-2.5 py-1 rounded-md border font-mono font-semibold cursor-pointer ${
                      active
                        ? 'bg-[#0B2341] text-white border-[#0B2341] dark:bg-[#1E72C6] dark:border-[#1E72C6]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {rp === 'all' ? `${copy.rangeAll} (${allCases.length})` : rp}
                  </button>
                );
              })}

              <div className="inline-flex items-center gap-1 ml-1">
                <input
                  type="number"
                  min={1}
                  max={allCases.length}
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="w-14 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-center"
                />
                <span className="text-slate-400">–</span>
                <input
                  type="number"
                  min={1}
                  max={allCases.length}
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="w-14 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-center"
                />
                <button
                  type="button"
                  onClick={() => {
                    setSubsetIds(null);
                    setSubsetRequested(null);
                    setRangePreset('custom');
                    setRandomNotice(null);
                  }}
                  className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  {copy.applyRange}
                </button>
              </div>

              <div className="inline-flex items-center gap-1.5 ml-auto">
                <span className="text-slate-500 dark:text-slate-400 font-medium">{copy.subsetLabel}</span>
                {[10, 20, 30].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => handleApplySubset(n)}
                    className={`px-2.5 py-1 rounded-md border font-mono font-semibold cursor-pointer ${
                      rangePreset === `subset-${n}`
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            {selectionWarning && (
              <div className="flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{selectionWarning}</span>
              </div>
            )}
          </div>

          {/* 16 Cardiology Categories */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wide flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#1E72C6]" />
              {copy.categoriesTitle} (16)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {CARDIOLOGY_CATEGORIES.map((cat) => {
                const count = allCases.filter((c) => c.categoryId === cat.id).length;
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(active ? 'all' : cat.id)}
                    className={`text-left rounded-lg border p-3.5 transition-colors cursor-pointer space-y-1.5 ${
                      active
                        ? 'border-[#1E72C6] bg-blue-50/50 dark:bg-blue-950/30'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                        {cat.name[language]}
                      </span>
                      <span className="font-mono text-xs font-semibold text-[#1E72C6] shrink-0">
                        {count}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                      {cat.diseases[language].join(' · ')}
                    </p>
                    <p className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                      {cat.guidelineRef}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filtered Cases List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wide">
                {copy.browseCases} ({filteredCases.length})
              </h2>
            </div>

            {filteredCases.length === 0 ? (
              <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                {copy.noResults}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredCases.map((c) => {
                  const rec = progress.completed[c.id];
                  return (
                    <div
                      key={c.id}
                      className={`rounded-lg border bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3 ${
                        rec
                          ? 'border-emerald-300 dark:border-emerald-800/80'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono text-slate-500 dark:text-slate-400">{c.patientId}</span>
                          <div className="flex items-center gap-2">
                            {rec && (
                              <span className="inline-flex items-center gap-1 font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                {rec.bestScore}/100
                              </span>
                            )}
                            <span className="font-medium text-slate-600 dark:text-slate-300">
                              {copy.diffLabels[c.difficulty]}
                            </span>
                          </div>
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {blindCards ? getBlindCaseTitle(c, language) : c.diseaseName[language]}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                          {c.chiefComplaint[language]}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono">
                          <span>{c.age}y</span>
                          <span>·</span>
                          <span>{c.vitals.bpSys}/{c.vitals.bpDia}</span>
                          {c.isEmergency && (
                            <span className="inline-flex items-center gap-0.5 text-rose-700 dark:text-rose-400 font-sans font-semibold">
                              <AlertTriangle className="w-3 h-3" />
                              {copy.emergency}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => startCase(c)}
                          className="px-3 py-1.5 rounded-md bg-[#0B2341] hover:bg-[#13355f] dark:bg-[#1E72C6] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Play className="w-3 h-3" />
                          {rec ? copy.replayBtn : copy.startCase}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      ) : viewTab === 'db' ? (
        <CardiologyDbManager
          lang={language}
          cases={allCases}
          completedMap={progress.completed}
          overrides={overrides}
          labRefs={labRefs}
          onSaveOverrides={handleSaveOverrides}
          onSaveLabRefs={handleSaveLabRefs}
          onResetLabRefs={handleResetLabRefs}
          onOpenCase={(c, blind) => startCase(c, blind)}
        />
      ) : (
        /* Dedicated Standalone ECG Laboratory */
        <div className="space-y-5">
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-[#1E72C6]" />
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">{copy.ecgLabTitle}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">{copy.ecgLabSubtitle}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ECG_LAB_PRESETS.map((preset) => {
                const active = labPreset.pattern === preset.pattern;
                return (
                  <button
                    key={preset.pattern}
                    type="button"
                    onClick={() => {
                      setLabPreset(preset);
                      setLabAnswers({});
                      setLabSubmitted(false);
                    }}
                    className={`text-left px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#0B2341] text-white border-[#0B2341] dark:bg-[#1E72C6] dark:border-[#1E72C6]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {preset.label[language]}
                  </button>
                );
              })}
            </div>
          </div>

          <EcgViewer
            pattern={labPreset.pattern}
            hr={labPreset.hr > 0 ? labPreset.hr : undefined}
            interpretation={labSubmitted ? labPreset.note[language] : undefined}
            language={language}
            darkMode={darkMode}
          />

          <CardiologyEcgQuiz
            language={language}
            answerKey={labPreset.answerKey}
            answers={labAnswers}
            onChange={setLabAnswers}
            revealFeedback={true}
            submitted={labSubmitted}
            onSubmit={() => setLabSubmitted(true)}
            description={labPreset.note[language]}
          />
        </div>
      )}
    </div>
  );
}
