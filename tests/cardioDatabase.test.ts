import assert from 'node:assert/strict';
import { CARDIOLOGY_CASES } from '../src/data/cardiologyCases';
import {
  PHASE4_BUCKETS,
  validateCardiologyCase,
  findDuplicateCases,
  getCaseDatabaseStats,
  selectCasesByRange,
  selectRandomSubset,
  pickRandomCaseBlind,
  getBlindCaseTitle,
  getBlindAdmissionSummary,
  exportCardioDbJson,
  importCardioDbJson,
  recordCardioCompletion,
  type CardioProgressState,
} from '../src/utils/cardioCaseDb';
import { evaluateCardioSimulation, type CardioEvalInput } from '../src/utils/scoringEngine';

let passed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

test('Database contains at least 100 distinct cardiology cases (exact 100)', () => {
  assert.equal(CARDIOLOGY_CASES.length, 100, `Expected 100 cases, got ${CARDIOLOGY_CASES.length}`);
});

test('All 10 Phase 4 category quotas are strictly met', () => {
  const stats = getCaseDatabaseStats(CARDIOLOGY_CASES);
  const sumTargets = PHASE4_BUCKETS.reduce((s, b) => s + b.target, 0);
  assert.equal(sumTargets, 100);
  for (const b of stats.byBucket) {
    assert.ok(b.count >= b.target, `Bucket ${b.id} has ${b.count} < target ${b.target}`);
    assert.equal(b.count, b.target, `Bucket ${b.id} expected ${b.target}, got ${b.count}`);
  }
});

test('Zero duplicate IDs, patientIds, or clinical signatures', () => {
  const dups = findDuplicateCases(CARDIOLOGY_CASES);
  assert.equal(dups.length, 0, `Duplicates found: ${JSON.stringify(dups)}`);
});

test('All 100 cases pass validateCardiologyCase with zero errors', () => {
  const failures: string[] = [];
  for (const c of CARDIOLOGY_CASES) {
    const res = validateCardiologyCase(c);
    if (!res.valid) {
      const errs = res.issues.filter((i) => i.severity === 'error').map((i) => `${i.code}: ${i.message.az}`);
      failures.push(`${c.id} -> ${errs.join('; ')}`);
    }
  }
  assert.equal(failures.length, 0, `Validation errors:\n${failures.join('\n')}`);
});

test('All 100 cases have AZ and TR content and medical references', () => {
  for (const c of CARDIOLOGY_CASES) {
    assert.ok(c.diseaseName.az.length > 0 && c.diseaseName.tr.length > 0, `${c.id} missing diseaseName`);
    assert.ok(c.chiefComplaint.az.length > 0 && c.chiefComplaint.tr.length > 0, `${c.id} missing chiefComplaint`);
    assert.ok(c.medicalReferences.length > 0, `${c.id} missing medicalReferences`);
    assert.ok(c.age >= 1 && c.age <= 110, `${c.id} invalid age`);
  }
});

test('Range selectors and random subset selection work accurately', () => {
  assert.equal(selectCasesByRange(CARDIOLOGY_CASES, 1, 20).length, 20);
  assert.equal(selectCasesByRange(CARDIOLOGY_CASES, 21, 40).length, 20);
  assert.equal(selectCasesByRange(CARDIOLOGY_CASES, 81, 100).length, 20);
  assert.equal(selectCasesByRange(CARDIOLOGY_CASES, 15, 32).length, 18);
  assert.equal(selectRandomSubset(CARDIOLOGY_CASES, 10).length, 10);
  assert.equal(selectRandomSubset(CARDIOLOGY_CASES, 20).length, 20);
  assert.equal(selectRandomSubset(CARDIOLOGY_CASES, 30).length, 30);
});

test('Blind random selector respects filters and anti-repetition', () => {
  const expertPool = CARDIOLOGY_CASES.filter((c) => c.difficulty === 'expert');
  assert.ok(expertPool.length >= 10);
  const completed = new Set(expertPool.slice(0, expertPool.length - 1).map((c) => c.id));
  const lastUncompleted = expertPool[expertPool.length - 1];

  const pick1 = pickRandomCaseBlind(CARDIOLOGY_CASES, { difficulty: 'expert' }, completed, []);
  assert.equal(pick1.reusedCompleted, false);
  assert.equal(pick1.selected?.id, lastUncompleted.id);

  // Mark last one done -> triggers fallback preferring non-recent
  completed.add(lastUncompleted.id);
  const pick2 = pickRandomCaseBlind(CARDIOLOGY_CASES, { difficulty: 'expert' }, completed, [lastUncompleted.id]);
  assert.equal(pick2.reusedCompleted, true);
  assert.ok(pick2.selected && pick2.selected.id !== lastUncompleted.id);

  // Emergency filter works
  const emg = pickRandomCaseBlind(CARDIOLOGY_CASES, { emergencyOnly: true }, new Set(), []);
  assert.ok(emg.selected?.isEmergency);
});

test('Hidden diagnosis is never exposed by blind title or admission summary', () => {
  for (const c of CARDIOLOGY_CASES) {
    for (const lang of ['az', 'tr'] as const) {
      const title = getBlindCaseTitle(c, lang).toLowerCase();
      const summary = getBlindAdmissionSummary(c, lang).toLowerCase();
      const dx = c.diseaseName[lang].toLowerCase();
      assert.ok(!title.includes(dx), `${c.id} (${lang}) blind title leaked diagnosis: ${title}`);
      assert.ok(!summary.includes(dx), `${c.id} (${lang}) blind summary leaked diagnosis: ${summary}`);
    }
  }
});

test('Full simulation evaluation works on 6 diverse cases with exact-sum formula and AZ/TR parity', () => {
  const sampleIds = [
    'cc-34-ihd-ccs1',
    'cc-50-ami-posterior',
    'cc-68-hf-htn-edema',
    'cc-76-arr-torsades',
    'cc-83-htn-pheo',
    'cc-87-valv-ms',
  ];
  for (const id of sampleIds) {
    const c = CARDIOLOGY_CASES.find((x) => x.id === id);
    assert.ok(c, `Missing sample case ${id}`);
    const input: CardioEvalInput = {
      chatMessages: [
        { id: '1', role: 'doctor', text: 'Ağrı nə vaxt başladı, haradadır, hara yayılır, nə qədər çəkir, diabet, təzyiq, siqaret, dərman, ailə?', timestamp: '10:00' },
      ],
      askedDomains: [...c.essentialAnamnesis],
      structuredNotes: {
        hpi: c.patientFacts.hpi.az,
        pain: c.patientFacts.pain.az,
        pmh: c.patientFacts.pmh.az,
        medications: c.patientFacts.medications.az,
        allergies: c.patientFacts.allergies.az,
        family: c.patientFacts.family.az,
        social: c.patientFacts.social.az,
        risk_factors: c.patientFacts.risk_factors.az,
      },
      performedExams: [...c.essentialExams],
      orderedLabs: [...c.essentialLabs],
      orderedInstrumental: [...c.essentialInstrumental],
      ecgQuizAnswers: { ...c.ecgAnswerKey },
      ecgQuizSubmitted: true,
      differentials: c.answerKey.differentials.az.map((name, i) => ({
        id: `d-${i}`,
        diagnosis: name,
        probability: 'medium',
        reasoning: c.answerKey.differentialExplanations.az,
      })),
      primaryDiagnosis: c.answerKey.primaryDiagnosis.az,
      severity: c.answerKey.severity.az,
      supportingFindings: c.answerKey.keyFindings.az.join(', '),
      diagnosticCriteriaInput: c.answerKey.diagnosticCriteria.az.join(', '),
      treatment: {
        immediateActions: c.referencePlan.immediateActions.az.join(', '),
        medications: c.referencePlan.medications.az.join(', '),
        interventions: c.referencePlan.interventions.az.join(', '),
        monitoring: c.referencePlan.monitoring.az,
        furtherTests: c.referencePlan.furtherTests.az.join(', '),
        disposition: c.referencePlan.disposition.az,
        consultation: c.referencePlan.consultation.az,
        contraindications: c.referencePlan.contraindications.az.join(', '),
      },
    };
    const azRes = evaluateCardioSimulation(c, input, 'az').breakdown;
    const trRes = evaluateCardioSimulation(c, input, 'tr').breakdown;
    const azSum = azRes.anamnesis + azRes.physicalExam + azRes.diagnostics + azRes.differential + azRes.finalDiagnosis + azRes.treatment;
    const trSum = trRes.anamnesis + trRes.physicalExam + trRes.diagnostics + trRes.differential + trRes.finalDiagnosis + trRes.treatment;
    assert.equal(azRes.total, azSum, `${id} AZ exact-sum mismatch`);
    assert.equal(trRes.total, trSum, `${id} TR exact-sum mismatch`);
    assert.equal(azRes.total, trRes.total, `${id} AZ/TR score mismatch (${azRes.total} vs ${trRes.total})`);
  }
});

test('JSON export/import validates schema and rejects duplicates safely', () => {
  const exported = exportCardioDbJson(CARDIOLOGY_CASES.slice(0, 3));
  const resDup = importCardioDbJson(exported, new Set(CARDIOLOGY_CASES.map((c) => c.id)));
  assert.equal(resDup.imported.length, 0);
  assert.equal(resDup.rejected.length, 3);

  const resFresh = importCardioDbJson(exported, new Set());
  assert.equal(resFresh.imported.length, 3);
  assert.equal(resFresh.rejected.length, 0);

  const resBad = importCardioDbJson('{"cases":[{"id":"bad"}]}', new Set());
  assert.equal(resBad.imported.length, 0);
  assert.equal(resBad.rejected.length, 1);

  const prog0: CardioProgressState = { completed: {}, recentIds: [] };
  const prog1 = recordCardioCompletion(prog0, 'cc-01-stemi-anterior', 82);
  assert.equal(prog1.completed['cc-01-stemi-anterior'].bestScore, 82);
});

console.log(`\n${passed} database tests completed.`);
