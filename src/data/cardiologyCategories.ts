import type { EcgPattern, LocalizedList, LocalizedText, Difficulty, VitalSigns, ImagingKey } from '../types/medsim';

export interface CardiologyCategory {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  diseases: LocalizedList;
  guidelineRef: string;
}

export type CardioExamSystem =
  | 'general'
  | 'pulse'
  | 'blood_pressure'
  | 'heart_auscultation'
  | 'lung_auscultation'
  | 'jvp'
  | 'peripheral_edema'
  | 'cardiac_percussion';

export interface EcgAnswerKey {
  hrRange: 'brady' | 'normal' | 'tachy' | 'very_tachy';
  rhythm: 'sinus' | 'afib' | 'flutter' | 'vtach' | 'vfib' | 'av_block' | 'junctional';
  axis: 'normal' | 'left' | 'right' | 'extreme';
  stChange: 'none' | 'elevation' | 'depression' | 'diffuse_concave';
  tWave: 'normal' | 'inverted' | 'peaked' | 'hyperacute';
  qWaves: 'absent' | 'pathological';
  conduction: 'normal' | 'pr_prolonged' | 'mobitz_2' | 'complete_avb' | 'lbbb' | 'wide_qrs';
}

export interface EcgMeasurements {
  rhythm: LocalizedText;
  hrBpm: number;
  axisLabel: LocalizedText;
  axisDeg: number;
  prMs: number | null;
  qrsMs: number;
  qtMs: number;
  qtcMs: number;
  stSegment: LocalizedText;
  tWave: LocalizedText;
  qWaves: LocalizedText;
}

export interface CardioLabItem {
  id: string;
  name: LocalizedText;
  shortName: string;
  unit: string;
  referenceRange: string;
  normalValue: string;
}

export interface CardioInstrumentalItem {
  id: string;
  name: LocalizedText;
  shortName: string;
}

export interface CardiologyCase {
  id: string;
  patientId: string;
  categoryId: string;
  difficulty: Difficulty;
  isEmergency: boolean;
  diseaseName: LocalizedText;
  title: LocalizedText;
  patientName: string;
  age: number;
  sex: 'male' | 'female';
  arrivalTime: string;
  generalCondition: LocalizedText;
  consciousness: LocalizedText;
  chiefComplaint: LocalizedText;
  initialSummary: LocalizedText;
  vitals: VitalSigns;
  patientFacts: {
    hpi: LocalizedText;
    pain: LocalizedText;
    pmh: LocalizedText;
    surgical: LocalizedText;
    medications: LocalizedText;
    allergies: LocalizedText;
    family: LocalizedText;
    social: LocalizedText;
    risk_factors: LocalizedText;
    ros: LocalizedText;
  };
  essentialAnamnesis: ('hpi' | 'pain' | 'pmh' | 'medications' | 'allergies' | 'family' | 'social' | 'risk_factors' | 'ros')[];
  examFindings: Record<CardioExamSystem, LocalizedText>;
  essentialExams: CardioExamSystem[];
  labResults: Record<string, { value: string; status: 'normal' | 'high' | 'low' | 'critical'; note: LocalizedText }>;
  essentialLabs: string[];
  instrumentalResults: Record<string, { status: 'normal' | 'abnormal' | 'critical'; summary: LocalizedText; imagingKey?: ImagingKey }>;
  essentialInstrumental: string[];
  ecgPattern: EcgPattern;
  ecgDescription: LocalizedText;
  ecgAnswerKey: EcgAnswerKey;
  ecgMeasurements?: EcgMeasurements;
  answerKey: {
    primaryDiagnosis: LocalizedText;
    icd10: string;
    severity: LocalizedText;
    differentials: LocalizedList;
    differentialExplanations: LocalizedText;
    diagnosticCriteria: LocalizedList;
    keyFindings: LocalizedList;
    explanation: LocalizedText;
  };
  referencePlan: {
    immediateActions: LocalizedList;
    medications: LocalizedList;
    interventions: LocalizedList;
    monitoring: LocalizedText;
    furtherTests: LocalizedList;
    disposition: LocalizedText;
    consultation: LocalizedText;
    contraindications: LocalizedList;
    criticalErrors: LocalizedList;
  };
  medicalReferences: string[];
  source?: 'verified_reference' | 'ai_generated';
  guidelineVersion?: string;
}

export const CARDIO_LAB_CATALOG: CardioLabItem[] = [
  { id: 'troponin_i', name: { az: 'Troponin I (hs-TnI)', tr: 'Troponin I (hs-TnI)' }, shortName: 'hs-TnI', unit: 'ng/L', referenceRange: '< 14 (K: < 34)', normalValue: '7' },
  { id: 'troponin_t', name: { az: 'Troponin T (hs-TnT)', tr: 'Troponin T (hs-TnT)' }, shortName: 'hs-TnT', unit: 'ng/L', referenceRange: '< 14', normalValue: '6' },
  { id: 'ck_mb', name: { az: 'CK-MB', tr: 'CK-MB' }, shortName: 'CK-MB', unit: 'U/L', referenceRange: '0 – 25', normalValue: '15' },
  { id: 'bnp', name: { az: 'BNP', tr: 'BNP' }, shortName: 'BNP', unit: 'pg/mL', referenceRange: '< 100', normalValue: '48' },
  { id: 'nt_probnp', name: { az: 'NT-proBNP', tr: 'NT-proBNP' }, shortName: 'NT-proBNP', unit: 'pg/mL', referenceRange: '< 125', normalValue: '74' },
  { id: 'cbc', name: { az: 'Qanın ümumi analizi (WBC/Hb)', tr: 'Tam kan sayımı (WBC/Hb)' }, shortName: 'CBC', unit: '×10⁹/L', referenceRange: 'WBC 4.0–10.0', normalValue: '7.6' },
  { id: 'crp', name: { az: 'C-reaktiv zülal (CRP)', tr: 'C-reaktif protein (CRP)' }, shortName: 'CRP', unit: 'mg/L', referenceRange: '< 5.0', normalValue: '3.1' },
  { id: 'esr', name: { az: 'EÇS (ESR)', tr: 'ESH (Sedimantasyon)' }, shortName: 'ESR', unit: 'mm/saat', referenceRange: '0 – 20', normalValue: '11' },
  { id: 'creatinine', name: { az: 'Kreatinin', tr: 'Kreatinin' }, shortName: 'Cr', unit: 'µmol/L', referenceRange: '62 – 106', normalValue: '84' },
  { id: 'egfr', name: { az: 'eGFR (CKD-EPI)', tr: 'eGFR (CKD-EPI)' }, shortName: 'eGFR', unit: 'mL/min/1.73m²', referenceRange: '≥ 90', normalValue: '96' },
  { id: 'urea', name: { az: 'Sidik cövhəri (Urea)', tr: 'Üre' }, shortName: 'Urea', unit: 'mmol/L', referenceRange: '2.5 – 7.5', normalValue: '5.1' },
  { id: 'sodium', name: { az: 'Natrium (Na⁺)', tr: 'Sodyum (Na⁺)' }, shortName: 'Na', unit: 'mmol/L', referenceRange: '136 – 145', normalValue: '140' },
  { id: 'potassium', name: { az: 'Kalium (K⁺)', tr: 'Potasyum (K⁺)' }, shortName: 'K', unit: 'mmol/L', referenceRange: '3.5 – 5.1', normalValue: '4.2' },
  { id: 'calcium', name: { az: 'Kalsium (Ca²⁺)', tr: 'Kalsiyum (Ca²⁺)' }, shortName: 'Ca', unit: 'mmol/L', referenceRange: '2.15 – 2.55', normalValue: '2.35' },
  { id: 'magnesium', name: { az: 'Maqnezium (Mg²⁺)', tr: 'Magnezyum (Mg²⁺)' }, shortName: 'Mg', unit: 'mmol/L', referenceRange: '0.70 – 1.05', normalValue: '0.88' },
  { id: 'glucose', name: { az: 'Qlükoza', tr: 'Glukoz' }, shortName: 'GLU', unit: 'mmol/L', referenceRange: '3.9 – 6.1', normalValue: '5.3' },
  { id: 'lipid', name: { az: 'Lipid profili (LDL/HDL)', tr: 'Lipid profili (LDL/HDL)' }, shortName: 'Lipid', unit: 'mmol/L', referenceRange: 'LDL < 3.0 · HDL > 1.0', normalValue: 'LDL 2.4 / HDL 1.3' },
  { id: 'coag', name: { az: 'Koaquloqram (INR / aPTT)', tr: 'Koagülasyon (INR / aPTT)' }, shortName: 'INR', unit: 'INR', referenceRange: '0.8 – 1.2', normalValue: '1.0' },
  { id: 'd_dimer', name: { az: 'D-dimer', tr: 'D-dimer' }, shortName: 'D-dimer', unit: 'mg/L FEU', referenceRange: '< 0.50', normalValue: '0.26' },
];

export const CARDIO_INSTRUMENTAL_CATALOG: CardioInstrumentalItem[] = [
  { id: 'ecg', name: { az: '12-kanal EKQ', tr: '12 derivasyonlu EKG' }, shortName: 'ECG' },
  { id: 'echo', name: { az: 'Exokardioqrafiya (ExoKQ)', tr: 'Ekokardiyografi (EKO)' }, shortName: 'ECHO' },
  { id: 'cxr', name: { az: 'Döş qəfəsi rentgeni (PA)', tr: 'Akciğer grafisi (PA)' }, shortName: 'CXR' },
  { id: 'cardiac_mri', name: { az: 'Ürək MRT', tr: 'Kardiyak MRG' }, shortName: 'CMR' },
  { id: 'angiography', name: { az: 'Koronar angioqrafiya', tr: 'Koroner anjiyografi' }, shortName: 'CAG' },
  { id: 'cardiac_ct', name: { az: 'Ürək / Aorta KT', tr: 'Kardiyak / Aort BT' }, shortName: 'CTA' },
  { id: 'holter', name: { az: '24 saatlıq Holter monitorinq', tr: '24 saatlik Holter monitörizasyonu' }, shortName: 'Holter' },
  { id: 'stress_test', name: { az: 'Fiziki yük sınağı (Tredmil)', tr: 'Eforlu EKG (Treadmill)' }, shortName: 'EST' },
];

export const CARDIOLOGY_CATEGORIES: CardiologyCategory[] = [
  {
    id: 'ihd',
    name: { az: 'İşemik ürək xəstəliyi', tr: 'İskemik kalp hastalığı' },
    description: { az: 'Xroniki koronar sindrom və miokard işemiyası formaları.', tr: 'Kronik koroner sendromlar ve miyokardiyal iskemi tabloları.' },
    diseases: { az: ['Xroniki koronar sindrom', 'Səssiz işemiya'], tr: ['Kronik koroner sendrom', 'Sessiz iskemi'] },
    guidelineRef: 'ESC 2024 CCS',
  },
  {
    id: 'ami',
    name: { az: 'Kəskin miokard infarktı', tr: 'Akut miyokard infarktüsü' },
    description: { az: 'STEMI, NSTEMI, inferior/lateral/anterior infarkt ssenariləri.', tr: 'STEMI, NSTEMI, inferior/lateral/anterior infarktüs senaryoları.' },
    diseases: { az: ['Anterior STEMI', 'İnferior STEMI', 'Lateral STEMI', 'NSTEMI'], tr: ['Anterior STEMI', 'İnferior STEMI', 'Lateral STEMI', 'NSTEMI'] },
    guidelineRef: 'ESC 2023 ACS',
  },
  {
    id: 'angina',
    name: { az: 'Stenokardiya (Angina pectoris)', tr: 'Anjina pektoris' },
    description: { az: 'Stabil, qeyri-stabil və Prinzmetal vazospastik stenokardiya.', tr: 'Stabil, kararsız (unstabil) ve Prinzmetal vazospastik anjina.' },
    diseases: { az: ['Stabil stenokardiya', 'Qeyri-stabil stenokardiya', 'Prinzmetal angina'], tr: ['Stabil anjina', 'Kararsız anjina', 'Prinzmetal anjina'] },
    guidelineRef: 'ESC 2023/2024',
  },
  {
    id: 'hf',
    name: { az: 'Ürək çatışmazlığı', tr: 'Kalp yetersizliği' },
    description: { az: 'Kəskin dekompensasiya, xroniki HFrEF və HFpEF.', tr: 'Akut dekompansasyon, kronik HFrEF ve HFpEF.' },
    diseases: { az: ['Kəskin ağciyər ödemi', 'Xroniki HFrEF', 'HFpEF'], tr: ['Akut pulmoner ödem', 'Kronik HFrEF', 'HFpEF'] },
    guidelineRef: 'ESC 2023 HF Update',
  },
  {
    id: 'arrhythmia',
    name: { az: 'Aritmiyalar və keçiricilik pozuntuları', tr: 'Aritmiler ve iletim bozuklukları' },
    description: { az: 'AF, flutter, VT/VF, AV bloklar, LBBB və elektrolit aritmiyaları.', tr: 'AF, flutter, VT/VF, AV bloklar, LBBB ve elektrolit aritmileri.' },
    diseases: { az: ['Qulaqcıq fibrilyasiyası', 'Qulaqcıq flutteri', 'VT / VF', '1-ci, 2-ci, 3-cü dərəcə AV blok', 'LBBB'], tr: ['Atriyal fibrilasyon', 'Atriyal flutter', 'VT / VF', '1., 2., 3. derece AV blok', 'LBBB'] },
    guidelineRef: 'ESC 2022 VA / 2024 AF',
  },
  {
    id: 'htn',
    name: { az: 'Arterial hipertenziya', tr: 'Hipertansiyon' },
    description: { az: 'Hipertenziv təcili hal (böhran) və hədəf orqan zədələnməsi.', tr: 'Hipertansif acil durum ve hedef organ hasarı.' },
    diseases: { az: ['Hipertenziv təcili hal', 'Hipertenziv ensefalopatiya'], tr: ['Hipertansif acil', 'Hipertansif ensefalopati'] },
    guidelineRef: 'ESC 2024 HTN',
  },
  {
    id: 'valvular',
    name: { az: 'Qapaq xəstəlikləri', tr: 'Kapak hastalıkları' },
    description: { az: 'Aorta stenozu, kəskin mitral çatışmazlıq və regurgitasiyalar.', tr: 'Aort darlığı, akut mitral yetmezlik ve regürjitasyonlar.' },
    diseases: { az: ['Ağır aorta stenozu', 'Kəskin mitral çatışmazlıq'], tr: ['Ağır aort darlığı', 'Akut mitral yetmezlik'] },
    guidelineRef: 'ESC/EACTS 2021 VHD',
  },
  {
    id: 'cardiomyopathy',
    name: { az: 'Kardiomiopatiyalar', tr: 'Kardiyomiyopatiler' },
    description: { az: 'Hipertrofik (HKMP), dilatasion və restriktiv kardiomiopatiya.', tr: 'Hipertrofik (HKMP), dilate ve restriktif kardiyomiyopati.' },
    diseases: { az: ['Hipertrofik obstruktiv KMP', 'Dilatasion KMP'], tr: ['Hipertrofik obstrüktif KMP', 'Dilate KMP'] },
    guidelineRef: 'ESC 2023 CMP',
  },
  {
    id: 'myocarditis',
    name: { az: 'Miokardit', tr: 'Miyokardit' },
    description: { az: 'Viral və autoimmun kəskin miokard iltihabı.', tr: 'Viral ve otoimmün akut miyokard inflamasyonu.' },
    diseases: { az: ['Kəskin viral miokardit'], tr: ['Akut viral miyokardit'] },
    guidelineRef: 'ESC Position Statement',
  },
  {
    id: 'pericarditis',
    name: { az: 'Perikardit', tr: 'Perikardit' },
    description: { az: 'Kəskin fibrinoz və residivləşən perikardit.', tr: 'Akut fibrinöz ve rekürren perikardit.' },
    diseases: { az: ['Kəskin perikardit'], tr: ['Akut perikardit'] },
    guidelineRef: 'ESC 2015 Pericardial',
  },
  {
    id: 'endocarditis',
    name: { az: 'İnfeksion endokardit', tr: 'Enfektif endokardit' },
    description: { az: 'Təbii və protez qapaq infeksion endokarditi.', tr: 'Doğal ve protez kapak enfektif endokarditi.' },
    diseases: { az: ['Təbii qapaq endokarditi'], tr: ['Doğal kapak endokarditi'] },
    guidelineRef: 'ESC 2023 IE',
  },
  {
    id: 'congenital',
    name: { az: 'Anadangəlmə ürək qüsurları', tr: 'Doğuştan kalp hastalıkları' },
    description: { az: 'Böyüklərdə qulaqcıqlararası və mədəciklərarası çəpər defektləri.', tr: 'Erişkinlerde atriyal/ventriküler septal defektler.' },
    diseases: { az: ['Qulaqcıqlararası çəpər defekti (ASD)'], tr: ['Atriyal septal defekt (ASD)'] },
    guidelineRef: 'ESC 2020 ACHD',
  },
  {
    id: 'aortic',
    name: { az: 'Aorta xəstəlikləri', tr: 'Aort hastalıkları' },
    description: { az: 'Kəskin aorta disseksiyası və torakal/abdominal anevrizmalar.', tr: 'Akut aort diseksiyonu ve torasik/abdominal anevrizmalar.' },
    diseases: { az: ['Tip A aorta disseksiyası'], tr: ['Tip A aort diseksiyonu'] },
    guidelineRef: 'ESC 2024 Aortic',
  },
  {
    id: 'pulm_htn',
    name: { az: 'Pulmoner hipertenziya', tr: 'Pulmoner hipertansiyon' },
    description: { az: 'İdiopatik və ikincili ağciyər hipertenziyası.', tr: 'İdiyopatik ve sekonder pulmoner hipertansiyon.' },
    diseases: { az: ['Pulmoner arterial hipertenziya'], tr: ['Pulmoner arteriyel hipertansiyon'] },
    guidelineRef: 'ESC/ERS 2022 PH',
  },
  {
    id: 'tamponade',
    name: { az: 'Ürək tamponadası', tr: 'Kardiyak tamponad' },
    description: { az: 'Perikardial maye toplanması və Bekk triadası.', tr: 'Perikardiyal efüzyon basısı ve Beck triadı.' },
    diseases: { az: ['Kəskin ürək tamponadası'], tr: ['Akut kardiyak tamponad'] },
    guidelineRef: 'ESC 2015 Pericardial',
  },
  {
    id: 'pad',
    name: { az: 'Periferik damar xəstəlikləri', tr: 'Periferik damar hastalıkları' },
    description: { az: 'Aşağı ətraf kəskin və xroniki arterial işemiyası.', tr: 'Alt ekstremite akut ve kronik arteriyel iskemisi.' },
    diseases: { az: ['Kəskin ətraf işemiyası', 'Fasiləli axsama (PAD)'], tr: ['Akut ekstremite iskemisi', 'Periferik arter hastalığı'] },
    guidelineRef: 'ESC 2024 PAAD',
  },
];
