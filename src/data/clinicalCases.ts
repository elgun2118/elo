import type { ClinicalCase } from '../types/medsim';

export const CLINICAL_CASES: ClinicalCase[] = [
  {
    id: 'cardio-stemi-anterior-01',
    patientId: 'MED-2026-1041',
    specialtyId: 'cardiology',
    difficulty: 'intermediate',
    source: 'verified_sample',
    isEmergency: true,
    title: {
      az: 'Kəskin ön divar ST-elevasiyalı miokard infarktı (Klassik)',
      tr: 'Akut anterior ST-elevasyonlu miyokard infarktüsü (Klasik)',
    },
    presentationType: {
      az: 'Klassik təqdimat',
      tr: 'Klasik sunum',
    },
    patientName: 'Rəşad Əliyev',
    age: 58,
    sex: 'male',
    chiefComplaint: {
      az: 'Döş sümüyü arxasında 2 saatdır davam edən sıxıcı ağrı və soyuq tər.',
      tr: 'Göğüs kemiği arkasında 2 saattir süren sıkıştırıcı ağrı ve soğuk terleme.',
    },
    initialSummary: {
      az: '58 yaşlı kişi pasiyent təcili yardım şöbəsinə qəfil başlanan şiddətli döş ağrısı ilə daxil olub. Pasiyent narahatdır və əlini döş qəfəsinin ortasında saxlayır.',
      tr: '58 yaşında erkek hasta acil servise ani başlayan şiddetli göğüs ağrısı ile başvurdu. Hasta huzursuz ve elini göğsünün ortasında tutuyor.',
    },
    vitalSigns: {
      bpSys: 148,
      bpDia: 92,
      hr: 102,
      rr: 22,
      spo2: 94,
      temp: 36.7,
    },
    patientFacts: {
      hpi: {
        az: 'Ağrı təxminən 2 saat əvvəl səhər evdə istirahət edərkən qəfil başlayıb və indiyədək azalmayıb. Ağrı getdikcə daha ağır hiss olunur.',
        tr: 'Ağrı yaklaşık 2 saat önce sabah evde dinlenirken aniden başladı ve o zamandan beri hiç geçmedi. Giderek daha baskılı hissediyorum.',
      },
      pain: {
        az: 'Döş sümüyünün arxasında ağır təzyiq və sıxılma kimidir (10 baldan 9). Sol qoluma, çiynimə və alt çənəmə yayılır.',
        tr: 'Göğüs kemiğinin arkasında ağır bir baskı ve sıkışma gibi (10 üzerinden 9). Sol koluma, omzuma ve alt çeneme vuruyor.',
      },
      pmh: {
        az: '6 ildir arterial hipertenziyam və yüksək xolesterinim var. Əvvəllər infarkt və ya insult keçirməmişəm.',
        tr: '6 yıldır hipertansiyonum ve yüksek kolesterolüm var. Daha önce kalp krizi veya felç geçirmedim.',
      },
      surgical: {
        az: '2014-cü ildə appendektomiya əməliyyatı olmuşam, başqa əməliyyat keçirməmişəm.',
        tr: '2014 yılında apandisit ameliyatı oldum, başka ameliyat geçirmedim.',
      },
      medications: {
        az: 'Hər gün Lisinopril 10 mq içirəm. Bəzən xolesterin dərmanını (Atorvastatin 20 mq) unuduram. Heç bir qan durulaşdırıcı və ya PDE-5 inhibitoru qəbul etmirəm.',
        tr: 'Her gün Lisinopril 10 mg alıyorum. Kolesterol ilacımı (Atorvastatin 20 mg) bazen unutuyorum. Kan sulandırıcı veya PDE-5 inhibitörü kullanmıyorum.',
      },
      allergies: {
        az: 'Penisilinə qarşı dəri səpgisi olub. Aspirinə və ya yoda qarşı allergiyam yoxdur.',
        tr: 'Penisiline karşı deri döküntüm olmuştu. Aspirine veya iyoda alerjim yok.',
      },
      family: {
        az: 'Atam 55 yaşında ürək tutmasından rəhmətə gedib. Qardaşımda da yüksək təzyiq var.',
        tr: 'Babam 55 yaşında kalp krizinden vefat etti. Erkek kardeşimde de yüksek tansiyon var.',
      },
      social: {
        az: '30 ildir gündə təxminən 1 qutu siqaret çəkirəm. Alkoqol nadir hallarda qəbul edirəm. Ofis işi görürəm, idmanla məşğul olmuram.',
        tr: '30 yıldır günde yaklaşık 1 paket sigara içiyorum. Alkolü nadiren kullanıyorum. Masa başı çalışıyorum, düzenli egzersiz yapmıyorum.',
      },
      risk_factors: {
        az: 'Siqaret çəkmə, hipertenziya, dislipidemiya, erkən ailəvi ürək-damar xəstəliyi və oturaq həyat tərzi.',
        tr: 'Sigara kullanımı, hipertansiyon, dislipidemi, erken ailevi koroner arter hastalığı ve sedanter yaşam.',
      },
      ros: {
        az: 'Soyuq yapışqan tərləmə, ürəkbulanma və yüngül təngnəfəslik hiss edirəm. Qızdırma, öskürək, bayılma və ya qarın ağrısı yoxdur.',
        tr: 'Soğuk terleme, bulantı ve hafif nefes darlığı hissediyorum. Ateş, öksürük, bayılma veya karın ağrısı yok.',
      },
    },
    essentialAnamnesis: ['hpi', 'pain', 'pmh', 'medications', 'allergies', 'family', 'social', 'ros'],
    physicalExam: {
      general: {
        az: 'Narahat, solğun, alında və boyunda soyuq tər (diaforez). Şüur aydındır, nitq normaldır.',
        tr: 'Huzursuz, solgun, alın ve boyunda soğuk terleme (diaforez). Bilinç açık, konuşma net.',
      },
      cardiovascular: {
        az: 'Ritm müntəzəm, taxikardiya (102/dəq). S1 və S2 tonları zəifləyib, zəif S4 səsi eşidilir. Qapaq küyü və ya perikardial sürtünmə küyü yoxdur. Boyun venaları şişkin deyil.',
        tr: 'Ritim düzenli, taşikardik (102/dk). S1 ve S2 sesleri hafif derinden geliyor, yumuşak S4 duyuluyor. Üfürüm veya perikardiyal frotman yok. Juguler venöz dolgunluk yok.',
      },
      respiratory: {
        az: 'İkitərəfli vezikulyar tənəffüs, aşağı sahələrdə çox incə nadir bazal xırıltılar (Killip II sərhədi). Xırıltılı ekspirasiya və ya kəskin ağciyər ödemi yoxdur.',
        tr: 'Bilateral veziküler solunum sesleri, bazallerde nadir ince raller (Killip I-II sınırı). Wheezing veya yaygın pulmoner ödem yok.',
      },
      abdominal: {
        az: 'Qarın yumşaqdır, ağrısızdır. Pulsasiya edən kütlə və ya peritoneal qıcıqlanma əlaməti yoxdur.',
        tr: 'Batın yumuşak, hassasiyet yok. Pulsatil kitle veya defans/rebound yok.',
      },
      neurological: {
        az: 'Ocaqlı nevroloji çatışmazlıq yoxdur. Kranial sinirlər və ətraf gücü simmetrikdir.',
        tr: 'Fokal nörolojik defisit yok. Kranial sinirler ve ekstremite motor gücü simetrik.',
      },
      skin: {
        az: 'Dəri sərin, solğun və nəmdir (diaforez). Səpgi və ya siyanoz yoxdur.',
        tr: 'Cilt serin, soluk ve nemli. Döküntü veya siyanoz yok.',
      },
      musculoskeletal: {
        az: 'Döş qəfəsi palpasiyada ağrısızdır (ağrı hərəkət və ya basmaqla artmır). Aşağı ətraflarda ödem və ya DVT əlaməti yoxdur.',
        tr: 'Göğüs duvarı palpasyonla hassas değil (ağrı hareketle veya baskıyla artmıyor). Alt ekstremitelerde ödem veya DVT bulgusu yok.',
      },
    },
    essentialExams: ['general', 'cardiovascular', 'respiratory'],
    labOverrides: {
      troponin_i: {
        value: '482',
        status: 'critical',
        interpretation: {
          az: 'Kəskin yüksəlmə — aktiv miokard nekrozu (STEMI ilə tam uyğundur).',
          tr: 'Belirgin yükselme — akut miyokard nekrozu (STEMI ile uyumlu).',
        },
      },
      troponin_t: {
        value: '365',
        status: 'critical',
        interpretation: {
          az: 'Kəskin artım, ardıcıl ölçmə tələb olunur.',
          tr: 'Belirgin artış, seri takip gerekir.',
        },
      },
      ck_mb: {
        value: '74',
        status: 'high',
        interpretation: {
          az: 'Normadan ~3 dəfə yüksəkdir, miokard zədələnməsini təsdiqləyir.',
          tr: 'Normalin ~3 katı yüksek, miyokard hasarını destekler.',
        },
      },
      bnp: {
        value: '185',
        status: 'high',
        interpretation: {
          az: 'Yüngül artım — kəskin işemiya fonunda sol mədəcik gərginliyi.',
          tr: 'Hafif artış — akut iskemiye bağlı sol ventrikül gerilimi.',
        },
      },
      glucose: {
        value: '7.4',
        status: 'high',
        interpretation: {
          az: 'Stress hiperqlikemiyası (kəskin koronar hadisə fonunda).',
          tr: 'Stres hiperglisemisi (akut koroner olay sırasında sık).',
        },
      },
      lipid: {
        value: 'LDL 4.4 / HDL 0.9',
        status: 'high',
        interpretation: {
          az: 'Yüksək aterogen risk profili.',
          tr: 'Yüksek aterojenik risk profili.',
        },
      },
      cbc: {
        value: '11.8',
        status: 'high',
        interpretation: {
          az: 'Kəskin stresslə əlaqəli yüngül leykositoz.',
          tr: 'Akut stres yanıtına bağlı hafif lökositoz.',
        },
      },
      d_dimer: {
        value: '0.35',
        status: 'normal',
        interpretation: {
          az: 'Normaldır — ağciyər emboliyası və aorta disseksiyası ehtimalını azaldır.',
          tr: 'Normal — pulmoner emboli ve aort diseksiyonu olasılığını azaltır.',
        },
      },
    },
    essentialLabs: ['troponin_i', 'ck_mb', 'cbc', 'creatinine', 'electrolytes', 'coag'],
    instrumentalResults: {
      ecg: {
        status: 'critical',
        ecgPattern: 'stemi_anterior',
        summary: {
          az: 'Sinus taxikardiyası (~102/dəq). V1–V4 kanallarında ≥ 3 mm konveks ST-seqment elevasiyası və II, III, aVF-də resiprok ST depressiyası. Kəskin ön divar STEMI (LAD okklüziyası).',
          tr: 'Sinüs taşikardisi (~102/dk). V1–V4 derivasyonlarında ≥ 3 mm konveks ST segment elevasyonu ve II, III, aVF’de resiprokal ST depresyonu. Akut anterior STEMI (LAD oklüzyonu).',
        },
      },
      cxr: {
        status: 'abnormal',
        imagingKey: 'xray_congestion',
        summary: {
          az: 'Ürək kölgəsi yüngül böyüyüb, perihilyar damar şəkli bir qədər artıb. Pnevmotoraks və ya genişlənmiş mediastinum yoxdur.',
          tr: 'Kalp gölgesi hafif genişlemiş, perihiler vasküler görünüm hafif artmış. Pnömotoraks veya mediastinal genişleme yok.',
        },
      },
      echo: {
        status: 'abnormal',
        summary: {
          az: 'Ön və septal divarların hipokineziyası, sol mədəcik EF ≈ 42%. Perikardial maye və ciddi qapaq çatışmazlığı yoxdur.',
          tr: 'Anterior ve septal duvarlarda hipokinezi, sol ventrikül EF ≈ %42. Perikardiyal efüzyon veya ciddi kapak yetmezliği yok.',
        },
      },
      angiography: {
        status: 'critical',
        summary: {
          az: 'Sol ön enən arteriyanın (LAD) proksimal hissəsində 100% kəskin trombotik okklüziya — təcili birincili PKİ göstərişdir.',
          tr: 'Sol ön inen arter (LAD) proksimal segmentinde %100 akut trombotik oklüzyon — acil primer PKG endikasyonu.',
        },
      },
    },
    essentialInstrumental: ['ecg', 'cxr', 'echo'],
    answerKey: {
      primaryDiagnosis: {
        az: 'Kəskin ön divar ST-elevasiyalı miokard infarktı (Anterior STEMI)',
        tr: 'Akut anterior ST-elevasyonlu miyokard infarktüsü (Anterior STEMI)',
      },
      icd10: 'I21.0',
      severity: {
        az: 'Ağır / Həyati təhlükəli (Killip I–II)',
        tr: 'Ağır / Yaşamı tehdit edici (Killip I–II)',
      },
      differentials: {
        az: ['Qeyri-ST-elevasiyalı Mİ (NSTEMI)', 'Kəskin aorta disseksiyası', 'Ağciyər emboliyası', 'Kəskin perikardit'],
        tr: ['ST-elevasyonsuz Mİ (NSTEMI)', 'Akut aort diseksiyonu', 'Pulmoner emboli', 'Akut perikardit'],
      },
      diagnosticCriteria: {
        az: [
          'Tipik işemik döş ağrısı (> 20 dəq, sol qola və çənəyə yayılan)',
          'V1–V4 ardıcıl kanallarında ≥ 2 mm ST-seqment elevasiyası və resiprok dəyişikliklər',
          'hs-Troponin I səviyyəsinin 99-cu persentildən kəskin yüksəlməsi (482 ng/L)',
        ],
        tr: [
          'Tipik iskemik göğüs ağrısı (> 20 dk, sol kola ve çeneye yayılan)',
          'V1–V4 ardışık derivasyonlarda ≥ 2 mm ST segment elevasyonu ve resiprokal değişiklikler',
          'hs-Troponin I düzeyinin 99. persentilin belirgin üzerinde olması (482 ng/L)',
        ],
      },
      keyFindings: {
        az: ['2 saatlıq sıxıcı retrosternal ağrı', 'Soyuq tər (diaforez)', 'V1–V4 ST elevasiyası', 'hs-Troponin I: 482 ng/L', 'LAD proksimal okklüziyası'],
        tr: ['2 saatlik sıkıştırıcı retrosternal ağrı', 'Soğuk terleme', 'V1–V4 ST elevasyonu', 'hs-Troponin I: 482 ng/L', 'LAD proksimal oklüzyonu'],
      },
      explanation: {
        az: 'Klassik ön divar STEMI zamanı V1–V4 kanallarında ST elevasiyası və yüksək troponin LAD arteriyasının kəskin trombotik bağlanmasını göstərir. "Zaman = Miokard" prinsipinə əsasən dərhal reperfuziya (birincili PKİ) tələb olunur.',
        tr: 'Klasik anterior STEMI tablosunda V1–V4 ST elevasyonu ve belirgin troponin artışı LAD arterin akut trombotik tıkanıklığını gösterir. "Zaman = Miyokard" ilkesiyle acil reperfüzyon (primer PKG) zorunludur.',
      },
      complications: {
        az: ['Kardiogen şok', 'Mədəcik fibrilyasiyası / taxikardiyası', 'Kəskin sol mədəcik çatışmazlığı', 'Sol mədəcik anevrizması və trombozu'],
        tr: ['Kardiyojenik şok', 'Ventriküler fibrilasyon / taşikardi', 'Akut sol kalp yetersizliği', 'Sol ventrikül anevrizması ve trombüsü'],
      },
    },
    referencePlan: {
      initialStabilization: {
        az: ['Davamlı EKQ monitorinqi və defibrilyatorun hazır saxlanılması', 'İki periferik venoz giriş', 'SpO2 < 90% olduqda oksigen (bu halda 94% olduğundan izləmə və zərurətdə verilməsi)', 'Təcili kardiologiya / kateterizasiya laboratoriyasının aktivasiyası'],
        tr: ['Sürekli EKG monitörizasyonu ve defibrilatörün hazır tutulması', 'İki geniş periferik damar yolu', 'SpO2 < %90 ise oksijen (bu vakada %94, yakın izlem)', 'Acil kardiyoloji / anjiyo ekibinin aktivasyonu'],
      },
      keyMedications: {
        az: [
          'Aspirin 150–300 mq çeynəmə (yükləmə dozası)',
          'P2Y12 inhibitoru: Tikagrelor 180 mq və ya Prazuqrel 60 mq (və ya Klopidoqrel 600 mq)',
          'Yüksək molekullu olmayan və ya fraksiyasız heparin (ESC protokoluna uyğun)',
          'Ağrı və işemiya üçün nitroqliserin (hipotenziya və ya PDE-5 istifadəsi yoxdursa) və lazım gələrsə IV morfin',
          'Yüksək dozalı statin: Atorvastatin 80 mq',
        ],
        tr: [
          'Aspirin 150–300 mg çiğneme (yükleme dozu)',
          'P2Y12 inhibitörü: Tikagrelor 180 mg veya Prasugrel 60 mg (veya Klopidogrel 600 mg)',
          'Antikoagülasyon: UFH veya enoksaparin (ESC protokolüne uygun)',
          'Ağrı kontrolü için nitrat (hipotansiyon/PDE-5 yoksa) ve gerekirse titre IV morfin',
          'Yüksek yoğunluklu statin: Atorvastatin 80 mg',
        ],
      },
      contraindications: {
        az: ['Penisilin allergiyası qeydə alınıb (beta-laktam antibiotik təyin olunursa diqqət)', 'İlk 24 saatda NSAİİ (ibuprofen, diklofenak) qəti əks-göstərişdir', 'Şok və ya kəskin ürək çatışmazlığı varsa erkən beta-blokator verilməməlidir'],
        tr: ['Penisilin alerjisi kayıtlıdır (beta-laktam gerektiğinde dikkat)', 'NSAİİ (ibuprofen, diklofenak) kontrendikedir', 'Hipotansiyon/şok veya akut yetmezlikte erken beta bloker verilmemelidir'],
      },
      monitoring: {
        az: 'Davamlı telemetriya, hər 15 dəqiqədən bir TA/SpO2, kateterizasiya sonrası troponin və böyrək funksiyası izlənməsi.',
        tr: 'Sürekli telemetri, her 15 dk TA/SpO2, işlem sonrası troponin ve böbrek fonksiyon takibi.',
      },
      disposition: {
        az: 'Təcili birincili PKİ (qapıdan-balona < 90 dəq), ardınca Kardioloji Reanimasiya Şöbəsi (KRŞ / CCU).',
        tr: 'Acil primer PKG (kapı-balon < 90 dk), ardından Koroner Yoğun Bakım Ünitesi (KYBÜ).',
      },
      followUp: {
        az: 'İkili antiplatelet terapiya (12 ay), beta-blokator, AÇF inhibitoru, statin, siqareti tərgitmə və kardioreabilitasiya.',
        tr: 'İkili antiplatelet tedavi (12 ay), beta bloker, ADE inhibitörü, statin, sigara bırakma ve kardiyak rehabilitasyon.',
      },
      timeCriticalActions: {
        az: ['10 dəq ərzində EKQ çəkilişi', 'Dərhal Aspirin + P2Y12 yükləmə', '90 dəq ərzində birincili PKİ'],
        tr: ['10 dk içinde EKG', 'Hızlı Aspirin + P2Y12 yükleme', '90 dk içinde primer PKG'],
      },
    },
  },
  {
    id: 'cardio-nstemi-atypical-02',
    patientId: 'MED-2026-1088',
    specialtyId: 'cardiology',
    difficulty: 'advanced',
    source: 'verified_sample',
    title: {
      az: 'Atipik NSTEMI — Yaşlı və diabetik pasiyent',
      tr: 'Atipik NSTEMI — Yaşlı ve diyabetik hasta',
    },
    presentationType: {
      az: 'Atipik / Diabetik təqdimat',
      tr: 'Atipik / Diyabetik sunum',
    },
    patientName: 'Səlimə Həsənova',
    age: 72,
    sex: 'female',
    chiefComplaint: {
      az: 'Döş ağrısı olmadan 4 saatdır davam edən təngnəfəslik, halsızlıq və epiqastrik narahatlıq.',
      tr: 'Göğüs ağrısı olmadan 4 saattir süren nefes darlığı, halsizlik ve epigastrik rahatsızlık.',
    },
    initialSummary: {
      az: '72 yaşlı tip 2 diabetli qadın pasiyent son 4 saatda yaranan halsızlıq, ürəkbulanma və yüngül mədəyanması şikayətləri ilə müraciət edib.',
      tr: '72 yaşında tip 2 diyabetli kadın hasta son 4 saatte gelişen halsizlik, bulantı ve hafif mide yanması yakınmasıyla başvurdu.',
    },
    vitalSigns: {
      bpSys: 108,
      bpDia: 68,
      hr: 96,
      rr: 24,
      spo2: 92,
      temp: 36.6,
    },
    patientFacts: {
      hpi: {
        az: '4 saat əvvəl yeməkdən sonra özümü çox yorğun hiss etdim, nəfəsim daraldı və mədəmin üst hissəsində yanma başladı.',
        tr: '4 saat önce yemekten sonra kendimi çok halsiz hissettim, nefesim daraldı ve midemin üstünde yanma başladı.',
      },
      pain: {
        az: 'Kəskin döş ağrım yoxdur. Yalnız mədə nahiyəsində ağırlıq və kürək arasında yüngül sıxılma var.',
        tr: 'Belirgin göğüs ağrım yok. Yalnızca mide bölgesinde ağırlık ve kürek kemiklerim arasında hafif bir baskı var.',
      },
      pmh: {
        az: '18 ildir şəkərli diabet, arterial hipertenziya və yüngül böyrək çatışmazlığı (XBX mərhələ 3a) var.',
        tr: '18 yıldır tip 2 diyabet, hipertansiyon ve hafif böbrek yetmezliği (KBH evre 3a) mevcut.',
      },
      surgical: {
        az: '2008-ci ildə xolesistektomiya keçirmişəm.',
        tr: '2008 yılında kolesistektomi geçirdim.',
      },
      medications: {
        az: 'Metformin 850 mq gündə 2 dəfə, Amlodipin 5 mq, Qliklazid 60 mq.',
        tr: 'Metformin 850 mg 2x1, Amlodipin 5 mg, Gliklazid 60 mg.',
      },
      allergies: {
        az: 'Məlum dərman allergiyam yoxdur.',
        tr: 'Bilinen ilaç alerjim yok.',
      },
      family: {
        az: 'Anamda diabet və ürək çatışmazlığı olub.',
        tr: 'Annemde diyabet ve kalp yetersizliği vardı.',
      },
      social: {
        az: 'Siqaret çəkmirəm, alkoqol qəbul etmirəm. Evdə qızımla yaşayıram.',
        tr: 'Sigara ve alkol kullanmıyorum. Evde kızımla yaşıyorum.',
      },
      risk_factors: {
        az: 'Yaşlılıq, uzunmüddətli şəkərli diabet (avtonom neyropatiya), hipertenziya və XBX.',
        tr: 'İleri yaş, uzun süreli diyabet (otonom nöropati), hipertansiyon ve KBH.',
      },
      ros: {
        az: 'Ürəkbulanma və soyuq tər var. Qusma, qanlı nəcis və ya qızdırma yoxdur.',
        tr: 'Bulantı ve soğuk terleme var. Kusma, kanlı dışkılama veya ateş yok.',
      },
    },
    essentialAnamnesis: ['hpi', 'pain', 'pmh', 'medications', 'allergies', 'ros'],
    physicalExam: {
      general: {
        az: 'Yorğun, solğun, yüngül taxipnoe.',
        tr: 'Yorgun, solgun, hafif takipneik.',
      },
      cardiovascular: {
        az: 'Ritm müntəzəm (96/dəq), tonlar zəif, yüngül apikal sistolik küy. Boyun venaları yüngül dolğundur.',
        tr: 'Ritim düzenli (96/dk), sesler hafif derinden, hafif apikal sistolik üfürüm. Hafif juguler dolgunluk.',
      },
      respiratory: {
        az: 'İki tərəfdə aşağı sahələrdə incə krepitasiya eşidilir.',
        tr: 'Bilateral bazallerde ince krepitan raller duyuluyor.',
      },
      abdominal: {
        az: 'Epiqastrium yumşaqdır, palpasiyada ciddi ağrı yoxdur (patologiya qarın xarici mənşəli görünür).',
        tr: 'Epigastrium yumuşak, palpasyonla belirgin hassasiyet yok.',
      },
      neurological: {
        az: 'Şüur aydındır, ocaqlı pozuntu yoxdur.',
        tr: 'Bilinç açık, fokal nörolojik bulgu yok.',
      },
      skin: {
        az: 'Dəri sərin və bir qədər nəmdir.',
        tr: 'Cilt serin ve hafif nemli.',
      },
      musculoskeletal: {
        az: 'Topuq nahiyəsində yüngül ikitərəfli ödem.',
        tr: 'Ayak bileklerinde hafif bilateral ödem.',
      },
    },
    essentialExams: ['general', 'cardiovascular', 'respiratory', 'abdominal'],
    labOverrides: {
      troponin_i: {
        value: '215',
        status: 'critical',
        interpretation: { az: 'Aydın yüksəlmə — kəskin miokard zədələnməsi.', tr: 'Belirgin artış — akut miyokard hasarı.' },
      },
      bnp: {
        value: '540',
        status: 'high',
        interpretation: { az: 'Kəskin sol mədəcik çatışmazlığı əlaməti.', tr: 'Akut sol ventrikül yüklenmesi bulgusu.' },
      },
      glucose: {
        value: '13.8',
        status: 'high',
        interpretation: { az: 'Kəskin stresslə artmış hiperqlikemiya.', tr: 'Stresle artmış belirgin hiperglisemi.' },
      },
      hba1c: {
        value: '8.7',
        status: 'high',
        interpretation: { az: 'Zəif uzunmüddətli qlikemik nəzarət.', tr: 'Kötü uzun dönem glisemik kontrol.' },
      },
      creatinine: {
        value: '142',
        status: 'high',
        interpretation: { az: 'XBX fonunda yüksək kreatinin (kontrast və antikoaqulyant dozasına diqqət).', tr: 'KBH zemininde yüksek kreatinin (kontrast ve doz ayarı gerekir).' },
      },
    },
    essentialLabs: ['troponin_i', 'bnp', 'glucose', 'creatinine', 'electrolytes', 'cbc'],
    instrumentalResults: {
      ecg: {
        status: 'abnormal',
        ecgPattern: 'nstemi',
        summary: {
          az: 'V3–V6, I və aVL kanallarında 1.5 mm horizontal ST depressiyası və T-dişi inversiyası. ST elevasiyası yoxdur.',
          tr: 'V3–V6, I ve aVL derivasyonlarında 1.5 mm horizontal ST depresyonu ve T dalga inversiyonu. ST elevasyonu yok.',
        },
      },
      cxr: {
        status: 'abnormal',
        imagingKey: 'xray_congestion',
        summary: {
          az: 'Kardiomeqaliya və yüngül bilateral interstitial ağciyər durğunluğu.',
          tr: 'Kardiyomegali ve hafif bilateral interstisyel pulmoner konjesyon.',
        },
      },
      echo: {
        status: 'abnormal',
        summary: { az: 'Yan və ön divar hipokineziyası, EF ≈ 38%.', tr: 'Lateral ve anterior duvar hipokinezisi, EF ≈ %38.' },
      },
    },
    essentialInstrumental: ['ecg', 'cxr', 'echo'],
    answerKey: {
      primaryDiagnosis: {
        az: 'Atipik təqdimatlı NSTEMI (qeyri-ST-elevasiyalı miokard infarktı)',
        tr: 'Atipik sunumlu NSTEMI (ST-elevasyonsuz miyokard infarktüsü)',
      },
      icd10: 'I21.4',
      severity: {
        az: 'Yüksək risk (GRACE yüksək, Killip II)',
        tr: 'Yüksek risk (yüksek GRACE skoru, Killip II)',
      },
      differentials: {
        az: ['Kəskin qastrit / peptik xora', 'Kəskin ürək çatışmazlığı', 'Ağciyər emboliyası', 'Kəskin pankreatit'],
        tr: ['Akut gastrit / peptik ülser', 'Akut kalp yetersizliği', 'Pulmoner emboli', 'Akut pankreatit'],
      },
      diagnosticCriteria: {
        az: ['Diabetik pasiyentdə angina ekvivalenti (təngnəfəslik, epiqastrik diskomfort)', 'V3–V6 kanallarında ST depressiyası / T inversiyası', 'hs-Troponin I yüksəlməsi (215 ng/L)'],
        tr: ['Diyabetik hastada anjina eşdeğeri (dispne, epigastrik rahatsızlık)', 'V3–V6 ST depresyonu / T negatifliği', 'hs-Troponin I artışı (215 ng/L)'],
      },
      keyFindings: {
        az: ['Yaşlı və diabetik pasiyentdə ağrısız təqdimat', 'Yüksək BNP (540) və bazal xırıltılar', 'ST depressiyası', 'Troponin I 215 ng/L'],
        tr: ['Yaşlı diyabetikte ağrısız sunum', 'Yüksek BNP (540) ve bazal raller', 'ST depresyonu', 'Troponin I 215 ng/L'],
      },
      explanation: {
        az: 'Yaşlı qadınlarda və diabetiklərdə avtonom neyropatiyaya görə Mİ klassik döş ağrısı olmadan (təngnəfəslik, mədə yanması, halsızlıq) başlaya bilər. Mədə dərmanı ilə yola salınması həyati xətadır.',
        tr: 'Yaşlı kadınlarda ve diyabetlilerde otonom nöropati nedeniyle Mİ klasik göğüs ağrısı olmadan (dispne, epigastrik yanma, halsizlik) seyredebilir. Gastrit sanılıp taburcu edilmesi ölümcül hatadır.',
      },
      complications: {
        az: ['Ağciyər ödemi / kardiogen şok', 'Kontrast-induksiyalı nefropatiya', 'Laktat asidozu (Metformin fonunda)', 'Aritmiyalar'],
        tr: ['Pulmoner ödem / kardiyojenik şok', 'Kontrast nefropatisi', 'Laktik asidoz (Metformin zemininde)', 'Aritmiler'],
      },
    },
    referencePlan: {
      initialStabilization: {
        az: ['Telemetriya, oksigen izləməsi', 'Metforminin müvəqqəti dayandırılması (kontrast riski və kəskin xəstəlik)', 'Erkən invaziv strategiya planlaşdırılması (< 24 saat)'],
        tr: ['Telemetri ve yakın oksijen izlemi', 'Metforminin geçici olarak kesilmesi (kontrast riski)', 'Erken invaziv strateji planlanması (< 24 saat)'],
      },
      keyMedications: {
        az: ['Aspirin yükləmə + P2Y12 inhibitoru', 'Böyrək funksiyasına uyğun antikoaqulyasiya (UFH və ya tənzimlənmiş enoksaparin)', 'Yüksək dozalı statin', 'Durğunluq üçün ehtiyatla kiçik dozalı IV furosemid'],
        tr: ['Aspirin yükleme + P2Y12 inhibitörü', 'Böbrek fonksiyonuna göre ayarlı antikoagülasyon', 'Yüksek doz statin', 'Konjesyon için dikkatli düşük doz IV furosemid'],
      },
      contraindications: {
        az: ['Metformini davam etdirmək və ya aqressiv IV maye yükləmək', 'Kreatininə nəzarətsiz tam dozalı kontrast və ya NSAİİ'],
        tr: ['Metformine devam etmek veya agresif IV sıvı yüklemek', 'Böbrek koruması olmadan yüksek kontrast veya NSAİİ'],
      },
      monitoring: { az: 'Ardıcıl troponin, kreatinin, elektrolitlər, qlükoza və maye balansı.', tr: 'Seri troponin, kreatinin, elektrolitler, glukoz ve sıvı dengesi.' },
      disposition: { az: 'Kardiologiya şöbəsi / intensiv izləmə, 24 saat ərzində koronar angioqrafiya.', tr: 'Kardiyoloji / yoğun bakım izlemi, 24 saat içinde koroner anjiyografi.' },
      followUp: { az: 'Diabetin optimallaşdırılması (SGLT2 inhibitoru nəzərdən keçirilməsi), nefroloji izləmə.', tr: 'Diyabet optimizasyonu (SGLT2 inhibitörü değerlendirmesi), nefroloji takibi.' },
    },
  },
  {
    id: 'cardio-stemi-inferior-03',
    patientId: 'MED-2026-1124',
    specialtyId: 'cardiology',
    difficulty: 'intermediate',
    source: 'verified_sample',
    title: {
      az: 'Kəskin aşağı divar STEMI (bradikardiya riski)',
      tr: 'Akut inferior STEMI (bradikardi riski)',
    },
    presentationType: {
      az: 'İnferior EKQ / fəsad riski',
      tr: 'İnferior EKG / komplikasyon riski',
    },
    patientName: 'Vüqar Qasımov',
    age: 63,
    sex: 'male',
    chiefComplaint: {
      az: 'Başgicəllənmə, ürəkbulanma və döş qəfəsinin alt hissəsində ağır təzyiq.',
      tr: 'Baş dönmesi, bulantı ve göğsün alt kısmında ağır baskı hissi.',
    },
    initialSummary: {
      az: '63 yaşlı kişi pasiyent təcili şöbəyə zəif nəbz və hipotenziya fonunda qusma və alt retrosternal ağrı ilə gətirilib.',
      tr: '63 yaşında erkek hasta acil servise bradikardi ve hipotansiyon eşliğinde kusma ve alt retrosternal ağrı ile getirildi.',
    },
    vitalSigns: {
      bpSys: 92,
      bpDia: 58,
      hr: 50,
      rr: 18,
      spo2: 96,
      temp: 36.4,
    },
    patientFacts: {
      hpi: { az: '1.5 saat əvvəl bağımda işləyərkən qəfil başım fırlandı, qusdum və mədəmin üstündə ağır ağrı başladı.', tr: '1.5 saat önce bahçede çalışırken aniden başım döndü, kustum ve midemin üstünde ağır bir ağrı başladı.' },
      pain: { az: 'Sıxıcı ağrı döşün aşağı hissəsindədir və kürəyimə yayılır.', tr: 'Sıkıştırıcı ağrı göğsün alt kısmında ve sırtıma yayılıyor.' },
      pmh: { az: 'Hipertenziya və yüngül piylənmə var.', tr: 'Hipertansiyon ve hafif obezite var.' },
      surgical: { az: 'Yoxdur.', tr: 'Yok.' },
      medications: { az: 'Losartan 50 mq. Nitrat və ya PDE-5 inhibitoru qəbul etmirəm.', tr: 'Losartan 50 mg. Nitrat veya PDE-5 inhibitörü kullanmıyorum.' },
      allergies: { az: 'Yoxdur.', tr: 'Yok.' },
      family: { az: 'Atamda koronar stent qoyulub.', tr: 'Babamda koroner stent var.' },
      social: { az: '15 ildir siqaret çəkirəm.', tr: '15 yıldır sigara içiyorum.' },
      risk_factors: { az: 'Siqaret, hipertenziya, yaş, ailə anamnezi.', tr: 'Sigara, hipertansiyon, yaş, aile öyküsü.' },
      ros: { az: 'Başgicəllənmə, ürəkbulanma, qusma, tərləmə. Təngnəfəslik zəifdir.', tr: 'Baş dönmesi, bulantı, kusma, terleme. Nefes darlığı hafif.' },
    },
    essentialAnamnesis: ['hpi', 'pain', 'pmh', 'medications', 'allergies', 'ros'],
    physicalExam: {
      general: { az: 'Solğun, başgicəllənmədən şikayətlənir, diaforez.', tr: 'Solgun, baş dönmesinden yakınıyor, terli.' },
      cardiovascular: { az: 'Bradikardiya (50/dəq), boyun venaları qabarıqdır (sağ mədəcik cəlbolunmasına işarə).', tr: 'Bradikardi (50/dk), juguler venöz dolgunluk belirgin (sağ ventrikül tutulumunu düşündürür).' },
      respiratory: { az: 'Ağciyərlər tam təmizdir (xırıltı yoxdur — sağ mədəcik infarktında klassik triad).', tr: 'Akciğerler tamamen temiz (ral yok — sağ ventrikül infarktüsünde klasik triat).' },
      abdominal: { az: 'Yumşaqdır, ağrısızdır.', tr: 'Yumuşak, hassasiyet yok.' },
      neurological: { az: 'Yüngül ümumi ləngimə, ocaqlı defisit yoxdur.', tr: 'Hafif sersemlik, fokal defisit yok.' },
      skin: { az: 'Soyuq, nəm dəri.', tr: 'Soğuk, nemli cilt.' },
      musculoskeletal: { az: 'Normaldır.', tr: 'Normal.' },
    },
    essentialExams: ['general', 'cardiovascular', 'respiratory'],
    labOverrides: {
      troponin_i: { value: '310', status: 'critical', interpretation: { az: 'Kəskin miokard nekrozu.', tr: 'Akut miyokard nekrozu.' } },
      ck_mb: { value: '58', status: 'high', interpretation: { az: 'Yüksək kardiomarker.', tr: 'Yüksek kardiyak enzim.' } },
    },
    essentialLabs: ['troponin_i', 'electrolytes', 'creatinine', 'coag'],
    instrumentalResults: {
      ecg: {
        status: 'critical',
        ecgPattern: 'stemi_inferior',
        summary: {
          az: 'II, III, aVF kanallarında ST elevasiyası (III > II), I və aVL-də resiprok depressiya, sinus bradikardiyası (50/dəq). Sağ koronar arteriya (RCA) okklüziyası və sağ mədəcik Mİ şübhəsi — V4R çəkilməlidir!',
          tr: 'II, III, aVF’de ST elevasyonu (III > II), I ve aVL’de resiprokal depresyon, sinüs bradikardisi (50/dk). Sağ koroner arter (RCA) oklüzyonu ve sağ ventrikül Mİ şüphesi — V4R çekilmeli!',
        },
      },
      cxr: {
        status: 'normal',
        imagingKey: 'xray_normal',
        summary: { az: 'Ağciyər sahələri təmizdir, infiltrat yoxdur.', tr: 'Akciğer alanları temiz, infiltrasyon yok.' },
      },
    },
    essentialInstrumental: ['ecg'],
    answerKey: {
      primaryDiagnosis: {
        az: 'Kəskin aşağı divar STEMI (sağ mədəcik cəlbolunması riski ilə)',
        tr: 'Akut inferior STEMI (sağ ventrikül tutulumu riski ile)',
      },
      icd10: 'I21.1',
      severity: { az: 'Yüksək risk (hipotenziya və bradikardiya)', tr: 'Yüksek risk (hipotansiyon ve bradikardi)' },
      differentials: { az: ['Aşağı divar STEMI + RV Mİ', 'Kəskin xolesistit', 'Aorta disseksiyası'], tr: ['İnferior STEMI + RV Mİ', 'Akut kolesistit', 'Aort diseksiyonu'] },
      diagnosticCriteria: { az: ['II, III, aVF ST elevasiyası', 'Hipotenziya + təmiz ağciyər + boyun venası qabarıqlığı', 'Troponin I yüksəlməsi'], tr: ['II, III, aVF ST elevasyonu', 'Hipotansiyon + temiz akciğer + JVD', 'Troponin I yüksekliği'] },
      keyFindings: { az: ['Bradikardiya 50/dəq', 'TA 92/58 mmHg', 'Təmiz ağciyərlər', 'II, III, aVF ST elevasiyası'], tr: ['Bradikardi 50/dk', 'TA 92/58 mmHg', 'Temiz akciğerler', 'II, III, aVF ST elevasyonu'] },
      explanation: { az: 'Sağ mədəcik infarktı zamanı ön-yüklənmə (preload) kritik əhəmiyyət daşıyır. Nitroqliserin və diuretiklər ağır hipotenziya və şoka səbəb ola bilər!', tr: 'Sağ ventrikül infarktüsünde ön yük (preload) kritik öneme sahiptir. Nitrat ve diüretikler derin hipotansiyon ve şoka yol açabilir!' },
      complications: { az: ['Tam AV blok', 'Sağ mədəcik kardiogen şoku', 'Aritmiyalar'], tr: ['Tam AV blok', 'Sağ ventrikül şoku', 'Aritmiler'] },
    },
    referencePlan: {
      initialStabilization: { az: ['Sağ tərəfli EKQ (V4R)', 'Ehtiyatlı izotonik IV maye bolusu (250–500 mL)', 'Simptomatik bradikardiyada Atropin hazır saxlanılmalıdır', 'Təcili birincili PKİ'], tr: ['Sağ derivasyonlu EKG (V4R)', 'Dikkatli izotonik IV sıvı bolusu (250–500 mL)', 'Semptomatik bradikardi için Atropin hazır', 'Acil primer PKG'] },
      keyMedications: { az: ['Aspirin + P2Y12 inhibitoru', 'Heparin', 'Statin', 'Hipotenziya və bradikardiyada Atropin 0.5–1 mq IV'], tr: ['Aspirin + P2Y12 inhibitörü', 'Heparin', 'Statin', 'Semptomatik bradikardide Atropin 0.5–1 mg IV'] },
      contraindications: { az: ['NİTROQLİSERİN (nitratlar) — sağ mədəcik Mİ-də qəti əks-göstərişdir!', 'Diuretiklər və erkən beta-blokatorlar'], tr: ['NİTROGLİSERİN (nitratlar) — sağ ventrikül Mİ’de kesin kontrendike!', 'Diüretikler ve erken beta blokerler'] },
      monitoring: { az: 'Davamlı ritm və AV blok nəzarəti, TA monitorinqi.', tr: 'Sürekli ritim ve AV blok takibi, TA monitörizasyonu.' },
      disposition: { az: 'Təcili kateterizasiya laboratoriyası və CCU.', tr: 'Acil anjiyo laboratuvarı ve KYBÜ.' },
      followUp: { az: 'İkili antiplatelet, statin, risk faktoru korreksiyası.', tr: 'İkili antiplatelet, statin, risk faktörü kontrolü.' },
    },
  },
  {
    id: 'pulm-pe-01',
    patientId: 'MED-2026-2015',
    specialtyId: 'pulmonology',
    difficulty: 'intermediate',
    source: 'verified_sample',
    isEmergency: true,
    title: {
      az: 'Kəskin ağciyər arteriyasının tromboemboliyası (PE)',
      tr: 'Akut pulmoner tromboemboli (PE)',
    },
    presentationType: {
      az: 'Klassik kəskin dispne',
      tr: 'Klasik akut dispne',
    },
    patientName: 'Aysel Məmmədli',
    age: 39,
    sex: 'female',
    chiefComplaint: {
      az: 'Qəfil başlanan təngnəfəslik və nəfəs aldıqda artan sağ yan döş ağrısı.',
      tr: 'Ani başlayan nefes darlığı ve nefes alırken artan sağ yan göğüs ağrısı.',
    },
    initialSummary: {
      az: '39 yaşlı qadın pasiyent 10 saatlıq uçuşdan 3 gün sonra qəfil başlanan təngnəfəslik və ürəkdöyünmə ilə təcili yardıma gəlib.',
      tr: '39 yaşında kadın hasta 10 saatlık uçuş sonrası 3. günde ani başlayan nefes darlığı ve çarpıntı ile acile başvurdu.',
    },
    vitalSigns: {
      bpSys: 108,
      bpDia: 70,
      hr: 118,
      rr: 28,
      spo2: 89,
      temp: 37.1,
    },
    patientFacts: {
      hpi: { az: 'Səhər pilləkən qalxarkən qəfil nəfəsim kəsildi və sağ döşümdə bıçaq kimi kəskin ağrı yarandı.', tr: 'Sabah merdiven çıkarken aniden nefesim kesildi ve sağ göğsümde bıçak saplanır gibi ağrı oldu.' },
      pain: { az: 'Plevritik ağrıdır — dərindən nəfəs alanda və öskürəndə güclənir.', tr: 'Plöritik tarzda — derin nefes alınca ve öksürünce artıyor.' },
      pmh: { az: 'Əvvəllər ciddi xəstəliyim olmayıb.', tr: 'Önceden ciddi hastalığım yok.' },
      surgical: { az: 'Əməliyyat olmayıb.', tr: 'Ameliyat öyküm yok.' },
      medications: { az: 'Oral kontraseptiv dərmanlar (3 ildir).', tr: 'Oral kontraseptif (3 yıldır).' },
      allergies: { az: 'Yoxdur.', tr: 'Yok.' },
      family: { az: 'Xalamda ayaqda damar trombozu olmuşdu.', tr: 'Teyzemde bacak damar pıhtısı olmuştu.' },
      social: { az: '3 gün əvvəl uzaq məsafəli uçuşum (10 saat) olub. Siqaret çəkmirəm.', tr: '3 gün önce uzun uçuş (10 saat) yaptım. Sigara kullanmıyorum.' },
      risk_factors: { az: 'İmmobilizasiya (uzun uçuş), oral kontraseptiv, ailəvi VTE tarixçəsi.', tr: 'İmmobilizasyon (uzun uçuş), oral kontraseptif, ailevi VTE öyküsü.' },
      ros: { az: 'Az miqdarda qanlı bəlğəm çıxardım, sol baldırımda 2 gündür şişlik və ağrı var.', tr: 'Az miktarda kanlı balgamım oldu, sol baldırımda 2 gündür şişlik ve ağrı var.' },
    },
    essentialAnamnesis: ['hpi', 'pain', 'medications', 'family', 'social', 'ros'],
    physicalExam: {
      general: { az: 'Taxipnoik, narahat, oksigen dəstəyinə ehtiyacı var.', tr: 'Takipneik, huzursuz, oksijen ihtiyacı var.' },
      cardiovascular: { az: 'Sinus taxikardiyası (118/dəq), S2-nin pulmoner komponenti güclənib.', tr: 'Sinüs taşikardisi (118/dk), P2 sertleşmiş.' },
      respiratory: { az: 'Sağ altda zəif plevral sürtünmə küyü, parenximdə konsolidasiya yoxdur.', tr: 'Sağ alt alanda hafif plevral frotman, belirgin konsolidasyon yok.' },
      abdominal: { az: 'Normaldır.', tr: 'Normal.' },
      neurological: { az: 'Normaldır.', tr: 'Normal.' },
      skin: { az: 'Yüngül perioral sianoz.', tr: 'Hafif perioral siyanoz.' },
      musculoskeletal: { az: 'Sol baldır sağdan 3.5 sm daha qalındır, palpasiyada ağrılıdır və istidir (DVT əlaməti).', tr: 'Sol baldır sağa göre 3.5 cm daha geniş, palpasyonla hassas ve sıcak (DVT bulgusu).' },
    },
    essentialExams: ['general', 'cardiovascular', 'respiratory', 'musculoskeletal'],
    labOverrides: {
      d_dimer: { value: '4.85', status: 'critical', interpretation: { az: 'Kəskin yüksək D-dimer — yüksək tromboemboliya ehtimalı.', tr: 'Belirgin yüksek D-dimer — güçlü tromboemboli göstergesi.' } },
      troponin_i: { value: '28', status: 'high', interpretation: { az: 'Yüngül yüksəlmə — sağ mədəcik gərginliyinə işarə edir.', tr: 'Hafif artış — sağ ventrikül zorlanmasını gösterir.' } },
      abg: { value: 'pH 7.47 / Lac 2.1', status: 'high', interpretation: { az: 'Respirator alkaloz və hipoksemiya.', tr: 'Respiratuvar alkaloz ve hipoksemi.' } },
    },
    essentialLabs: ['d_dimer', 'abg', 'troponin_i', 'coag', 'creatinine'],
    instrumentalResults: {
      ecg: {
        status: 'abnormal',
        ecgPattern: 'pe_s1q3t3',
        summary: { az: 'Sinus taxikardiyası (118/dəq) və klassik S1Q3T3 nümunəsi (sağ mədəcik yüklənməsi).', tr: 'Sinüs taşikardisi (118/dk) ve klasik S1Q3T3 paterni (sağ ventrikül yüklenmesi).' },
      },
      ct: {
        status: 'critical',
        imagingKey: 'ct_chest_pe',
        summary: { az: 'KT pulmoner angioqrafiyada sağ əsas pulmoner arteriyada aydın dolma defekti (tromb) aşkarlanır.', tr: 'BT pulmoner anjiyografide sağ ana pulmoner arterde belirgin dolum defekti (trombüs) izlenmektedir.' },
      },
      doppler: {
        status: 'abnormal',
        summary: { az: 'Sol popliteal venada kompressiya olunmayan tromb (DVT).', tr: 'Sol popliteal vende komprese olmayan trombüs (DVT).' },
      },
      cxr: {
        status: 'normal',
        imagingKey: 'xray_normal',
        summary: { az: 'Demək olar ki, normal döş rentgeni (hipoksemiya ilə disproporsional).', tr: 'Büyük ölçüde normal akciğer grafisi (hipoksemi ile uyumsuz).' },
      },
    },
    essentialInstrumental: ['ct', 'ecg', 'doppler'],
    answerKey: {
      primaryDiagnosis: { az: 'Kəskin ağciyər emboliyası (DVT fonunda)', tr: 'Akut pulmoner emboli (DVT zemininde)' },
      icd10: 'I26.9',
      severity: { az: 'Orta-yüksək risk (submassiv PE)', tr: 'Orta-yüksek risk (submasif PE)' },
      differentials: { az: ['Kəskin plevrit / pnevmoniya', 'Kəskin koronar sindrom', 'Pnevmotoraks'], tr: ['Akut plörit / pnömoni', 'Akut koroner sendrom', 'Pnömotoraks'] },
      diagnosticCriteria: { az: ['Yüksək Wells balı', 'D-dimer 4.85 mg/L', 'KTPA-da pulmoner arteriya dolma defekti'], tr: ['Yüksek Wells skoru', 'D-dimer 4.85 mg/L', 'BTPA’da pulmoner arter dolum defekti'] },
      keyFindings: { az: ['Uzun uçuş + oral kontraseptiv', 'Asimmetrik baldır şişliyi', 'SpO2 89%', 'S1Q3T3', 'KTPA dolma defekti'], tr: ['Uzun uçuş + oral kontraseptif', 'Asimetrik baldır şişliği', 'SpO2 %89', 'S1Q3T3', 'BTPA dolum defekti'] },
      explanation: { az: 'Uzun uçuş, oral kontraseptiv və asimmetrik baldır şişliyi olan gənc qadında qəfil dispne və hipoksemiya ilk növbədə PE düşündürür. Antikoaqulyasiya gecikdirilməməlidir.', tr: 'Uzun uçuş, OKS kullanımı ve asimetrik baldır şişliği olan genç kadında ani dispne ve hipoksemi öncelikle PE’yi akla getirmelidir. Antikoagülasyon geciktirilmemelidir.' },
      complications: { az: ['Obstruktiv şok', 'Xroniki tromboembolik pulmoner hipertenziya', 'Ölüm'], tr: ['Obstrüktif şok', 'Kronik tromboembolik pulmoner hipertansiyon', 'Ölüm'] },
    },
    referencePlan: {
      initialStabilization: { az: ['Oksigen dəstəyi (hədəf SpO2 ≥ 94%)', 'IV giriş və monitorinq', 'Ehtimal yüksəkdirsə KTPA gözləmədən antikoaqulyasiya'], tr: ['Oksijen desteği (hedef SpO2 ≥ %94)', 'IV yol ve monitörizasyon', 'Yüksek klinik olasılıkta BTPA beklemeden antikoagülasyon'] },
      keyMedications: { az: ['Enoksaparin (1 mq/kq SC) və ya UFH', 'Uzunmüddətli müalicə: DOAK (Apiksaban / Rivaroksaban)', 'Oral kontraseptivin dərhal dayandırılması'], tr: ['Enoksaparin (1 mg/kg SC) veya UFH', 'Uzun dönem: DOAK (Apiksaban / Rivaroksaban)', 'Oral kontraseptifin hemen kesilmesi'] },
      contraindications: { az: ['Oral kontraseptivə davam etmək', 'Aktiv qanaxma varsa antikoaqulyasiya'], tr: ['Oral kontraseptife devam etmek', 'Aktif kanamada antikoagülasyon'] },
      monitoring: { az: 'SpO2, TA, sağ mədəcik funksiyası (ExoKQ) və qanaxma nəzarəti.', tr: 'SpO2, TA, sağ ventrikül fonksiyonu (EKO) ve kanama takibi.' },
      disposition: { az: 'Daxili xəstəliklər / pulmonologiya stasionarı (risk yüksələrsə reanimasiya).', tr: 'Göğüs hastalıkları servisi / yakın izlem (yüksek riskte YBÜ).' },
      followUp: { az: 'Ən azı 3 ay antikoaqulyasiya, trombofiliya qiymətləndirməsi.', tr: 'En az 3 ay antikoagülasyon, trombofili değerlendirmesi.' },
    },
  },
  {
    id: 'neuro-stroke-01',
    patientId: 'MED-2026-3009',
    specialtyId: 'neurology',
    difficulty: 'intermediate',
    source: 'verified_sample',
    isEmergency: true,
    title: {
      az: 'Kəskin sol orta beyin arteriyası (MCA) işemik insultu',
      tr: 'Akut sol orta serebral arter (MCA) iskemik inmesi',
    },
    presentationType: {
      az: 'Kəskin nevroloji defisit',
      tr: 'Akut nörolojik defisit',
    },
    patientName: 'Fərid Nəzərov',
    age: 67,
    sex: 'male',
    chiefComplaint: {
      az: 'Sağ qol və ayaqda qəfil zəiflik və nitqin pozulması (75 dəqiqə əvvəl).',
      tr: 'Sağ kol ve bacakta ani güçsüzlük ve konuşma bozukluğu (75 dk önce).',
    },
    initialSummary: {
      az: '67 yaşlı kişi pasiyent təcili yardıma həyat yoldaşı tərəfindən 75 dəqiqə əvvəl qəfil başlanan sağ tərəfli iflic və afaziya ilə gətirilib.',
      tr: '67 yaşında erkek hasta eşi tarafından 75 dk önce aniden başlayan sağ taraf felci ve konuşma güçlüğü ile acile getirildi.',
    },
    vitalSigns: {
      bpSys: 176,
      bpDia: 98,
      hr: 88,
      rr: 16,
      spo2: 97,
      temp: 36.8,
    },
    patientFacts: {
      hpi: { az: '(Həyat yoldaşı deyir) 75 dəqiqə əvvəl çay içərkən fincanı əlindən saldı, üzünün sağ tərəfi əyildi və sözləri deyə bilmədi.', tr: '(Eşi anlatıyor) 75 dakika önce çay içerken bardağı düşürdü, yüzünün sağ tarafı kaydı ve kelimeleri söyleyemedi.' },
      pain: { az: 'Baş ağrısı və ya boyun ağrısı bildirmir.', tr: 'Baş ağrısı veya boyun ağrısı tarif etmiyor.' },
      pmh: { az: 'Qulaqcıq fibrilyasiyası və hipertenziya (3 il əvvəl diaqnoz qoyulub).', tr: 'Atriyal fibrilasyon ve hipertansiyon (3 yıl önce tanı konmuş).' },
      surgical: { az: 'Yoxdur.', tr: 'Yok.' },
      medications: { az: 'Qan durulaşdırıcı (Apiksaban) təyin edilmişdi, lakin son 1 aydır qəbul etmir.', tr: 'Kan sulandırıcı (Apiksaban) önerilmişti ama son 1 aydır kullanmıyor.' },
      allergies: { az: 'Yoxdur.', tr: 'Yok.' },
      family: { az: 'Atasında insult olub.', tr: 'Babasında inme öyküsü var.' },
      social: { az: 'Təqaüdçüdür, keçmişdə siqaret çəkib.', tr: 'Emekli, eski sigara içicisi.' },
      risk_factors: { az: 'Müalicəsiz qulaqcıq fibrilyasiyası, hipertenziya, yaş.', tr: 'Tedavisiz atriyal fibrilasyon, hipertansiyon, ileri yaş.' },
      ros: { az: 'Qıcolma, baş travması və ya qanaxma yoxdur.', tr: 'Nöbet, kafa travması veya kanama öyküsü yok.' },
    },
    essentialAnamnesis: ['hpi', 'pmh', 'medications', 'allergies'],
    physicalExam: {
      general: { az: 'Oyaqdır, lakin motor afaziya səbəbindən sözləri çətinliklə tələffüz edir.', tr: 'Uyanık ancak motor afazi nedeniyle kelimeleri güçlükle ifade ediyor.' },
      cardiovascular: { az: 'Qeyri-müntəzəm ritm (qulaqcıq fibrilyasiyası).', tr: 'Düzensiz ritim (atriyal fibrilasyon).' },
      respiratory: { az: 'Təmizdir.', tr: 'Temiz.' },
      abdominal: { az: 'Normaldır.', tr: 'Normal.' },
      neurological: { az: 'Sağ mərkəzi üz siniri iflici, sağ qolda 1/5, sağ ayaqda 3/5 güc (hemiparez), ekspressiv afaziya. NIHSS təxminən 13.', tr: 'Sağ santral fasiyal paralizi, sağ kolda 1/5, sağ bacakta 3/5 güç (hemiparezi), ekspresif afazi. NIHSS yaklaşık 13.' },
      skin: { az: 'Normaldır.', tr: 'Normal.' },
      musculoskeletal: { az: 'Normaldır.', tr: 'Normal.' },
    },
    essentialExams: ['general', 'cardiovascular', 'neurological'],
    labOverrides: {
      glucose: { value: '5.8', status: 'normal', interpretation: { az: 'Hipoqlikemiya istisna edildi — tromboliz üçün əlverişli.', tr: 'Hipoglisemi dışlandı — tromboliz açısından uygun.' } },
      coag: { value: 'INR 1.0 / aPTT 28', status: 'normal', interpretation: { az: 'Normal laxtalanma — antikoaqulyasiya təsiri yoxdur.', tr: 'Normal pıhtılaşma — aktif antikoagülasyon etkisi yok.' } },
    },
    essentialLabs: ['glucose', 'coag', 'cbc', 'creatinine', 'electrolytes'],
    instrumentalResults: {
      ct: {
        status: 'critical',
        imagingKey: 'ct_head_stroke',
        summary: { az: 'Qanaxma yoxdur! Sol orta beyin arteriyası (MCA) sahəsində incə erkən hipodens əlamət — kəskin işemik insult.', tr: 'Kanama yok! Sol orta serebral arter (MCA) alanında hafif erken hipodens görünüm — akut iskemik inme.' },
      },
      ecg: {
        status: 'abnormal',
        ecgPattern: 'afib',
        summary: { az: 'Qulaqcıqların fibrilyasiyası (P dişləri yoxdur, RR məsafələri qeyri-müntəzəmdir).', tr: 'Atriyal fibrilasyon (P dalgası yok, RR aralıkları düzensiz).' },
      },
    },
    essentialInstrumental: ['ct', 'ecg'],
    answerKey: {
      primaryDiagnosis: { az: 'Kəskin işemik insult (sol MCA, kardioembolik)', tr: 'Akut iskemik inme (sol MCA, kardiyoembolik)' },
      icd10: 'I63.4',
      severity: { az: 'Orta-ağır (NIHSS ~13)', tr: 'Orta-ağır (NIHSS ~13)' },
      differentials: { az: ['Hemorragik insult', 'Hipoqlikemiya', 'Todd parezi'], tr: ['Hemorajik inme', 'Hipoglisemi', 'Todd paralizisi'] },
      diagnosticCriteria: { az: ['75 dəqiqəlik kəskin ocaqlı defisit', 'Kontrastsız KT-də qanaxmanın olmaması', 'Hipoqlikemiyanın istisnası'], tr: ['75 dakikalık akut fokal defisit', 'Kontrastsız BT’de kanama olmaması', 'Hipogliseminin dışlanması'] },
      keyFindings: { az: ['Son normal vaxt 75 dəq (< 4.5 saat)', 'Sağ hemiparez + afaziya', 'KT-də qanaxma yoxdur', 'Müalicəsiz AF'], tr: ['Son normal zaman 75 dk (< 4.5 saat)', 'Sağ hemiparezi + afazi', 'BT’de kanama yok', 'Tedavisiz AF'] },
      explanation: { az: 'Trombolitik pəncərədə (4.5 saat) kontrastsız beyin KT qanaxmanı istisna edir və qlükoza normaldırsa IV tromboliz (Alteplaza / Tenekteplaza) dərhal başlanmalıdır. TA < 185/110 olmalıdır.', tr: 'Trombolitik pencerede (4.5 saat) kontrastsız beyin BT kanamayı dışladığında ve glukoz normalse IV tromboliz (Alteplaz / Tenekteplaz) derhal başlanmalıdır. TA < 185/110 olmalıdır.' },
      complications: { az: ['Hemorragik transformasiya', 'Beyin ödemi', 'Aspirasiya pnevmoniyası'], tr: ['Hemorajik transformasyon', 'Beyin ödemi', 'Aspirasyon pnömonisi'] },
    },
    referencePlan: {
      initialStabilization: { az: ['KT qapıdan-müayinəyə < 25 dəq', 'Təzyiqi kəskin salmamaq (hazırda 176/98 — tromboliz həddi < 185/110-dadır)', 'Udqunma skrininqinə qədər NPO'], tr: ['BT kapıdan-çekime < 25 dk', 'Tansiyonu agresif düşürmemek (176/98 — tromboliz eşiği < 185/110 altında)', 'Yutma değerlendirmesine kadar NPO'] },
      keyMedications: { az: ['IV tromboliz (Alteplaza 0.9 mq/kq və ya Tenekteplaza)', 'Trombolizdən sonra 24 saat antiplatelet / antikoaqulyant gözləmək'], tr: ['IV tromboliz (Alteplaz 0.9 mg/kg veya Tenekteplaz)', 'Tromboliz sonrası 24 saat antiplatelet / antikoagülan vermemek'] },
      contraindications: { az: ['Trombolizlə eyni vaxtda Aspirin və ya Heparin vermək', 'Qan təzyiqini sürətlə < 140-a endirmək'], tr: ['Trombolizle eş zamanlı Aspirin veya Heparin vermek', 'Kan basıncını hızla < 140’a düşürmek'] },
      monitoring: { az: 'İlk 24 saat tez-tez nevroloji yoxlama və TA nəzarəti.', tr: 'İlk 24 saat sık nörolojik kontrol ve TA izlemi.' },
      disposition: { az: 'İnsult bölməsi / Nevroloji reanimasiya (böyük damar okklüziyası varsa mexaniki trombektomiya).', tr: 'İnme ünitesi / Nörolojik YBÜ (büyük damar oklüzyonu varsa mekanik trombektomi).' },
      followUp: { az: '24 saatlıq nəzarət KT-dən sonra ikincili profilaktika üçün antikoaqulyasiya.', tr: '24. saat kontrol BT sonrası sekonder profilaksi için antikoagülasyon.' },
    },
  },
];
