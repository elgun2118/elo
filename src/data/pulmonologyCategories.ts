import type { Difficulty, EcgPattern, LocalizedList, LocalizedText, VitalSigns } from '../types/medsim';

export interface PulmonologyCategory {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  diseases: LocalizedList;
  guidelineRef: string;
  quota: number;
}

export type PulmExamSystem =
  | 'general'
  | 'inspection_work'
  | 'lung_auscultation'
  | 'percussion'
  | 'tactile_fremitus'
  | 'trachea_mediastinum'
  | 'heart_jvp'
  | 'extremities_dvt';

export type PulmImagingPattern =
  | 'normal'
  | 'hyperinflation'
  | 'pneumonia_lobar'
  | 'pneumonia_interstitial'
  | 'pneumonia_bilateral_ards'
  | 'pleural_effusion_r'
  | 'pleural_effusion_l'
  | 'pleural_empyema'
  | 'pneumothorax_r'
  | 'pneumothorax_l'
  | 'tension_pneumothorax'
  | 'pe_ctpa_saddle'
  | 'pe_ctpa_segmental'
  | 'pe_wedge_hampton'
  | 'lung_mass_rul'
  | 'lung_mass_hilar'
  | 'tb_apical_cavity'
  | 'tb_miliary'
  | 'bronchiectasis_tram'
  | 'ild_uip_honeycomb'
  | 'sarcoidosis_hilar'
  | 'pulmonary_edema'
  | 'atelectasis_l'
  | 'asthma_mucus_plug';

export type SpirometryPattern =
  | 'normal'
  | 'obstructive'
  | 'reversible_obstructive'
  | 'restrictive'
  | 'mixed'
  | 'upper_airway';

export interface AbgPanel {
  ph: number;
  paco2: number; // mmHg
  pao2: number; // mmHg
  hco3: number; // mEq/L
  sao2: number; // %
  fio2: number; // fraction e.g. 0.21, 0.40, 0.60
  status: 'normal' | 'abnormal' | 'critical';
  acidBase: LocalizedText;
}

export interface SpirometryResult {
  fev1Pct: number; // % predicted
  fvcPct: number; // % predicted
  fev1FvcRatio: number; // % (e.g. 58 means 0.58)
  bdReversibilityPct?: number; // % FEV1 change post-bronchodilator
  dlcoPct?: number; // % predicted
  pattern: SpirometryPattern;
  interpretation: LocalizedText;
}

export interface PulmLabItem {
  id: string;
  name: LocalizedText;
  shortName: string;
  unit: string;
  referenceRange: string;
  normalValue: string;
}

export interface PulmInstrumentalItem {
  id: string;
  name: LocalizedText;
  shortName: string;
}

export interface PulmonologyCase {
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
  weightKg: number;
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
  examFindings: Record<PulmExamSystem, LocalizedText>;
  essentialExams: PulmExamSystem[];
  labResults: Record<string, { value: string; status: 'normal' | 'high' | 'low' | 'critical'; note: LocalizedText }>;
  essentialLabs: string[];
  abg: AbgPanel;
  spirometry?: SpirometryResult;
  instrumentalResults: Record<
    string,
    {
      status: 'normal' | 'abnormal' | 'critical';
      summary: LocalizedText;
      imagingPattern?: PulmImagingPattern;
      modality?: 'cxr' | 'ct' | 'ecg' | 'spirometry' | 'other';
    }
  >;
  essentialInstrumental: string[];
  cxrPattern: PulmImagingPattern;
  ctPattern?: PulmImagingPattern;
  ecgPattern: EcgPattern;
  ecgDescription: LocalizedText;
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
  evaluationCriteria: LocalizedList;
  medicalReferences: string[];
  guidelineVersion?: string;
}

export const PULM_LAB_CATALOG: PulmLabItem[] = [
  { id: 'cbc', name: { az: 'Qanın ümumi analizi (WBC/Hb/Plt)', tr: 'Tam kan sayımı (WBC/Hb/Plt)' }, shortName: 'CBC', unit: '×10⁹/L', referenceRange: 'WBC 4.0–10.0', normalValue: '7.4' },
  { id: 'eosinophils', name: { az: 'Eozinofillər (mütləq)', tr: 'Eozinofil (mutlak)' }, shortName: 'EOS', unit: 'hüceyrə/µL', referenceRange: '< 300', normalValue: '160' },
  { id: 'crp', name: { az: 'C-reaktiv zülal (CRP)', tr: 'C-reaktif protein (CRP)' }, shortName: 'CRP', unit: 'mg/L', referenceRange: '< 5.0', normalValue: '3.2' },
  { id: 'procalcitonin', name: { az: 'Prokalsitonin (PCT)', tr: 'Prokalsitonin (PCT)' }, shortName: 'PCT', unit: 'ng/mL', referenceRange: '< 0.10', normalValue: '0.05' },
  { id: 'esr', name: { az: 'EÇS (ESR)', tr: 'ESH (Sedimantasyon)' }, shortName: 'ESR', unit: 'mm/saat', referenceRange: '0 – 20', normalValue: '12' },
  { id: 'd_dimer', name: { az: 'D-dimer', tr: 'D-dimer' }, shortName: 'D-dimer', unit: 'mg/L FEU', referenceRange: '< 0.50', normalValue: '0.28' },
  { id: 'bnp', name: { az: 'NT-proBNP', tr: 'NT-proBNP' }, shortName: 'NT-proBNP', unit: 'pg/mL', referenceRange: '< 125', normalValue: '78' },
  { id: 'troponin', name: { az: 'Troponin I (hs-TnI)', tr: 'Troponin I (hs-TnI)' }, shortName: 'hs-TnI', unit: 'ng/L', referenceRange: '< 14', normalValue: '6' },
  { id: 'creatinine', name: { az: 'Kreatinin', tr: 'Kreatinin' }, shortName: 'Cr', unit: 'µmol/L', referenceRange: '62 – 106', normalValue: '82' },
  { id: 'egfr', name: { az: 'eGFR (CKD-EPI)', tr: 'eGFR (CKD-EPI)' }, shortName: 'eGFR', unit: 'mL/min/1.73m²', referenceRange: '≥ 90', normalValue: '96' },
  { id: 'urea', name: { az: 'Sidik cövhəri (Urea)', tr: 'Üre (BUN/Ure)' }, shortName: 'Urea', unit: 'mmol/L', referenceRange: '2.5 – 7.5', normalValue: '4.9' },
  { id: 'sodium', name: { az: 'Natrium (Na⁺)', tr: 'Sodyum (Na⁺)' }, shortName: 'Na', unit: 'mmol/L', referenceRange: '136 – 145', normalValue: '140' },
  { id: 'potassium', name: { az: 'Kalium (K⁺)', tr: 'Potasyum (K⁺)' }, shortName: 'K', unit: 'mmol/L', referenceRange: '3.5 – 5.1', normalValue: '4.2' },
  { id: 'lactate', name: { az: 'Laktat', tr: 'Laktat' }, shortName: 'Lac', unit: 'mmol/L', referenceRange: '0.5 – 2.0', normalValue: '1.1' },
  { id: 'ldh', name: { az: 'LDH (qanda)', tr: 'LDH (serum)' }, shortName: 'LDH', unit: 'U/L', referenceRange: '125 – 220', normalValue: '172' },
  { id: 'coag', name: { az: 'Koaquloqram (INR / aPTT)', tr: 'Koagülasyon (INR / aPTT)' }, shortName: 'INR', unit: 'INR', referenceRange: '0.8 – 1.2', normalValue: '1.0' },
  { id: 'sputum_micro', name: { az: 'Bəlğəm əkilməsi / Qram', tr: 'Balgam kültürü / Gram' }, shortName: 'Sputum', unit: 'keyfiyyət', referenceRange: 'Normal flora', normalValue: 'Normal flora' },
  { id: 'sputum_afb', name: { az: 'Bəlğəmdə AFB / GeneXpert MTB', tr: 'Balgamda ARB / GeneXpert MTB' }, shortName: 'AFB/Xpert', unit: 'keyfiyyət', referenceRange: 'Mənfi', normalValue: 'Mənfi' },
  { id: 'pleural_fluid', name: { az: 'Plevral maye analizi (Light)', tr: 'Plevra sıvısı analizi (Light)' }, shortName: 'Light', unit: 'zülal/LDH', referenceRange: 'Transsudat / Eksudat', normalValue: 'Yoxdur' },
  { id: 'ige', name: { az: 'Ümumi IgE / Atopiya', tr: 'Total IgE / Atopi' }, shortName: 'IgE', unit: 'IU/mL', referenceRange: '< 100', normalValue: '58' },
  { id: 'glucose', name: { az: 'Qlükoza', tr: 'Glukoz' }, shortName: 'GLU', unit: 'mmol/L', referenceRange: '3.9 – 6.1', normalValue: '5.2' },
  { id: 'calcium', name: { az: 'Kalsium (Ca²⁺)', tr: 'Kalsiyum (Ca²⁺)' }, shortName: 'Ca', unit: 'mmol/L', referenceRange: '2.15 – 2.55', normalValue: '2.34' },
];

export const PULM_INSTRUMENTAL_CATALOG: PulmInstrumentalItem[] = [
  { id: 'abg', name: { az: 'Arterial qan qazları (ABG)', tr: 'Arteriyel kan gazı (AKG)' }, shortName: 'ABG' },
  { id: 'cxr', name: { az: 'Döş qəfəsi rentgeni (PA)', tr: 'Akciğer grafisi (PA)' }, shortName: 'CXR' },
  { id: 'ct_chest', name: { az: 'Döş qəfəsi KT (HRCT)', tr: 'Toraks BT (YD-BT)' }, shortName: 'CT' },
  { id: 'ctpa', name: { az: 'KT-angioqrafiya (CTPA)', tr: 'BT Pulmoner Anjiyografi (BTPA)' }, shortName: 'CTPA' },
  { id: 'spirometry', name: { az: 'Spirometriya (pre/post-BD)', tr: 'Spirometri (pre/post-BD)' }, shortName: 'PFT' },
  { id: 'ecg', name: { az: '12-kanal EKQ', tr: '12 derivasyonlu EKG' }, shortName: 'ECG' },
  { id: 'lung_us', name: { az: 'Ağciyər / plevra USM', tr: 'Akciğer / plevra USG' }, shortName: 'US' },
  { id: 'thoracentesis', name: { az: 'Diaqnostik torakosentez', tr: 'Tanısal torasentez' }, shortName: 'TAP' },
  { id: 'bronchoscopy', name: { az: 'Bronxoskopiya / biopsiya', tr: 'Bronkoskopi / biyopsi' }, shortName: 'BRONC' },
  { id: 'doppler_dvt', name: { az: 'Aşağı ətraf venoz Doppler', tr: 'Alt ekstremite venöz Doppler' }, shortName: 'DVT' },
  { id: 'echo', name: { az: 'Exokardioqrafiya (RV / PAB)', tr: 'Ekokardiyografi (RV / PAB)' }, shortName: 'ECHO' },
];

export const PULMONOLOGY_CATEGORIES: PulmonologyCategory[] = [
  {
    id: 'asthma',
    quota: 12,
    name: { az: 'Astma bronxiale', tr: 'Bronşiyal astım' },
    description: {
      az: 'Kəskin ağırlaşmalar, allergik, peşə, məşq, AERD, ağır eozinofilik və həyati təhlükəli astma statusu.',
      tr: 'Akut alevlenmeler, alerjik, mesleki, egzersiz, AERD, ağır eozinofilik ve hayatı tehdit eden astım atağı.',
    },
    diseases: {
      az: ['Kəskin ağır astma', 'Allergik astma', 'Peşə astması', 'AERD (aspirin astması)', 'Status asthmaticus'],
      tr: ['Akut ağır astım', 'Alerjik astım', 'Mesleki astım', 'AERD (aspirin astımı)', 'Status astmatikus'],
    },
    guidelineRef: 'GINA 2024',
  },
  {
    id: 'copd',
    quota: 12,
    name: { az: 'KOAH (XOA)', tr: 'KOAH' },
    description: {
      az: 'Emfizema, xroniki bronxit, kəskin hiperkapnik ağırlaşmalar, kor pulmonale və α1-antitripsin çatışmazlığı.',
      tr: 'Amfizem, kronik bronşit, akut hiperkapnik alevlenmeler, kor pulmonale ve α1-antitripsin eksikliği.',
    },
    diseases: {
      az: ['KOAH Qrup B/E', 'Hiperkapnik ağırlaşma', 'Emfizema', 'Kor pulmonale', 'ACOS (Astma-KOAH)'],
      tr: ['KOAH Grup B/E', 'Hiperkapnik alevlenme', 'Amfizem', 'Kor pulmonale', 'ACOS (Astım-KOAH)'],
    },
    guidelineRef: 'GOLD 2024',
  },
  {
    id: 'pneumonia',
    quota: 12,
    name: { az: 'Pnevmoniya', tr: 'Pnömoni' },
    description: {
      az: 'İctimaiyyət mənşəli, atipik, aspirasiya, xəstəxanadaxili, ventilator-assosiasiyalı və immunçatışmazlıq pnevmoniyaları.',
      tr: 'Toplum kökenli, atipik, aspirasyon, hastane kökenli, VIP ve immünsüprese pnömonileri.',
    },
    diseases: {
      az: ['Pnevmokok pnevmoniyası', 'Legionella', 'Mikoplazma', 'Aspirasiya pnevmoniyası', 'MRSA / VAP', 'PJP'],
      tr: ['Pnömokok pnömonisi', 'Legionella', 'Mikoplazma', 'Aspirasyon pnömonisi', 'MRSA / VIP', 'PJP'],
    },
    guidelineRef: 'ATS/IDSA 2023',
  },
  {
    id: 'pe',
    quota: 10,
    name: { az: 'Ağciyər emboliyası', tr: 'Pulmoner emboli' },
    description: {
      az: 'Massiv (yüksək riskli), submassiv, seqmentar, postoperativ, hamiləlik, şiş və xroniki tromboembolik PH.',
      tr: 'Masif (yüksek riskli), submasif, segmental, postoperatif, gebelik, malignite ve kronik tromboembolik PH.',
    },
    diseases: {
      az: ['Massiv PE', 'Submassiv PE', 'Ağciyər infarktı', 'Yağ emboliyası', 'CTEPH'],
      tr: ['Masif PE', 'Submasif PE', 'Akciğer infarktı', 'Yağ embolisi', 'CTEPH'],
    },
    guidelineRef: 'ESC/ERS 2022',
  },
  {
    id: 'pleural',
    quota: 8,
    name: { az: 'Plevral patologiyalar', tr: 'Plevral hastalıklar' },
    description: {
      az: 'Transsudativ və eksudativ effuziyalar, parapnevmonik maye, empiema, hemotoraks, xilotoraks və mezotelioma.',
      tr: 'Transuda ve eksuda efüzyonlar, parapnömonik sıvı, ampiyem, hemotoraks, şilotoraks ve mezotelyoma.',
    },
    diseases: {
      az: ['Parapnevmonik effuziya', 'Empiema', 'Bədxassəli effuziya', 'Hemotoraks', 'Xilotoraks', 'Mezotelioma'],
      tr: ['Parapnömonik efüzyon', 'Ampiyem', 'Malign efüzyon', 'Hemotoraks', 'Şilotoraks', 'Mezotelyoma'],
    },
    guidelineRef: 'BTS Pleural 2023',
  },
  {
    id: 'pneumothorax',
    quota: 7,
    name: { az: 'Pnevmotoraks', tr: 'Pnömotoraks' },
    description: {
      az: 'Gərginlikli (tension), birincili/ikincili spontan, travmatik, yatrogen və katamenial pnevmotoraks.',
      tr: 'Tansiyon, primer/sekonder spontan, travmatik, iyatrojenik ve katamenial pnömotoraks.',
    },
    diseases: {
      az: ['Gərginlikli pnevmotoraks', 'Spontan pnevmotoraks', 'Büllöz KOAH PTX', 'Travmatik PTX', 'Yatrogen PTX'],
      tr: ['Tansiyon pnömotoraks', 'Spontan pnömotoraks', 'Büllöz KOAH PTX', 'Travmatik PTX', 'İyatrojenik PTX'],
    },
    guidelineRef: 'BTS Pleural 2023',
  },
  {
    id: 'lung_cancer',
    quota: 8,
    name: { az: 'Ağciyər xərçəngi', tr: 'Akciğer kanseri' },
    description: {
      az: 'Adenokarsinoma, skuamoz hüceyrəli, kiçik hüceyrəli (SCLC), Pankoast, VCS sindromu və paraneoplastik sindromlar.',
      tr: 'Adenokarsinom, skuamöz hücreli, küçük hücreli (KHAK), Pankoast, VKS sendromu ve paraneoplastik sendromlar.',
    },
    diseases: {
      az: ['Adenokarsinoma', 'Skuamoz karsinoma', 'SCLC (SIADH)', 'Pankoast şişi', 'VCS sindromu'],
      tr: ['Adenokarsinom', 'Skuamöz karsinom', 'KHAK (SIADH)', 'Pankoast tümörü', 'VKS sendromu'],
    },
    guidelineRef: 'NCCN / ESMO 2024',
  },
  {
    id: 'tuberculosis',
    quota: 8,
    name: { az: 'Vərəm (TB)', tr: 'Tüberküloz (TB)' },
    description: {
      az: 'Aktiv kavitar, miliar, plevral, MDR-TB, HİV-ko-infeksiya, hemoptizi və latent TB reaktivasiyası.',
      tr: 'Aktif kaviter, miliyer, plevral, ÇİD-TB, HIV koenfeksiyonu, hemoptizi ve latent TB reaktivasyonu.',
    },
    diseases: {
      az: ['Kavitar ağciyər TB', 'Miliar TB', 'Vərəm plevriti', 'MDR-TB', 'TB hemoptizisi'],
      tr: ['Kaviter akciğer TB', 'Miliyer TB', 'Tüberküloz plörezi', 'ÇİD-TB', 'TB hemoptizisi'],
    },
    guidelineRef: 'WHO TB 2024',
  },
  {
    id: 'bronchiectasis',
    quota: 5,
    name: { az: 'Bronxiektaziya', tr: 'Bronşektazi' },
    description: {
      az: 'Pseudomonas infeksiyası, post-TB bronxiektaziya, kistik fibrozis, ABPA və masiv hemoptizi.',
      tr: 'Pseudomonas enfeksiyonu, post-TB bronşektazi, kistik fibrozis, ABPA ve masif hemoptizi.',
    },
    diseases: {
      az: ['Pseudomonas ağırlaşması', 'Post-infeksion bronxiektaziya', 'ABPA', 'Kistik fibrozis'],
      tr: ['Pseudomonas alevlenmesi', 'Post-enfeksiyöz bronşektazi', 'ABPA', 'Kistik fibrozis'],
    },
    guidelineRef: 'ERS Bronchiectasis 2023',
  },
  {
    id: 'ild',
    quota: 5,
    name: { az: 'İnterstisial ağciyər xəstəlikləri', tr: 'İnterstisyel akciğer hastalıkları' },
    description: {
      az: 'İPF (UİP), sarkoidoz, hipersensitiv pnevmonit, birləşdirici toxuma İLD və dərman induksiyalı İLD.',
      tr: 'İPF (UİP), sarkoidoz, hipersensitivite pnömonisi, bağ dokusu İAH ve ilaç ilişkili İAH.',
    },
    diseases: {
      az: ['İPF / UİP', 'Ağciyər sarkoidozu', 'Hipersensitiv pnevmonit', 'SKD-İLD', 'Amiodaron toksikliyi'],
      tr: ['İPF / UİP', 'Pulmoner sarkoidoz', 'Hipersensitivite pnömonisi', 'Bağ dokusu İAH', 'Amiodaron toksisitesi'],
    },
    guidelineRef: 'ATS/ERS/JRS/ALAT 2022',
  },
  {
    id: 'acute_rf',
    quota: 7,
    name: { az: 'Kəskin tənəffüs çatışmazlığı', tr: 'Akut solunum yetmezliği' },
    description: {
      az: 'ARDS, Tip I hipoksemik və Tip II hiperkapnik çatışmazlıq, sepsis, kardiogen ödem və opioid depressiyası.',
      tr: 'ARDS, Tip I hipoksemik ve Tip II hiperkapnik yetmezlik, sepsis, kardiyojenik ödem ve opioid depresyonu.',
    },
    diseases: {
      az: ['Ağır ARDS', 'Tip I hipoksemik TÇ', 'Tip II hiperkapnik TÇ', 'Kəskin ağciyər ödemi', 'CO zəhərlənməsi'],
      tr: ['Ağır ARDS', 'Tip I hipoksemik SY', 'Tip II hiperkapnik SY', 'Akut akciğer ödemi', 'CO zehirlenmesi'],
    },
    guidelineRef: 'ESICM ARDS 2023',
  },
  {
    id: 'other_pulm',
    quota: 6,
    name: { az: 'Digər pulmonoloji xəstəliklər', tr: 'Diğer göğüs hastalıkları' },
    description: {
      az: 'Obstruktiv yuxu apnoesi (OSA), ağciyər absesi, anafilaktik bronxospazm, silikoz, kəskin bronxit və yad cisim.',
      tr: 'Obstrüktif uyku apnesi (OSA), akciğer apsesi, anafilaktik bronkospazm, silikozis, akut bronşit ve yabancı cisim.',
    },
    diseases: {
      az: ['OSA', 'Ağciyər absesi', 'Yad cisim aspirasiyası', 'Silikoz', 'Kəskin bronxit', 'Anafilaksiya'],
      tr: ['OSA', 'Akciğer apsesi', 'Yabancı cisim aspirasyonu', 'Silikozis', 'Akut bronşit', 'Anafilaksi'],
    },
    guidelineRef: 'ATS / ERS / GINA',
  },
];
