import { useState } from 'react';
import { Moon, Sun, ArrowRight, Stethoscope } from 'lucide-react';
import type { EducationLevel, Language, ThemeMode, UserProfile } from '../types/medsim';
import { getT } from '../i18n/translations';
import { HERO_IMAGE_PATH } from '../data/medicalCatalog';

interface WelcomeScreenProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onEnter: (profile: UserProfile) => void;
}

const LEVELS: EducationLevel[] = ['student', 'intern', 'resident', 'physician'];

export function WelcomeScreen({
  language,
  onLanguageChange,
  theme,
  onToggleTheme,
  onEnter,
}: WelcomeScreenProps) {
  const t = getT(language);
  const [name, setName] = useState('');
  const [level, setLevel] = useState<EducationLevel>('student');
  const [imgFailed, setImgFailed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim() || (language === 'tr' ? 'Misafir Hekim' : 'Qonaq Həkim');
    onEnter({
      name: cleaned,
      level,
      enteredAt: new Date().toISOString(),
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FB] dark:bg-[#0B1220] text-slate-900 dark:text-slate-100">
      <header className="w-full max-w-[1320px] mx-auto px-6 h-16 flex items-center justify-between gap-6">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <Stethoscope className="w-5 h-5 text-[#0B2341] dark:text-[#529CE0]" />
          <span className="font-display font-bold text-lg tracking-tight text-[#0B2341] dark:text-white">
            {t.brand}
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => onLanguageChange('az')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                language === 'az'
                  ? 'bg-[#0B2341] text-white dark:bg-[#1E72C6]'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              AZ · Azərbaycan
            </button>
            <button
              type="button"
              onClick={() => onLanguageChange('tr')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                language === 'tr'
                  ? 'bg-[#0B2341] text-white dark:bg-[#1E72C6]'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              TR · Türkçe
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? t.lightMode : t.darkMode}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-8">
        <div className="w-full max-w-[1160px] grid grid-cols-1 lg:grid-cols-12 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 items-stretch">
          <div className="lg:col-span-6 p-8 sm:p-10 lg:p-12 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-[#0D5AA6] dark:text-[#529CE0] mb-3">
                {t.subtitle} · {t.tagline}
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0B2341] dark:text-white leading-tight mb-4">
                {t.welcomeTitle}
              </h1>
              <p className="text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed mb-8">
                {t.welcomeLead}
              </p>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label
                    htmlFor="medsim-name"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2"
                  >
                    {t.yourName}
                  </label>
                  <input
                    id="medsim-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t.namePlaceholder}
                    maxLength={80}
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0D5AA6]/40 focus:border-[#0D5AA6]"
                  />
                </div>

                <div>
                  <span className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
                    {t.educationLevel}
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    {LEVELS.map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setLevel(lvl)}
                        className={`px-3.5 py-2.5 rounded-lg border text-sm font-medium text-left transition-colors cursor-pointer ${
                          level === lvl
                            ? 'border-[#0B2341] bg-[#0B2341] text-white dark:border-[#1E72C6] dark:bg-[#1E72C6]'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {t.levels[lvl]}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 px-6 rounded-lg bg-[#0D5AA6] hover:bg-[#0B4A8A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>{t.startSimulation}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>

            <div className="mt-8 pt-5 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.guestModeNote}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.eduDisclaimer}</p>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[280px] lg:min-h-full bg-[#0B2341] overflow-hidden">
            {!imgFailed ? (
              <img
                src={HERO_IMAGE_PATH}
                alt={t.subtitle}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0B2341] to-[#1A487F]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#061529]/90 via-[#061529]/30 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-8 text-white">
              <p className="text-xs font-medium text-sky-200 mb-2">
                {language === 'tr' ? '18 uzmanlık alanı · EKG ve Radyoloji · AI Hasta' : '18 tibbi ixtisas · EKQ və Radiologiya · AI Pasiyent'}
              </p>
              <p className="text-lg font-display font-semibold leading-snug max-w-md">
                {language === 'tr'
                  ? 'Kardiyoloji, Göğüs Hastalıkları, Nöroloji ve Acil Tıp senaryolarında gerçekçi karar verme deneyimi.'
                  : 'Kardiologiya, Pulmonologiya, Nevrologiya və Təcili tibbi yardım ssenarilərində real qərarvermə təcrübəsi.'}
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
