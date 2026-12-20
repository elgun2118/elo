import type { CardiologyCase, CardioExamSystem, EcgAnswerKey } from './cardiologyCategories';
import type { Difficulty, EcgPattern, ImagingKey, VitalSigns } from '../types/medsim';

export const t = (az: string, tr: string) => ({ az, tr });
export const l = (az: string[], tr: string[]) => ({ az, tr });
export type BilingualList = [string[], string[]] | [string[]];
const bl = (pair: BilingualList) => ({ az: pair[0], tr: pair[1] ?? pair[0] });

export type CompactLab = [string, string, 'normal' | 'high' | 'low' | 'critical', string, string];
export type CompactInst = [string, 'normal' | 'abnormal' | 'critical', string, string, ImagingKey?];

export interface CompactCaseSpec {
  id: string;
  pid: string;
  cat: string;
  diff: Difficulty;
  emg: boolean;
  dis: [string, string];
  title: [string, string];
  name: string;
  age: number;
  sex: 'male' | 'female';
  time: string;
  cond: [string, string];
  cc: [string, string];
  sum: [string, string];
  v: [number, number, number, number, number, number]; // bpSys, bpDia, hr, rr, spo2, temp
  hpi: [string, string];
  pain: [string, string];
  pmh: [string, string];
  surg?: [string, string];
  meds: [string, string];
  alg?: [string, string];
  fam: [string, string];
  soc: [string, string];
  rf: [string, string];
  ros: [string, string];
  eEss?: ('hpi' | 'pain' | 'pmh' | 'medications' | 'allergies' | 'family' | 'social' | 'risk_factors' | 'ros')[];
  ex: {
    gen: [string, string];
    pulse: [string, string];
    heart: [string, string];
    lung: [string, string];
    jvp?: [string, string];
    edema?: [string, string];
    perc?: [string, string];
  };
  exEss?: CardioExamSystem[];
  labs: CompactLab[];
  labEss: string[];
  inst: CompactInst[];
  instEss: string[];
  ecg: EcgPattern;
  ecgDesc: [string, string];
  ecgKey: EcgAnswerKey;
  dx: [string, string];
  icd: string;
  sev: [string, string];
  diffs: BilingualList;
  diffExp: [string, string];
  crit: BilingualList;
  keys: BilingualList;
  exp: [string, string];
  act: BilingualList;
  rx: BilingualList;
  interv: BilingualList;
  mon: [string, string];
  further: BilingualList;
  disp: [string, string];
  cons: [string, string];
  contra: BilingualList;
  errs: BilingualList;
  refs: string[];
  gv?: string;
  src?: 'verified_reference' | 'ai_generated';
}

export function buildCardioCase(s: CompactCaseSpec): CardiologyCase {
  const [bpSys, bpDia, hr, rr, spo2, temp] = s.v;
  const vitals: VitalSigns = { bpSys, bpDia, hr, rr, spo2, temp };
  const labResults: CardiologyCase['labResults'] = {};
  for (const [k, val, st, az, tr] of s.labs) {
    labResults[k] = { value: val, status: st, note: t(az, tr) };
  }
  const instrumentalResults: CardiologyCase['instrumentalResults'] = {};
  for (const [k, st, az, tr, img] of s.inst) {
    instrumentalResults[k] = img
      ? { status: st, summary: t(az, tr), imagingKey: img }
      : { status: st, summary: t(az, tr) };
  }

  return {
    id: s.id,
    patientId: s.pid,
    categoryId: s.cat,
    difficulty: s.diff,
    isEmergency: s.emg,
    diseaseName: t(s.dis[0], s.dis[1]),
    title: t(s.title[0], s.title[1]),
    patientName: s.name,
    age: s.age,
    sex: s.sex,
    arrivalTime: s.time,
    generalCondition: t(s.cond[0], s.cond[1]),
    consciousness: hr === 0
      ? t('Şüursuzdur (QKS 3)', 'Bilinçsiz (GKS 3)')
      : t('Aydındır (QKS 15)', 'Açık (GKS 15)'),
    chiefComplaint: t(s.cc[0], s.cc[1]),
    initialSummary: t(s.sum[0], s.sum[1]),
    vitals,
    patientFacts: {
      hpi: t(s.hpi[0], s.hpi[1]),
      pain: t(s.pain[0], s.pain[1]),
      pmh: t(s.pmh[0], s.pmh[1]),
      surgical: s.surg ? t(s.surg[0], s.surg[1]) : t('Cərrahi müdaxilə qeyd edilmir.', 'Cerrahi girişim öyküsü yok.'),
      medications: t(s.meds[0], s.meds[1]),
      allergies: s.alg ? t(s.alg[0], s.alg[1]) : t('Məlum dərman allergiyası yoxdur.', 'Bilinen ilaç alerjisi yok.'),
      family: t(s.fam[0], s.fam[1]),
      social: t(s.soc[0], s.soc[1]),
      risk_factors: t(s.rf[0], s.rf[1]),
      ros: t(s.ros[0], s.ros[1]),
    },
    essentialAnamnesis: s.eEss || ['hpi', 'pain', 'pmh', 'medications', 'allergies', 'family', 'risk_factors', 'ros'],
    examFindings: {
      general: t(s.ex.gen[0], s.ex.gen[1]),
      pulse: t(s.ex.pulse[0], s.ex.pulse[1]),
      blood_pressure: t(`Sağ: ${bpSys}/${bpDia} mmHg, Sol: ${Math.max(0, bpSys - 2)}/${Math.max(0, bpDia - 2)} mmHg.`, `Sağ: ${bpSys}/${bpDia} mmHg, Sol: ${Math.max(0, bpSys - 2)}/${Math.max(0, bpDia - 2)} mmHg.`),
      heart_auscultation: t(s.ex.heart[0], s.ex.heart[1]),
      lung_auscultation: t(s.ex.lung[0], s.ex.lung[1]),
      jvp: s.ex.jvp ? t(s.ex.jvp[0], s.ex.jvp[1]) : t('Boyun venaları şişkin deyil.', 'Juguler venöz dolgunluk yok.'),
      peripheral_edema: s.ex.edema ? t(s.ex.edema[0], s.ex.edema[1]) : t('Periferik ödem yoxdur.', 'Periferik ödem yok.'),
      cardiac_percussion: s.ex.perc ? t(s.ex.perc[0], s.ex.perc[1]) : t('Ürək sərhədləri normaldır.', 'Kalp sınırları olağan.'),
    },
    essentialExams: s.exEss || ['general', 'pulse', 'blood_pressure', 'heart_auscultation', 'lung_auscultation'],
    labResults,
    essentialLabs: s.labEss,
    instrumentalResults,
    essentialInstrumental: s.instEss,
    ecgPattern: s.ecg,
    ecgDescription: t(s.ecgDesc[0], s.ecgDesc[1]),
    ecgAnswerKey: s.ecgKey,
    answerKey: {
      primaryDiagnosis: t(s.dx[0], s.dx[1]),
      icd10: s.icd,
      severity: t(s.sev[0], s.sev[1]),
      differentials: bl(s.diffs),
      differentialExplanations: t(s.diffExp[0], s.diffExp[1]),
      diagnosticCriteria: bl(s.crit),
      keyFindings: bl(s.keys),
      explanation: t(s.exp[0], s.exp[1]),
    },
    referencePlan: {
      immediateActions: bl(s.act),
      medications: bl(s.rx),
      interventions: bl(s.interv),
      monitoring: t(s.mon[0], s.mon[1]),
      furtherTests: bl(s.further),
      disposition: t(s.disp[0], s.disp[1]),
      consultation: t(s.cons[0], s.cons[1]),
      contraindications: bl(s.contra),
      criticalErrors: bl(s.errs),
    },
    medicalReferences: s.refs,
    source: s.src || 'verified_reference',
    guidelineVersion: s.gv || s.refs[0],
  };
}
