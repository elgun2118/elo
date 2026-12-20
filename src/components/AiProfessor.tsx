import { useState } from 'react';
import { GraduationCap, Send, Loader2, AlertCircle } from 'lucide-react';
import type { ChatMessage, EducationLevel, Language } from '../types/medsim';
import { getT } from '../i18n/translations';
import { SPECIALTIES } from '../data/medicalCatalog';

interface AiProfessorProps {
  language: Language;
  userLevel: EducationLevel;
}

export function AiProfessor({ language, userLevel }: AiProfessorProps) {
  const t = getT(language);
  const [specialtyId, setSpecialtyId] = useState('cardiology');
  const [mode, setMode] = useState<'oral_exam' | 'scenario' | 'concept'>('oral_exam');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return;
    const spec = SPECIALTIES.find((s) => s.id === specialtyId);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: text.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/professor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          level: userLevel,
          specialty: spec?.name[language] ?? specialtyId,
          mode,
          message: text.trim(),
          history: messages.map((m) => ({ role: m.role === 'user' ? 'user' : 'professor', text: m.text })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.errorPrefix);

      setMessages((prev) => [
        ...prev,
        {
          id: `p-${Date.now()}`,
          role: 'professor',
          text: data.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.errorPrefix);
    } finally {
      setLoading(false);
    }
  };

  const triggerStart = () => {
    const spec = SPECIALTIES.find((s) => s.id === specialtyId)?.name[language] ?? specialtyId;
    const prompt =
      language === 'tr'
        ? mode === 'oral_exam'
          ? `${spec} alanında ${t.levels[userLevel]} düzeyine uygun ilk sözlü sınav sorusunu sor.`
          : mode === 'scenario'
            ? `${spec} alanında kısa bir klinik vaka sun ve ilk soruyu sor.`
            : `${spec} alanında sık karıştırılan bir patofizyoloji konusunu açıkla ve kontrol sorusu sor.`
        : mode === 'oral_exam'
          ? `${spec} sahəsində ${t.levels[userLevel]} səviyyəsinə uyğun ilk şifahi imtahan sualını ver.`
          : mode === 'scenario'
            ? `${spec} sahəsində qısa klinik ssenari təqdim et və ilk sualı ver.`
            : `${spec} sahəsində tez-tez qarışdırılan bir patofiziologiya mövzusunu izah et və yoxlama sualı ver.`;
    sendMessage(prompt);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.professorTitle}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{t.professorSubtitle}</p>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">{t.aiLabel}</span>
      </div>

      <div className="flex flex-wrap items-center gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <select
          value={specialtyId}
          onChange={(e) => setSpecialtyId(e.target.value)}
          className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium text-slate-900 dark:text-white"
        >
          {SPECIALTIES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name[language]}
            </option>
          ))}
        </select>

        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-950">
          {([
            ['oral_exam', t.profModeOral],
            ['scenario', t.profModeScenario],
            ['concept', t.profModeConcept],
          ] as const).map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
                mode === m
                  ? 'bg-[#0B2341] text-white dark:bg-[#1E72C6]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={triggerStart}
          className="ml-auto px-4 py-2 rounded-lg bg-[#0D5AA6] hover:bg-[#0B4A8A] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <GraduationCap className="w-4 h-4" />
          <span>{t.profStartPrompt}</span>
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col min-h-[460px]">
        <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[440px]">
          {messages.length === 0 && (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              {t.profStartPrompt} ({t.levels[userLevel]})
            </div>
          )}

          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] px-4 py-3 rounded-xl text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-[#0B2341] text-white dark:bg-[#1E72C6]'
                    : 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                }`}
              >
                <p>{m.text}</p>
                <p className={`text-[11px] font-mono mt-1.5 ${m.role === 'user' ? 'text-sky-200' : 'text-slate-400'}`}>
                  {m.role === 'user' ? t.levels[userLevel] : 'AI Professor'} · {m.timestamp}
                </p>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-500 inline-flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{t.loading}</span>
              </div>
            </div>
          )}

          {error && (
            <div className="px-4 py-3 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-4 border-t border-slate-200 dark:border-slate-800 flex gap-2 bg-slate-50/50 dark:bg-slate-950/30"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.profPlaceholder}
            className="flex-1 px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-4 py-2.5 rounded-lg bg-[#0D5AA6] hover:bg-[#0B4A8A] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{t.profSend}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
