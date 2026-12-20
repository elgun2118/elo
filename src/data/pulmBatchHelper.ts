import type { Difficulty, EcgPattern, VitalSigns } from '../types/medsim';
import type {
  PulmExamSystem,
  PulmImagingPattern,
  PulmonologyCase,
  SpirometryPattern,
} from './pulmonologyCategories';

export type Pair = [string, string];
export type ListPair = [string[], string[]];
export type CompactPulmLab = [string, string, 'normal' | 'high' | 'low' | 'critical', string, string];
export type CompactPulmInst = [
  string,
  'normal' | 'abnormal' | 'critical',
  string,
  string,
  PulmImagingPattern?,
  ('cxr' | 'ct' | 'ecg' | 'spirometry' | 'other')?,
];

export interface CompactPulmSpec {
  id: string;
  pid: string;
  cat: string;
  diff: Difficulty;
  emg: boolean;
  dis: Pair;
  title: Pair;
  name: string;
  age: number;
  sex: 'male' | 'female';
  wt: number;
  time: string;
  cond: Pair;
  cc: Pair;
  sum: Pair;
  v: [number, number, number, number, number, number]; // bpSys, bpDia, hr, rr, spo2, temp
  hpi: Pair;
  pain: Pair;
  pmh: Pair;
  surg?: Pair;
  meds: Pair;
  alg?: Pair;
  fam: Pair;
  soc: Pair;
  rf: Pair;
  ros: Pair;
  ex: {
    gen: Pair;
    work: Pair;
    lung: Pair;
    perc: Pair;
    frem?: Pair;
    trach?: Pair;
    heart?: Pair;
    ext?: Pair;
  };
  exEss?: PulmExamSystem[];
  labs: CompactPulmLab[];
  labEss: string[];
  abg: [number, number, number, number, number, number, 'normal' | 'abnormal' | 'critical', string, string]; // ph, paco2, pao2, hco3, sao2, fio2, status, az, tr
  spiro?: [number, number, number, SpirometryPattern, string, string, number?, number?]; // fev1Pct, fvcPct, ratio, pattern, az, tr, bdRev, dlco
  inst: CompactPulmInst[];
  instEss: string[];
  cxr: PulmImagingPattern;
  ct?: PulmImagingPattern;
  ecg: EcgPattern;
  ecgDesc: Pair;
  dx: Pair;
  icd: string;
  sev: Pair;
  diffs: ListPair;
  diffExp: Pair;
  crit: ListPair;
  keys: ListPair;
  exp: Pair;
  act: ListPair;
  rx: ListPair;
  interv: ListPair;
  mon: Pair;
  further: ListPair;
  disp: Pair;
  cons: Pair;
  contra: ListPair;
  errs: ListPair;
  evalCrit: ListPair;
  refs: string[];
}

const bt = (p: Pair) => ({ az: p[0], tr: p[1] });
const bl = (p: ListPair) => ({ az: p[0], tr: p[1] });

export function buildPulmCase(s: CompactPulmSpec): PulmonologyCase {
  const [bpSys, bpDia, hr, rr, spo2, temp] = s.v;
  const vitals: VitalSigns = { bpSys, bpDia, hr, rr, spo2, temp };

  const labResults: PulmonologyCase['labResults'] = {};
  for (const [k, val, st, az, tr] of s.labs) {
    labResults[k] = { value: val, status: st, note: { az, tr } };
  }

  // Ensure universal core renal/electrolyte/CBC/CRP baselines only when explicitly omitted is avoided by checking in audit;
  // do NOT silently inject normal values so every abnormal case carries true authored data.
  const instrumentalResults: PulmonologyCase['instrumentalResults'] = {};
  for (const [k, st, az, tr, pat, mod] of s.inst) {
    instrumentalResults[k] = {
      status: st,
      summary: { az, tr },
      ...(pat ? { imagingPattern: pat } : {}),
      ...(mod ? { modality: mod } : {}),
    };
  }

  const [ph, paco2, pao2, hco3, sao2, fio2, abgStatus, abgAz, abgTr] = s.abg;

  const spiroObj = s.spiro
    ? {
        fev1Pct: s.spiro[0],
        fvcPct: s.spiro[1],
        fev1FvcRatio: s.spiro[2],
        pattern: s.spiro[3],
        interpretation: { az: s.spiro[4], tr: s.spiro[5] },
        ...(s.spiro[6] !== undefined ? { bdReversibilityPct: s.spiro[6] } : {}),
        ...(s.spiro[7] !== undefined ? { dlcoPct: s.spiro[7] } : {}),
      }
    : undefined;

  return {
    id: s.id,
    patientId: s.pid,
    categoryId: s.cat,
    difficulty: s.diff,
    isEmergency: s.emg,
    diseaseName: bt(s.dis),
    title: bt(s.title),
    patientName: s.name,
    age: s.age,
    sex: s.sex,
    weightKg: s.wt,
    arrivalTime: s.time,
    generalCondition: bt(s.cond),
    consciousness: spo2 < 70 || ph < 7.12
      ? { az: 'Yuxuludur / qarışıqdır (QKS 12–13)', tr: 'Uykulu / konfüze (GKS 12–13)' }
      : { az: 'Aydındır (QKS 15)', tr: 'Açık (GKS 15)' },
    chiefComplaint: bt(s.cc),
    initialSummary: bt(s.sum),
    vitals,
    patientFacts: {
      hpi: bt(s.hpi),
      pain: bt(s.pain),
      pmh: bt(s.pmh),
      surgical: s.surg ? bt(s.surg) : { az: 'Keçirilmiş cərrahi əməliyyat qeyd edilmir.', tr: 'Geçirilmiş cerrahi öyküsü yok.' },
      medications: bt(s.meds),
      allergies: s.alg ? bt(s.alg) : { az: 'Məlum dərman allergiyası yoxdur.', tr: 'Bilinen ilaç alerjisi yok.' },
      family: bt(s.fam),
      social: bt(s.soc),
      risk_factors: bt(s.rf),
      ros: bt(s.ros),
    },
    essentialAnamnesis: ['hpi', 'pain', 'pmh', 'medications', 'allergies', 'family', 'social', 'risk_factors', 'ros'],
    examFindings: {
      general: bt(s.ex.gen),
      inspection_work: bt(s.ex.work),
      lung_auscultation: bt(s.ex.lung),
      percussion: bt(s.ex.perc),
      tactile_fremitus: s.ex.frem ? bt(s.ex.frem) : { az: 'Səs titrəməsi simmetrik və normadır.', tr: 'Vokal fremitus simetrik ve normal.' },
      trachea_mediastinum: s.ex.trach ? bt(s.ex.trach) : { az: 'Traxeya orta xətdədir.', tr: 'Trakea orta hatta.' },
      heart_jvp: s.ex.heart ? bt(s.ex.heart) : { az: 'Ürək tonları ritmikdir, boyun venaları şişkin deyil.', tr: 'Kalp sesleri ritmik, juguler venöz dolgunluk yok.' },
      extremities_dvt: s.ex.ext ? bt(s.ex.ext) : { az: 'Baldır ödemi və ya Homan əlaməti yoxdur.', tr: 'Baldır ödemi veya DVT bulgusu yok.' },
    },
    essentialExams: s.exEss || ['general', 'inspection_work', 'lung_auscultation', 'percussion'],
    labResults,
    essentialLabs: s.labEss,
    abg: { ph, paco2, pao2, hco3, sao2, fio2, status: abgStatus, acidBase: { az: abgAz, tr: abgTr } },
    ...(spiroObj ? { spirometry: spiroObj } : {}),
    instrumentalResults,
    essentialInstrumental: s.instEss,
    cxrPattern: s.cxr,
    ...(s.ct ? { ctPattern: s.ct } : {}),
    ecgPattern: s.ecg,
    ecgDescription: bt(s.ecgDesc),
    answerKey: {
      primaryDiagnosis: bt(s.dx),
      icd10: s.icd,
      severity: bt(s.sev),
      differentials: bl(s.diffs),
      differentialExplanations: bt(s.diffExp),
      diagnosticCriteria: bl(s.crit),
      keyFindings: bl(s.keys),
      explanation: bt(s.exp),
    },
    referencePlan: {
      immediateActions: bl(s.act),
      medications: bl(s.rx),
      interventions: bl(s.interv),
      monitoring: bt(s.mon),
      furtherTests: bl(s.further),
      disposition: bt(s.disp),
      consultation: bt(s.cons),
      contraindications: bl(s.contra),
      criticalErrors: bl(s.errs),
    },
    evaluationCriteria: bl(s.evalCrit),
    medicalReferences: s.refs,
    guidelineVersion: s.refs[0],
  };
}
