import assert from 'node:assert/strict';
import {
  buildNormalizedBreakdown,
  CATEGORY_LIMITS,
  computeTotalScore,
  evaluateCardioSimulation,
  matchesMedicalDiagnosis,
  type CardioEvalInput,
} from '../src/utils/scoringEngine';
import { CARDIOLOGY_CASES } from '../src/data/cardiologyCases';

function run(name: string, fn: () => void) {
  fn();
  console.log(`PASS: ${name}`);
}

// 1. Exact user example: 13 + 5 + 8 + 4 + 4 + 0 = 34 (NOT 14)
run('User reported inconsistency example sums to 34/100', () => {
  const b = buildNormalizedBreakdown(
    {
      anamnesis: 13,
      physicalExam: 5,
      diagnostics: 8,
      differential: 4,
      finalDiagnosis: 4,
      treatment: 0,
    },
    {
      criticalSafetyPenalty: 0,
      missedOpportunities: [],
      unnecessaryTests: [],
      diagnosticErrors: [],
      treatmentErrors: [],
      criticalSafetyErrors: ['Sample critical warning'],
      improvementAreas: [],
      strengths: [],
      isCorrect: false,
    }
  );
  assert.equal(b.total, 34);
  assert.equal(
    b.total,
    b.anamnesis + b.physicalExam + b.diagnostics + b.differential + b.finalDiagnosis + b.treatment
  );
});

// 2. Maximum scores
run('Maximum category scores sum exactly to 100', () => {
  const total = computeTotalScore({
    anamnesis: CATEGORY_LIMITS.anamnesis,
    physicalExam: CATEGORY_LIMITS.physicalExam,
    diagnostics: CATEGORY_LIMITS.diagnostics,
    differential: CATEGORY_LIMITS.differential,
    finalDiagnosis: CATEGORY_LIMITS.finalDiagnosis,
    treatment: CATEGORY_LIMITS.treatment,
  });
  assert.equal(total, 100);
});

// 3. Zero scores
run('Zero category scores sum exactly to 0', () => {
  const total = computeTotalScore({
    anamnesis: 0,
    physicalExam: 0,
    diagnostics: 0,
    differential: 0,
    finalDiagnosis: 0,
    treatment: 0,
  });
  assert.equal(total, 0);
});

// 4. Clamping out-of-range category scores
run('Out-of-range category scores are strictly clamped to limits', () => {
  const b = buildNormalizedBreakdown(
    {
      anamnesis: 99,
      physicalExam: -5,
      diagnostics: 22,
      differential: 15,
      finalDiagnosis: 100,
      treatment: -1,
    },
    {
      criticalSafetyPenalty: 0,
      missedOpportunities: [],
      unnecessaryTests: [],
      diagnosticErrors: [],
      treatmentErrors: [],
      criticalSafetyErrors: [],
      improvementAreas: [],
      strengths: [],
      isCorrect: true,
    }
  );
  assert.equal(b.anamnesis, 20);
  assert.equal(b.physicalExam, 0);
  assert.equal(b.diagnostics, 15);
  assert.equal(b.differential, 15);
  assert.equal(b.finalDiagnosis, 20);
  assert.equal(b.treatment, 0);
  assert.equal(b.total, 70);
});

// 5. Partial realistic run + zero run + perfect run on cc-01-stemi-anterior
const stemi = CARDIOLOGY_CASES.find((c) => c.id === 'cc-01-stemi-anterior')!;

const emptyInput: CardioEvalInput = {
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
  ecgQuizAnswers: {},
  ecgQuizSubmitted: false,
  differentials: [],
  primaryDiagnosis: '',
  severity: '',
  supportingFindings: '',
  diagnosticCriteriaInput: '',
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

run('Empty STEMI submission yields 0/100 and actionable bilingual feedback', () => {
  const az = evaluateCardioSimulation(stemi, emptyInput, 'az');
  const tr = evaluateCardioSimulation(stemi, emptyInput, 'tr');
  assert.equal(az.breakdown.total, 0);
  assert.equal(tr.breakdown.total, 0);
  assert.equal(az.details.categories.length, 6);
  assert.equal(tr.details.categories.length, 6);
  assert.ok(az.details.anamnesisChecklist.length === 15);
  assert.ok(tr.details.treatmentDecisions.some((d) => d.status === 'missing'));
});

run('Strong STEMI submission scores high and preserves exact sum across AZ/TR switch', () => {
  const strong: CardioEvalInput = {
    chatMessages: [
      { id: '1', role: 'doctor', text: 'Ağrı nə vaxt başladı, haradadır, hara yayılır, xarakteri və şiddəti 9/10 necədir? Nə qədər davam edir? Artıran və azaldan amillər varmı?', timestamp: '08:15' },
      { id: '2', role: 'doctor', text: 'Əvvəlki ürək xəstəliyi, diabet, təzyiq, siqaret, ailədə infarkt və dərmanlarınız? Yanaşı təngnəfəslik və tər varmı?', timestamp: '08:16' },
    ],
    askedDomains: ['hpi', 'pain', 'pmh', 'medications', 'allergies', 'family', 'social', 'risk_factors', 'ros'],
    structuredNotes: {
      hpi: '2 saat əvvəl başladı',
      pain: 'retrosternal sıxıcı 9/10, sol qola yayılır',
      pmh: 'HTN, dislipidemiya',
      medications: 'lisinopril, atorvastatin',
      allergies: 'penisilin',
      family: 'atası 55 yaşında Mİ',
      social: '30 paket-il siqaret',
      risk_factors: 'HTN, diabet yoxdur, siqaret',
    },
    performedExams: stemi.essentialExams,
    orderedLabs: stemi.essentialLabs,
    orderedInstrumental: stemi.essentialInstrumental,
    ecgQuizAnswers: stemi.ecgAnswerKey,
    ecgQuizSubmitted: true,
    differentials: [
      { id: 'd1', diagnosis: 'NSTEMI', probability: 'medium', reasoning: '' },
      { id: 'd2', diagnosis: 'Aorta disseksiyası', probability: 'low', reasoning: '' },
      { id: 'd3', diagnosis: 'Ağciyər emboliyası', probability: 'low', reasoning: '' },
      { id: 'd4', diagnosis: 'Kəskin perikardit', probability: 'low', reasoning: '' },
    ],
    primaryDiagnosis: 'Anterior STEMI (LAD)',
    severity: 'Yüksək / Həyati təhlükəli',
    supportingFindings: 'V1-V4 ST elevasiyası, Troponin I 512',
    diagnosticCriteriaInput: 'Tipik ağrı >20 dəq, EKQ ST↑, hs-TnI↑',
    treatment: {
      immediateActions: '10 dəq ərzində EKQ, telemetriya, defibrilyator, PKİ komandası aktivasiyası',
      medications: 'Aspirin 300 mq çeynəmə, Tikagrelor 180 mq, enoksaparin antikoaqulyasiya, Atorvastatin 80 mq',
      interventions: 'Təcili birincili PKİ (<90 dəq)',
      monitoring: 'Davamlı EKQ, TA, SpO2',
      furtherTests: 'Koronar angioqrafiya, ExoKQ',
      disposition: 'CCU',
      consultation: 'İnvaziv kardioloq',
      contraindications: 'NSAİİ qəti əks-göstərişdir',
    },
  };

  const az = evaluateCardioSimulation(stemi, strong, 'az');
  const tr = evaluateCardioSimulation(stemi, strong, 'tr');

  assert.equal(
    az.breakdown.total,
    az.breakdown.anamnesis +
      az.breakdown.physicalExam +
      az.breakdown.diagnostics +
      az.breakdown.differential +
      az.breakdown.finalDiagnosis +
      az.breakdown.treatment
  );
  assert.equal(az.breakdown.total, tr.breakdown.total);
  assert.ok(az.breakdown.total >= 90, `Expected >=90, got ${az.breakdown.total}`);
  assert.equal(az.breakdown.isCorrect, true);
  assert.equal(tr.breakdown.isCorrect, true);
});

// 6. Dangerous treatment flags critical error separately while keeping total === sum(categories)
run('Aortic dissection with heparin/aspirin flags critical safety error and preserves exact sum', () => {
  const dissection = CARDIOLOGY_CASES.find((c) => c.id === 'cc-30-aortic-dissection')!;
  const res = evaluateCardioSimulation(
    dissection,
    {
      ...emptyInput,
      primaryDiagnosis: 'Tip A aorta disseksiyası',
      treatment: {
        ...emptyInput.treatment,
        medications: 'Heparin və aspirin verdim',
      },
    },
    'az'
  );
  assert.ok(res.breakdown.criticalSafetyErrors.length >= 2);
  assert.ok(res.details.treatmentDecisions.some((d) => d.status === 'dangerous'));
  assert.equal(
    res.breakdown.total,
    res.breakdown.anamnesis +
      res.breakdown.physicalExam +
      res.breakdown.diagnostics +
      res.breakdown.differential +
      res.breakdown.finalDiagnosis +
      res.breakdown.treatment
  );
});

// 7. Medical synonym acceptance
run('Equivalent AZ/TR diagnostic terms match cleanly', () => {
  assert.equal(matchesMedicalDiagnosis('STEMI', 'Kəskin ön divar STEMI (LAD)').exactDisease, true);
  assert.equal(matchesMedicalDiagnosis('Akut ön duvar MI', 'Akut anterior STEMI (LAD)').exactDisease, true);
  assert.equal(matchesMedicalDiagnosis('Atriyal fibrilasyon', 'Tez cavablı qulaqcıq fibrilyasiyası').exactDisease, true);
  assert.equal(matchesMedicalDiagnosis('Qastrit', 'Kəskin ön divar STEMI (LAD)').exactDisease, false);
});

// 8. Serialization / localStorage round-trip check
run('ScoreBreakdown survives JSON serialization cleanly', () => {
  const res = evaluateCardioSimulation(stemi, emptyInput, 'az');
  const saved = JSON.parse(JSON.stringify(res.breakdown));
  assert.equal(saved.total, res.breakdown.total);
  assert.equal(saved.anamnesis, res.breakdown.anamnesis);
});

// 9. Audit all 33 cardiology cases for internal consistency
run('All 33 cardiology cases pass internal consistency audit', () => {
  assert.ok(CARDIOLOGY_CASES.length >= 30);
  for (const c of CARDIOLOGY_CASES) {
    const hr = c.vitals.hr;
    const expectedHr = hr === 0 ? 'very_tachy' : hr < 60 ? 'brady' : hr <= 100 ? 'normal' : hr <= 150 ? 'tachy' : 'very_tachy';
    assert.equal(
      c.ecgAnswerKey.hrRange,
      expectedHr,
      `${c.id}: hrRange ${c.ecgAnswerKey.hrRange} !== ${expectedHr} (hr=${hr})`
    );
    if (c.essentialInstrumental.includes('ecg')) {
      assert.ok(c.instrumentalResults.ecg, `${c.id}: missing instrumentalResults.ecg`);
    }
    assert.ok(c.answerKey.primaryDiagnosis.az && c.answerKey.primaryDiagnosis.tr, `${c.id}: missing bilingual primaryDiagnosis`);
    assert.ok(c.answerKey.differentialExplanations.az && c.answerKey.differentialExplanations.tr, `${c.id}: missing differentialExplanations`);
    assert.ok(c.referencePlan.immediateActions.az.length > 0, `${c.id}: missing immediateActions`);
    assert.ok(c.referencePlan.medications.az.length > 0, `${c.id}: missing medications`);
  }
});

console.log('\nAll MEDSIM scoring & consistency tests passed!');
