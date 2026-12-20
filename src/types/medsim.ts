export type Language = 'az' | 'tr';

export type EducationLevel = 'student' | 'intern' | 'resident' | 'physician';

export type Difficulty = 'beginner' | 'intermediate' | 'advanced' | 'expert';

export type ThemeMode = 'light' | 'dark';

export type AppRoute =
  | 'dashboard'
  | 'cardiology'
  | 'simulation'
  | 'specialties'
  | 'emergency'
  | 'exam'
  | 'professor'
  | 'radiology'
  | 'laboratory'
  | 'performance'
  | 'knowledge'
  | 'generator';

export interface LocalizedText {
  az: string;
  tr: string;
}

export interface LocalizedList {
  az: string[];
  tr: string[];
}

export type AnamnesisDomain =
  | 'hpi'
  | 'pain'
  | 'pmh'
  | 'surgical'
  | 'medications'
  | 'allergies'
  | 'family'
  | 'social'
  | 'risk_factors'
  | 'ros';

export type PhysicalExamSystem =
  | 'general'
  | 'cardiovascular'
  | 'respiratory'
  | 'abdominal'
  | 'neurological'
  | 'skin'
  | 'musculoskeletal';

export type EcgPattern =
  | 'stemi_anterior'
  | 'stemi_inferior'
  | 'stemi_inferior_rv'
  | 'stemi_lateral'
  | 'stemi_posterior'
  | 'stemi_inferior_avb3'
  | 'wellens'
  | 'dewinter'
  | 'old_mi_q'
  | 'nstemi'
  | 'sinus_tachy'
  | 'sinus_brady'
  | 'svt'
  | 'afib'
  | 'atrial_flutter'
  | 'vtach'
  | 'torsades'
  | 'vfib'
  | 'av_block_1'
  | 'mobitz_1'
  | 'av_block_2'
  | 'av_block_3'
  | 'bbb_lbbb'
  | 'bbb_rbbb'
  | 'pericarditis'
  | 'tamponade_alternans'
  | 'hyperkalemia'
  | 'pe_s1q3t3'
  | 'normal';

export type ImagingKey =
  | 'xray_normal'
  | 'xray_congestion'
  | 'ct_head_stroke'
  | 'ct_chest_pe'
  | 'none';

export interface VitalSigns {
  bpSys: number;
  bpDia: number;
  hr: number;
  rr: number;
  spo2: number;
  temp: number;
}

export interface LabTestDefinition {
  id: string;
  category: 'hematology' | 'cardiac' | 'metabolic' | 'hepatic_renal' | 'coagulation' | 'micro_gas' | 'endocrine';
  name: LocalizedText;
  shortName: string;
  unit: string;
  referenceRange: string;
  defaultNormalValue: string;
  description: LocalizedText;
}

export interface InstrumentalExamDefinition {
  id: string;
  name: LocalizedText;
  shortName: string;
  modality: 'electrophysiology' | 'radiology' | 'ultrasound' | 'endoscopy' | 'pulmonary' | 'invasive';
  description: LocalizedText;
}

export interface CaseLabOverride {
  value: string;
  status: 'normal' | 'high' | 'low' | 'critical';
  interpretation: LocalizedText;
}

export interface CaseInstrumentalResult {
  status: 'normal' | 'abnormal' | 'critical';
  summary: LocalizedText;
  ecgPattern?: EcgPattern;
  imagingKey?: ImagingKey;
}

export interface ClinicalCase {
  id: string;
  patientId: string;
  specialtyId: string;
  difficulty: Difficulty;
  source: 'verified_sample' | 'ai_generated';
  isEmergency?: boolean;
  title: LocalizedText;
  presentationType: LocalizedText;
  patientName: string;
  age: number;
  sex: 'male' | 'female';
  chiefComplaint: LocalizedText;
  initialSummary: LocalizedText;
  vitalSigns: VitalSigns;
  patientFacts: Record<AnamnesisDomain, LocalizedText>;
  essentialAnamnesis: AnamnesisDomain[];
  physicalExam: Record<PhysicalExamSystem, LocalizedText>;
  essentialExams: PhysicalExamSystem[];
  labOverrides: Record<string, CaseLabOverride>;
  essentialLabs: string[];
  instrumentalResults: Record<string, CaseInstrumentalResult>;
  essentialInstrumental: string[];
  answerKey: {
    primaryDiagnosis: LocalizedText;
    icd10: string;
    severity: LocalizedText;
    differentials: LocalizedList;
    diagnosticCriteria: LocalizedList;
    keyFindings: LocalizedList;
    explanation: LocalizedText;
    complications: LocalizedList;
  };
  referencePlan: {
    initialStabilization: LocalizedList;
    keyMedications: LocalizedList;
    contraindications: LocalizedList;
    monitoring: LocalizedText;
    disposition: LocalizedText;
    followUp: LocalizedText;
    timeCriticalActions?: LocalizedList;
  };
}

export interface SpecialtyDefinition {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  iconName: string;
  coreDiseases: LocalizedList;
  commonLabs: string[];
  commonInstrumental: string[];
  guidelineRef: string;
}

export interface KnowledgeMonograph {
  id: string;
  specialtyId: string;
  difficulty: Difficulty;
  icd10: string;
  name: LocalizedText;
  definition: LocalizedText;
  etiology: LocalizedText;
  pathophysiology: LocalizedText;
  riskFactors: LocalizedList;
  clinicalManifestations: LocalizedList;
  anamnesisFindings: LocalizedList;
  physicalExamFindings: LocalizedList;
  laboratoryFindings: LocalizedList;
  instrumentalFindings: LocalizedList;
  diagnosticCriteria: LocalizedList;
  differentialDiagnosis: LocalizedList;
  treatmentPrinciples: LocalizedList;
  complications: LocalizedList;
  prognosis: LocalizedText;
  referenceSources: string[];
}

export interface ChatMessage {
  id: string;
  role: 'doctor' | 'patient' | 'professor' | 'user' | 'system';
  text: string;
  timestamp: string;
}

export interface DifferentialItem {
  id: string;
  diagnosis: string;
  probability: 'high' | 'medium' | 'low';
  reasoning: string;
}

export interface ScoreBreakdown {
  anamnesis: number; // max 20
  physicalExam: number; // max 15
  diagnostics: number; // max 15
  differential: number; // max 15
  finalDiagnosis: number; // max 20
  treatment: number; // max 15
  total: number; // max 100
  criticalSafetyPenalty: number;
  missedOpportunities: string[];
  unnecessaryTests: string[];
  diagnosticErrors: string[];
  treatmentErrors: string[];
  criticalSafetyErrors: string[];
  improvementAreas: string[];
  strengths: string[];
  isCorrect: boolean;
  aiSummary?: string;
  treatmentFeedback?: string;
  formulaVerified?: boolean;
}

export interface SimulationRecord {
  id: string;
  caseId: string;
  caseTitle: LocalizedText;
  specialtyId: string;
  completedAt: string;
  durationSec: number;
  score: number;
  isCorrect: boolean;
  mode: 'clinical' | 'emergency' | 'exam';
  breakdown: ScoreBreakdown;
}

export interface UserProfile {
  name: string;
  level: EducationLevel;
  enteredAt: string;
}

export interface EmergencyAction {
  id: string;
  label: LocalizedText;
  category: 'airway' | 'oxygen' | 'medication' | 'monitoring' | 'procedure' | 'contraindicated';
  isRequired: boolean;
  isCriticalError?: boolean;
  priorityOrder: number;
  vitalDelta: {
    bpSys?: number;
    bpDia?: number;
    hr?: number;
    rr?: number;
    spo2?: number;
  };
  feedback: LocalizedText;
}

export interface EmergencyScenario {
  id: string;
  title: LocalizedText;
  specialtyId: string;
  difficulty: Difficulty;
  patientName: string;
  age: number;
  sex: 'male' | 'female';
  presentation: LocalizedText;
  initialVitals: VitalSigns;
  deteriorationPer15s: {
    bpSys: number;
    hr: number;
    rr: number;
    spo2: number;
  };
  timeLimitSec: number;
  actions: EmergencyAction[];
  targetDiagnosis: LocalizedText;
  summaryTeaching: LocalizedText;
}
