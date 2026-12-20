import React, { useMemo, useRef, useState } from 'react';
import {
  Database,
  Plus,
  Search,
  Download,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Edit3,
  ShieldCheck,
  FlaskConical,
  RotateCcw,
  X,
  Save,
  Copy,
} from 'lucide-react';
import {
  CARDIOLOGY_CATEGORIES,
  type CardiologyCase,
  type CardioLabItem,
} from '../data/cardiologyCategories';
import type { Difficulty, EcgPattern, Language } from '../types/medsim';
import {
  PHASE4_BUCKETS,
  mapCategoryToBucket,
  validateCardiologyCase,
  findDuplicateCases,
  getCaseDatabaseStats,
  exportCardioDbJson,
  importCardioDbJson,
  expectedHrRange,
  type CardioDbOverrides,
  type CaseCompletionRecord,
} from '../utils/cardioCaseDb';
import { buildCardioCase } from '../data/cardioBatchHelper';

interface Props {
  lang: Language;
  cases: CardiologyCase[];
  completedMap: Record<string, CaseCompletionRecord>;
  overrides: CardioDbOverrides;
  labRefs: CardioLabItem[];
  onSaveOverrides: (next: CardioDbOverrides) => void;
  onSaveLabRefs: (next: CardioLabItem[]) => void;
  onResetLabRefs: () => void;
  onOpenCase: (c: CardiologyCase, blind: boolean) => void;
}

const ECG_PATTERNS: EcgPattern[] = [
  'normal', 'stemi_anterior', 'stemi_inferior', 'nstemi', 'sinus_tachy',
  'afib', 'atrial_flutter', 'vtach', 'vfib', 'av_block_1',
  'av_block_2', 'av_block_3', 'bbb_lbbb', 'pericarditis', 'hyperkalemia', 'pe_s1q3t3',
];

const DIFF_LABELS: Record<Difficulty, { az: string; tr: string }> = {
  beginner: { az: 'Başlanğıc', tr: 'Başlangıç' },
  intermediate: { az: 'Orta', tr: 'Orta' },
  advanced: { az: 'İrəli', tr: 'İleri' },
  expert: { az: 'Ekspert', tr: 'Uzman' },
};

interface DraftForm {
  id?: string;
  patientName: string;
  age: number;
  sex: 'male' | 'female';
  categoryId: string;
  difficulty: Difficulty;
  isEmergency: boolean;
  source: 'verified_reference' | 'ai_generated';
  diseaseAz: string;
  diseaseTr: string;
  titleAz: string;
  titleTr: string;
  complaintAz: string;
  complaintTr: string;
  primaryDxAz: string;
  primaryDxTr: string;
  icd10: string;
  ecgPattern: EcgPattern;
  bpSys: number;
  bpDia: number;
  hr: number;
  spo2: number;
  reference: string;
  explanationAz: string;
  explanationTr: string;
}

function emptyDraft(): DraftForm {
  return {
    patientName: '',
    age: 55,
    sex: 'male',
    categoryId: 'ami',
    difficulty: 'intermediate',
    isEmergency: true,
    source: 'ai_generated',
    diseaseAz: '',
    diseaseTr: '',
    titleAz: '',
    titleTr: '',
    complaintAz: '',
    complaintTr: '',
    primaryDxAz: '',
    primaryDxTr: '',
    icd10: 'I21.9',
    ecgPattern: 'normal',
    bpSys: 130,
    bpDia: 80,
    hr: 80,
    spo2: 97,
    reference: 'ESC Guidelines',
    explanationAz: '',
    explanationTr: '',
  };
}

export const CardiologyDbManager: React.FC<Props> = ({
  lang,
  cases,
  completedMap,
  overrides,
  labRefs,
  onSaveOverrides,
  onSaveLabRefs,
  onResetLabRefs,
  onOpenCase,
}) => {
  const az = lang === 'az';
  const [subTab, setSubTab] = useState<'browse' | 'stats' | 'validation' | 'labs'>('browse');
  const [search, setSearch] = useState('');
  const [bucketFilter, setBucketFilter] = useState<string>('all');
  const [diffFilter, setDiffFilter] = useState<string>('all');
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [editing, setEditing] = useState<DraftForm | null>(null);
  const [labDraft, setLabDraft] = useState<CardioLabItem[]>(labRefs);
  const fileRef = useRef<HTMLInputElement>(null);

  const completedIds = useMemo(() => new Set(Object.keys(completedMap)), [completedMap]);
  const stats = useMemo(() => getCaseDatabaseStats(cases, completedIds), [cases, completedIds]);
  const validationResults = useMemo(() => cases.map((c) => ({ c, res: validateCardiologyCase(c) })), [cases]);
  const invalidItems = useMemo(() => validationResults.filter((x) => !x.res.valid || x.res.issues.length > 0), [validationResults]);
  const duplicates = useMemo(() => findDuplicateCases(cases), [cases]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cases.filter((c) => {
      if (bucketFilter !== 'all' && mapCategoryToBucket(c.categoryId) !== bucketFilter) return false;
      if (diffFilter !== 'all' && c.difficulty !== diffFilter) return false;
      if (!q) return true;
      return (
        c.id.toLowerCase().includes(q) ||
        c.patientId.toLowerCase().includes(q) ||
        c.patientName.toLowerCase().includes(q) ||
        c.diseaseName.az.toLowerCase().includes(q) ||
        c.diseaseName.tr.toLowerCase().includes(q) ||
        c.answerKey.icd10.toLowerCase().includes(q)
      );
    });
  }, [cases, bucketFilter, diffFilter, search]);

  const handleExport = () => {
    const json = exportCardioDbJson(cases);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `medsim-cardiology-cases-${cases.length}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg({
      type: 'ok',
      text: az ? `${cases.length} hal JSON faylı kimi ixrac edildi.` : `${cases.length} vaka JSON olarak dışa aktarıldı.`,
    });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const raw = await file.text();
    const existingIds = new Set(cases.map((c) => c.id));
    const result = importCardioDbJson(raw, existingIds);
    e.target.value = '';
    if (result.parseError) {
      setStatusMsg({ type: 'err', text: `${az ? 'JSON xətası' : 'JSON hatası'}: ${result.parseError}` });
      return;
    }
    if (result.imported.length > 0) {
      onSaveOverrides({
        ...overrides,
        added: [...overrides.added, ...result.imported],
      });
    }
    setStatusMsg({
      type: result.imported.length > 0 ? 'ok' : 'err',
      text: az
        ? `İdxal: ${result.imported.length} əlavə edildi, ${result.rejected.length} rədd edildi.`
        : `İçe aktarma: ${result.imported.length} eklendi, ${result.rejected.length} reddedildi.`,
    });
  };

  const handleDelete = (id: string) => {
    onSaveOverrides({
      added: overrides.added.filter((c) => c.id !== id),
      edited: Object.fromEntries(Object.entries(overrides.edited).filter(([k]) => k !== id)),
      deletedIds: [...new Set([...overrides.deletedIds, id])],
    });
    setStatusMsg({
      type: 'ok',
      text: az ? `Hal (${id}) bazadan silindi.` : `Vaka (${id}) veritabanından silindi.`,
    });
  };

  const handleStartEdit = (c: CardiologyCase) => {
    setEditing({
      id: c.id,
      patientName: c.patientName,
      age: c.age,
      sex: c.sex,
      categoryId: c.categoryId,
      difficulty: c.difficulty,
      isEmergency: c.isEmergency,
      source: c.source || 'verified_reference',
      diseaseAz: c.diseaseName.az,
      diseaseTr: c.diseaseName.tr,
      titleAz: c.title.az,
      titleTr: c.title.tr,
      complaintAz: c.chiefComplaint.az,
      complaintTr: c.chiefComplaint.tr,
      primaryDxAz: c.answerKey.primaryDiagnosis.az,
      primaryDxTr: c.answerKey.primaryDiagnosis.tr,
      icd10: c.answerKey.icd10,
      ecgPattern: c.ecgPattern,
      bpSys: c.vitals.bpSys,
      bpDia: c.vitals.bpDia,
      hr: c.vitals.hr,
      spo2: c.vitals.spo2,
      reference: c.medicalReferences[0] || 'ESC Guidelines',
      explanationAz: c.answerKey.explanation.az,
      explanationTr: c.answerKey.explanation.tr,
    });
  };

  const handleSaveDraft = () => {
    if (!editing) return;
    if (!editing.patientName.trim() || !editing.diseaseAz.trim() || !editing.complaintAz.trim()) {
      setStatusMsg({
        type: 'err',
        text: az ? 'Ad, xəstəlik adı və əsas şikayət məcburidir.' : 'Ad, hastalık adı ve şikayet zorunludur.',
      });
      return;
    }

    const existing = editing.id ? cases.find((x) => x.id === editing.id) : undefined;
    const hrRange = expectedHrRange(editing.hr);

    if (existing) {
      const updated: CardiologyCase = {
        ...existing,
        patientName: editing.patientName.trim(),
        age: editing.age,
        sex: editing.sex,
        categoryId: editing.categoryId,
        difficulty: editing.difficulty,
        isEmergency: editing.isEmergency,
        source: editing.source,
        diseaseName: { az: editing.diseaseAz.trim(), tr: (editing.diseaseTr || editing.diseaseAz).trim() },
        title: { az: (editing.titleAz || editing.diseaseAz).trim(), tr: (editing.titleTr || editing.diseaseTr || editing.diseaseAz).trim() },
        chiefComplaint: { az: editing.complaintAz.trim(), tr: (editing.complaintTr || editing.complaintAz).trim() },
        vitals: { ...existing.vitals, bpSys: editing.bpSys, bpDia: editing.bpDia, hr: editing.hr, spo2: editing.spo2 },
        ecgPattern: editing.ecgPattern,
        ecgAnswerKey: { ...existing.ecgAnswerKey, hrRange },
        answerKey: {
          ...existing.answerKey,
          primaryDiagnosis: { az: (editing.primaryDxAz || editing.diseaseAz).trim(), tr: (editing.primaryDxTr || editing.diseaseTr || editing.diseaseAz).trim() },
          icd10: editing.icd10.trim() || 'I25.9',
          explanation: { az: (editing.explanationAz || existing.answerKey.explanation.az).trim(), tr: (editing.explanationTr || existing.answerKey.explanation.tr).trim() },
        },
        medicalReferences: [editing.reference.trim() || 'ESC Guidelines', ...existing.medicalReferences.slice(1)],
      };
      onSaveOverrides({
        ...overrides,
        edited: { ...overrides.edited, [updated.id]: updated },
      });
      setStatusMsg({ type: 'ok', text: az ? 'Hal yeniləndi.' : 'Vaka güncellendi.' });
    } else {
      const newId = `cc-custom-${Date.now()}`;
      const newPid = `MED-C-${String(Date.now()).slice(-4)}`;
      const created = buildCardioCase({
        id: newId,
        pid: newPid,
        cat: editing.categoryId,
        diff: editing.difficulty,
        emg: editing.isEmergency,
        src: editing.source,
        dis: [editing.diseaseAz.trim(), (editing.diseaseTr || editing.diseaseAz).trim()],
        title: [(editing.titleAz || editing.diseaseAz).trim(), (editing.titleTr || editing.diseaseTr || editing.diseaseAz).trim()],
        name: editing.patientName.trim(),
        age: editing.age,
        sex: editing.sex,
        time: new Date().toTimeString().slice(0, 5),
        cond: ['Orta', 'Orta'],
        cc: [editing.complaintAz.trim(), (editing.complaintTr || editing.complaintAz).trim()],
        sum: [
          `${editing.age} yaşlı pasiyent: ${editing.complaintAz.trim()}`,
          `${editing.age} yaşında hasta: ${(editing.complaintTr || editing.complaintAz).trim()}`,
        ],
        v: [editing.bpSys, editing.bpDia, editing.hr, 18, editing.spo2, 36.6],
        hpi: [editing.complaintAz.trim(), (editing.complaintTr || editing.complaintAz).trim()],
        pain: ['Klinik dəyərləndirmə tələb olunur.', 'Klinik değerlendirme gerekli.'],
        pmh: ['Dəqiqləşdirilməyib.', 'Belirtilmedi.'],
        meds: ['Dəqiqləşdirilməyib.', 'Belirtilmedi.'],
        fam: ['Məlum deyil.', 'Bilinmiyor.'],
        soc: ['Məlum deyil.', 'Bilinmiyor.'],
        rf: ['Kardiovaskulyar risk qiymətləndirilməlidir.', 'Kardiyovasküler risk değerlendirilmelidir.'],
        ros: ['Əlavə simptomlar soruşulmalıdır.', 'Ek semptomlar sorgulanmalıdır.'],
        ex: {
          gen: ['Müşahidə olunur.', 'Gözlem altında.'],
          pulse: [`${editing.hr}/dəq`, `${editing.hr}/dk`],
          heart: ['S1/S2 qiymətləndirilməlidir.', 'S1/S2 değerlendirilmelidir.'],
          lung: ['Auskultasiya edilməlidir.', 'Oskülte edilmelidir.'],
        },
        labs: [['troponin_i', '10', 'normal', 'İlkin dəyər.', 'Başlangıç değeri.']],
        labEss: ['troponin_i', 'cbc', 'creatinine'],
        inst: [['ecg', 'normal', '12-kanal EKQ qiymətləndirildi.', '12 derivasyon EKG değerlendirildi.']],
        instEss: ['ecg'],
        ecg: editing.ecgPattern,
        ecgDesc: [`${editing.ecgPattern} · ${editing.hr}/dəq`, `${editing.ecgPattern} · ${editing.hr}/dk`],
        ecgKey: { hrRange, rhythm: 'sinus', axis: 'normal', stChange: 'none', tWave: 'normal', qWaves: 'absent', conduction: 'normal' },
        dx: [(editing.primaryDxAz || editing.diseaseAz).trim(), (editing.primaryDxTr || editing.diseaseTr || editing.diseaseAz).trim()],
        icd: editing.icd10.trim() || 'I25.9',
        sev: [editing.isEmergency ? 'Yüksək' : 'Orta', editing.isEmergency ? 'Yüksek' : 'Orta'],
        diffs: [['Alternativ kardioloji diaqnoz'], ['Alternatif kardiyoloji tanı']],
        diffExp: ['Klinik dəyərləndirməyə əsaslanır.', 'Klinik değerlendirmeye dayanır.'],
        crit: [['Anamnez', 'EKQ', 'Biomarker'], ['Anamnez', 'EKG', 'Biyobelirteç']],
        keys: [[editing.diseaseAz.trim()], [(editing.diseaseTr || editing.diseaseAz).trim()]],
        exp: [(editing.explanationAz || editing.diseaseAz).trim(), (editing.explanationTr || editing.diseaseTr || editing.diseaseAz).trim()],
        act: [['İlkin qiymətləndirmə və EKQ'], ['İlk değerlendirme ve EKG']],
        rx: [['Təlimata uyğun müalicə'], ['Kılavuza uygun tedavi']],
        interv: [['Kardioloji müdaxilə qiymətləndirilməsi']],
        mon: ['Vital göstəricilər və telemetriya.', 'Vital bulgular ve telemetri.'],
        further: [['ExoKQ'], ['EKO']],
        disp: ['Kardiologiya şöbəsi.', 'Kardiyoloji servisi.'],
        cons: ['Kardioloq.', 'Kardiyolog.'],
        contra: [['Əks-göstərişləri yoxlayın']],
        errs: [['EKQ və anamnezi atlamaq']],
        refs: [editing.reference.trim() || 'ESC Guidelines'],
      });
      onSaveOverrides({
        ...overrides,
        added: [...overrides.added, created],
      });
      setStatusMsg({ type: 'ok', text: az ? 'Yeni hal bazaya əlavə edildi.' : 'Yeni vaka veritabanına eklendi.' });
    }
    setEditing(null);
  };

  return (
    <div className="space-y-5">
      {/* Header & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-600/10 text-teal-600 dark:text-teal-400 flex items-center justify-center">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {az ? 'Kardiologiya Hal Bazası İdarəetməsi' : 'Kardiyoloji Vaka Veritabanı Yönetimi'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {az
                ? `${stats.total} hal · ${stats.completedCount} tamamlanıb · ${stats.invalidCount} xətalı · ${stats.duplicateGroupCount} dublikat qrupu`
                : `${stats.total} vaka · ${stats.completedCount} tamamlandı · ${stats.invalidCount} hatalı · ${stats.duplicateGroupCount} tekrar grubu`}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setEditing(emptyDraft())}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {az ? 'Yeni hal' : 'Yeni vaka'}
          </button>
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {az ? 'JSON ixrac' : 'JSON dışa aktar'}
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            {az ? 'JSON idxal' : 'JSON içe aktar'}
          </button>
          <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={handleImportFile} />
        </div>
      </div>

      {statusMsg && (
        <div
          className={`flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-medium border ${
            statusMsg.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
          }`}
        >
          <span>{statusMsg.text}</span>
          <button onClick={() => setStatusMsg(null)} className="cursor-pointer"><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        {[
          { id: 'browse', icon: Search, label: az ? 'Baza siyahısı' : 'Vaka listesi' },
          { id: 'stats', icon: Database, label: az ? 'Statistika' : 'İstatistikler' },
          { id: 'validation', icon: ShieldCheck, label: az ? 'Validasiya və dublikatlar' : 'Doğrulama ve tekrarlar' },
          { id: 'labs', icon: FlaskConical, label: az ? 'Lab referansları' : 'Lab referansları' },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setSubTab(tab.id as typeof subTab);
                if (tab.id === 'labs') setLabDraft(labRefs);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                active
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* BROWSE TAB */}
      {subTab === 'browse' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={az ? 'ID, ad, xəstəlik, ICD-10...' : 'ID, ad, hastalık, ICD-10...'}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </div>
            <select
              value={bucketFilter}
              onChange={(e) => setBucketFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
            >
              <option value="all">{az ? 'Bütün kateqoriyalar' : 'Tüm kategoriler'}</option>
              {PHASE4_BUCKETS.map((b) => (
                <option key={b.id} value={b.id}>{b.name[lang]}</option>
              ))}
            </select>
            <select
              value={diffFilter}
              onChange={(e) => setDiffFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
            >
              <option value="all">{az ? 'Bütün çətinliklər' : 'Tüm zorluklar'}</option>
              {(Object.keys(DIFF_LABELS) as Difficulty[]).map((d) => (
                <option key={d} value={d}>{DIFF_LABELS[d][lang]}</option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-2.5">#</th>
                  <th className="px-3 py-2.5">ID / ICD</th>
                  <th className="px-3 py-2.5">{az ? 'Pasiyent' : 'Hasta'}</th>
                  <th className="px-3 py-2.5">{az ? 'Diaqnoz (admin)' : 'Tanı (yönetim)'}</th>
                  <th className="px-3 py-2.5">{az ? 'Çətinlik' : 'Zorluk'}</th>
                  <th className="px-3 py-2.5">{az ? 'Mənbə' : 'Kaynak'}</th>
                  <th className="px-3 py-2.5 text-right">{az ? 'Əməliyyat' : 'İşlem'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((c, idx) => {
                  const rec = completedMap[c.id];
                  const val = validateCardiologyCase(c);
                  return (
                    <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-3 py-2 font-mono text-slate-400">{idx + 1}</td>
                      <td className="px-3 py-2">
                        <div className="font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-200">{c.patientId}</div>
                        <div className="text-[10px] text-slate-400">{c.answerKey.icd10}</div>
                      </td>
                      <td className="px-3 py-2">
                        <div className="font-medium text-slate-900 dark:text-white">{c.patientName}</div>
                        <div className="text-[10px] text-slate-400">{c.age} · {c.sex === 'male' ? (az ? 'K' : 'E') : 'Q'}</div>
                      </td>
                      <td className="px-3 py-2">
                        <div className="font-medium text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                          {val.valid ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          ) : (
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          )}
                          <span className="truncate max-w-[240px]">{c.diseaseName[lang]}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 truncate max-w-[240px]">
                          {c.medicalReferences[0]} {rec ? `· ✓ ${rec.bestScore}/100` : ''}
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                          {DIFF_LABELS[c.difficulty][lang]}
                        </span>
                        {c.isEmergency && (
                          <div className="text-[10px] font-bold text-rose-600 dark:text-rose-400">
                            {az ? 'TƏCİLİ' : 'ACİL'}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2 text-[11px] text-slate-500 dark:text-slate-400">
                        {c.source === 'ai_generated'
                          ? (az ? 'Süni intellekt / İstifadəçi' : 'Yapay zeka / Kullanıcı')
                          : (az ? 'Təsdiqli istinad' : 'Doğrulanmış kaynak')}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => onOpenCase(c, false)}
                            title={az ? 'Aç' : 'Aç'}
                            className="px-2 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 hover:bg-teal-100 text-[11px] font-semibold cursor-pointer"
                          >
                            {az ? 'Aç' : 'Aç'}
                          </button>
                          <button
                            onClick={() => handleStartEdit(c)}
                            title={az ? 'Redaktə' : 'Düzenle'}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(c.id)}
                            title={az ? 'Sil' : 'Sil'}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* STATS TAB */}
      {subTab === 'stats' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: az ? 'Ümumi hal' : 'Toplam vaka', val: stats.total, color: 'text-teal-600' },
              { label: az ? 'Tamamlanmış' : 'Tamamlanan', val: stats.completedCount, color: 'text-emerald-600' },
              { label: az ? 'Təcili hallar' : 'Acil vakalar', val: stats.emergencyCount, color: 'text-rose-600' },
              { label: az ? 'Təsdiqli istinad' : 'Doğrulanmış kaynak', val: stats.verifiedCount, color: 'text-blue-600' },
            ].map((k) => (
              <div key={k.label} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                <div className="text-xs text-slate-500 dark:text-slate-400">{k.label}</div>
                <div className={`text-2xl font-bold mt-1 ${k.color}`}>{k.val}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {az ? 'Kateqoriya üzrə paylanma' : 'Kategoriye göre dağılım'}
              </h3>
              {stats.byBucket.map((b) => {
                const pct = Math.min(100, Math.round((b.count / Math.max(1, b.target)) * 100));
                return (
                  <div key={b.id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700 dark:text-slate-200 font-medium">{b.name[lang]}</span>
                      <span className="font-mono text-slate-500">{b.count} / {b.target}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className={`h-full rounded-full ${b.count >= b.target ? 'bg-teal-500' : 'bg-amber-500'}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {az ? 'Çətinlik səviyyəsi' : 'Zorluk düzeyi'}
              </h3>
              {(Object.keys(DIFF_LABELS) as Difficulty[]).map((d) => {
                const cnt = stats.byDifficulty[d];
                const pct = Math.round((cnt / Math.max(1, stats.total)) * 100);
                return (
                  <div key={d} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700 dark:text-slate-200 font-medium">{DIFF_LABELS[d][lang]}</span>
                      <span className="font-mono text-slate-500">{cnt} ({pct}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full rounded-full bg-blue-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                {az
                  ? `Təsdiqli klinik istinad: ${stats.verifiedCount} · AI/İstifadəçi ssenariləri: ${stats.aiGeneratedCount}`
                  : `Doğrulanmış klinik kaynak: ${stats.verifiedCount} · YZ/Kullanıcı senaryoları: ${stats.aiGeneratedCount}`}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VALIDATION TAB */}
      {subTab === 'validation' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className={`p-4 rounded-2xl border ${stats.invalidCount === 0 ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800' : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'}`}>
              <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
                {stats.invalidCount === 0 ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-amber-600" />}
                {az ? 'Tamlıq və tibbi uyğunluq' : 'Tamlık ve tıbbi tutarlılık'}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                {stats.invalidCount === 0
                  ? (az ? `Bütün ${stats.total} hal validasiyadan uğurla keçdi.` : `Tüm ${stats.total} vaka doğrulamadan başarıyla geçti.`)
                  : (az ? `${stats.invalidCount} halda xəta tapıldı.` : `${stats.invalidCount} vakada hata bulundu.`)}
              </p>
            </div>
            <div className={`p-4 rounded-2xl border ${duplicates.length === 0 ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800' : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800'}`}>
              <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
                <Copy className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                {az ? 'Dublikat aşkarlanması' : 'Tekrar tespiti'}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                {duplicates.length === 0
                  ? (az ? 'Heç bir dublikat ID, pasiyent ID və ya klinik imza yoxdur.' : 'Hiçbir tekrar ID, hasta ID veya klinik imza yok.')
                  : (az ? `${duplicates.length} dublikat qrupu tapıldı.` : `${duplicates.length} tekrar grubu bulundu.`)}
              </p>
            </div>
          </div>

          {duplicates.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 rounded-2xl p-4 space-y-2">
              <h4 className="text-xs font-bold text-rose-600">{az ? 'Dublikat qrupları' : 'Tekrar grupları'}</h4>
              {duplicates.map((d, i) => (
                <div key={i} className="text-xs text-slate-700 dark:text-slate-300 font-mono">
                  [{d.reason}] {d.key} → {d.caseIds.join(', ')}
                </div>
              ))}
            </div>
          )}

          {invalidItems.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">{az ? 'Qeydlər və xətalar' : 'Uyarılar ve hatalar'}</h4>
              {invalidItems.map(({ c, res }) => (
                <div key={c.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-xs space-y-1">
                  <div className="font-semibold text-slate-800 dark:text-white">{c.patientId} — {c.diseaseName[lang]}</div>
                  {res.issues.map((iss, j) => (
                    <div key={j} className={iss.severity === 'error' ? 'text-rose-600' : 'text-amber-600'}>
                      • {iss.message[lang]}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* LAB REFS TAB */}
      {subTab === 'labs' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {az ? 'Laboratoriya referans intervallarını tənzimləyin.' : 'Laboratuvar referans aralıklarını düzenleyin.'}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => { onResetLabRefs(); setStatusMsg({ type: 'ok', text: az ? 'Referans intervalları sıfırlandı.' : 'Referans aralıkları sıfırlandı.' }); }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {az ? 'Standarta qaytar' : 'Varsayılana dön'}
              </button>
              <button
                onClick={() => { onSaveLabRefs(labDraft); setStatusMsg({ type: 'ok', text: az ? 'Referans intervalları yadda saxlanıldı.' : 'Referans aralıkları kaydedildi.' }); }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-semibold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {az ? 'Yadda saxla' : 'Kaydet'}
              </button>
            </div>
          </div>
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-2">{az ? 'Test' : 'Test'}</th>
                  <th className="px-3 py-2">{az ? 'Vahid' : 'Birim'}</th>
                  <th className="px-3 py-2">{az ? 'Referans interval' : 'Referans aralık'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {labDraft.map((item, idx) => (
                  <tr key={item.id}>
                    <td className="px-3 py-2 font-medium text-slate-800 dark:text-white">{item.name[lang]}</td>
                    <td className="px-3 py-2">
                      <input
                        value={item.unit}
                        onChange={(e) => {
                          const next = [...labDraft];
                          next[idx] = { ...item, unit: e.target.value };
                          setLabDraft(next);
                        }}
                        className="w-28 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        value={item.referenceRange}
                        onChange={(e) => {
                          const next = [...labDraft];
                          next[idx] = { ...item, referenceRange: e.target.value };
                          setLabDraft(next);
                        }}
                        className="w-56 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADD / EDIT MODAL */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editing.id
                  ? (az ? 'Halı redaktə et' : 'Vakayı düzenle')
                  : (az ? 'Yeni kardiologiya halı əlavə et' : 'Yeni kardiyoloji vakası ekle')}
              </h3>
              <button onClick={() => setEditing(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">{az ? 'Pasiyent adı' : 'Hasta adı'}</span>
                <input value={editing.patientName} onChange={(e) => setEditing({ ...editing, patientName: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">{az ? 'Yaş' : 'Yaş'}</span>
                  <input type="number" min={1} max={110} value={editing.age} onChange={(e) => setEditing({ ...editing, age: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800" />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">{az ? 'Cins' : 'Cinsiyet'}</span>
                  <select value={editing.sex} onChange={(e) => setEditing({ ...editing, sex: e.target.value as 'male' | 'female' })} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                    <option value="male">{az ? 'Kişi' : 'Erkek'}</option>
                    <option value="female">{az ? 'Qadın' : 'Kadın'}</option>
                  </select>
                </label>
              </div>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">{az ? 'Kateqoriya' : 'Kategori'}</span>
                <select value={editing.categoryId} onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                  {CARDIOLOGY_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.name[lang]}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">{az ? 'Çətinlik' : 'Zorluk'}</span>
                <select value={editing.difficulty} onChange={(e) => setEditing({ ...editing, difficulty: e.target.value as Difficulty })} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                  {(Object.keys(DIFF_LABELS) as Difficulty[]).map((d) => (
                    <option key={d} value={d}>{DIFF_LABELS[d][lang]}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">{az ? 'Xəstəlik adı (AZ)' : 'Hastalık adı (AZ)'}</span>
                <input value={editing.diseaseAz} onChange={(e) => setEditing({ ...editing, diseaseAz: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">{az ? 'Xəstəlik adı (TR)' : 'Hastalık adı (TR)'}</span>
                <input value={editing.diseaseTr} onChange={(e) => setEditing({ ...editing, diseaseTr: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">{az ? 'Əsas şikayət (AZ)' : 'Başvuru şikayeti (AZ)'}</span>
                <input value={editing.complaintAz} onChange={(e) => setEditing({ ...editing, complaintAz: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">{az ? 'Əsas şikayət (TR)' : 'Başvuru şikayeti (TR)'}</span>
                <input value={editing.complaintTr} onChange={(e) => setEditing({ ...editing, complaintTr: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">EKQ / ECG</span>
                <select value={editing.ecgPattern} onChange={(e) => setEditing({ ...editing, ecgPattern: e.target.value as EcgPattern })} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                  {ECG_PATTERNS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">ICD-10</span>
                <input value={editing.icd10} onChange={(e) => setEditing({ ...editing, icd10: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </label>
              <div className="grid grid-cols-4 gap-2 md:col-span-2">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">Sys</span>
                  <input type="number" value={editing.bpSys} onChange={(e) => setEditing({ ...editing, bpSys: Number(e.target.value) })} className="w-full px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800" />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">Dia</span>
                  <input type="number" value={editing.bpDia} onChange={(e) => setEditing({ ...editing, bpDia: Number(e.target.value) })} className="w-full px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800" />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">HR</span>
                  <input type="number" value={editing.hr} onChange={(e) => setEditing({ ...editing, hr: Number(e.target.value) })} className="w-full px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800" />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">SpO2</span>
                  <input type="number" value={editing.spo2} onChange={(e) => setEditing({ ...editing, spo2: Number(e.target.value) })} className="w-full px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800" />
                </label>
              </div>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">{az ? 'Təlimat istinadı' : 'Kılavuz kaynağı'}</span>
                <input value={editing.reference} onChange={(e) => setEditing({ ...editing, reference: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </label>
              <label className="space-y-1 flex items-center gap-2 pt-5">
                <input type="checkbox" checked={editing.isEmergency} onChange={(e) => setEditing({ ...editing, isEmergency: e.target.checked })} />
                <span className="font-semibold text-slate-700 dark:text-slate-200">{az ? 'Təcili hal (Emergency)' : 'Acil vaka'}</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button onClick={() => setEditing(null)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                {az ? 'Ləğv et' : 'İptal'}
              </button>
              <button onClick={handleSaveDraft} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer">
                <Save className="w-3.5 h-3.5" />
                {az ? 'Yadda saxla' : 'Kaydet'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
