import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  FlaskConical,
  HeartPulse,
  MessageSquare,
  Pill,
  Plus,
  Send,
  Stethoscope,
  Trash2,
  Trophy,
  UserCheck,
} from 'lucide-react';
import type { ChatMessage, DifferentialItem, Language, SimulationRecord } from '../types/medsim';
import {
  CARDIO_INSTRUMENTAL_CATALOG,
  CARDIO_LAB_CATALOG,
  type CardioExamSystem,
  type CardioLabItem,
  type CardiologyCase,
} from '../data/cardiologyCategories';
import { EcgViewer } from './EcgViewer';
import { ImagingViewer } from './ImagingViewer';
import { CardiologyEcgQuiz, type EcgQuizAnswers } from './CardiologyEcgQuiz';
import { evaluateCardioSimulation } from '../utils/scoringEngine';
import { CardiologyDetailedReport } from './CardiologyDetailedReport';

export type CardioMode = 'practice' | 'exam';
export type CardioSimTab =
  | 'admission'
  | 'anamnesis'
  | 'exam'
  | 'diagnostics'
  | 'diagnosis'
  | 'treatment'
  | 'report';

export interface CardioDiagnosticLogEntry {
  id: string;
  itemId: string;
  kind: 'lab' | 'instrumental';
  label: string;
  orderedAt: string;
}

export interface CardioStructuredNotes {
  hpi: string;
  pain: string;
  pmh: string;
  medications: string;
  allergies: string;
  family: string;
  social: string;
  risk_factors: string;
}

export interface CardioTreatmentPlan {
  immediateActions: string;
  medications: string;
  interventions: string;
  monitoring: string;
  furtherTests: string;
  disposition: string;
  consultation: string;
  contraindications: string;
}

export interface CardioSessionState {
  caseId: string;
  mode: CardioMode;
  blindMode?: boolean;
  startedAt: number;
  activeTab: CardioSimTab;
  chatMessages: ChatMessage[];
  askedDomains: string[];
  structuredNotes: CardioStructuredNotes;
  performedExams: CardioExamSystem[];
  orderedLabs: string[];
  orderedInstrumental: string[];
  diagnosticLog: CardioDiagnosticLogEntry[];
  ecgQuizAnswers: EcgQuizAnswers;
  ecgQuizSubmitted: boolean;
  differentials: DifferentialItem[];
  primaryDiagnosis: string;
  severity: string;
  supportingFindings: string;
  diagnosticCriteriaInput: string;
  diagnosisSubmitted: boolean;
  treatment: CardioTreatmentPlan;
  completedRecord?: SimulationRecord;
}

export function createInitialCardioSession(c: CardiologyCase, mode: CardioMode, blindMode: boolean = false): CardioSessionState {
  return {
    caseId: c.id,
    mode,
    blindMode,
    startedAt: Date.now(),
    activeTab: 'admission',
    chatMessages: [],
    askedDomains: [],
    structuredNotes: {
      hpi: '',
      pain: '',
      pmh: '',
      medications: '',
      allergies: '',
      family: '',
      social: '',
      risk_factors: '',
    },
    performedExams: [],
    orderedLabs: [],
    orderedInstrumental: [],
    diagnosticLog: [],
    ecgQuizAnswers: {},
    ecgQuizSubmitted: false,
    differentials: [],
    primaryDiagnosis: '',
    severity: '',
    supportingFindings: '',
    diagnosticCriteriaInput: '',
    diagnosisSubmitted: false,
    treatment: {
      immediateActions: '',
      medications: '',
      interventions: '',
      monitoring: '',
      furtherTests: '',
      disposition: '',
      consultation: '',
      contraindications: '',
    },
  };
}

interface CardiologySimulationProps {
  language: Language;
  darkMode: boolean;
  clinicalCase: CardiologyCase;
  session: CardioSessionState;
  labRefs?: CardioLabItem[];
  onUpdateSession: (updater: (prev: CardioSessionState) => CardioSessionState) => void;
  onExit: () => void;
  onCompleteRecord: (record: SimulationRecord) => void;
}

const EXAM_SYSTEM_LIST: CardioExamSystem[] = [
  'general',
  'pulse',
  'blood_pressure',
  'heart_auscultation',
  'lung_auscultation',
  'jvp',
  'peripheral_edema',
  'cardiac_percussion',
];

const UI = {
  az: {
    back: 'Kardiologiyaya qayıt',
    practice: 'Təcrübə rejimi',
    exam: 'İmtahan rejimi',
    tabs: {
      admission: 'Qəbul',
      anamnesis: 'Anamnez',
      exam: 'Müayinə',
      diagnostics: 'Diaqnostika və EKQ',
      diagnosis: 'Diaqnoz',
      treatment: 'Müalicə',
      report: 'Hesabat',
    },
    admissionTitle: 'İlkin pasiyent qəbulu',
    patientId: 'Pasiyent ID',
    ageSex: 'Yaş / Cins',
    male: 'Kişi',
    female: 'Qadın',
    arrival: 'Qəbul saatı',
    generalCond: 'Ümumi vəziyyət',
    consciousness: 'Şüur səviyyəsi',
    chiefComplaint: 'Əsas şikayət',
    vitals: 'İlkin həyati göstəricilər',
    admissionHint: 'Diaqnoz qəsdən gizlədilir. Anamnez, müayinə və diaqnostika mərhələlərindən istifadə edin.',
    nextAnamnesis: 'Anamnezə keç',
    chatTitle: 'Pasiyentlə söhbət (AI)',
    chatPlaceholder: 'Pasiyentə sualınızı yazın...',
    send: 'Göndər',
    thinking: 'Pasiyent cavab verir...',
    quickQuestionsLabel: 'Sürətli anamnez sualları',
    quickQuestions: [
      { id: 'q1', domain: 'pain', text: 'Ağrının xarakteri və şiddəti necədir?' },
      { id: 'q2', domain: 'hpi', text: 'Şikayətləriniz nə vaxt və necə başladı?' },
      { id: 'q3', domain: 'pain', text: 'Ağrı hara yayılır?' },
      { id: 'q4', domain: 'ros', text: 'Başqa yanaşı əlamətləriniz varmı (təngnəfəslik, tər, ürəkbulanma)?' },
      { id: 'q5', domain: 'pmh', text: 'Əvvəllər hansı xəstəlikləriniz olub?' },
      { id: 'q6', domain: 'medications', text: 'Hazırda hansı dərmanları qəbul edirsiniz?' },
      { id: 'q7', domain: 'allergies', text: 'Hər hansı dərmana allergiyanız varmı?' },
      { id: 'q8', domain: 'family', text: 'Ailənizdə ürək xəstəliyi və ya qəfil ölüm olubmu?' },
      { id: 'q9', domain: 'social', text: 'Siqaret və ya alkoqol qəbul edirsinizmi?' },
      { id: 'q10', domain: 'pmh', text: 'Şəkərli diabetiniz varmı?' },
      { id: 'q11', domain: 'pmh', text: 'Yüksək arterial təzyiqiniz varmı?' },
    ],
    structuredTitle: 'Strukturlaşdırılmış anamnez qeydləri',
    completeness: 'Tamlıq',
    notesFields: {
      hpi: 'Hazırkı xəstəlik tarixçəsi',
      pain: 'Ağrı xüsusiyyətləri',
      pmh: 'Keçirilmiş xəstəliklər',
      medications: 'Dərman anamnezi',
      allergies: 'Allergiya',
      family: 'Ailə anamnezi',
      social: 'Sosial anamnez',
      risk_factors: 'Ürək-damar risk amilləri',
    },
    examTitle: 'Kardioloji fiziki müayinə (8 sistem)',
    examNames: {
      general: 'Ümumi baxış',
      pulse: 'Nəbz müayinəsi',
      blood_pressure: 'Arterial təzyiq (hər iki qol)',
      heart_auscultation: 'Ürək auskultasiyası',
      lung_auscultation: 'Ağciyər auskultasiyası',
      jvp: 'Boyun venaları (JVP)',
      peripheral_edema: 'Periferik ödemlər',
      cardiac_percussion: 'Ürəyin perkussiyası',
    },
    performExam: 'Müayinə et',
    performed: 'İcra edildi',
    labTitle: 'Kardiologiya laboratoriyası',
    instTitle: 'İnstrumental müayinələr (8 test)',
    orderSelected: 'Seçilənləri təyin et',
    resultsTitle: 'Nəticələr cədvəli',
    logTitle: 'Təyinat tarixçəsi',
    colTest: 'Test',
    colValue: 'Nəticə',
    colRef: 'Norma',
    colStatus: 'Status',
    colNote: 'Şərh',
    notSetValue: 'Təyin edilməyib',
    notSetNote: 'Bu klinik hal üçün bu göstərici təyin edilməyib.',
    statusLabels: {
      normal: 'Normal',
      high: 'Yüksək',
      low: 'Aşağı',
      critical: 'Kritik',
      abnormal: 'Anormal',
    },
    diffTitle: 'Diferensial diaqnoz',
    diffPlaceholder: 'Mümkün diaqnozu yazın...',
    addDiff: 'Əlavə et',
    probHigh: 'Yüksək ehtimal',
    probMed: 'Orta ehtimal',
    probLow: 'Aşağı ehtimal',
    finalTitle: 'Yekun diaqnoz təqdimatı',
    primaryDiag: 'Əsas diaqnoz',
    severityLabel: 'Ağırlıq dərəcəsi',
    findingsLabel: 'Dəstəkləyici tapıntılar',
    criteriaLabel: 'Diaqnostik meyarlar',
    submitDiag: 'Diaqnozu təqdim et',
    groundTruth: 'Doğru diaqnoz',
    diffExplain: 'Diferensial diaqnozların izahı',
    examDeferred: 'İmtahan rejimində doğru cavab yekun hesabatda göstəriləcək.',
    treatTitle: 'Müalicə və klinik idarəetmə planı',
    treatFields: {
      immediateActions: 'Təcili ilkin tədbirlər',
      medications: 'Dərmanlar və dozalar',
      interventions: 'İnvaziv/cərrahi müdaxilələr',
      monitoring: 'Monitorinq',
      furtherTests: 'Əlavə müayinələr',
      disposition: 'Hospitalizasiya / Şöbə',
      consultation: 'Mütəxəssis konsultasiyası',
      contraindications: 'Əks-göstərişlər',
    },
    finishBtn: 'Simulyasiyanı bitir və qiymətləndir',
    reportTitle: 'Yekun qiymətləndirmə hesabatı (100 bal)',
    totalScore: 'Ümumi bal',
    categories: {
      anamnesis: 'Anamnez (20)',
      exam: 'Fiziki müayinə (15)',
      diagnostics: 'Diaqnostika seçimi (15)',
      differential: 'Diferensial (15)',
      diagnosis: 'Yekun diaqnoz (20)',
      treatment: 'Müalicə planı (15)',
    },
    ecgBonus: 'EKQ təhlili dəqiqliyi',
    refPlanTitle: 'İstinad müalicə protokolu',
    criticalWarnings: 'Kritik təhlükəsizlik xətaları',
    missedItems: 'Buraxılmış vacib addımlar',
    unnecessaryTests: 'Əlavə/zəruri olmayan testlər',
    references: 'Klinik mənbələr',
    practiceHint: 'İpucu (Təcrübə rejimi)',
  },
  tr: {
    back: 'Kardiyolojiye dön',
    practice: 'Pratik modu',
    exam: 'Sınav modu',
    tabs: {
      admission: 'Kabul',
      anamnesis: 'Anamnez',
      exam: 'Muayene',
      diagnostics: 'Tanı ve EKG',
      diagnosis: 'Tanı',
      treatment: 'Tedavi',
      report: 'Rapor',
    },
    admissionTitle: 'İlk hasta kabulü',
    patientId: 'Hasta ID',
    ageSex: 'Yaş / Cinsiyet',
    male: 'Erkek',
    female: 'Kadın',
    arrival: 'Başvuru saati',
    generalCond: 'Genel durum',
    consciousness: 'Bilinç düzeyi',
    chiefComplaint: 'Başlıca şikayet',
    vitals: 'İlk yaşamsal bulgular',
    admissionHint: 'Tanı gizli tutulur. Anamnez, muayene ve tanı sekmeleriyle ilerleyin.',
    nextAnamnesis: 'Anamneze geç',
    chatTitle: 'Hasta görüşmesi (AI)',
    chatPlaceholder: 'Hastaya sorunuzu yazın...',
    send: 'Gönder',
    thinking: 'Hasta yanıtlıyor...',
    quickQuestionsLabel: 'Hızlı anamnez soruları',
    quickQuestions: [
      { id: 'q1', domain: 'pain', text: 'Ağrının karakteri ve şiddeti nasıl?' },
      { id: 'q2', domain: 'hpi', text: 'Şikayetleriniz ne zaman ve nasıl başladı?' },
      { id: 'q3', domain: 'pain', text: 'Ağrı nereye yayılıyor?' },
      { id: 'q4', domain: 'ros', text: 'Eşlik eden başka şikayetiniz var mı (nefes darlığı, terleme, bulantı)?' },
      { id: 'q5', domain: 'pmh', text: 'Daha önce geçirdiğiniz hastalıklar var mı?' },
      { id: 'q6', domain: 'medications', text: 'Düzenli kullandığınız ilaçlar neler?' },
      { id: 'q7', domain: 'allergies', text: 'Bilinen bir ilaç alerjiniz var mı?' },
      { id: 'q8', domain: 'family', text: 'Ailenizde kalp hastalığı veya ani ölüm var mı?' },
      { id: 'q9', domain: 'social', text: 'Sigara veya alkol kullanıyor musunuz?' },
      { id: 'q10', domain: 'pmh', text: 'Şeker hastalığınız (diyabet) var mı?' },
      { id: 'q11', domain: 'pmh', text: 'Yüksek tansiyonunuz (hipertansiyon) var mı?' },
    ],
    structuredTitle: 'Yapılandırılmış anamnez notları',
    completeness: 'Tamamlanma',
    notesFields: {
      hpi: 'Hastalık öyküsü',
      pain: 'Ağrı özellikleri',
      pmh: 'Özgeçmiş',
      medications: 'İlaç öyküsü',
      allergies: 'Alerjiler',
      family: 'Aile öyküsü',
      social: 'Sosyal öykü',
      risk_factors: 'Kardiyovasküler risk faktörleri',
    },
    examTitle: 'Kardiyolojik fizik muayene (8 sistem)',
    examNames: {
      general: 'Genel inspeksiyon',
      pulse: 'Nabız muayenesi',
      blood_pressure: 'Kan basıncı (iki kol)',
      heart_auscultation: 'Kalp oskültasyonu',
      lung_auscultation: 'Akciğer oskültasyonu',
      jvp: 'Juguler venöz basınç (JVP)',
      peripheral_edema: 'Periferik ödem',
      cardiac_percussion: 'Kalp perküsyonu',
    },
    performExam: 'Muayene et',
    performed: 'Yapıldı',
    labTitle: 'Kardiyoloji laboratuvarı',
    instTitle: 'Görüntüleme / enstrümantal (8 test)',
    orderSelected: 'Seçilenleri iste',
    resultsTitle: 'Sonuç tablosu',
    logTitle: 'Tetkik istem geçmişi',
    colTest: 'Test',
    colValue: 'Sonuç',
    colRef: 'Referans',
    colStatus: 'Durum',
    colNote: 'Yorum',
    notSetValue: 'Belirlenmedi',
    notSetNote: 'Bu klinik vaka için bu parametre belirlenmedi.',
    statusLabels: {
      normal: 'Normal',
      high: 'Yüksek',
      low: 'Düşük',
      critical: 'Kritik',
      abnormal: 'Anormal',
    },
    diffTitle: 'Ayırıcı tanı',
    diffPlaceholder: 'Olası tanı yazın...',
    addDiff: 'Ekle',
    probHigh: 'Yüksek olasılık',
    probMed: 'Orta olasılık',
    probLow: 'Düşük olasılık',
    finalTitle: 'Final tanı sunumu',
    primaryDiag: 'Ana tanı',
    severityLabel: 'Ağırlık / şiddet',
    findingsLabel: 'Destekleyici bulgular',
    criteriaLabel: 'Tanı kriterleri',
    submitDiag: 'Tanıyı gönder',
    groundTruth: 'Doğru tanı',
    diffExplain: 'Ayırıcı tanı açıklaması',
    examDeferred: 'Sınav modunda doğru yanıt final raporda gösterilecektir.',
    treatTitle: 'Tedavi ve klinik yönetim planı',
    treatFields: {
      immediateActions: 'Acil ilk müdahaleler',
      medications: 'İlaçlar ve dozlar',
      interventions: 'Girişimsel/cerrahi işlemler',
      monitoring: 'Monitörizasyon',
      furtherTests: 'İleri tetkikler',
      disposition: 'Yatış / Bölüm',
      consultation: 'Uzman konsültasyonu',
      contraindications: 'Kontrendikasyonlar',
    },
    finishBtn: 'Simülasyonu bitir ve puanla',
    reportTitle: 'Final değerlendirme raporu (100 puan)',
    totalScore: 'Toplam puan',
    categories: {
      anamnesis: 'Anamnez (20)',
      exam: 'Fizik muayene (15)',
      diagnostics: 'Tanısal seçim (15)',
      differential: 'Ayırıcı tanı (15)',
      diagnosis: 'Final tanı (20)',
      treatment: 'Tedavi planı (15)',
    },
    ecgBonus: 'EKG yorum doğruluğu',
    refPlanTitle: 'Referans tedavi protokolü',
    criticalWarnings: 'Kritik güvenlik hataları',
    missedItems: 'Kaçırılan önemli adımlar',
    unnecessaryTests: 'Gereksiz / ek testler',
    references: 'Klinik kaynaklar',
    practiceHint: 'İpucu (Pratik modu)',
  },
};



export function CardiologySimulation({
  language,
  darkMode,
  clinicalCase: c,
  session,
  labRefs,
  onUpdateSession,
  onExit,
  onCompleteRecord,
}: CardiologySimulationProps) {
  const ui = UI[language];
  const activeLabCatalog = labRefs && labRefs.length > 0 ? labRefs : CARDIO_LAB_CATALOG;
  const [questionInput, setQuestionInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const [pendingLabs, setPendingLabs] = useState<string[]>([]);
  const [pendingInst, setPendingInst] = useState<string[]>([]);
  const [diffInput, setDiffInput] = useState('');
  const [diffProb, setDiffProb] = useState<'high' | 'medium' | 'low'>('medium');

  const isPractice = session.mode === 'practice';
  const revealFeedback = isPractice || session.activeTab === 'report';
  const revealEcgFeedback = session.activeTab === 'report' || (isPractice && session.ecgQuizSubmitted);

  const sendQuestion = async (text: string, fallbackDomain?: string) => {
    const clean = text.trim();
    if (!clean || chatLoading) return;
    setChatError('');
    const doctorMsg: ChatMessage = {
      id: `doc-${Date.now()}`,
      role: 'doctor',
      text: clean,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    onUpdateSession((prev) => ({
      ...prev,
      chatMessages: [...prev.chatMessages, doctorMsg],
      askedDomains:
        fallbackDomain && !prev.askedDomains.includes(fallbackDomain)
          ? [...prev.askedDomains, fallbackDomain]
          : prev.askedDomains,
    }));
    setQuestionInput('');
    setChatLoading(true);

    try {
      const resp = await fetch('/api/patient-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          question: clean,
          history: session.chatMessages.slice(-16).map((m) => ({ role: m.role, text: m.text })),
          caseContext: {
            patientName: c.patientName,
            age: c.age,
            sex: c.sex,
            chiefComplaint: c.chiefComplaint[language],
            facts: {
              hpi: c.patientFacts.hpi[language],
              pain: c.patientFacts.pain[language],
              pmh: c.patientFacts.pmh[language],
              surgical: c.patientFacts.surgical[language],
              medications: c.patientFacts.medications[language],
              allergies: c.patientFacts.allergies[language],
              family: c.patientFacts.family[language],
              social: c.patientFacts.social[language],
              risk_factors: c.patientFacts.risk_factors[language],
              ros: c.patientFacts.ros[language],
            },
          },
        }),
      });
      const data = (await resp.json()) as { reply?: string; coveredDomains?: string[]; error?: string };
      if (!resp.ok || !data.reply) {
        setChatError(
          data.error ||
            (language === 'tr'
              ? 'AI hasta yanıtı alınamadı. Lütfen GEMINI_API_KEY yapılandırmasını kontrol edin.'
              : 'AI pasiyent cavabı alınmadı. Zəhmət olmasa GEMINI_API_KEY konfiqurasiyasını yoxlayın.')
        );
        return;
      }

      const patientMsg: ChatMessage = {
        id: `pat-${Date.now()}`,
        role: 'patient',
        text: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      onUpdateSession((prev) => {
        const merged = new Set(prev.askedDomains);
        (data.coveredDomains ?? []).forEach((d) => merged.add(d));
        return {
          ...prev,
          chatMessages: [...prev.chatMessages, patientMsg],
          askedDomains: Array.from(merged),
        };
      });
    } catch {
      setChatError(
        language === 'tr'
          ? 'Sunucu bağlantısı kurulamadı. Yapılandırılmış anamnez notları ve vaka bulgularıyla devam edebilirsiniz.'
          : 'Server bağlantısı qurulmadı. Strukturlaşdırılmış anamnez və lokal tapıntılarla davam edə bilərsiniz.'
      );
    } finally {
      setChatLoading(false);
    }
  };

  const orderBatchTests = () => {
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    onUpdateSession((prev) => {
      const nextLabs = Array.from(new Set([...prev.orderedLabs, ...pendingLabs]));
      const nextInst = Array.from(new Set([...prev.orderedInstrumental, ...pendingInst]));
      const newLogs: CardioDiagnosticLogEntry[] = [
        ...pendingLabs
          .filter((id) => !prev.orderedLabs.includes(id))
          .map((id) => ({
            id: `log-l-${id}-${Date.now()}`,
            itemId: id,
            kind: 'lab' as const,
            label: CARDIO_LAB_CATALOG.find((x) => x.id === id)?.name[language] ?? id,
            orderedAt: now,
          })),
        ...pendingInst
          .filter((id) => !prev.orderedInstrumental.includes(id))
          .map((id) => ({
            id: `log-i-${id}-${Date.now()}`,
            itemId: id,
            kind: 'instrumental' as const,
            label: CARDIO_INSTRUMENTAL_CATALOG.find((x) => x.id === id)?.name[language] ?? id,
            orderedAt: now,
          })),
      ];
      return {
        ...prev,
        orderedLabs: nextLabs,
        orderedInstrumental: nextInst,
        diagnosticLog: [...newLogs, ...prev.diagnosticLog],
      };
    });
    setPendingLabs([]);
    setPendingInst([]);
  };

  const evalInput = {
    chatMessages: session.chatMessages,
    askedDomains: session.askedDomains,
    structuredNotes: session.structuredNotes as unknown as Record<string, string>,
    performedExams: session.performedExams,
    orderedLabs: session.orderedLabs,
    orderedInstrumental: session.orderedInstrumental,
    ecgQuizAnswers: session.ecgQuizAnswers,
    ecgQuizSubmitted: session.ecgQuizSubmitted,
    differentials: session.differentials,
    primaryDiagnosis: session.primaryDiagnosis,
    severity: session.severity,
    supportingFindings: session.supportingFindings,
    diagnosticCriteriaInput: session.diagnosticCriteriaInput,
    treatment: session.treatment,
  };

  const handleFinishSimulation = () => {
    const { breakdown } = evaluateCardioSimulation(c, evalInput, language);
    const record: SimulationRecord = {
      id: `cardio-${c.id}-${Date.now()}`,
      caseId: c.id,
      caseTitle: c.title,
      specialtyId: 'cardiology',
      completedAt: new Date().toISOString(),
      durationSec: Math.max(10, Math.round((Date.now() - session.startedAt) / 1000)),
      score: breakdown.total,
      isCorrect: breakdown.isCorrect,
      mode: session.mode === 'exam' ? 'exam' : 'clinical',
      breakdown: { ...breakdown, formulaVerified: true },
    };
    onUpdateSession((prev) => ({ ...prev, activeTab: 'report', completedRecord: record }));
    onCompleteRecord(record);
  };

  const liveEvaluation = evaluateCardioSimulation(c, evalInput, language);
  const anamnesisCompleteness = Math.round(
    ((Object.keys(session.structuredNotes) as (keyof CardioStructuredNotes)[]).filter(
      (k) => session.structuredNotes[k].trim().length > 2
    ).length /
      8) *
      100
  );

  const tabItems: { id: CardioSimTab; label: string; icon: typeof HeartPulse }[] = [
    { id: 'admission', label: ui.tabs.admission, icon: UserCheck },
    { id: 'anamnesis', label: ui.tabs.anamnesis, icon: MessageSquare },
    { id: 'exam', label: ui.tabs.exam, icon: Stethoscope },
    { id: 'diagnostics', label: ui.tabs.diagnostics, icon: FlaskConical },
    { id: 'diagnosis', label: ui.tabs.diagnosis, icon: ClipboardList },
    { id: 'treatment', label: ui.tabs.treatment, icon: Pill },
    { id: 'report', label: ui.tabs.report, icon: Trophy },
  ];

  return (
    <div className="space-y-5">
      {/* Compact Session Header */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onExit}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono font-semibold text-[#0B2341] dark:text-[#60A5FA]">{c.patientId}</span>
              <span>·</span>
              <span>{isPractice ? ui.practice : ui.exam}</span>
              {session.blindMode && (
                <>
                  <span>·</span>
                  <span className="font-semibold text-indigo-700 dark:text-indigo-400">
                    {language === 'tr' ? 'Kör mod (tanı gizli)' : 'Kor rejim (diaqnoz gizli)'}
                  </span>
                </>
              )}
              {c.isEmergency && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-400 font-semibold">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {language === 'tr' ? 'Acil vaka' : 'Təcili hal'}
                  </span>
                </>
              )}
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">
              {c.age} {language === 'tr' ? 'y' : 'y'} · {c.sex === 'male' ? ui.male : ui.female} — {c.chiefComplaint[language]}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-200">
          <div>
            <span className="text-slate-400 mr-1">TA</span>
            <span className="font-semibold">{c.vitals.bpSys}/{c.vitals.bpDia}</span>
          </div>
          <div>
            <span className="text-slate-400 mr-1">HR</span>
            <span className="font-semibold">{c.vitals.hr}</span>
          </div>
          <div>
            <span className="text-slate-400 mr-1">SpO2</span>
            <span className="font-semibold">{c.vitals.spo2}%</span>
          </div>
        </div>
      </div>

      {/* Horizontal Step Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {tabItems.map((tab) => {
          const Icon = tab.icon;
          const active = session.activeTab === tab.id;
          const lockedReport = tab.id === 'report' && !isPractice && !session.completedRecord;
          return (
            <button
              key={tab.id}
              type="button"
              disabled={lockedReport}
              title={lockedReport ? ui.examDeferred : undefined}
              onClick={() => {
                if (lockedReport) return;
                onUpdateSession((prev) => ({ ...prev, activeTab: tab.id }));
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 border transition-colors ${
                lockedReport
                  ? 'opacity-50 cursor-not-allowed bg-slate-100 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-700'
                  : active
                  ? 'cursor-pointer bg-[#0B2341] text-white border-[#0B2341] dark:bg-[#1E72C6] dark:border-[#1E72C6]'
                  : 'cursor-pointer bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 1. ADMISSION */}
      {session.activeTab === 'admission' && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-6">
          <div className="flex items-center gap-2">
            <HeartPulse className="w-5 h-5 text-[#1E72C6]" />
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">{ui.admissionTitle}</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 border-y border-slate-200 dark:border-slate-800 py-5 text-sm">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{ui.patientId}</p>
              <p className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">{c.patientId}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{ui.ageSex}</p>
              <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                {c.age} · {c.sex === 'male' ? ui.male : ui.female}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{ui.arrival}</p>
              <p className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">{c.arrivalTime}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{ui.generalCond}</p>
              <p className="font-medium text-slate-900 dark:text-white mt-0.5">{c.generalCondition[language]}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{ui.consciousness}</p>
              <p className="font-medium text-slate-900 dark:text-white mt-0.5">{c.consciousness[language]}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{ui.chiefComplaint}</p>
              <p className="font-semibold text-slate-900 dark:text-white mt-0.5">{c.chiefComplaint[language]}</p>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{ui.vitals}</h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label: 'TA (mmHg)', val: `${c.vitals.bpSys}/${c.vitals.bpDia}`, warn: c.vitals.bpSys < 95 || c.vitals.bpSys > 180 },
                { label: language === 'tr' ? 'HR (/dk)' : 'HR (/dəq)', val: String(c.vitals.hr), warn: c.vitals.hr < 50 || c.vitals.hr > 110 },
                { label: language === 'tr' ? 'RR (/dk)' : 'RR (/dəq)', val: String(c.vitals.rr), warn: c.vitals.rr > 22 },
                { label: 'SpO2 (%)', val: `${c.vitals.spo2}%`, warn: c.vitals.spo2 < 93 },
                { label: 'Temp (°C)', val: `${c.vitals.temp.toFixed(1)}`, warn: c.vitals.temp >= 38.0 },
                { label: ui.arrival, val: c.arrivalTime, warn: false },
              ].map((v, idx) => (
                <div
                  key={idx}
                  className={`rounded-lg border px-3 py-2.5 ${
                    v.warn
                      ? 'border-rose-300 bg-rose-50/70 dark:border-rose-800 dark:bg-rose-950/30'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40'
                  }`}
                >
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{v.label}</p>
                  <p className="font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-white mt-0.5">{v.val}</p>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">{ui.admissionHint}</p>

          <button
            type="button"
            onClick={() => onUpdateSession((prev) => ({ ...prev, activeTab: 'anamnesis' }))}
            className="px-5 py-2.5 rounded-lg bg-[#0B2341] hover:bg-[#13355f] dark:bg-[#1E72C6] dark:hover:bg-[#1860a8] text-white text-sm font-semibold cursor-pointer"
          >
            {ui.nextAnamnesis}
          </button>
        </div>
      )}

      {/* 2. ANAMNESIS & AI PATIENT CHAT */}
      {session.activeTab === 'anamnesis' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{ui.chatTitle}</h3>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {session.askedDomains.length}/{c.essentialAnamnesis.length}
              </span>
            </div>

            <div className="p-4 space-y-3 min-h-[260px] max-h-[380px] overflow-y-auto">
              {session.chatMessages.length === 0 && (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
                  {language === 'tr'
                    ? 'Aşağıdaki hızlı sorulardan birini seçin veya kendi sorunuzu yazın.'
                    : 'Aşağıdakı sürətli suallardan birini seçin və ya öz sualınızı yazın.'}
                </p>
              )}
              {session.chatMessages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === 'doctor' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
                      m.role === 'doctor'
                        ? 'bg-[#0B2341] text-white dark:bg-[#1E72C6]'
                        : 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                    }`}
                  >
                    <p>{m.text}</p>
                    <p className="text-[10px] opacity-70 mt-1">{m.timestamp}</p>
                  </div>
                </div>
              ))}
              {chatLoading && (
                <p className="text-xs text-slate-500 dark:text-slate-400 italic">{ui.thinking}</p>
              )}
            </div>

            {chatError && (
              <div className="mx-4 mb-3 rounded-lg border border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{chatError}</span>
              </div>
            )}

            <div className="px-4 pb-3 border-t border-slate-200 dark:border-slate-800 pt-3 space-y-2">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{ui.quickQuestionsLabel}</p>
              <div className="flex flex-wrap gap-1.5">
                {ui.quickQuestions.map((qq) => (
                  <button
                    key={qq.id}
                    type="button"
                    disabled={chatLoading}
                    onClick={() => sendQuestion(qq.text, qq.domain)}
                    className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] text-slate-700 dark:text-slate-200 hover:border-[#1E72C6] cursor-pointer disabled:opacity-50"
                  >
                    {qq.text}
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendQuestion(questionInput);
              }}
              className="p-3 border-t border-slate-200 dark:border-slate-800 flex gap-2"
            >
              <input
                type="text"
                value={questionInput}
                onChange={(e) => setQuestionInput(e.target.value)}
                placeholder={ui.chatPlaceholder}
                className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1E72C6]"
              />
              <button
                type="submit"
                disabled={chatLoading || !questionInput.trim()}
                className="px-4 py-2 rounded-lg bg-[#0B2341] hover:bg-[#13355f] dark:bg-[#1E72C6] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{ui.send}</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{ui.structuredTitle}</h3>
              <span className="text-xs font-mono tabular-nums font-semibold text-[#1E72C6]">
                {ui.completeness}: {anamnesisCompleteness}%
              </span>
            </div>
            {(Object.keys(ui.notesFields) as (keyof CardioStructuredNotes)[]).map((key) => (
              <div key={key} className="space-y-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {ui.notesFields[key]}
                </label>
                <textarea
                  rows={2}
                  value={session.structuredNotes[key]}
                  onChange={(e) =>
                    onUpdateSession((prev) => ({
                      ...prev,
                      structuredNotes: { ...prev.structuredNotes, [key]: e.target.value },
                      askedDomains: prev.askedDomains.includes(key) ? prev.askedDomains : [...prev.askedDomains, key],
                    }))
                  }
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1E72C6]"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. 8-SYSTEM PHYSICAL EXAMINATION */}
      {session.activeTab === 'exam' && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">{ui.examTitle}</h3>
            <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
              {session.performedExams.length}/8
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {EXAM_SYSTEM_LIST.map((sys) => {
              const done = session.performedExams.includes(sys);
              return (
                <div
                  key={sys}
                  className={`rounded-lg border p-4 space-y-2 transition-colors ${
                    done
                      ? 'border-emerald-300 bg-emerald-50/40 dark:border-emerald-800 dark:bg-emerald-950/20'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">{ui.examNames[sys]}</span>
                    {done ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {ui.performed}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSession((prev) => ({
                            ...prev,
                            performedExams: prev.performedExams.includes(sys)
                              ? prev.performedExams
                              : [...prev.performedExams, sys],
                          }))
                        }
                        className="px-3 py-1 rounded-md bg-[#0B2341] hover:bg-[#13355f] dark:bg-[#1E72C6] text-white text-xs font-semibold cursor-pointer"
                      >
                        {ui.performExam}
                      </button>
                    )}
                  </div>
                  {done && (
                    <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                      {c.examFindings[sys][language]}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. DIAGNOSTICS (18 LABS + 8 INSTRUMENTAL) & ECG QUIZ */}
      {session.activeTab === 'diagnostics' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{ui.labTitle} ({activeLabCatalog.length} test)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeLabCatalog.map((lab) => {
                  const ordered = session.orderedLabs.includes(lab.id);
                  const checked = pendingLabs.includes(lab.id);
                  return (
                    <label
                      key={lab.id}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs cursor-pointer ${
                        ordered
                          ? 'border-emerald-300 bg-emerald-50/40 dark:border-emerald-800 dark:bg-emerald-950/20 text-slate-500'
                          : checked
                          ? 'border-[#1E72C6] bg-blue-50/40 dark:bg-blue-950/20'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <input
                        type="checkbox"
                        disabled={ordered}
                        checked={ordered || checked}
                        onChange={() =>
                          setPendingLabs((prev) =>
                            prev.includes(lab.id) ? prev.filter((x) => x !== lab.id) : [...prev, lab.id]
                          )
                        }
                        className="accent-[#1E72C6]"
                      />
                      <span className="truncate flex-1">{lab.name[language]}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3 flex flex-col">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{ui.instTitle}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {CARDIO_INSTRUMENTAL_CATALOG.map((inst) => {
                  const ordered = session.orderedInstrumental.includes(inst.id);
                  const checked = pendingInst.includes(inst.id);
                  return (
                    <label
                      key={inst.id}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs cursor-pointer ${
                        ordered
                          ? 'border-emerald-300 bg-emerald-50/40 dark:border-emerald-800 dark:bg-emerald-950/20 text-slate-500'
                          : checked
                          ? 'border-[#1E72C6] bg-blue-50/40 dark:bg-blue-950/20'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <input
                        type="checkbox"
                        disabled={ordered}
                        checked={ordered || checked}
                        onChange={() =>
                          setPendingInst((prev) =>
                            prev.includes(inst.id) ? prev.filter((x) => x !== inst.id) : [...prev, inst.id]
                          )
                        }
                        className="accent-[#1E72C6]"
                      />
                      <span className="truncate flex-1">{inst.name[language]}</span>
                    </label>
                  );
                })}
              </div>
              <div className="mt-auto pt-3">
                <button
                  type="button"
                  disabled={pendingLabs.length === 0 && pendingInst.length === 0}
                  onClick={orderBatchTests}
                  className="w-full py-2.5 rounded-lg bg-[#0B2341] hover:bg-[#13355f] dark:bg-[#1E72C6] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                >
                  {ui.orderSelected} ({pendingLabs.length + pendingInst.length})
                </button>
              </div>
            </div>
          </div>

          {/* Results Table */}
          {session.orderedLabs.length > 0 && (
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white">{ui.resultsTitle}</h4>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">{ui.colTest}</th>
                      <th className="px-4 py-2.5 font-medium">{ui.colValue}</th>
                      <th className="px-4 py-2.5 font-medium">{ui.colRef}</th>
                      <th className="px-4 py-2.5 font-medium">{ui.colStatus}</th>
                      <th className="px-4 py-2.5 font-medium">{ui.colNote}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {session.orderedLabs.map((id) => {
                      const def = activeLabCatalog.find((x) => x.id === id);
                      if (!def) return null;
                      const override = c.labResults[id];
                      return (
                        <tr key={id}>
                          <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-white">{def.name[language]}</td>
                          <td className="px-4 py-2.5 font-mono tabular-nums font-semibold">
                            {override ? `${override.value} ${def.unit}` : (
                              <span className="font-sans font-normal text-slate-500 dark:text-slate-400">{ui.notSetValue}</span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-slate-500 dark:text-slate-400">{def.referenceRange}</td>
                          <td className="px-4 py-2.5">
                            {override ? (
                              <span
                                className={`inline-flex items-center gap-1 font-semibold ${
                                  override.status === 'critical'
                                    ? 'text-rose-700 dark:text-rose-400'
                                    : override.status === 'high' || override.status === 'low'
                                    ? 'text-amber-700 dark:text-amber-400'
                                    : 'text-emerald-700 dark:text-emerald-400'
                                }`}
                              >
                                {override.status === 'normal' ? (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                ) : (
                                  <AlertTriangle className="w-3.5 h-3.5" />
                                )}
                                {ui.statusLabels[override.status]}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-medium text-slate-500 dark:text-slate-400">
                                {ui.notSetValue}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                            {override ? override.note[language] : ui.notSetNote}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Instrumental Results + Embedded ECG & Imaging */}
          {session.orderedInstrumental.length > 0 && (
            <div className="space-y-4">
              {session.orderedInstrumental.map((id) => {
                const def = CARDIO_INSTRUMENTAL_CATALOG.find((x) => x.id === id);
                if (!def) return null;
                const res = c.instrumentalResults[id];
                if (id === 'ecg') {
                  return (
                    <div key={id} className="space-y-4">
                      <EcgViewer
                        pattern={c.ecgPattern}
                        hr={c.vitals.hr}
                        caseId={c.id}
                        axis={c.ecgAnswerKey.axis}
                        qWaves={c.ecgAnswerKey.qWaves}
                        measurements={c.ecgMeasurements}
                        showMeasurements={revealEcgFeedback}
                        interpretation={revealEcgFeedback ? c.ecgDescription[language] : undefined}
                        language={language}
                        darkMode={darkMode}
                      />
                      <CardiologyEcgQuiz
                        language={language}
                        answerKey={c.ecgAnswerKey}
                        answers={session.ecgQuizAnswers}
                        onChange={(next) =>
                          onUpdateSession((prev) => ({ ...prev, ecgQuizAnswers: next }))
                        }
                        revealFeedback={revealEcgFeedback}
                        submitted={session.ecgQuizSubmitted}
                        onSubmit={() =>
                          onUpdateSession((prev) => ({ ...prev, ecgQuizSubmitted: true }))
                        }
                        description={revealEcgFeedback ? c.ecgDescription[language] : undefined}
                      />
                    </div>
                  );
                }
                return (
                  <div
                    key={id}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-white">{def.name[language]}</h4>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          res?.status === 'critical'
                            ? 'text-rose-700 dark:text-rose-400'
                            : res?.status === 'abnormal'
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {res?.status && res.status !== 'normal' ? (
                          <AlertTriangle className="w-3.5 h-3.5" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        {ui.statusLabels[res?.status ?? 'normal']}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                      {res?.summary[language] ?? (language === 'tr' ? 'Belirgin patoloji saptanmadı.' : 'Əhəmiyyətli patologiya aşkarlanmadı.')}
                    </p>
                    {res?.imagingKey && res.imagingKey !== 'none' && (
                      <ImagingViewer
                        imagingKey={res.imagingKey}
                        title={def.name[language]}
                        language={language}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Diagnostic History Log */}
          {session.diagnosticLog.length > 0 && (
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
                {ui.logTitle}
              </h4>
              <div className="space-y-1 text-xs max-h-40 overflow-y-auto">
                {session.diagnosticLog.map((entry) => {
                  const localizedLabel =
                    entry.kind === 'lab'
                      ? (activeLabCatalog.find((x) => x.id === entry.itemId)?.name[language] ?? entry.label)
                      : (CARDIO_INSTRUMENTAL_CATALOG.find((x) => x.id === entry.itemId)?.name[language] ?? entry.label);
                  return (
                    <div key={entry.id} className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                      <span>{localizedLabel}</span>
                      <span className="font-mono text-slate-400">{entry.orderedAt}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. DIFFERENTIAL & FINAL DIAGNOSIS */}
      {session.activeTab === 'diagnosis' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">{ui.diffTitle}</h3>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={diffInput}
                onChange={(e) => setDiffInput(e.target.value)}
                placeholder={ui.diffPlaceholder}
                className="flex-1 min-w-[160px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
              <select
                value={diffProb}
                onChange={(e) => setDiffProb(e.target.value as 'high' | 'medium' | 'low')}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-white"
              >
                <option value="high">{ui.probHigh}</option>
                <option value="medium">{ui.probMed}</option>
                <option value="low">{ui.probLow}</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  if (!diffInput.trim()) return;
                  onUpdateSession((prev) => ({
                    ...prev,
                    differentials: [
                      ...prev.differentials,
                      {
                        id: `diff-${Date.now()}`,
                        diagnosis: diffInput.trim(),
                        probability: diffProb,
                        reasoning: '',
                      },
                    ],
                  }));
                  setDiffInput('');
                }}
                className="px-3 py-2 rounded-lg bg-[#0B2341] dark:bg-[#1E72C6] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {ui.addDiff}
              </button>
            </div>

            <div className="space-y-2">
              {session.differentials.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{d.diagnosis}</p>
                    <p className="text-slate-500 dark:text-slate-400">
                      {d.probability === 'high' ? ui.probHigh : d.probability === 'medium' ? ui.probMed : ui.probLow}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSession((prev) => ({
                        ...prev,
                        differentials: prev.differentials.filter((x) => x.id !== d.id),
                      }))
                    }
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {isPractice && (
              <div className="rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50/50 dark:bg-blue-950/20 p-3 text-xs text-blue-900 dark:text-blue-200">
                <p className="font-semibold mb-1">{ui.practiceHint}:</p>
                <p>{c.answerKey.keyFindings[language].slice(0, 2).join(' · ')}</p>
              </div>
            )}
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">{ui.finalTitle}</h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">{ui.primaryDiag}</label>
                <input
                  type="text"
                  value={session.primaryDiagnosis}
                  onChange={(e) => onUpdateSession((prev) => ({ ...prev, primaryDiagnosis: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">{ui.severityLabel}</label>
                <input
                  type="text"
                  value={session.severity}
                  onChange={(e) => onUpdateSession((prev) => ({ ...prev, severity: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">{ui.findingsLabel}</label>
                <textarea
                  rows={2}
                  value={session.supportingFindings}
                  onChange={(e) => onUpdateSession((prev) => ({ ...prev, supportingFindings: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">{ui.criteriaLabel}</label>
                <textarea
                  rows={2}
                  value={session.diagnosticCriteriaInput}
                  onChange={(e) => onUpdateSession((prev) => ({ ...prev, diagnosticCriteriaInput: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <button
                type="button"
                disabled={!session.primaryDiagnosis.trim()}
                onClick={() => onUpdateSession((prev) => ({ ...prev, diagnosisSubmitted: true }))}
                className="px-4 py-2 rounded-lg bg-[#0B2341] dark:bg-[#1E72C6] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
              >
                {ui.submitDiag}
              </button>
            </div>

            {session.diagnosisSubmitted &&
              (isPractice ? (
                <div className="rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20 p-3 space-y-1.5 text-xs">
                  <p className="font-semibold text-emerald-900 dark:text-emerald-200">
                    {ui.groundTruth}: {c.answerKey.primaryDiagnosis[language]} ({c.answerKey.icd10})
                  </p>
                  <p className="text-slate-700 dark:text-slate-300">{c.answerKey.explanation[language]}</p>
                  <p className="font-semibold text-slate-700 dark:text-slate-200 pt-1">{ui.diffExplain}:</p>
                  <p className="text-slate-600 dark:text-slate-300">{c.answerKey.differentialExplanations[language]}</p>
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">{ui.examDeferred}</p>
              ))}
          </div>
        </div>
      )}

      {/* 6. TREATMENT & CLINICAL MANAGEMENT */}
      {session.activeTab === 'treatment' && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">{ui.treatTitle}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(Object.keys(ui.treatFields) as (keyof CardioTreatmentPlan)[]).map((field) => (
              <div key={field} className="space-y-1">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {ui.treatFields[field]}
                </label>
                <textarea
                  rows={2}
                  value={session.treatment[field]}
                  onChange={(e) =>
                    onUpdateSession((prev) => ({
                      ...prev,
                      treatment: { ...prev.treatment, [field]: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>
            ))}
          </div>
          <div className="pt-2">
            <button
              type="button"
              onClick={handleFinishSimulation}
              className="px-5 py-2.5 rounded-lg bg-[#0B2341] hover:bg-[#13355f] dark:bg-[#1E72C6] text-white text-sm font-semibold cursor-pointer inline-flex items-center gap-2"
            >
              <Trophy className="w-4 h-4" />
              {ui.finishBtn}
            </button>
          </div>
        </div>
      )}

      {/* 7. DETAILED 100-POINT SCORING REPORT */}
      {session.activeTab === 'report' && (
        <CardiologyDetailedReport
          language={language}
          clinicalCase={c}
          session={session}
          breakdown={liveEvaluation.breakdown}
          details={liveEvaluation.details}
        />
      )}
    </div>
  );
}
