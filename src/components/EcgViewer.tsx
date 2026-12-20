import { useState } from 'react';
import type { EcgPattern, Language } from '../types/medsim';
import type { EcgAnswerKey, EcgMeasurements } from '../data/cardiologyCategories';
import { getT } from '../i18n/translations';

export const LEAD_NAMES = ['I', 'II', 'III', 'aVR', 'aVL', 'aVF', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6'] as const;

interface EcgViewerProps {
  pattern: EcgPattern;
  interpretation?: string;
  language: Language;
  darkMode: boolean;
  hr?: number;
  caseId?: string;
  axis?: EcgAnswerKey['axis'];
  qWaves?: EcgAnswerKey['qWaves'];
  measurements?: EcgMeasurements;
  showMeasurements?: boolean;
}

const LABELS = {
  az: {
    metricsTitle: 'EKQ parametrləri və ölçülər',
    rhythm: 'Ritm',
    hr: 'Ürək tezliyi',
    axis: 'Elektrik oxu',
    pr: 'PR intervalı',
    qrs: 'QRS müddəti',
    qt: 'QT / QTc (Bazett)',
    st: 'ST seqmenti',
    tWave: 'T dalğası',
    qWaves: 'Patoloji Q dalğaları',
    notMeasurable: 'Ölçülmür',
    calibration: '1 mV = 10 mm',
    arrestNote: 'Nəbzsiz',
  },
  tr: {
    metricsTitle: 'EKG parametreleri ve ölçümler',
    rhythm: 'Ritim',
    hr: 'Kalp hızı',
    axis: 'Elektriksel aks',
    pr: 'PR aralığı',
    qrs: 'QRS süresi',
    qt: 'QT / QTc (Bazett)',
    st: 'ST segmenti',
    tWave: 'T dalgası',
    qWaves: 'Patolojik Q dalgaları',
    notMeasurable: 'Ölçülemiyor',
    calibration: '1 mV = 10 mm',
    arrestNote: 'Nabızsız',
  },
};

function seededNoise(seedStr: string, index: number): number {
  let h = 2166136261 ^ index;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return ((h % 1000) / 1000) - 0.5; // [-0.5, 0.5]
}

interface LeadProfile {
  pH: number;
  qD: number;
  rH: number;
  sD: number;
  tH: number;
}

function getBaseLeadProfile(lead: string, axis: EcgAnswerKey['axis'] = 'normal'): LeadProfile {
  // Normal precordial R-wave progression V1 -> V6
  if (lead === 'V1') return { pH: 1.8, qD: 0, rH: 3.5, sD: -13.5, tH: -1.8 };
  if (lead === 'V2') return { pH: 2.6, qD: 0, rH: 6.5, sD: -12.0, tH: 4.5 };
  if (lead === 'V3') return { pH: 3.2, qD: -0.5, rH: 11.5, sD: -7.5, tH: 6.5 };
  if (lead === 'V4') return { pH: 3.5, qD: -1.2, rH: 16.5, sD: -4.0, tH: 7.2 };
  if (lead === 'V5') return { pH: 3.6, qD: -1.8, rH: 19.5, sD: -2.0, tH: 6.4 };
  if (lead === 'V6') return { pH: 3.3, qD: -1.5, rH: 16.5, sD: -1.2, tH: 5.2 };

  // aVR is normally predominantly negative
  if (lead === 'aVR') return { pH: -3.2, qD: -12.5, rH: 2.5, sD: -2.0, tH: -4.5 };

  // Limb leads adjusted by electrical axis
  if (axis === 'left') {
    if (lead === 'I') return { pH: 3.2, qD: -1.5, rH: 17.0, sD: -2.0, tH: 5.2 };
    if (lead === 'aVL') return { pH: 2.4, qD: -1.2, rH: 13.5, sD: -1.5, tH: 4.0 };
    if (lead === 'II') return { pH: 3.4, qD: -0.8, rH: 6.5, sD: -11.5, tH: 2.5 };
    if (lead === 'III') return { pH: 1.5, qD: -0.5, rH: 3.0, sD: -14.5, tH: -2.0 };
    if (lead === 'aVF') return { pH: 2.6, qD: -0.5, rH: 4.0, sD: -12.5, tH: -1.2 };
  }
  if (axis === 'right') {
    if (lead === 'I') return { pH: 2.6, qD: -1.0, rH: 4.0, sD: -12.0, tH: 2.0 };
    if (lead === 'aVL') return { pH: 1.4, qD: -2.0, rH: 3.0, sD: -10.5, tH: -1.5 };
    if (lead === 'II') return { pH: 3.5, qD: -1.5, rH: 15.0, sD: -3.0, tH: 5.0 };
    if (lead === 'III') return { pH: 2.8, qD: -1.8, rH: 18.0, sD: -2.0, tH: 5.2 };
    if (lead === 'aVF') return { pH: 3.1, qD: -1.5, rH: 16.5, sD: -2.2, tH: 4.8 };
  }
  if (axis === 'extreme') {
    if (lead === 'I') return { pH: 2.0, qD: -3.0, rH: 3.0, sD: -13.0, tH: -2.0 };
    if (lead === 'aVF') return { pH: 2.0, qD: -3.0, rH: 3.0, sD: -12.0, tH: -2.0 };
    if (lead === 'II') return { pH: 2.5, qD: -2.0, rH: 4.0, sD: -11.0, tH: -1.5 };
    if (lead === 'III') return { pH: 2.0, qD: -2.0, rH: 4.5, sD: -9.5, tH: -1.0 };
    if (lead === 'aVL') return { pH: 1.8, qD: -1.0, rH: 7.0, sD: -5.0, tH: 1.5 };
  }

  // Normal axis limb leads
  if (lead === 'I') return { pH: 3.0, qD: -1.2, rH: 12.5, sD: -2.5, tH: 4.5 };
  if (lead === 'II') return { pH: 3.8, qD: -1.5, rH: 17.5, sD: -3.2, tH: 5.8 };
  if (lead === 'III') return { pH: 2.0, qD: -1.2, rH: 8.5, sD: -3.5, tH: 2.8 };
  if (lead === 'aVL') return { pH: 1.8, qD: -1.0, rH: 7.2, sD: -2.5, tH: 2.6 };
  return { pH: 2.8, qD: -1.2, rH: 13.0, sD: -2.8, tH: 4.2 }; // aVF
}

function buildBeatPath(
  lead: string,
  pattern: EcgPattern,
  xOffset: number,
  width: number,
  baseline: number,
  ampScale: number,
  beatIdx: number,
  axis: EcgAnswerKey['axis'],
  qWaves: EcgAnswerKey['qWaves'] | undefined,
  seedStr: string,
  dropQrs = false
): string {
  const wander = seededNoise(`${seedStr}-${lead}`, beatIdx * 7 + 1) * 1.4;
  const ampJitter = 1 + seededNoise(`${seedStr}-${lead}`, beatIdx * 7 + 3) * 0.08;
  const base = baseline + wander;
  const s = (v: number) => base - v * ampScale * ampJitter;
  const p = (frac: number) => xOffset + frac * width;

  const prof = getBaseLeadProfile(lead, axis);
  let pHeight = prof.pH;
  let qDepth = prof.qD;
  let rHeight = prof.rH;
  let sDepth = prof.sD;
  let tHeight = prof.tH;
  let stLevel = 0;
  let prLevel = 0;
  let pStart = 0.08;
  let pPeak = 0.13;
  let pEnd = 0.18;
  let qrsStart = 0.27;
  let qrsWide = 1.0;
  let notchedR = false;
  let rsrPrime = false;
  let wideSlurredS = false;
  let biphasicT = false;
  let upslopingDeWinter = false;
  let absentP = pattern === 'afib' || pattern === 'svt';
  let wideQ = false;

  // Apply electrical alternans / low voltage in cardiac tamponade
  const beatScale =
    pattern === 'tamponade_alternans'
      ? (beatIdx % 2 === 0 ? 0.56 : 0.36)
      : 1.0;
  if (pattern === 'tamponade_alternans') {
    rHeight *= beatScale;
    sDepth *= beatScale;
    qDepth *= beatScale;
    tHeight *= 0.62;
  }

  // Pattern-specific 12-lead electrophysiology
  if (pattern === 'stemi_anterior') {
    if (['V1', 'V2', 'V3', 'V4'].includes(lead)) {
      stLevel = lead === 'V2' || lead === 'V3' ? 11.5 : 8.0;
      tHeight = 13.5;
      qDepth = lead === 'V1' || lead === 'V2' ? -7.0 : -3.5;
    } else if (['II', 'III', 'aVF'].includes(lead)) {
      stLevel = -4.5;
      tHeight = -3.2;
    }
  } else if (pattern === 'stemi_inferior' || pattern === 'stemi_inferior_rv') {
    if (['II', 'III', 'aVF'].includes(lead)) {
      stLevel = lead === 'III' ? 12.0 : lead === 'aVF' ? 9.0 : 6.8;
      tHeight = 10.5;
    } else if (['I', 'aVL'].includes(lead)) {
      stLevel = -5.2;
      tHeight = -3.8;
    }
    if (pattern === 'stemi_inferior_rv' && lead === 'V1') {
      stLevel = 5.8;
      tHeight = 6.5;
    }
  } else if (pattern === 'stemi_lateral') {
    if (['I', 'aVL', 'V5', 'V6'].includes(lead)) {
      stLevel = lead === 'aVL' || lead === 'I' ? 9.5 : 7.8;
      tHeight = 10.5;
    } else if (['III', 'aVF'].includes(lead)) {
      stLevel = -5.0;
      tHeight = -3.8;
    }
  } else if (pattern === 'stemi_posterior') {
    if (['V1', 'V2', 'V3'].includes(lead)) {
      rHeight = lead === 'V2' ? 18.0 : 14.5;
      sDepth = -1.8;
      stLevel = -6.2;
      tHeight = 6.8;
    } else if (['V5', 'V6'].includes(lead)) {
      stLevel = 1.8;
    }
  } else if (pattern === 'wellens') {
    if (['V2', 'V3', 'V4'].includes(lead)) {
      stLevel = lead === 'V2' ? 0.8 : 0.4;
      biphasicT = true;
      tHeight = lead === 'V2' || lead === 'V3' ? 7.5 : 5.0;
    }
  } else if (pattern === 'dewinter') {
    if (['V1', 'V2', 'V3', 'V4', 'V5', 'V6'].includes(lead)) {
      upslopingDeWinter = true;
      stLevel = lead === 'V2' || lead === 'V3' ? -5.0 : -3.2;
      tHeight = lead === 'V2' || lead === 'V3' ? 18.5 : 13.5;
    } else if (lead === 'aVR') {
      stLevel = 2.8;
    }
  } else if (pattern === 'old_mi_q') {
    if (['V1', 'V2', 'V3', 'V4', 'II', 'III', 'aVF'].includes(lead)) {
      wideQ = true;
      qDepth = -10.5;
      rHeight = Math.max(4, rHeight * 0.48);
      tHeight = -5.5;
    }
  } else if (pattern === 'nstemi') {
    if (['V3', 'V4', 'V5', 'V6', 'I', 'aVL'].includes(lead)) {
      stLevel = -5.2;
      tHeight = -6.0;
    }
  } else if (pattern === 'pe_s1q3t3') {
    if (lead === 'I') sDepth = -12.5;
    if (lead === 'III') {
      qDepth = -9.0;
      wideQ = true;
      tHeight = -6.8;
    }
    if (lead === 'V1' || lead === 'V2') tHeight = -5.5;
  } else if (pattern === 'av_block_1') {
    pStart = 0.03;
    pPeak = 0.08;
    pEnd = 0.13;
    qrsStart = 0.37;
  } else if (pattern === 'mobitz_1') {
    // Wenckebach: progressively prolonging PR across a 4-beat group, dropping 4th QRS
    const phase = beatIdx % 4;
    pStart = 0.04;
    pPeak = 0.09;
    pEnd = 0.14;
    qrsStart = phase === 0 ? 0.25 : phase === 1 ? 0.32 : 0.40;
  } else if (pattern === 'av_block_2') {
    pStart = 0.08;
    pPeak = 0.13;
    pEnd = 0.18;
    qrsStart = 0.28;
  } else if (pattern === 'bbb_lbbb') {
    qrsWide = 1.65;
    if (['I', 'aVL', 'V5', 'V6'].includes(lead)) {
      qDepth = 0;
      rHeight = 19.5;
      sDepth = -1.2;
      notchedR = true;
      stLevel = -3.4;
      tHeight = -6.8;
    } else if (['V1', 'V2', 'V3'].includes(lead)) {
      rHeight = 2.6;
      qDepth = -1.5;
      sDepth = -19.5;
      stLevel = 3.2;
      tHeight = 7.4;
    }
  } else if (pattern === 'bbb_rbbb') {
    qrsWide = 1.55;
    if (['V1', 'V2'].includes(lead)) {
      rsrPrime = true;
      rHeight = 8.5;
      sDepth = -7.0;
      stLevel = -2.2;
      tHeight = -5.5;
    } else if (['I', 'aVL', 'V5', 'V6'].includes(lead)) {
      wideSlurredS = true;
      sDepth = -9.5;
    }
  } else if (pattern === 'pericarditis') {
    if (lead === 'aVR') {
      stLevel = -5.0;
      prLevel = 2.8;
    } else {
      stLevel = 6.2;
      prLevel = -2.6;
      tHeight = 8.8;
    }
  } else if (pattern === 'hyperkalemia') {
    pHeight = lead === 'aVR' ? -0.9 : 0.9;
    qrsWide = 1.48;
    tHeight = lead === 'aVR' ? -13.5 : ['V2', 'V3', 'V4'].includes(lead) ? 21.0 : 15.5;
  } else if (pattern === 'svt') {
    qrsStart = 0.22;
    tHeight = prof.tH * 0.8;
  }

  // Ensure pathological Q waves are visibly rendered whenever flagged in answerKey
  if (qWaves === 'pathological' && !wideQ && ['V1', 'V2', 'V3', 'II', 'III', 'aVF'].includes(lead) && pattern !== 'bbb_lbbb') {
    wideQ = true;
    qDepth = Math.min(qDepth, -8.5);
  }

  // P wave or fibrillatory baseline
  let pWave: string;
  if (pattern === 'afib') {
    const f1 = seededNoise(`${seedStr}-${lead}-f1`, beatIdx) * 3.8;
    const f2 = seededNoise(`${seedStr}-${lead}-f2`, beatIdx + 3) * 3.4;
    const f3 = seededNoise(`${seedStr}-${lead}-f3`, beatIdx + 5) * 3.6;
    pWave =
      `L ${p(0.06).toFixed(1)} ${s(f1).toFixed(1)} ` +
      `L ${p(0.12).toFixed(1)} ${s(f2).toFixed(1)} ` +
      `L ${p(0.19).toFixed(1)} ${s(f3).toFixed(1)}`;
  } else if (absentP) {
    pWave = `L ${p(0.18).toFixed(1)} ${base.toFixed(1)}`;
  } else {
    pWave = `L ${p(pStart).toFixed(1)} ${base.toFixed(1)} Q ${p(pPeak).toFixed(1)} ${s(pHeight).toFixed(1)} ${p(pEnd).toFixed(1)} ${s(prLevel).toFixed(1)}`;
  }

  if (dropQrs) {
    return `${pWave} L ${p(1.0).toFixed(1)} ${base.toFixed(1)}`;
  }

  const qShift = wideQ ? 0.055 : 0.03 * qrsWide;
  const qEnd = qrsStart + qShift;
  const r1 = qEnd + 0.035 * qrsWide;
  const rDip = r1 + 0.03 * qrsWide;
  const r2 = rDip + 0.03 * qrsWide;
  const sPos = rsrPrime
    ? r2 + 0.035 * qrsWide
    : notchedR
    ? r2 + 0.03 * qrsWide
    : r1 + (wideSlurredS ? 0.075 : 0.04) * qrsWide;
  const jPos = sPos + 0.03 * qrsWide;
  const stEnd = Math.min(jPos + 0.11, 0.63);
  const tPeak = Math.min(stEnd + 0.085, 0.74);
  const tEnd = Math.min(tPeak + (pattern === 'hyperkalemia' ? 0.07 : 0.12), 0.91);

  let qrsCore: string;
  if (notchedR) {
    qrsCore =
      `L ${p(r1).toFixed(1)} ${s(rHeight).toFixed(1)} ` +
      `L ${p(rDip).toFixed(1)} ${s(rHeight * 0.70).toFixed(1)} ` +
      `L ${p(r2).toFixed(1)} ${s(rHeight * 0.95).toFixed(1)} ` +
      `L ${p(sPos).toFixed(1)} ${s(sDepth).toFixed(1)}`;
  } else if (rsrPrime) {
    qrsCore =
      `L ${p(r1).toFixed(1)} ${s(rHeight * 0.72).toFixed(1)} ` +
      `L ${p(rDip).toFixed(1)} ${s(sDepth).toFixed(1)} ` +
      `L ${p(r2).toFixed(1)} ${s(rHeight * 1.35).toFixed(1)} ` +
      `L ${p(sPos).toFixed(1)} ${s(-2.0).toFixed(1)}`;
  } else if (wideSlurredS) {
    qrsCore =
      `L ${p(r1).toFixed(1)} ${s(rHeight).toFixed(1)} ` +
      `L ${p(r1 + 0.035).toFixed(1)} ${s(sDepth).toFixed(1)} ` +
      `L ${p(sPos).toFixed(1)} ${s(sDepth * 0.45).toFixed(1)}`;
  } else {
    qrsCore =
      `L ${p(r1).toFixed(1)} ${s(rHeight).toFixed(1)} ` +
      `L ${p(sPos).toFixed(1)} ${s(sDepth).toFixed(1)}`;
  }

  let stAndT: string;
  if (biphasicT) {
    const mid = (stEnd + tEnd) / 2;
    stAndT =
      `L ${p(stEnd).toFixed(1)} ${s(stLevel).toFixed(1)} ` +
      `Q ${p((stEnd + mid) / 2).toFixed(1)} ${s(tHeight * 0.65).toFixed(1)} ${p(mid).toFixed(1)} ${base.toFixed(1)} ` +
      `Q ${p((mid + tEnd) / 2).toFixed(1)} ${s(-tHeight * 1.15).toFixed(1)} ${p(tEnd).toFixed(1)} ${base.toFixed(1)}`;
  } else if (upslopingDeWinter) {
    stAndT =
      `L ${p(jPos + 0.04).toFixed(1)} ${s(stLevel).toFixed(1)} ` +
      `L ${p(tPeak).toFixed(1)} ${s(tHeight).toFixed(1)} ` +
      `L ${p(tEnd).toFixed(1)} ${base.toFixed(1)}`;
  } else if (pattern === 'hyperkalemia') {
    stAndT =
      `L ${p(stEnd).toFixed(1)} ${s(stLevel).toFixed(1)} ` +
      `L ${p(tPeak - 0.02).toFixed(1)} ${s(tHeight * 0.48).toFixed(1)} ` +
      `L ${p(tPeak).toFixed(1)} ${s(tHeight).toFixed(1)} ` +
      `L ${p(tPeak + 0.02).toFixed(1)} ${s(tHeight * 0.48).toFixed(1)} ` +
      `L ${p(tEnd).toFixed(1)} ${base.toFixed(1)}`;
  } else if (pattern === 'pericarditis' && lead !== 'aVR') {
    stAndT =
      `Q ${p((jPos + stEnd) / 2).toFixed(1)} ${s(stLevel * 0.66).toFixed(1)} ${p(stEnd).toFixed(1)} ${s(stLevel).toFixed(1)} ` +
      `Q ${p(tPeak).toFixed(1)} ${s(stLevel + tHeight).toFixed(1)} ${p(tEnd).toFixed(1)} ${base.toFixed(1)}`;
  } else {
    stAndT =
      `L ${p(stEnd).toFixed(1)} ${s(stLevel).toFixed(1)} ` +
      `Q ${p(tPeak).toFixed(1)} ${s(stLevel + tHeight).toFixed(1)} ${p(tEnd).toFixed(1)} ${base.toFixed(1)}`;
  }

  return (
    `${pWave} ` +
    `L ${p(qrsStart).toFixed(1)} ${s(prLevel).toFixed(1)} ` +
    `L ${p(qEnd).toFixed(1)} ${s(qDepth).toFixed(1)} ` +
    `${qrsCore} ` +
    `L ${p(jPos).toFixed(1)} ${s(stLevel).toFixed(1)} ` +
    `${stAndT} ` +
    `L ${p(1.0).toFixed(1)} ${base.toFixed(1)}`
  );
}

function generateSpecialTrace(
  lead: string,
  pattern: EcgPattern,
  startX: number,
  traceWidth: number,
  baseline: number,
  ampScale: number,
  seedStr: string
): string | null {
  const leadIdx = Math.max(0, LEAD_NAMES.indexOf(lead as (typeof LEAD_NAMES)[number]));
  const leadProf = getBaseLeadProfile(lead, 'normal');
  const leadGain = 0.72 + Math.min(0.55, Math.abs(leadProf.rH) / 36) + leadIdx * 0.018;
  const s = (v: number) => baseline - v * ampScale;
  const polarity = lead === 'aVR' ? -1 : 1;

  if (pattern === 'atrial_flutter') {
    const cycles = Math.max(6, Math.round((traceWidth / 260) * 10));
    const cw = traceWidth / cycles;
    let d = '';
    for (let i = 0; i < cycles; i++) {
      const x = startX + i * cw;
      const fAmp = ['II', 'III', 'aVF'].includes(lead)
        ? -7.5 * (0.9 + leadIdx * 0.06)
        : 4.4 * polarity * leadGain;
      d += ` L ${(x + cw * 0.35).toFixed(1)} ${s(fAmp * -0.45).toFixed(1)}`;
      d += ` L ${(x + cw * 0.65).toFixed(1)} ${s(fAmp).toFixed(1)}`;
      if (i % 2 === 1) {
        d += ` L ${(x + cw * 0.72).toFixed(1)} ${s(-2.0 * polarity * leadGain).toFixed(1)}`;
        d += ` L ${(x + cw * 0.80).toFixed(1)} ${s(18.5 * polarity * leadGain).toFixed(1)}`;
        d += ` L ${(x + cw * 0.89).toFixed(1)} ${s(-5.2 * polarity * leadGain).toFixed(1)}`;
      }
      d += ` L ${(x + cw).toFixed(1)} ${baseline.toFixed(1)}`;
    }
    return d;
  }

  if (pattern === 'vtach') {
    const cycles = Math.max(5, Math.round((traceWidth / 260) * 7.5));
    const cw = traceWidth / cycles;
    const dir = ['V1', 'V2', 'aVR'].includes(lead) ? -1 : 1;
    let d = '';
    for (let i = 0; i < cycles; i++) {
      const x = startX + i * cw;
      const jitter = (1 + seededNoise(`${seedStr}-${lead}`, i) * 0.1) * leadGain;
      d += ` C ${(x + cw * 0.14).toFixed(1)} ${s(21 * dir * jitter).toFixed(1)}, ${(x + cw * 0.34).toFixed(1)} ${s(21 * dir * jitter).toFixed(1)}, ${(x + cw * 0.48).toFixed(1)} ${baseline.toFixed(1)}`;
      d += ` C ${(x + cw * 0.62).toFixed(1)} ${s(-17 * dir * jitter).toFixed(1)}, ${(x + cw * 0.84).toFixed(1)} ${s(-13 * dir * jitter).toFixed(1)}, ${(x + cw).toFixed(1)} ${baseline.toFixed(1)}`;
    }
    return d;
  }

  if (pattern === 'torsades') {
    // Twisting sinusoidal amplitude envelope around the isoelectric line
    const samples = Math.round((traceWidth / 260) * 160);
    const dx = traceWidth / samples;
    const phase = leadIdx * 0.37;
    let d = '';
    for (let i = 1; i <= samples; i++) {
      const x = startX + i * dx;
      const t = i / samples;
      const envelope = 0.28 + 0.92 * Math.abs(Math.sin(t * Math.PI * 2.2 + phase));
      const carrier = Math.sin(t * Math.PI * 16 + Math.sin(t * Math.PI * 2 + leadIdx * 0.15) * 1.1);
      d += ` L ${x.toFixed(1)} ${s(carrier * envelope * 19 * leadGain * polarity).toFixed(1)}`;
    }
    return d;
  }

  if (pattern === 'vfib') {
    const pts = Math.round((traceWidth / 260) * 42);
    const step = traceWidth / pts;
    const seed = seededNoise(`${seedStr}-${lead}`, 11) * 10 + leadIdx * 1.7 + lead.charCodeAt(0);
    let d = '';
    for (let i = 1; i <= pts; i++) {
      const wave =
        Math.sin(i * 1.18 + seed * 0.4) * 10.5 +
        Math.sin(i * 2.4 + seed * 0.9) * 6.5 +
        Math.cos(i * 0.58 + seed) * 3.8;
      d += ` L ${(startX + i * step).toFixed(1)} ${s(wave).toFixed(1)}`;
    }
    return d;
  }

  if (pattern === 'av_block_3' || pattern === 'stemi_inferior_avb3') {
    const samples = Math.round((traceWidth / 260) * 150);
    const dx = traceWidth / samples;
    const pPeriod = traceWidth / ((traceWidth / 260) * 4.4);
    const qPeriod = traceWidth / ((traceWidth / 260) * 1.8);
    const infElev = pattern === 'stemi_inferior_avb3' && ['II', 'III', 'aVF'].includes(lead);
    const recDep = pattern === 'stemi_inferior_avb3' && ['I', 'aVL'].includes(lead);
    let d = '';
    for (let i = 1; i <= samples; i++) {
      const relX = i * dx;
      let y = 0;
      const pPhase = (relX % pPeriod) / pPeriod;
      if (pPhase > 0.14 && pPhase < 0.27) {
        y += Math.sin(((pPhase - 0.14) / 0.13) * Math.PI) * (3.2 + Math.abs(leadProf.pH) * 0.35) * polarity;
      }
      const qPhase = ((relX + qPeriod * 0.20) % qPeriod) / qPeriod;
      if (qPhase > 0.28 && qPhase < 0.37) {
        y += Math.sin(((qPhase - 0.28) / 0.09) * Math.PI) * 17.5 * leadGain * polarity;
      } else if (qPhase >= 0.37 && qPhase < 0.44) {
        y -= Math.sin(((qPhase - 0.37) / 0.07) * Math.PI) * (infElev ? 1.5 : 8.2 * leadGain) * polarity;
      } else if (qPhase >= 0.44 && qPhase < 0.56) {
        if (infElev) y += lead === 'III' ? 10.5 : lead === 'aVF' ? 8.8 : 7.0;
        else if (recDep) y -= lead === 'aVL' ? 5.0 : 3.8;
      } else if (qPhase >= 0.56 && qPhase < 0.72) {
        const tw = Math.sin(((qPhase - 0.56) / 0.16) * Math.PI);
        y += infElev ? (lead === 'III' ? 11.5 : 9.5) * tw : recDep ? -4.2 * tw : -6.2 * leadGain * tw * polarity;
      }
      d += ` L ${(startX + relX).toFixed(1)} ${s(y).toFixed(1)}`;
    }
    return d;
  }

  return null;
}

export function generateLeadTrace(
  lead: string,
  pattern: EcgPattern,
  beats: number,
  totalWidth: number,
  baseline: number,
  options?: {
    axis?: EcgAnswerKey['axis'];
    qWaves?: EcgAnswerKey['qWaves'];
    caseId?: string;
    includeCalibration?: boolean;
  }
): string {
  const ampScale = 0.88;
  const calWidth = options?.includeCalibration === false ? 0 : 16;
  const startX = calWidth;
  const traceWidth = totalWidth - calWidth;
  const seedStr = options?.caseId ?? pattern;
  const axis = options?.axis ?? 'normal';
  const qWaves = options?.qWaves;

  // Standard 1 mV calibration pulse (10 mm tall, 200 ms wide)
  const calPulse =
    calWidth > 0
      ? `M 0 ${baseline.toFixed(1)} L 3 ${baseline.toFixed(1)} L 3 ${(baseline - 18).toFixed(1)} L 11 ${(baseline - 18).toFixed(1)} L 11 ${baseline.toFixed(1)} L ${calWidth} ${baseline.toFixed(1)}`
      : `M 0 ${baseline.toFixed(1)}`;

  const special = generateSpecialTrace(lead, pattern, startX, traceWidth, baseline, ampScale, seedStr);
  if (special) return calPulse + special;

  // Per-case irregular RR jitter for AF, or subtle pause for sinus brady
  let d = calPulse;
  let cursor = startX;
  const baseW = traceWidth / Math.max(1, beats);

  for (let i = 0; i < beats; i++) {
    let w = baseW;
    if (pattern === 'afib') {
      const jit = 0.68 + Math.abs(seededNoise(`${seedStr}-rr`, i * 3 + 1) + 0.5) * 0.68;
      w = baseW * jit;
    } else if (pattern === 'sinus_brady' && i === beats - 1) {
      w = baseW * 1.25;
    } else {
      w = baseW * (0.97 + seededNoise(`${seedStr}-srr`, i) * 0.06);
    }

    if (cursor >= totalWidth - 2) break;
    const dropQrs =
      (pattern === 'av_block_2' && i % 3 === 2) ||
      (pattern === 'mobitz_1' && i % 4 === 3);

    d +=
      ' ' +
      buildBeatPath(
        lead,
        pattern,
        cursor,
        Math.min(w, totalWidth - cursor),
        baseline,
        ampScale,
        i,
        axis,
        qWaves,
        seedStr,
        dropQrs
      );
    cursor += w;
  }

  return d;
}

function computeBeatsForWindow(pattern: EcgPattern, hr: number | undefined, seconds: number): number {
  if (pattern === 'vfib') return 1;
  if (pattern === 'svt') return Math.max(4, Math.round((hr || 180) * seconds / 60));
  if (hr && hr > 0) {
    return Math.max(seconds > 3 ? 2 : 1, Math.min(seconds > 3 ? 16 : 9, Math.round((hr * seconds) / 60)));
  }
  return seconds > 3 ? 6 : 4;
}

export function EcgViewer({
  pattern,
  interpretation,
  language,
  darkMode,
  hr,
  caseId,
  axis,
  qWaves,
  measurements,
  showMeasurements = false,
}: EcgViewerProps) {
  const t = getT(language);
  const copy = LABELS[language];
  const [selectedLead, setSelectedLead] = useState<string>('ALL');

  const beatsSmall = computeBeatsForWindow(pattern, hr, 2.5);
  const beatsLarge = computeBeatsForWindow(pattern, hr, 5.0);

  const strokeColor = darkMode ? '#34D399' : '#111827';
  const labelColor = darkMode ? '#A7F3D0' : '#7F1D1D';

  return (
    <div className="rounded-lg border border-slate-200 bg-white overflow-hidden dark:border-slate-700 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{t.ecgViewerTitle}</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {t.ecgPaperLabel} · {copy.calibration}
            {typeof hr === 'number' ? (hr === 0 ? ` · 0 bpm (${copy.arrestNote})` : ` · ${hr} bpm`) : ''}
          </p>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setSelectedLead('ALL')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedLead === 'ALL'
                ? 'bg-[#0B2341] text-white dark:bg-[#1E72C6]'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {t.allLeads}
          </button>
          {LEAD_NAMES.map((lead) => (
            <button
              key={lead}
              type="button"
              onClick={() => setSelectedLead(lead)}
              className={`px-2 py-1 text-xs font-mono font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedLead === lead
                  ? 'bg-[#0B2341] text-white dark:bg-[#1E72C6]'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {lead}
            </button>
          ))}
        </div>
      </div>

      <div className={`p-3 ${darkMode ? 'ecg-paper-dark' : 'ecg-paper-light'}`}>
        {selectedLead === 'ALL' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {LEAD_NAMES.map((lead) => (
              <button
                key={lead}
                type="button"
                onClick={() => setSelectedLead(lead)}
                className="text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E72C6] rounded"
              >
                <div className="relative h-20 w-full">
                  <span
                    className="absolute top-1 left-4 text-[11px] font-mono font-semibold"
                    style={{ color: labelColor }}
                  >
                    {lead}
                  </span>
                  <svg viewBox="0 0 280 76" className="w-full h-full" preserveAspectRatio="none">
                    <path
                      d={generateLeadTrace(lead, pattern, beatsSmall, 280, 46, { axis, qWaves, caseId })}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={1.55}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="relative h-44 w-full">
            <span
              className="absolute top-2 left-6 text-sm font-mono font-semibold"
              style={{ color: labelColor }}
            >
              {t.leadLabel}: {selectedLead}
            </span>
            <svg viewBox="0 0 600 130" className="w-full h-full" preserveAspectRatio="none">
              <path
                d={generateLeadTrace(selectedLead, pattern, beatsLarge, 600, 82, { axis, qWaves, caseId })}
                fill="none"
                stroke={strokeColor}
                strokeWidth={2.05}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        )}
      </div>

      {showMeasurements && measurements && (
        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">{copy.metricsTitle}</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-4 gap-y-2 text-xs">
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">{copy.rhythm}</span>
              <span className="font-medium text-slate-900 dark:text-slate-100">{measurements.rhythm[language]}</span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">{copy.hr}</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                {measurements.hrBpm === 0 ? `0 bpm (${copy.arrestNote})` : `${measurements.hrBpm} bpm`}
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">{copy.axis}</span>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                {measurements.axisLabel[language]} ({measurements.axisDeg > 0 ? `+${measurements.axisDeg}°` : `${measurements.axisDeg}°`})
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">{copy.pr}</span>
              <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
                {measurements.prMs !== null ? `${measurements.prMs} ms` : copy.notMeasurable}
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">{copy.qrs}</span>
              <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
                {measurements.qrsMs > 0 ? `${measurements.qrsMs} ms` : copy.notMeasurable}
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">{copy.qt}</span>
              <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
                {measurements.qtMs > 0 ? `${measurements.qtMs} / ${measurements.qtcMs} ms` : copy.notMeasurable}
              </span>
            </div>
            <div className="sm:col-span-2">
              <span className="text-slate-500 dark:text-slate-400 block">{copy.st}</span>
              <span className="font-medium text-slate-900 dark:text-slate-100">{measurements.stSegment[language]}</span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">{copy.tWave}</span>
              <span className="font-medium text-slate-900 dark:text-slate-100">{measurements.tWave[language]}</span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">{copy.qWaves}</span>
              <span className="font-medium text-slate-900 dark:text-slate-100">{measurements.qWaves[language]}</span>
            </div>
          </div>
        </div>
      )}

      {interpretation && (
        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">{t.interpretation}</p>
          <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">{interpretation}</p>
        </div>
      )}
    </div>
  );
}
