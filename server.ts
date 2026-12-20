import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

type Lang = 'az' | 'tr';

function normalizeLang(input: unknown): Lang {
  return input === 'tr' ? 'tr' : 'az';
}

function langInstruction(lang: Lang): string {
  if (lang === 'tr') {
    return (
      'CRITICAL LANGUAGE RULE: Respond EXCLUSIVELY in natural, accurate Turkish (Türkçe) using proper Turkish medical terminology. ' +
      'NEVER use Azerbaijani words or letters such as "ə", "xəstə", "müayinə", "ürək", "yoxdur". ' +
      'Preserve standard international abbreviations (ECG/EKG, STEMI, PCI, CT, MRI, Troponin, CRP, SpO2, INR).'
    );
  }
  return (
    'CRITICAL LANGUAGE RULE: Respond EXCLUSIVELY in natural, accurate Azerbaijani (Azərbaycan dili) using proper Azerbaijani medical terminology. ' +
    'Use standard Azerbaijani letters (ə, ş, ç, ğ, ı, İ, ö, ü). NEVER switch into Turkish vocabulary or mix Turkish and Azerbaijani in the same response. ' +
    'Preserve standard international abbreviations (EKQ, STEMI, PKİ, KT, MRT, Troponin, CRP, SpO2, INR).'
  );
}

function localizedApiError(lang: Lang, code: 'missing_key' | 'rate_limit' | 'invalid_input' | 'upstream'): string {
  const messages = {
    az: {
      missing_key: 'Serverdə AI açarı konfiqurasiya edilməyib. Xahiş edirik Settings > Secrets bölməsini yoxlayın.',
      rate_limit: 'AI sorğu limiti müvəqqəti dolub. Zəhmət olmasa bir qədər sonra yenidən cəhd edin.',
      invalid_input: 'Daxil edilən məlumat natamam və ya düzgün deyil.',
      upstream: 'AI xidməti ilə əlaqə zamanı xəta baş verdi. Zəhmət olmasa yenidən cəhd edin.',
    },
    tr: {
      missing_key: 'Sunucuda AI anahtarı yapılandırılmamış. Lütfen Settings > Secrets bölümünü kontrol edin.',
      rate_limit: 'AI istek sınırı geçici olarak doldu. Lütfen biraz sonra tekrar deneyin.',
      invalid_input: 'Girilen bilgiler eksik veya geçersiz.',
      upstream: 'AI servisiyle iletişim kurulurken bir hata oluştu. Lütfen tekrar deneyin.',
    },
  };
  return messages[lang][code];
}

function handleAiError(res: Response, err: unknown, lang: Lang) {
  const message = err instanceof Error ? err.message : String(err);
  const statusMatch = message.includes('429') || message.includes('RESOURCE_EXHAUSTED');
  const keyMatch =
    message.includes('API_KEY_INVALID') ||
    message.includes('PERMISSION_DENIED') ||
    message.includes('401') ||
    message.includes('403');

  if (keyMatch || !process.env.GEMINI_API_KEY) {
    res.status(403).json({ error: localizedApiError(lang, 'missing_key') });
    return;
  }
  if (statusMatch) {
    res.status(429).json({ error: localizedApiError(lang, 'rate_limit') });
    return;
  }
  console.error('Gemini API route error:', message);
  res.status(502).json({ error: localizedApiError(lang, 'upstream') });
}

function safeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, aiConfigured: Boolean(process.env.GEMINI_API_KEY) });
});

// 1. Grounded AI Patient Conversation
app.post('/api/patient-chat', async (req: Request, res: Response) => {
  const lang = normalizeLang(req.body?.language);
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(403).json({ error: localizedApiError(lang, 'missing_key') });
      return;
    }

    const question = safeString(req.body?.question, 800);
    const caseContext = req.body?.caseContext;
    const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-24) : [];

    if (!question || !caseContext || typeof caseContext !== 'object') {
      res.status(400).json({ error: localizedApiError(lang, 'invalid_input') });
      return;
    }

    const historyText = rawHistory
      .map((m: unknown) => {
        if (!m || typeof m !== 'object') return '';
        const item = m as { role?: string; text?: string };
        const roleLabel = item.role === 'doctor' ? 'Doctor' : 'Patient';
        return `${roleLabel}: ${safeString(item.text, 600)}`;
      })
      .filter(Boolean)
      .join('\n');

    const systemInstruction = `
You are roleplaying as a real hospital patient inside the MEDSIM clinical simulator.
${langInstruction(lang)}

STRICT ROLE & GROUNDING RULES:
1. Stay strictly grounded in the provided PATIENT CASE DATA JSON below. NEVER invent new diseases, medications, labs, surgeries, or symptoms that contradict the case.
2. NEVER reveal the diagnosis, medical disease name, or lab results you would not realistically know as a layperson patient.
3. Answer ONLY what the doctor just asked. Do NOT dump your entire medical history unprompted.
4. Speak naturally as a patient experiencing the described distress (e.g., concise, realistic, first-person). Keep answers brief (1-3 sentences).
5. If the doctor asks about a symptom or history element NOT listed as positive in the case data, respond naturally that you do not have it or don't recall it.
6. Remain consistent with everything already said in the prior conversation.
7. Also classify which anamnesis domain(s) the doctor's question genuinely covered from this exact enum list:
   ["hpi", "pain", "pmh", "surgical", "medications", "allergies", "family", "social", "risk_factors", "ros"]

PATIENT CASE DATA:
${JSON.stringify(caseContext).slice(0, 6000)}
`.trim();

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: `${historyText ? `CONVERSATION SO FAR:\n${historyText}\n\n` : ''}DOCTOR NOW ASKS:\n${question}`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string', description: 'Natural first-person patient reply in the target language.' },
            coveredDomains: {
              type: 'array',
              items: {
                type: 'string',
                enum: ['hpi', 'pain', 'pmh', 'surgical', 'medications', 'allergies', 'family', 'social', 'risk_factors', 'ros'],
              },
            },
          },
          required: ['reply', 'coveredDomains'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json({
      reply: typeof parsed.reply === 'string' ? parsed.reply : '',
      coveredDomains: Array.isArray(parsed.coveredDomains) ? parsed.coveredDomains : [],
    });
  } catch (err) {
    handleAiError(res, err, lang);
  }
});

// 2. Differential & Final Diagnosis Evaluation
app.post('/api/evaluate-diagnosis', async (req: Request, res: Response) => {
  const lang = normalizeLang(req.body?.language);
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(403).json({ error: localizedApiError(lang, 'missing_key') });
      return;
    }

    const answerKey = req.body?.answerKey;
    const submission = req.body?.submission;
    if (!answerKey || !submission) {
      res.status(400).json({ error: localizedApiError(lang, 'invalid_input') });
      return;
    }

    const systemInstruction = `
You are a senior academic attending physician evaluating a medical learner's differential and final diagnosis in MEDSIM.
${langInstruction(lang)}

Evaluate strictly against the verified CASE ANSWER KEY below.
Return numeric scores strictly within bounds:
- differentialScore: integer 0..15
- finalDiagnosisScore: integer 0..20
Provide concise, rigorous, evidence-based teaching feedback citing which findings supported the diagnosis and what was missed or misranked. Never invent unverified reference ranges.

CASE ANSWER KEY:
${JSON.stringify(answerKey).slice(0, 6000)}
`.trim();

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: `LEARNER SUBMISSION:\n${JSON.stringify(submission).slice(0, 4000)}`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            differentialScore: { type: 'integer' },
            finalDiagnosisScore: { type: 'integer' },
            isPrimaryCorrect: { type: 'boolean' },
            summary: { type: 'string' },
            keyFindingsHighlight: { type: 'array', items: { type: 'string' } },
            missedPoints: { type: 'array', items: { type: 'string' } },
            diagnosticErrors: { type: 'array', items: { type: 'string' } },
          },
          required: [
            'differentialScore',
            'finalDiagnosisScore',
            'isPrimaryCorrect',
            'summary',
            'keyFindingsHighlight',
            'missedPoints',
            'diagnosticErrors',
          ],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json({
      differentialScore: Math.max(0, Math.min(15, Number(parsed.differentialScore) || 0)),
      finalDiagnosisScore: Math.max(0, Math.min(20, Number(parsed.finalDiagnosisScore) || 0)),
      isPrimaryCorrect: Boolean(parsed.isPrimaryCorrect),
      summary: typeof parsed.summary === 'string' ? parsed.summary : '',
      keyFindingsHighlight: Array.isArray(parsed.keyFindingsHighlight) ? parsed.keyFindingsHighlight : [],
      missedPoints: Array.isArray(parsed.missedPoints) ? parsed.missedPoints : [],
      diagnosticErrors: Array.isArray(parsed.diagnosticErrors) ? parsed.diagnosticErrors : [],
    });
  } catch (err) {
    handleAiError(res, err, lang);
  }
});

// 3. Treatment & Management Evaluation
app.post('/api/evaluate-treatment', async (req: Request, res: Response) => {
  const lang = normalizeLang(req.body?.language);
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(403).json({ error: localizedApiError(lang, 'missing_key') });
      return;
    }

    const referencePlan = req.body?.referencePlan;
    const submission = req.body?.submission;
    if (!referencePlan || !submission) {
      res.status(400).json({ error: localizedApiError(lang, 'invalid_input') });
      return;
    }

    const systemInstruction = `
You are a senior clinical pharmacologist and attending physician grading a learner's treatment and management plan in MEDSIM.
${langInstruction(lang)}

Grade strictly against the REFERENCE MANAGEMENT PROTOCOL below.
Identify critical safety errors (e.g., contraindicated drugs, allergy violations, missed reperfusion/epinephrine/anticoagulation).
Do NOT invent unverified medication doses — reference only the protocol provided and standard internationally established principles.
Return treatmentScore strictly as an integer 0..15.

REFERENCE MANAGEMENT PROTOCOL:
${JSON.stringify(referencePlan).slice(0, 6000)}
`.trim();

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: `LEARNER TREATMENT PLAN:\n${JSON.stringify(submission).slice(0, 4000)}`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            treatmentScore: { type: 'integer' },
            feedback: { type: 'string' },
            strengths: { type: 'array', items: { type: 'string' } },
            treatmentErrors: { type: 'array', items: { type: 'string' } },
            criticalSafetyErrors: { type: 'array', items: { type: 'string' } },
            improvementAreas: { type: 'array', items: { type: 'string' } },
          },
          required: [
            'treatmentScore',
            'feedback',
            'strengths',
            'treatmentErrors',
            'criticalSafetyErrors',
            'improvementAreas',
          ],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json({
      treatmentScore: Math.max(0, Math.min(15, Number(parsed.treatmentScore) || 0)),
      feedback: typeof parsed.feedback === 'string' ? parsed.feedback : '',
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
      treatmentErrors: Array.isArray(parsed.treatmentErrors) ? parsed.treatmentErrors : [],
      criticalSafetyErrors: Array.isArray(parsed.criticalSafetyErrors) ? parsed.criticalSafetyErrors : [],
      improvementAreas: Array.isArray(parsed.improvementAreas) ? parsed.improvementAreas : [],
    });
  } catch (err) {
    handleAiError(res, err, lang);
  }
});

// 4. AI Professor Oral Examination & Mentoring
app.post('/api/professor', async (req: Request, res: Response) => {
  const lang = normalizeLang(req.body?.language);
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(403).json({ error: localizedApiError(lang, 'missing_key') });
      return;
    }

    const level = safeString(req.body?.level, 40) || 'student';
    const specialty = safeString(req.body?.specialty, 80) || 'Cardiology';
    const mode = safeString(req.body?.mode, 40) || 'oral_exam';
    const message = safeString(req.body?.message, 1500);
    const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-16) : [];

    if (!message) {
      res.status(400).json({ error: localizedApiError(lang, 'invalid_input') });
      return;
    }

    const historyText = rawHistory
      .map((m: unknown) => {
        if (!m || typeof m !== 'object') return '';
        const item = m as { role?: string; text?: string };
        return `${item.role === 'user' ? 'Learner' : 'Professor'}: ${safeString(item.text, 900)}`;
      })
      .filter(Boolean)
      .join('\n');

    const systemInstruction = `
You are a respected university teaching-hospital Professor of Medicine on the MEDSIM platform.
${langInstruction(lang)}

Target learner level: ${level} (adapt question depth accordingly: student=foundations/pathophysiology, intern=bedside triage/orders, resident=guideline nuances/dosing/complications, physician=complex atypical/multimorbidity management).
Specialty focus: ${specialty}.
Session mode: ${mode}.

Teaching rules:
- Use structured Socratic medical reasoning.
- If the learner answered a question, evaluate clearly what is accurate, correct any mistakes gently with pathophysiological reasoning, then ask one focused follow-up clinical question.
- Keep responses well-structured, concise (4-8 sentences max), and grounded in recognized guidelines (ESC, AHA, GOLD, IDSA, KDIGO).
- Clearly label that this is educational simulation guidance, not patient-care advice.
- Never use raw markdown code fences or mechanical telemetry tags.
`.trim();

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: `${historyText ? `SESSION TRANSCRIPT:\n${historyText}\n\n` : ''}LEARNER:\n${message}`,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    res.json({ reply: interaction.output_text?.trim() || '' });
  } catch (err) {
    handleAiError(res, err, lang);
  }
});

// 5. AI Clinical Case Generator
app.post('/api/generate-case', async (req: Request, res: Response) => {
  const lang = normalizeLang(req.body?.language);
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(403).json({ error: localizedApiError(lang, 'missing_key') });
      return;
    }

    const specialtyId = safeString(req.body?.specialtyId, 60) || 'cardiology';
    const specialtyLabel = safeString(req.body?.specialtyLabel, 80) || specialtyId;
    const diseaseCategory = safeString(req.body?.diseaseCategory, 120);
    const difficulty = safeString(req.body?.difficulty, 30) || 'intermediate';
    const age = Number(req.body?.age) || 54;
    const sex = req.body?.sex === 'female' ? 'female' : 'male';
    const presentation = safeString(req.body?.presentation, 300) || 'classic';

    const systemInstruction = `
You are a medical curriculum designer creating a fictional, internally consistent, de-identified clinical simulation case for MEDSIM.
${langInstruction(lang)}
Generate ALL narrative fields in the target language (${lang === 'tr' ? 'Turkish ONLY' : 'Azerbaijani ONLY'}).
Do NOT invent bogus reference ranges; keep numeric lab values realistic for the condition and clinically consistent with vital signs, physical exam, ECG pattern, and diagnosis.
Choose ecgPattern strictly from: ["stemi_anterior", "stemi_inferior", "nstemi", "sinus_tachy", "afib", "pe_s1q3t3", "normal"].
Choose imagingType strictly from: ["xray_normal", "xray_congestion", "ct_head_stroke", "ct_chest_pe", "none"].
`.trim();

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: `Create a clinical case with:
Specialty: ${specialtyLabel} (${specialtyId})
Disease focus: ${diseaseCategory || 'Choose a high-yield acute or subacute condition in this specialty'}
Difficulty: ${difficulty}
Patient age: ${Math.max(18, Math.min(95, age))}
Patient sex: ${sex}
Presentation style: ${presentation}`,
      generation_config: { thinking_level: 'medium' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            patientName: { type: 'string' },
            chiefComplaint: { type: 'string' },
            summary: { type: 'string' },
            vitalSigns: {
              type: 'object',
              properties: {
                bpSys: { type: 'integer' },
                bpDia: { type: 'integer' },
                hr: { type: 'integer' },
                rr: { type: 'integer' },
                spo2: { type: 'integer' },
                temp: { type: 'number' },
              },
              required: ['bpSys', 'bpDia', 'hr', 'rr', 'spo2', 'temp'],
            },
            patientFacts: {
              type: 'object',
              properties: {
                hpi: { type: 'string' },
                pain: { type: 'string' },
                pmh: { type: 'string' },
                surgical: { type: 'string' },
                medications: { type: 'string' },
                allergies: { type: 'string' },
                family: { type: 'string' },
                social: { type: 'string' },
                riskFactors: { type: 'string' },
                ros: { type: 'string' },
              },
              required: ['hpi', 'pain', 'pmh', 'surgical', 'medications', 'allergies', 'family', 'social', 'riskFactors', 'ros'],
            },
            physicalExam: {
              type: 'object',
              properties: {
                general: { type: 'string' },
                cardiovascular: { type: 'string' },
                respiratory: { type: 'string' },
                abdominal: { type: 'string' },
                neurological: { type: 'string' },
                skin: { type: 'string' },
                musculoskeletal: { type: 'string' },
              },
              required: ['general', 'cardiovascular', 'respiratory', 'abdominal', 'neurological', 'skin', 'musculoskeletal'],
            },
            ecgPattern: {
              type: 'string',
              enum: ['stemi_anterior', 'stemi_inferior', 'nstemi', 'sinus_tachy', 'afib', 'pe_s1q3t3', 'normal'],
            },
            ecgInterpretation: { type: 'string' },
            imagingType: {
              type: 'string',
              enum: ['xray_normal', 'xray_congestion', 'ct_head_stroke', 'ct_chest_pe', 'none'],
            },
            imagingFinding: { type: 'string' },
            abnormalLabs: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  testId: { type: 'string' },
                  value: { type: 'string' },
                  status: { type: 'string', enum: ['high', 'low', 'critical', 'normal'] },
                  interpretation: { type: 'string' },
                },
                required: ['testId', 'value', 'status', 'interpretation'],
              },
            },
            essentialLabs: { type: 'array', items: { type: 'string' } },
            correctDiagnosis: { type: 'string' },
            icd10: { type: 'string' },
            differentials: { type: 'array', items: { type: 'string' } },
            keyDiagnosticCriteria: { type: 'array', items: { type: 'string' } },
            explanation: { type: 'string' },
            complications: { type: 'array', items: { type: 'string' } },
            managementSummary: { type: 'string' },
            keyMedications: { type: 'array', items: { type: 'string' } },
            contraindications: { type: 'array', items: { type: 'string' } },
            monitoring: { type: 'string' },
          },
          required: [
            'title',
            'patientName',
            'chiefComplaint',
            'summary',
            'vitalSigns',
            'patientFacts',
            'physicalExam',
            'ecgPattern',
            'ecgInterpretation',
            'imagingType',
            'imagingFinding',
            'abnormalLabs',
            'essentialLabs',
            'correctDiagnosis',
            'icd10',
            'differentials',
            'keyDiagnosticCriteria',
            'explanation',
            'complications',
            'managementSummary',
            'keyMedications',
            'contraindications',
            'monitoring',
          ],
        },
      },
    });

    const generated = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json({ generated });
  } catch (err) {
    handleAiError(res, err, lang);
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MEDSIM server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
