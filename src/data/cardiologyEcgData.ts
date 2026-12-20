import type { CardiologyCase, EcgAnswerKey, EcgMeasurements } from './cardiologyCategories';
import type { EcgPattern } from '../types/medsim';

const t = (az: string, tr: string) => ({ az, tr });

function hashInt(str: string, salt = 0): number {
  let h = (2166136261 ^ salt) >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

function ranged(id: string, salt: number, min: number, max: number): number {
  const ratio = (hashInt(id, salt) % 10000) / 9999;
  return Math.round(min + ratio * (max - min));
}

function expectedHrRange(hr: number): EcgAnswerKey['hrRange'] {
  if (hr === 0) return 'very_tachy';
  if (hr < 60) return 'brady';
  if (hr <= 100) return 'normal';
  if (hr <= 150) return 'tachy';
  return 'very_tachy';
}

/** Bazett QTc (ms) given QT (ms) and HR (bpm). Returns 0 for pulseless arrest (VF). */
function calcQtc(qtMs: number, hr: number): number {
  if (hr <= 0 || qtMs <= 0) return 0;
  const rrSec = 60 / hr;
  return Math.round(qtMs / Math.sqrt(rrSec));
}

interface EcgPatch {
  pattern: EcgPattern;
  keyPatch?: Partial<EcgAnswerKey>;
  description?: { az: string; tr: string };
  overrideQtcMs?: number;
  overridePrMs?: number | null;
  overrideQrsMs?: number;
}

/**
 * Targeted clinical ECG corrections where earlier cases used an inaccurate/generic pattern
 * (e.g., lateral MI rendered as anterior, posterior MI as NSTEMI, Wellens as NSTEMI,
 * De Winter as hyperkalemia, Torsades as monomorphic VT, SVT as sinus tachycardia,
 * Mobitz I as Mobitz II, cocaine vasospasm without ST elevation, RBBB/tamponade/old-MI Q waves).
 */
const CASE_ECG_FIXES: Record<string, EcgPatch> = {
  'cc-02-stemi-inferior': {
    pattern: 'stemi_inferior_rv',
    description: t(
      'II, III, aVF aparmalarında ST elevasiyası (III > II), V1-də ST yüksəlişi (RV infarktı riski), I/aVL resiprok depressiya və sinus bradikardiyası.',
      'II, III, aVF derivasyonlarında ST elevasyonu (III > II), V1’de ST artışı (RV enfarktüsü riski), I/aVL resiprokal depresyon ve sinüs bradikardisi.',
    ),
  },
  'cc-03-stemi-lateral': {
    pattern: 'stemi_lateral',
    keyPatch: { axis: 'left' },
    description: t(
      'I, aVL, V5–V6 aparmalarında konveks ST elevasiyası, III və aVF-də resiprok ST depressiyası (LCx lateral STEMI).',
      'I, aVL, V5–V6 derivasyonlarında konveks ST elevasyonu, III ve aVF’de resiprokal ST depresyonu (LCx lateral STEMI).',
    ),
  },
  'cc-29-congenital-asd': {
    pattern: 'bbb_rbbb',
    keyPatch: { axis: 'right', conduction: 'wide_qrs' },
    description: t(
      'Sinus ritmi, sağa ox meyli, V1–V2-də RSR′ (“dovşan qulağı”) və I, aVL, V5–V6-da geniş S dalğası (RBBB — ASD ilə uyğun sağ ürək yüklənməsi).',
      'Sinüs ritmi, sağ aks deviasyonu, V1–V2’de RSR′ ve I, aVL, V5–V6’da geniş S dalgası (RBBB — ASD ile uyumlu sağ kalp yüklenmesi).',
    ),
  },
  'cc-31-pulmonary-htn': {
    pattern: 'bbb_rbbb',
    keyPatch: { axis: 'right', tWave: 'inverted', conduction: 'wide_qrs' },
    description: t(
      'Sinus ritmi, sağa ox meyli, V1–V3-də RSR′ və T inversiyası (ağır sağ mədəcik yüklənməsi və RBBB).',
      'Sinüs ritmi, sağ aks deviasyonu, V1–V3’te RSR′ ve T negatifliği (ağır sağ ventrikül yüklenmesi ve RBBB).',
    ),
  },
  'cc-32-tamponade': {
    pattern: 'tamponade_alternans',
    description: t(
      'Sinus taxikardiyası, aşağı gərginlikli QRS kompleksləri və ürəyin maye içində rəqsinə uyğun elektrik alternans (tamponada).',
      'Sinüs taşikardisi, düşük voltajlı QRS kompleksleri ve perikardiyal efüzyon içinde salınımla uyumlu elektriksel alternans (tamponad).',
    ),
  },
  'cc-39-ihd-cto': {
    pattern: 'old_mi_q',
    keyPatch: { qWaves: 'pathological', tWave: 'inverted' },
    description: t(
      'Sinus ritmi, inferior aparmalarda patoloji Q dalğaları və T inversiyası (köhnə miokard skarı / xroniki tam okklüziya).',
      'Sinüs ritmi, inferior derivasyonlarda patolojik Q dalgaları ve T negatifliği (eski miyokard skarı / kronik total oklüzyon).',
    ),
  },
  'cc-43-angina-cocaine': {
    pattern: 'stemi_anterior',
    keyPatch: { stChange: 'elevation', tWave: 'hyperacute' },
    description: t(
      'Sinus taxikardiyası 132/dəq, V1–V4 aparmalarında keçici ST elevasiyası və hiperakut T dalğaları (kokainə bağlı koronar vazospazm).',
      'Sinüs taşikardisi 132/dk, V1–V4 derivasyonlarında geçici ST elevasyonu ve hiperakut T dalgaları (kokain ilişkili koroner vazospazm).',
    ),
  },
  'cc-50-ami-posterior': {
    pattern: 'stemi_posterior',
    keyPatch: { stChange: 'depression', tWave: 'normal' },
    description: t(
      'V1–V3 aparmalarında hündür geniş R dalğası, horizontal ST depressiyası (posterior ST elevasiyasının güzgü görüntüsü; V7–V9 təsdiqi tövsiyə olunur).',
      'V1–V3 derivasyonlarında yüksek geniş R dalgası ve horizontal ST depresyonu (posterior ST elevasyonunun ayna görüntüsü; V7–V9 doğrulaması önerilir).',
    ),
  },
  'cc-51-ami-inferoposterior': {
    pattern: 'stemi_inferior_rv',
    description: t(
      'II, III, aVF ST elevasiyası (III > II), V1 ST yüksəlişi və I/aVL resiprok depressiya (inferoposterior / RV cəlb olunmalı STEMI).',
      'II, III, aVF ST elevasyonu (III > II), V1 ST artışı ve I/aVL resiprokal depresyon (inferoposterior / RV tutulumlu STEMI).',
    ),
  },
  'cc-52-ami-high-lateral': {
    pattern: 'stemi_lateral',
    keyPatch: { axis: 'left' },
    description: t(
      'Yüksək lateral aparmalarda (I, aVL, V5–V6) ST elevasiyası, III və aVF-də resiprok depressiya (D1/LCx okklüziyası).',
      'Yüksek lateral derivasyonlarda (I, aVL, V5–V6) ST elevasyonu, III ve aVF’de resiprokal depresyon (D1/LCx oklüzyonu).',
    ),
  },
  'cc-56-ami-diabetic-silent': {
    pattern: 'old_mi_q',
    keyPatch: { stChange: 'none', tWave: 'inverted', qWaves: 'pathological' },
    description: t(
      'V1–V4 aparmalarında formalaşmış patoloji Q dalğaları və mənfi T dalğaları (səssiz keçirilmiş subkəskin/köhnə anterior Mİ).',
      'V1–V4 derivasyonlarında yerleşmiş patolojik Q dalgaları ve negatif T dalgaları (sessiz geçirilmiş subakut/eski anterior Mİ).',
    ),
  },
  'cc-58-ami-vt': {
    pattern: 'vtach',
    keyPatch: { stChange: 'none', conduction: 'wide_qrs' },
    description: t(
      '178/dəq geniş QRS-li davamlı monomorf mədəcik taxikardiyası (anterior STEMI fonunda; VT zamanı ST qiymətləndirilməsi etibarlı deyil).',
      '178/dk geniş QRS’li sürekli monomorfik ventriküler taşikardi (anterior STEMI zemininde; VT sırasında ST değerlendirmesi güvenilir değildir).',
    ),
  },
  'cc-59-ami-avb3': {
    pattern: 'stemi_inferior_avb3',
    keyPatch: { rhythm: 'av_block', hrRange: 'brady', stChange: 'elevation', conduction: 'complete_avb' },
    description: t(
      'Tam AV dissosiasiya (müstəqil P dalğaları, 34/dəq qaçış QRS ritmi) + II, III, aVF aparmalarında kəskin ST elevasiyası.',
      'Tam AV dissosiyasyon (bağımsız P dalgaları, 34/dk kaçış QRS ritmi) + II, III, aVF derivasyonlarında akut ST elevasyonu.',
    ),
  },
  'cc-60-ami-wellens': {
    pattern: 'wellens',
    keyPatch: { stChange: 'none', tWave: 'inverted', qWaves: 'absent' },
    description: t(
      'V2–V3 aparmalarında minimal ST dəyişikliyi ilə klassik bifazik (Tip A) T dalğaları (kritik proksimal LAD stenozu / Wellens sindromu).',
      'V2–V3 derivasyonlarında minimal ST değişikliği ile klasik bifazik (Tip A) T dalgaları (kritik proksimal LAD darlığı / Wellens sendromu).',
    ),
  },
  'cc-61-ami-dewinter': {
    pattern: 'dewinter',
    keyPatch: { stChange: 'depression', tWave: 'peaked', conduction: 'normal' },
    description: t(
      'V1–V6 aparmalarında yüksələn ST depressiyası, hündür simmetrik T dalğaları və aVR-də minimal ST elevasiyası (De Winter LAD okklüziya ekvivalenti).',
      'V1–V6 derivasyonlarında yükselen ST depresyonu, yüksek simetrik T dalgaları ve aVR’de minimal ST elevasyonu (De Winter LAD oklüzyon eşdeğeri).',
    ),
  },
  'cc-70-hf-hfmref': {
    pattern: 'old_mi_q',
    keyPatch: { qWaves: 'pathological', tWave: 'inverted' },
    description: t(
      'Sinus ritmi 70/dəq, köhnə anterior miokard infarktına uyğun patoloji Q dalğaları və yüngül T inversiyası.',
      'Sinüs ritmi 70/dk, eski anterior miyokard enfarktüsü ile uyumlu patolojik Q dalgaları ve hafif T negatifliği.',
    ),
  },
  'cc-73-arr-mobitz1': {
    pattern: 'mobitz_1',
    keyPatch: { rhythm: 'av_block', hrRange: 'brady', conduction: 'pr_prolonged' },
    description: t(
      'PR intervalının ardıcıl uzanması və sonda bir QRS kompleksinin düşməsi (Mobitz Tip I / Venkebax AV blokadası).',
      'PR aralığının giderek uzaması ve sonunda bir QRS kompleksinin düşmesi (Mobitz Tip I / Wenckebach AV blok).',
    ),
  },
  'cc-75-arr-sick-sinus': {
    pattern: 'sinus_brady',
    keyPatch: { rhythm: 'sinus', hrRange: 'brady', conduction: 'normal' },
    description: t(
      'Aydın sinus bradikardiyası (44/dəq) və uzanmış RR fasiləsi (zəif sinus düyünü sindromu).',
      'Belirgin sinüs bradikardisi (44/dk) ve uzamış RR aralığı (hasta sinüs sendromu).',
    ),
  },
  'cc-76-arr-torsades': {
    pattern: 'torsades',
    keyPatch: { rhythm: 'vtach', hrRange: 'very_tachy', axis: 'extreme', conduction: 'wide_qrs' },
    overrideQtcMs: 534,
    description: t(
      'İzoelektrik xətt ətrafında amplitudu dəyişən polimorf mədəcik taxikardiyası (Torsades de Pointes; baza QTc kəskin uzanıb ~534 ms).',
      'İzoelektrik hat etrafında amplitüdü değişen polimorfik ventriküler taşikardi (Torsades de Pointes; bazal QTc belirgin uzamış ~534 ms).',
    ),
  },
  'cc-77-arr-avnrt': {
    pattern: 'svt',
    keyPatch: { rhythm: 'junctional', hrRange: 'very_tachy', conduction: 'normal' },
    description: t(
      '182/dəq müntəzəm dar QRS-li taxikardiya, aydın sinus P dalğası görünmür (AVNRT / paroksizmal SVT).',
      '182/dk düzenli dar QRS’li taşikardi, belirgin sinüs P dalgası izlenmiyor (AVNRT / paroksismal SVT).',
    ),
  },
  'cc-78-arr-brady-tachy': {
    pattern: 'sinus_brady',
    keyPatch: { rhythm: 'sinus', hrRange: 'brady', conduction: 'normal' },
    description: t(
      '48/dəq sinus bradikardiyası və konversiya sonrası uzanmış RR pauzası (bradi-taxi sindromu).',
      '48/dk sinüs bradikardisi ve konversiyon sonrası uzamış RR duraklaması (bradi-taşi sendromu).',
    ),
  },
  'cc-92-cmp-amyloid': {
    pattern: 'old_mi_q',
    keyPatch: { qWaves: 'pathological', axis: 'left' },
    description: t(
      'Aşağı gərginlikli QRS kompleksləri və V1–V3-də psevdo-infarkt Q dalğaları (kardiak amiloidoz).',
      'Düşük voltajlı QRS kompleksleri ve V1–V3’te psödo-enfarkt Q dalgaları (kardiyak amiloidoz).',
    ),
  },
  'cc-98-ie-prosthetic': {
    pattern: 'av_block_1',
    keyPatch: { conduction: 'pr_prolonged' },
    overridePrMs: 256,
    description: t(
      'Sinus taxikardiyası 108/dəq və yeni uzanmış PR intervalı (256 ms — aorta kök absessi şübhəsi!).',
      'Sinüs taşikardisi 108/dk ve yeni uzamış PR aralığı (256 ms — aort kök apsesi şüphesi!).',
    ),
  },
  'cc-99-ie-tricuspid': {
    pattern: 'bbb_rbbb',
    keyPatch: { axis: 'right', conduction: 'wide_qrs' },
    description: t(
      'Sinus taxikardiyası 122/dəq, sağa ox meyli və tam olmayan/tam RBBB (septik ağciyər emboliyalarına bağlı sağ yüklənmə).',
      'Sinüs taşikardisi 122/dk, sağ aks deviasyonu ve RBBB (septik pulmoner embolilere bağlı sağ yüklenme).',
    ),
  },
};

const RHYTHM_TEXT: Record<EcgAnswerKey['rhythm'], { az: string; tr: string }> = {
  sinus: t('Sinus ritmi', 'Sinüs ritmi'),
  afib: t('Qulaqcıq fibrilyasiyası (AF)', 'Atriyal fibrilasyon (AF)'),
  flutter: t('Qulaqcıq flutteri (2:1)', 'Atriyal flutter (2:1)'),
  vtach: t('Mədəcik taxikardiyası (VT)', 'Ventriküler taşikardi (VT)'),
  vfib: t('Mədəcik fibrilyasiyası (VF)', 'Ventriküler fibrilasyon (VF)'),
  av_block: t('AV blokada ritmi', 'AV blok ritmi'),
  junctional: t('Supraventrikulyar / qovşaq taxikardiyası', 'Supraventriküler / kavşak taşikardisi'),
};

function axisInfo(id: string, axis: EcgAnswerKey['axis']): { deg: number; label: { az: string; tr: string } } {
  switch (axis) {
    case 'left':
      return { deg: ranged(id, 31, -62, -32), label: t('Sola meyl (LAD)', 'Sol aks deviasyonu (LAD)') };
    case 'right':
      return { deg: ranged(id, 31, 95, 134), label: t('Sağa meyl (RAD)', 'Sağ aks deviasyonu (RAD)') };
    case 'extreme':
      return { deg: ranged(id, 31, -155, -100), label: t('Ekstremal (şimal-qərb) ox', 'Ekstrem (kuzey-batı) aks') };
    default:
      return { deg: ranged(id, 31, 10, 78), label: t('Normal ox', 'Normal aks') };
  }
}

function stDescription(pattern: EcgPattern, st: EcgAnswerKey['stChange']): { az: string; tr: string } {
  if (pattern === 'stemi_anterior') return t('V1–V4 ≥2 mm konveks ST↑, II/III/aVF resiprok↓', 'V1–V4 ≥2 mm konveks ST↑, II/III/aVF resiprokal↓');
  if (pattern === 'stemi_inferior') return t('II, III, aVF ST↑, I/aVL resiprok↓', 'II, III, aVF ST↑, I/aVL resiprokal↓');
  if (pattern === 'stemi_inferior_rv') return t('II, III, aVF ST↑ (III > II), V1 ST↑, I/aVL↓', 'II, III, aVF ST↑ (III > II), V1 ST↑, I/aVL↓');
  if (pattern === 'stemi_inferior_avb3') return t('II, III, aVF kəskin ST↑ (tam AV blok fonunda)', 'II, III, aVF akut ST↑ (tam AV blok zemininde)');
  if (pattern === 'stemi_lateral') return t('I, aVL, V5–V6 ST↑, III/aVF resiprok↓', 'I, aVL, V5–V6 ST↑, III/aVF resiprokal↓');
  if (pattern === 'stemi_posterior') return t('V1–V3 horizontal ST↓ (posterior elevasiya güzgüsü)', 'V1–V3 horizontal ST↓ (posterior elevasyon aynası)');
  if (pattern === 'dewinter') return t('V1–V6 yüksələn ST↓, aVR-də yüngül ST↑', 'V1–V6 yükselen ST↓, aVR’de hafif ST↑');
  if (pattern === 'wellens') return t('İzoelektrik / minimal (<1 mm) ST dəyişikliyi', 'İzoelektrik / minimal (<1 mm) ST değişikliği');
  if (pattern === 'pericarditis') return t('Diffuz konkav ST↑, PR seqment↓ (aVR-də əksinə)', 'Diffüz konkav ST↑, PR segment↓ (aVR’de ters)');
  if (pattern === 'bbb_lbbb') return t('LBBB-yə ikincili diskordant ST dəyişiklikləri', 'LBBB’ye sekonder diskordant ST değişiklikleri');
  if (pattern === 'bbb_rbbb') return t('V1–V2 yüngül diskordant ST enməsi', 'V1–V2 hafif diskordant ST çökmesi');
  if (st === 'depression') return t('Horizontal / aşağımeylli ST depressiyası', 'Horizontal / aşağı eğimli ST depresyonu');
  if (st === 'elevation') return t('Regional ST elevasiyası', 'Bölgesel ST elevasyonu');
  if (st === 'diffuse_concave') return t('Diffuz konkav ST elevasiyası', 'Diffüz konkav ST elevasyonu');
  return t('İzoelektrik (normal)', 'İzoelektrik (normal)');
}

function tDescription(pattern: EcgPattern, tw: EcgAnswerKey['tWave']): { az: string; tr: string } {
  if (pattern === 'wellens') return t('V2–V3 bifazik (müsbət-mənfi) T dalğası', 'V2–V3 bifazik (pozitif-negatif) T dalgası');
  if (pattern === 'dewinter') return t('V1–V6 hündür, simmetrik hiperakut T', 'V1–V6 yüksek, simetrik hiperakut T');
  if (pattern === 'hyperkalemia') return t('Çadırvari (sivri, dar əsaslı) T dalğaları', 'Çadır (sivri, dar tabanlı) T dalgaları');
  if (tw === 'hyperacute') return t('Hiperakut hündür, geniş əsaslı T', 'Hiperakut yüksek, geniş tabanlı T');
  if (tw === 'inverted') return t('İnversiya (mənfi T dalğaları)', 'T negatifliği (inversiyon)');
  if (tw === 'peaked') return t('Sivri T dalğaları', 'Sivri T dalgaları');
  return t('Normal', 'Normal');
}

function qDescription(pattern: EcgPattern, q: EcgAnswerKey['qWaves']): { az: string; tr: string } {
  if (pattern === 'old_mi_q') return t('Patoloji geniş və dərin Q dalğaları (>40 ms)', 'Patolojik geniş ve derin Q dalgaları (>40 ms)');
  if (q === 'pathological') return t('Patoloji Q dalğaları mövcuddur', 'Patolojik Q dalgaları mevcut');
  return t('Yoxdur', 'Yok');
}

function buildMeasurements(c: CardiologyCase, patch?: EcgPatch): EcgMeasurements {
  const hr = c.vitals.hr;
  const k = c.ecgAnswerKey;
  const pat = c.ecgPattern;
  const ax = axisInfo(c.id, k.axis);

  let prMs: number | null;
  if (patch?.overridePrMs !== undefined) {
    prMs = patch.overridePrMs;
  } else if (['afib', 'atrial_flutter', 'vtach', 'torsades', 'vfib', 'svt', 'stemi_inferior_avb3', 'av_block_3'].includes(pat)) {
    prMs = null;
  } else if (pat === 'av_block_1' || k.conduction === 'pr_prolonged') {
    prMs = pat === 'mobitz_1' ? ranged(c.id, 41, 210, 260) : ranged(c.id, 41, 218, 286);
  } else if (pat === 'hyperkalemia') {
    prMs = ranged(c.id, 41, 204, 236);
  } else if (pat === 'av_block_2') {
    prMs = ranged(c.id, 41, 162, 188);
  } else {
    prMs = ranged(c.id, 41, 134, 188);
  }

  let qrsMs: number;
  if (patch?.overrideQrsMs !== undefined) {
    qrsMs = patch.overrideQrsMs;
  } else if (pat === 'vtach' || pat === 'torsades' || pat === 'vfib') {
    qrsMs = pat === 'vfib' ? 0 : ranged(c.id, 42, 148, 184);
  } else if (pat === 'bbb_lbbb' || k.conduction === 'lbbb') {
    qrsMs = ranged(c.id, 42, 134, 158);
  } else if (pat === 'bbb_rbbb') {
    qrsMs = ranged(c.id, 42, 126, 148);
  } else if (pat === 'hyperkalemia') {
    qrsMs = ranged(c.id, 42, 132, 164);
  } else if (pat === 'av_block_3' || pat === 'stemi_inferior_avb3') {
    qrsMs = ranged(c.id, 42, 124, 148);
  } else {
    qrsMs = ranged(c.id, 42, 78, 102);
  }

  // Realistic QT adjusted to heart rate
  let qtMs = 0;
  let qtcMs = 0;
  if (hr > 0) {
    if (patch?.overrideQtcMs) {
      qtcMs = patch.overrideQtcMs;
      qtMs = Math.round(qtcMs * Math.sqrt(60 / hr));
    } else {
      const targetQtc =
        pat === 'hyperkalemia'
          ? ranged(c.id, 43, 390, 428)
          : pat === 'stemi_anterior' || pat === 'stemi_inferior' || pat === 'stemi_inferior_rv' || pat === 'stemi_lateral' || pat === 'dewinter' || pat === 'wellens'
          ? ranged(c.id, 43, 422, 464)
          : pat === 'bbb_lbbb' || pat === 'bbb_rbbb'
          ? ranged(c.id, 43, 436, 476)
          : ranged(c.id, 43, 396, 444);
      qtcMs = targetQtc;
      qtMs = Math.round(targetQtc * Math.sqrt(60 / hr));
      // Re-normalize Bazett exactness so displayed QT and QTc match 100%
      qtcMs = calcQtc(qtMs, hr);
    }
  }

  return {
    rhythm: pat === 'torsades'
      ? t('Polimorf VT (Torsades de Pointes)', 'Polimorfik VT (Torsades de Pointes)')
      : pat === 'mobitz_1'
      ? t('2-ci dərəcə AV blok (Mobitz I / Venkebax)', '2. derece AV blok (Mobitz I / Wenckebach)')
      : pat === 'av_block_2'
      ? t('2-ci dərəcə AV blok (Mobitz II)', '2. derece AV blok (Mobitz II)')
      : pat === 'av_block_3' || pat === 'stemi_inferior_avb3'
      ? t('Tam AV blok (3-cü dərəcə dissosiasiya)', 'Tam AV blok (3. derece dissosiyasyon)')
      : pat === 'svt'
      ? t('Paroksizmal SVT (AVNRT)', 'Paroksismal SVT (AVNRT)')
      : pat === 'sinus_brady'
      ? t('Sinus bradikardiyası (pauza ilə)', 'Sinüs bradikardisi (duraklamalı)')
      : RHYTHM_TEXT[k.rhythm],
    hrBpm: hr,
    axisLabel: ax.label,
    axisDeg: ax.deg,
    prMs,
    qrsMs,
    qtMs,
    qtcMs,
    stSegment: stDescription(pat, k.stChange),
    tWave: tDescription(pat, k.tWave),
    qWaves: qDescription(pat, k.qWaves),
  };
}

/**
 * Upgrade ECG pattern, answer key consistency, description, and quantitative measurements
 * for a cardiology case. Strictly leaves labs, diagnosis, anamnesis, and treatment untouched.
 */
export function enrichCardioCaseEcg(c: CardiologyCase): CardiologyCase {
  const patch = CASE_ECG_FIXES[c.id];
  const nextPattern: EcgPattern = patch?.pattern ?? c.ecgPattern;
  const nextKey: EcgAnswerKey = {
    ...c.ecgAnswerKey,
    ...(patch?.keyPatch ?? {}),
    hrRange: expectedHrRange(c.vitals.hr),
  };
  const nextDesc = patch?.description ?? c.ecgDescription;

  const updatedBase: CardiologyCase = {
    ...c,
    ecgPattern: nextPattern,
    ecgAnswerKey: nextKey,
    ecgDescription: nextDesc,
  };

  return {
    ...updatedBase,
    ecgMeasurements: buildMeasurements(updatedBase, patch),
  };
}
