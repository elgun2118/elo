import type { CardiologyCase } from './cardiologyCategories';

type LabStatus = 'normal' | 'high' | 'low' | 'critical';
type LabEntry = { value: string; status: LabStatus; note: { az: string; tr: string } };

const n = (az: string, tr: string) => ({ az, tr });

/** Deterministic integer hash so each patient receives unique, reproducible physiology. */
function hashInt(str: string, salt = 0): number {
  let h = (2166136261 ^ salt) >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

/** Deterministic float in [min, max] inclusive. */
function ranged(id: string, salt: number, min: number, max: number, decimals = 0): number {
  const ratio = (hashInt(id, salt) % 10000) / 9999;
  const raw = min + ratio * (max - min);
  const f = 10 ** decimals;
  return Math.round(raw * f) / f;
}

/** Parse leading numeric value from a lab string such as "144", "LDL 4.5 / HDL 0.9", or "INR 1.3". */
function parseNum(raw?: string): number | null {
  if (!raw) return null;
  const m = raw.replace(',', '.').match(/-?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : null;
}

/** Race-free CKD-EPI 2021 eGFR equation (creatinine in µmol/L). */
export function computeEgfrCkdEpi2021(creatinineUmol: number, age: number, sex: 'male' | 'female'): number {
  const scrMgDl = Math.max(0.25, creatinineUmol / 88.4);
  const kappa = sex === 'female' ? 0.7 : 0.9;
  const alpha = sex === 'female' ? -0.241 : -0.302;
  const sexFactor = sex === 'female' ? 1.012 : 1.0;
  const ratio = scrMgDl / kappa;
  const egfr =
    142 *
    Math.pow(Math.min(ratio, 1), alpha) *
    Math.pow(Math.max(ratio, 1), -1.2) *
    Math.pow(0.9938, Math.max(18, Math.min(110, age))) *
    sexFactor;
  return Math.max(4, Math.min(140, Math.round(egfr)));
}

function egfrEntry(creatinineUmol: number, age: number, sex: 'male' | 'female'): LabEntry {
  const val = computeEgfrCkdEpi2021(creatinineUmol, age, sex);
  if (val < 30) {
    return {
      value: String(val),
      status: 'critical',
      note: n('Ağır böyrək disfunksiyası (CKD 4–5 / kəskin zədələnmə); dozalar düzəldilməlidir.', 'Ağır böbrek disfonksiyonu (KBH 4–5 / akut hasar); dozlar ayarlanmalıdır.'),
    };
  }
  if (val < 60) {
    return {
      value: String(val),
      status: 'low',
      note: n('Orta-ağır azalmış glomerulyar filtrasiya (XBX 3a–3b).', 'Orta-ağır azalmış glomerüler filtrasyon (KBH 3a–3b).'),
    };
  }
  if (val < 90) {
    return {
      value: String(val),
      status: 'low',
      note: n('Yüngül azalmış böyrək filtrasiyası (yaşa uyğun izlənməli).', 'Hafif azalmış böbrek filtrasyonu (yaşa göre izlenmeli).'),
    };
  }
  return {
    value: String(val),
    status: 'normal',
    note: n('Normal böyrək filtrasiya sürəti.', 'Normal böbrek filtrasyon hızı.'),
  };
}

/**
 * Hand-crafted overrides ONLY for missing entries in clinically distinctive/high-acuity cases.
 * Existing authored entries in c.labResults are ALWAYS preserved and never overwritten.
 */
const SPECIAL_MISSING_LAB_OVERRIDES: Record<string, Record<string, LabEntry>> = {
  'cc-01-stemi-anterior': {
    cbc: { value: '12.6', status: 'high', note: n('Reaktiv leykositoz (kəskin stress/nekroz); Hb 142 g/L.', 'Reaktif lökositoz (akut stres/nekroz); Hb 142 g/L.') },
    creatinine: { value: '96', status: 'normal', note: n('Kontrast öncəsi baza böyrək funksiyası normaldır.', 'Kontrast öncesi bazal böbrek fonksiyonu normal.') },
    potassium: { value: '3.9', status: 'normal', note: n('Aritmiya profilaktikası üçün K⁺ ≥ 4.0 hədəflənməlidir.', 'Aritmi önleme için K⁺ ≥ 4.0 hedeflenmelidir.') },
    coag: { value: '1.0', status: 'normal', note: n('PKİ və antikoaqulyasiya öncəsi baza INR normaldır.', 'PKG ve antikoagülasyon öncesi bazal INR normal.') },
  },
  'cc-02-stemi-inferior': {
    potassium: { value: '3.7', status: 'normal', note: n('Aşağı-normal kalium; qusma sonrası yaxından izlənməlidir.', 'Düşük-normal potasyum; kusma sonrası yakından izlenmeli.') },
    creatinine: { value: '118', status: 'high', note: n('Hipotenziyaya bağlı başlanğıc prerenal yüksəlmə.', 'Hipotansiyona bağlı başlangıç prerenal yükselme.') },
    coag: { value: '1.0', status: 'normal', note: n('Baza koaquloqram normaldır; antikoaqulyasiyaya uyğundur.', 'Bazal koagülasyon normal; antikoagülasyona uygun.') },
  },
  'cc-03-stemi-lateral': {
    ck_mb: { value: '56', status: 'high', note: n('Lateral miokard nekrozunu dəstəkləyir.', 'Lateral miyokard nekrozunu destekler.') },
    creatinine: { value: '88', status: 'normal', note: n('Böyrək funksiyası qorunub.', 'Böbrek fonksiyonu korunmuş.') },
    coag: { value: '1.0', status: 'normal', note: n('Antikoaqulyasiya və PKİ üçün normal baza.', 'Antikoagülasyon ve PKG için normal bazal.') },
  },
  'cc-04-nstemi-diabetic': {
    potassium: { value: '4.9', status: 'normal', note: n('Yuxarı-normal; XBX 3a fonunda seri nəzarət tələb olunur.', 'Üst-normal; KBH 3a zemininde seri takip gerekir.') },
    ck_mb: { value: '38', status: 'high', note: n('Subendokardial nekrozla uyğun mülayim artım.', 'Subendokardiyal nekrozla uyumlu hafif-orta artış.') },
  },
  'cc-07-unstable-angina': {
    troponin_t: { value: '9', status: 'normal', note: n('Serial hs-TnT neqativdir (qeyri-stabil stenokardiya).', 'Seri hs-TnT negatiftir (kararsız anjina).') },
    creatinine: { value: '98', status: 'normal', note: n('Erkən angioqrafiya üçün böyrək funksiyası uyğundur.', 'Erken anjiyografi için böbrek fonksiyonu uygun.') },
  },
  'cc-09-acute-hf': {
    troponin_i: { value: '36', status: 'high', note: n('Yüngül yüksəliş — kəskin yüklənmə/subendokardial işemiya.', 'Hafif artış — akut yüklenme/subendokardiyal iskemi.') },
    potassium: { value: '4.6', status: 'normal', note: n('IV furosemid sonrası azalma riski olduğu üçün izlənməli.', 'IV furosemid sonrası düşme riski nedeniyle izlenmeli.') },
  },
  'cc-12-afib-rvr': {
    magnesium: { value: '0.68', status: 'low', note: n('Yüngül hipomaqnezemiya ritm pozğunluğunu asanlaşdırır.', 'Hafif hipomagnezemi ritim bozukluğunu kolaylaştırır.') },
    creatinine: { value: '92', status: 'normal', note: n('DOAK dozasının seçilməsi üçün baza kreatinin normaldır.', 'DOAK doz seçimi için bazal kreatinin normal.') },
    coag: { value: '1.0', status: 'normal', note: n('Antikoaqulyasiya öncəsi baza INR normaldır.', 'Antikoagülasyon öncesi bazal INR normal.') },
  },
  'cc-13-atrial-flutter': {
    magnesium: { value: '0.79', status: 'normal', note: n('Normal maqnezium səviyyəsi.', 'Normal magnezyum düzeyi.') },
    coag: { value: '1.0', status: 'normal', note: n('Antikoaqulyasiya başlanğıcı üçün normal baza.', 'Antikoagülasyon başlangıcı için normal bazal.') },
  },
  'cc-14-vtach': {
    troponin_i: { value: '64', status: 'high', note: n('VT-yə ikincili miokard zədələnməsi; KKS istisna edilməlidir.', 'VT’ye sekonder miyokard hasarı; AKS dışlanmalıdır.') },
  },
  'cc-18-av-block-3': {
    coag: { value: '1.1', status: 'normal', note: n('Müvəqqəti/daimi kardiostimulyator öncəsi normal INR.', 'Geçici/kalıcı kalp pili öncesi normal INR.') },
    cbc: { value: '8.9', status: 'normal', note: n('Kəskin infeksiya əlaməti yoxdur; Hb 122 g/L.', 'Akut enfeksiyon bulgusu yok; Hb 122 g/L.') },
  },
  'cc-20-hyperkalemia': {
    sodium: { value: '133', status: 'low', note: n('Ağır böyrək çatışmazlığında dilüsyonel hiponatriemi.', 'Ağır böbrek yetersizliğinde dilüsyonel hiponatremi.') },
  },
  'cc-21-htn-emergency': {
    urea: { value: '12.4', status: 'high', note: n('Hipertenziv nefropati / hədəf orqan zədələnməsi.', 'Hipertansif nefropati / hedef organ hasarı.') },
    potassium: { value: '3.6', status: 'normal', note: n('Aşağı-normal; ikincili aldosteronizm istisna edilməli.', 'Düşük-normal; sekonder aldosteronizm dışlanmalı.') },
  },
  'cc-23-acute-mr': {
    creatinine: { value: '138', status: 'high', note: n('Kardiogen hipoperfuziyaya bağlı kəskin azotemiya.', 'Kardiyojenik hipoperfüzyona bağlı akut azotemi.') },
    coag: { value: '1.2', status: 'normal', note: n('Təcili cərrahi müdaxilə öncəsi INR.', 'Acil cerrahi öncesi INR.') },
    cbc: { value: '13.4', status: 'high', note: n('Kəskin stress leykositozu; Hb 124 g/L.', 'Akut stres lökositozu; Hb 124 g/L.') },
  },
  'cc-25-dcm': {
    cbc: { value: '8.2', status: 'normal', note: n('Hb 132 g/L; infeksiya əlaməti yoxdur.', 'Hb 132 g/L; enfeksiyon bulgusu yok.') },
    creatinine: { value: '112', status: 'high', note: n('Xroniki aşağı ürək atımına bağlı yüngül yüksəliş.', 'Kronik düşük debiye bağlı hafif artış.') },
    sodium: { value: '131', status: 'low', note: n('Ağır DKMP-də proqnostik əhəmiyyətli hiponatriemi.', 'Ağır DKMP’de prognostik önemi olan hiponatremi.') },
    potassium: { value: '4.1', status: 'normal', note: n('Diuretik fonunda normal səviyyə.', 'Diüretik altında normal düzey.') },
  },
  'cc-26-myocarditis': {
    bnp: { value: '260', status: 'high', note: n('Kəskin miokard iltihabına bağlı mədəcik gərginliyi.', 'Akut miyokard inflamasyonuna bağlı ventriküler gerilim.') },
  },
  'cc-28-endocarditis': {
    coag: { value: '1.4', status: 'high', note: n('Sepsisə bağlı başlanğıc koaqulopatiya; emboliya riski.', 'Sepsise bağlı erken koagülopati; emboli riski.') },
  },
  'cc-30-aortic-dissection': {
    cbc: { value: '13.8', status: 'high', note: n('Stress leykositozu; qanaxma nəzarəti üçün Hb 118 g/L.', 'Stres lökositozu; kanama takibi için Hb 118 g/L.') },
    creatinine: { value: '128', status: 'high', note: n('Renal arteriya hipoperfuziyası riski.', 'Renal arter hipoperfüzyon riski.') },
    coag: { value: '1.1', status: 'normal', note: n('Təcili cərrahiyyə öncəsi baza; antikoaqulyant əks-göstərişdir!', 'Acil cerrahi öncesi bazal; antikoagülan kontrendikedir!') },
  },
  'cc-32-tamponade': {
    cbc: { value: '11.4', status: 'high', note: n('Reaktiv leykositoz; Hb 114 g/L.', 'Reaktif lökositoz; Hb 114 g/L.') },
    coag: { value: '1.1', status: 'normal', note: n('Perikardiosentez öncəsi təhlükəsiz koaquloqram.', 'Perikardiyosentez öncesi güvenli koagülasyon.') },
    creatinine: { value: '134', status: 'high', note: n('Obstruktiv şoka bağlı prerenal hipoperfuziya.', 'Obstrüktif şoka bağlı prerenal hipoperfüzyon.') },
  },
  'cc-33-pad-ali': {
    cbc: { value: '12.9', status: 'high', note: n('Kəskin ətraf işemiyasına bağlı reaktiv leykositoz.', 'Akut ekstremite iskemisine bağlı reaktif lökositoz.') },
  },
  'cc-53-ami-shock': {
    potassium: { value: '5.2', status: 'high', note: n('Kardiogen şok və laktat asidozu fonunda yüksək kalium.', 'Kardiyojenik şok ve laktik asidoz zemininde yüksek potasyum.') },
    cbc: { value: '16.4', status: 'high', note: n('Ağır şok stress leykositozu; Hb 126 g/L.', 'Ağır şok stres lökositozu; Hb 126 g/L.') },
    coag: { value: '1.3', status: 'high', note: n('Hipoperfuziya/qaraciyər konqesiyasına bağlı INR artımı.', 'Hipoperfüzyon/karaciğer konjesyonuna bağlı INR artışı.') },
  },
  'cc-63-ami-type2-anemia': {
    creatinine: { value: '148', status: 'high', note: n('Hipovolemiya və GI qanaxmaya bağlı prerenal yüksəliş.', 'Hipovolemi ve Gİ kanamaya bağlı prerenal yükselme.') },
    coag: { value: '1.3', status: 'high', note: n('Qanaxma riski baxımından izlənməli; heparin ehtiyatla!', 'Kanama riski açısından izlenmeli; heparin dikkatli!') },
  },
  'cc-65-ami-periop': {
    creatinine: { value: '136', status: 'high', note: n('Əməliyyat sonrası kəskin böyrək zədələnməsi (AKI).', 'Ameliyat sonrası akut böbrek hasarı (ABH).') },
    coag: { value: '1.2', status: 'normal', note: n('Cərrahi qanaxma nəzarəti üçün izlənilir.', 'Cerrahi kanama kontrolü için izleniyor.') },
  },
  'cc-72-hf-cold-dry': {
    potassium: { value: '5.3', status: 'high', note: n('Kəskin böyrək hipoperfuziyası və azotemiya fonunda.', 'Akut böbrek hipoperfüzyonu ve azotemi zemininde.') },
    sodium: { value: '128', status: 'low', note: n('Aşağı ürək atımında pis proqnoz göstəricisi olan hiponatriemi.', 'Düşük kardiyak debide kötü prognoz göstergesi hiponatremi.') },
  },
  'cc-81-htn-preeclampsia': {
    coag: { value: '1.3', status: 'high', note: n('HELLP/DİK riskinə görə koaquloqram yaxından izlənməli.', 'HELLP/DİK riski nedeniyle koagülasyon yakından izlenmeli.') },
  },
  'cc-86-valv-acute-ar': {
    troponin_i: { value: '48', status: 'high', note: n('Kəskin həcm yüklənməsi/diastolik hipoperfuziyaya bağlı subendokardial zədə.', 'Akut hacim yüklenmesi/diyastolik hipoperfüzyona bağlı subendokardiyal hasar.') },
    creatinine: { value: '124', status: 'high', note: n('Kəskin ürək çatışmazlığı və sepsisə bağlı artım.', 'Akut kalp yetersizliği ve sepsise bağlı artış.') },
  },
  'cc-91-valv-prosthetic-thromb': {
    cbc: { value: '11.2', status: 'high', note: n('Stress leykositozu; hemoliz riskinə görə Hb 118 g/L.', 'Stres lökositozu; hemoliz riski açısından Hb 118 g/L.') },
    troponin_i: { value: '44', status: 'high', note: n('Koronar emboliya və ya yüklənməyə bağlı yüksəliş.', 'Koroner emboli veya yüklenmeye bağlı artış.') },
  },
  'cc-95-myo-fulminant': {
    creatinine: { value: '152', status: 'high', note: n('Kardiogen şoka bağlı kəskin böyrək hipoperfuziyası.', 'Kardiyojenik şoka bağlı akut böbrek hipoperfüzyonu.') },
  },
  'cc-98-ie-prosthetic': {
    creatinine: { value: '162', status: 'high', note: n('Septik vəziyyət / immun kompleks qlomerulonefrit riski.', 'Septik tablo / immün kompleks glomerülonefrit riski.') },
  },
  'cc-99-ie-tricuspid': {
    creatinine: { value: '126', status: 'high', note: n('Ağır sepsis və qızdırma fonunda prerenal yüksəliş.', 'Ağır sepsis ve ateş zemininde prerenal yükselme.') },
  },
  'cc-100-ie-culture-neg': {
    creatinine: { value: '118', status: 'high', note: n('Subkəskin endokarditə bağlı başlanğıc böyrək zədələnməsi.', 'Subakut endokardite bağlı başlangıç böbrek hasarı.') },
  },
};

function isDiabetic(c: CardiologyCase): boolean {
  const txt = `${c.diseaseName.az} ${c.title.az} ${c.patientFacts.pmh.az} ${c.patientFacts.medications.az} ${c.patientFacts.risk_factors.az}`.toLowerCase();
  return /diabet|şəkər|metformin|insulin|hba1c|\bdm\b/.test(txt);
}

function isHyperkalemicContext(c: CardiologyCase): boolean {
  const txt = `${c.diseaseName.az} ${c.title.az}`.toLowerCase();
  return /hiperkali|hyperkal|kardiorenal|soyuq və quru|kardiogen şok/.test(txt);
}

function isAnticoagulatedContext(c: CardiologyCase): boolean {
  const txt = `${c.patientFacts.medications.az} ${c.diseaseName.az}`.toLowerCase();
  return /varfarin|warfarin|protez|mexaniki/.test(txt);
}

function isInflammatoryContext(c: CardiologyCase): boolean {
  return ['myocarditis', 'pericarditis', 'endocarditis'].includes(c.categoryId);
}

function isAmiContext(c: CardiologyCase): boolean {
  const txt = `${c.diseaseName.az} ${c.title.az}`.toLowerCase();
  return c.categoryId === 'ami' || /nstemi|stemi|miokard infarkt|re-infarkt/.test(txt);
}

function buildFallbackLab(c: CardiologyCase, key: string, currentLabs: Record<string, LabEntry>): LabEntry | null {
  const id = c.id;
  const age = c.age;
  const isElderly = age >= 68;
  const shock = c.vitals.bpSys > 0 && c.vitals.bpSys < 90;
  const arrest = c.vitals.hr === 0;
  const dm = isDiabetic(c);
  const ami = isAmiContext(c);
  const inflam = isInflammatoryContext(c);
  const hf = c.categoryId === 'hf' || c.categoryId === 'cardiomyopathy';
  const existingTn = parseNum(currentLabs.troponin_i?.value);
  const existingCr = parseNum(currentLabs.creatinine?.value);

  switch (key) {
    case 'troponin_i': {
      if (arrest) {
        const val = ranged(id, 1, 95, 240, 0);
        return { value: String(val), status: val > 100 ? 'critical' : 'high', note: n('Ürək dayanması və hipoperfuziya sonrası yüksək hs-TnI.', 'Kardiyak arrest ve hipoperfüzyon sonrası yüksek hs-TnI.') };
      }
      if (ami) {
        const val = ranged(id, 1, 145, 580, 0);
        return { value: String(val), status: 'critical', note: n('Kəskin miokard nekrozu ilə uyğun yüksəliş.', 'Akut miyokard nekrozu ile uyumlu belirgin artış.') };
      }
      if (hf || shock || c.isEmergency) {
        const val = ranged(id, 1, 16, 48, 0);
        return { value: String(val), status: 'high', note: n('Yüngül miokard gərginliyi / tələb-təklif uyğunsuzluğu.', 'Hafif miyokardiyal gerilim / arz-talep dengesizliği.') };
      }
      const val = ranged(id, 1, 3, 12, 0);
      return { value: String(val), status: 'normal', note: n('Kəskin miokard nekrozu əlaməti yoxdur.', 'Akut miyokard nekrozu bulgusu yok.') };
    }

    case 'troponin_t': {
      if (existingTn !== null && existingTn > 34) {
        const val = Math.max(18, Math.round(existingTn * ranged(id, 2, 0.68, 0.88, 2)));
        return {
          value: String(val),
          status: val > 100 ? 'critical' : 'high',
          note: n('hs-TnI dinamikası ilə paralel miokard zədələnməsi.', 'hs-TnI dinamiğiyle paralel miyokard hasarı.'),
        };
      }
      const val = ranged(id, 2, 4, 11, 0);
      return { value: String(val), status: 'normal', note: n('Serial hs-TnT neqativdir.', 'Seri hs-TnT negatiftir.') };
    }

    case 'ck_mb': {
      if (ami && (existingTn ?? 0) > 100) {
        const scaled = Math.min(185, Math.max(32, Math.round((existingTn ?? 220) * ranged(id, 3, 0.14, 0.24, 2))));
        return {
          value: String(scaled),
          status: scaled > 80 ? 'critical' : 'high',
          note: n('Miokard nekroz markeri yüksəkdir.', 'Miyokard nekroz belirteci yüksektir.'),
        };
      }
      if (ami || c.categoryId === 'myocarditis' || arrest) {
        const val = ranged(id, 3, 27, 54, 0);
        return { value: String(val), status: 'high', note: n('Mülayim CK-MB yüksəlişi; serial təhlil tövsiyə olunur.', 'Hafif-orta CK-MB artışı; seri takip önerilir.') };
      }
      const val = ranged(id, 3, 8, 22, 0);
      return { value: String(val), status: 'normal', note: n('CK-MB normal sərhəddədir.', 'CK-MB normal sınırlardadır.') };
    }

    case 'bnp': {
      if (currentLabs.nt_probnp) {
        const nt = parseNum(currentLabs.nt_probnp.value) ?? 600;
        const val = Math.max(60, Math.round(nt / ranged(id, 4, 3.6, 5.4, 2)));
        const st: LabStatus = val >= 900 ? 'critical' : val >= 100 ? 'high' : 'normal';
        return {
          value: String(val),
          status: st,
          note: n('NT-proBNP göstəricisi ilə uyğun mədəcik gərginliyi.', 'NT-proBNP düzeyiyle uyumlu ventriküler gerilim.'),
        };
      }
      if (hf || shock || c.categoryId === 'valvular') {
        const val = ranged(id, 4, 180, shock ? 1320 : 620, 0);
        return {
          value: String(val),
          status: val >= 900 ? 'critical' : 'high',
          note: n('Hemodinamik yüklənmə ilə əlaqəli BNP yüksəlişi.', 'Hemodinamik yüklenmeye bağlı BNP yüksekliği.'),
        };
      }
      if (ami || c.categoryId === 'htn' || c.categoryId === 'pulm_htn') {
        const val = ranged(id, 4, 108, 240, 0);
        return { value: String(val), status: 'high', note: n('Yüngül-orta mədəcik gərginliyi göstəricisi.', 'Hafif-orta ventriküler yüklenme belirteci.') };
      }
      const val = ranged(id, 4, 22, 86, 0);
      return { value: String(val), status: 'normal', note: n('Ürək çatışmazlığı əlaməti göstərmir.', 'Kalp yetersizliği bulgusu göstermiyor.') };
    }

    case 'nt_probnp': {
      const bnpVal = parseNum(currentLabs.bnp?.value) ?? 50;
      const val = Math.round(bnpVal * ranged(id, 5, 3.5, 5.2, 2));
      const st: LabStatus = val >= 1800 ? 'critical' : val >= 125 ? 'high' : 'normal';
      return {
        value: String(val),
        status: st,
        note: st === 'normal'
          ? n('Normal NT-proBNP səviyyəsi.', 'Normal NT-proBNP düzeyi.')
          : n('Sol/sağ mədəcik yüklənməsi ilə uyğun yüksəliş.', 'Sol/sağ ventrikül yüklenmesiyle uyumlu artış.'),
      };
    }

    case 'creatinine': {
      const lowSex = c.sex === 'female' ? 62 : 72;
      if (shock || arrest) {
        const val = ranged(id, 6, 118, 168, 0);
        return { value: String(val), status: 'high', note: n('Hipoperfuziyaya bağlı prerenal yüksəlmə.', 'Hipoperfüzyona bağlı prerenal yükselme.') };
      }
      if (dm && isElderly) {
        const val = ranged(id, 6, 108, 146, 0);
        return { value: String(val), status: 'high', note: n('Yaş və diabet fonunda mülayim böyrək disfunksiyası.', 'Yaş ve diyabet zemininde hafif-orta böbrek disfonksiyonu.') };
      }
      if (hf || isElderly || c.categoryId === 'htn') {
        const val = ranged(id, 6, 86, 118, 0);
        return {
          value: String(val),
          status: val > 106 ? 'high' : 'normal',
          note: val > 106
            ? n('Hafif böyrək funksiyası azalması; dozalar nəzarətdə saxlanmalı.', 'Hafif böbrek fonksiyon azalması; dozlar izlenmeli.')
            : n('Böyrək funksiyası sərhəddə/normaldır.', 'Böbrek fonksiyonu sınırda/normaldir.'),
        };
      }
      const val = ranged(id, 6, lowSex, 98, 0);
      return { value: String(val), status: 'normal', note: n('Normal kreatinin səviyyəsi.', 'Normal kreatinin düzeyi.') };
    }

    case 'egfr': {
      const cr = existingCr ?? 86;
      return egfrEntry(cr, c.age, c.sex);
    }

    case 'urea': {
      const cr = existingCr ?? 86;
      if (cr >= 150) {
        const val = ranged(id, 7, 12.2, 19.6, 1);
        return { value: String(val), status: 'high', note: n('Kreatinin yüksəlişi ilə paralel azotemiya.', 'Kreatinin artışıyla paralel azotemi.') };
      }
      if (cr > 106) {
        const val = ranged(id, 7, 7.8, 11.4, 1);
        return { value: String(val), status: 'high', note: n('Yüngül yüksəliş (prerenal / xroniki böyrək fonu).', 'Hafif artış (prerenal / kronik böbrek zemini).') };
      }
      const val = ranged(id, 7, 3.6, 7.1, 1);
      return { value: String(val), status: 'normal', note: n('Normal sidik cövhəri səviyyəsi.', 'Normal üre düzeyi.') };
    }

    case 'sodium': {
      if (hf && (existingCr ?? 86) > 120) {
        const val = ranged(id, 8, 130, 135, 0);
        return { value: String(val), status: 'low', note: n('ÜÇ fonunda dilüsyonel hiponatriemi.', 'KY zemininde dilüsyonel hiponatremi.') };
      }
      const val = ranged(id, 8, 136, 144, 0);
      return { value: String(val), status: 'normal', note: n('Normal natrium balansı.', 'Normal sodyum dengesi.') };
    }

    case 'potassium': {
      if (isHyperkalemicContext(c) || (existingCr ?? 86) >= 165) {
        const val = ranged(id, 9, 5.2, 5.6, 1);
        return { value: String(val), status: 'high', note: n('Böyrək disfunksiyası/şok fonunda hiperkaliemiya; EKQ izlənməlidir.', 'Böbrek disfonksiyonu/şok zemininde hiperkalemi; EKG izlenmeli.') };
      }
      if (hf && /furosemid|torasemid|diuretik/i.test(c.patientFacts.medications.az)) {
        const val = ranged(id, 9, 3.4, 4.1, 1);
        return {
          value: String(val),
          status: val < 3.5 ? 'low' : 'normal',
          note: val < 3.5
            ? n('Diuretikə bağlı yüngül hipokaliemiya; əvəzləmə lazımdır.', 'Diüretiğe bağlı hafif hipokalemi; replasman gerekir.')
            : n('Aşağı-normal; diuretik müalicəsində izlənməlidir.', 'Düşük-normal; diüretik tedavisinde izlenmelidir.'),
        };
      }
      const val = ranged(id, 9, 3.8, 4.8, 1);
      return { value: String(val), status: 'normal', note: n('Normal kalium səviyyəsi.', 'Normal potasyum düzeyi.') };
    }

    case 'calcium': {
      const val = ranged(id, 10, 2.2, 2.48, 2);
      return { value: String(val), status: 'normal', note: n('Normal ümumi kalsium.', 'Normal total kalsiyum.') };
    }

    case 'magnesium': {
      if (c.categoryId === 'arrhythmia' && c.isEmergency) {
        const val = ranged(id, 11, 0.64, 0.78, 2);
        return {
          value: String(val),
          status: val < 0.7 ? 'low' : 'normal',
          note: val < 0.7
            ? n('Aritmiya riskini artıran yüngül hipomaqnezemiya.', 'Aritmi riskini artıran hafif hipomagnezemi.')
            : n('Aşağı-normal; aritmiyada Mg²⁺ ≥ 0.85 hədəflənə bilər.', 'Düşük-normal; aritmide Mg²⁺ ≥ 0.85 hedeflenebilir.'),
        };
      }
      const val = ranged(id, 11, 0.75, 0.98, 2);
      return { value: String(val), status: 'normal', note: n('Normal maqnezium səviyyəsi.', 'Normal magnezyum düzeyi.') };
    }

    case 'cbc': {
      if (inflam) {
        const val = ranged(id, 12, 11.4, 15.6, 1);
        return { value: String(val), status: 'high', note: n('İltihabi proseslə uyğun leykositoz.', 'İnflamatuar süreçle uyumlu lökositoz.') };
      }
      if (ami || shock || arrest) {
        const val = ranged(id, 12, 10.6, 13.8, 1);
        return { value: String(val), status: 'high', note: n('Kəskin stress reaksiyasına bağlı mülayim leykositoz.', 'Akut stres yanıtına bağlı hafif-orta lökositoz.') };
      }
      const val = ranged(id, 12, 5.4, 9.4, 1);
      return { value: String(val), status: 'normal', note: n('Leykosit sayı normal sərhəddədir.', 'Lökosit sayısı normal sınırlardadır.') };
    }

    case 'crp': {
      if (inflam) {
        const val = ranged(id, 13, 38, 120, 0);
        return { value: String(val), status: val > 100 ? 'critical' : 'high', note: n('Aktiv iltihab/infeksiya göstəricisi.', 'Aktif inflamasyon/enfeksiyon belirteci.') };
      }
      if (ami) {
        const val = ranged(id, 13, 5.5, 16.0, 1);
        return { value: String(val), status: 'high', note: n('Miokard nekrozuna bağlı reaktiv CRP artışı.', 'Miyokard nekrozuna bağlı reaktif CRP artışı.') };
      }
      const val = ranged(id, 13, 1.1, 4.4, 1);
      return { value: String(val), status: 'normal', note: n('Sistemik iltihab əlaməti yoxdur.', 'Sistemik inflamasyon bulgusu yok.') };
    }

    case 'esr': {
      if (inflam) {
        const val = ranged(id, 14, 34, 72, 0);
        return { value: String(val), status: 'high', note: n('İltihabi aktivliyə uyğun EÇS yüksəlişi.', 'İnflamatuar aktiviteyle uyumlu ESH yüksekliği.') };
      }
      const val = ranged(id, 14, 6, 18, 0);
      return { value: String(val), status: 'normal', note: n('Normal EÇS.', 'Normal ESH.') };
    }

    case 'glucose': {
      if (dm) {
        const val = ranged(id, 15, 8.2, 13.4, 1);
        return { value: String(val), status: 'high', note: n('Şəkərli diabet fonunda hiperqlikemiya; glisemik nəzarət lazımdır.', 'Diyabet zemininde hiperglisemi; glisemik kontrol gerekir.') };
      }
      if (ami || shock || c.categoryId === 'htn') {
        const val = ranged(id, 15, 6.3, 8.1, 1);
        return { value: String(val), status: 'high', note: n('Kəskin stress hiperqlikemiyası.', 'Akut stres hiperglisemisi.') };
      }
      const val = ranged(id, 15, 4.6, 5.9, 1);
      return { value: String(val), status: 'normal', note: n('Normal aclıq qlükozası.', 'Normal açlık glukozu.') };
    }

    case 'lipid': {
      const highRisk = ami || ['ihd', 'angina', 'pad'].includes(c.categoryId);
      const ldl = highRisk ? ranged(id, 16, 3.3, 4.9, 1) : ranged(id, 16, 2.0, 3.4, 1);
      const hdl = highRisk ? ranged(id, 17, 0.8, 1.1, 1) : ranged(id, 17, 1.1, 1.6, 1);
      const high = ldl >= 3.0 || hdl < 1.0;
      return {
        value: `LDL ${ldl.toFixed(1)} / HDL ${hdl.toFixed(1)}`,
        status: high ? 'high' : 'normal',
        note: high
          ? n('Aterogen lipid profili; yüksək dozalı statin terapiyası dəyərləndirilməlidir.', 'Aterojenik lipid profili; yüksek doz statin tedavisi değerlendirilmelidir.')
          : n('Lipid profili qənaətbəxş səviyyədədir.', 'Lipid profili kabul edilebilir düzeydedir.'),
      };
    }

    case 'coag': {
      if (isAnticoagulatedContext(c)) {
        const val = ranged(id, 18, 2.1, 2.8, 1);
        return { value: val.toFixed(1), status: 'high', note: n('Terapevtik antikoaqulyasiya diapazonu (hədəf INR yoxlanılmalıdır).', 'Terapötik antikoagülasyon aralığı (hedef INR kontrol edilmelidir).') };
      }
      const val = ranged(id, 18, 0.9, 1.1, 1);
      return { value: val.toFixed(1), status: 'normal', note: n('Baza koaquloqram normaldır.', 'Bazal koagülasyon normaldir.') };
    }

    case 'd_dimer': {
      if (['aortic', 'pad', 'endocarditis', 'pulm_htn'].includes(c.categoryId) || shock) {
        const val = ranged(id, 19, 0.85, 2.6, 2);
        return { value: val.toFixed(2), status: 'high', note: n('Trombotik/damar hadisəsi ehtimalına görə yüksəkdir.', 'Trombotik/vasküler olay olasılığı nedeniyle yüksektir.') };
      }
      const val = ranged(id, 19, 0.18, 0.44, 2);
      return { value: val.toFixed(2), status: 'normal', note: n('Kəskin tromboemboliya/disseksiya ehtimalını aşağı salır.', 'Akut tromboemboli/diseksiyon olasılığını azaltır.') };
    }

    default:
      return null;
  }
}

/**
 * Enrich a cardiology case's labResults while STRICTLY preserving every existing authored result.
 * Ensures:
 *  1) 100% of c.essentialLabs keys are explicitly present.
 *  2) Core cardiology labs (troponin_i, ck_mb, bnp/nt_probnp, creatinine, egfr, sodium, potassium, cbc, lipid) are present.
 *  3) All added entries have patient-specific variation, accurate status, and pure AZ/TR notes.
 */
export function enrichCardioCaseLabs(c: CardiologyCase): CardiologyCase {
  const merged: Record<string, LabEntry> = { ...c.labResults };
  const overrides = SPECIAL_MISSING_LAB_OVERRIDES[c.id] || {};

  // Step 1: apply explicit hand-crafted overrides for missing keys only
  for (const [k, entry] of Object.entries(overrides)) {
    if (!merged[k]) merged[k] = entry;
  }

  // Step 2: compute dependency order so ck_mb/egfr/urea can derive from real creatinine/troponin
  const coreKeys: string[] = [
    'troponin_i',
    'ck_mb',
    ...(merged.nt_probnp ? [] : ['bnp']),
    'creatinine',
    'egfr',
    'sodium',
    'potassium',
    'cbc',
    'lipid',
  ];
  const targetKeys = Array.from(new Set([
    ...c.essentialLabs,
    ...coreKeys,
    ...(isDiabetic(c) ? ['glucose'] : []),
    ...(isInflammatoryContext(c) ? ['crp', 'esr'] : []),
    ...(isAnticoagulatedContext(c) || c.categoryId === 'arrhythmia' ? ['coag'] : []),
  ]));

  // Ensure creatinine is populated BEFORE egfr / urea
  const orderedKeys = [
    ...targetKeys.filter((k) => k === 'troponin_i' || k === 'creatinine'),
    ...targetKeys.filter((k) => k !== 'troponin_i' && k !== 'creatinine' && k !== 'egfr'),
    ...targetKeys.filter((k) => k === 'egfr'),
  ];

  for (const key of orderedKeys) {
    if (merged[key]) continue;
    const generated = buildFallbackLab(c, key, merged);
    if (generated) merged[key] = generated;
  }

  return {
    ...c,
    labResults: merged,
  };
}
