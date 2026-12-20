import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Stethoscope,
  Grid2x2,
  Siren,
  ClipboardCheck,
  GraduationCap,
  ScanLine,
  FlaskConical,
  BarChart3,
  BookOpen,
  Sparkles,
  Moon,
  Sun,
  Menu,
  X,
  LogOut,
  HeartPulse,
} from 'lucide-react';
import type {
  AppRoute,
  ClinicalCase,
  Language,
  SimulationRecord,
  ThemeMode,
  UserProfile,
} from './types/medsim';
import { getT } from './i18n/translations';
import { CLINICAL_CASES } from './data/clinicalCases';
import { WelcomeScreen } from './components/WelcomeScreen';
import { DashboardView } from './components/DashboardView';
import { SimulationWorkspace } from './components/SimulationWorkspace';
import { SpecialtiesView } from './components/SpecialtiesView';
import { EmergencyMode } from './components/EmergencyMode';
import { ExamMode } from './components/ExamMode';
import { AiProfessor } from './components/AiProfessor';
import {
  KnowledgeBaseView,
  LaboratoryCenter,
  PerformanceView,
  RadiologyLab,
} from './components/ReferenceCenters';
import { CaseGenerator } from './components/CaseGenerator';
import { CardiologyModule } from './components/CardiologyModule';

const STORAGE_KEYS = {
  lang: 'medsim_lang',
  theme: 'medsim_theme',
  user: 'medsim_user',
  history: 'medsim_history',
  customCases: 'medsim_custom_cases',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.lang);
    return saved === 'tr' ? 'tr' : 'az';
  });
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    return saved === 'dark' ? 'dark' : 'light';
  });
  const [user, setUser] = useState<UserProfile | null>(() =>
    loadJson<UserProfile | null>(STORAGE_KEYS.user, null)
  );
  const [history, setHistory] = useState<SimulationRecord[]>(() =>
    loadJson<SimulationRecord[]>(STORAGE_KEYS.history, [])
  );
  const [customCases, setCustomCases] = useState<ClinicalCase[]>(() =>
    loadJson<ClinicalCase[]>(STORAGE_KEYS.customCases, [])
  );

  const [route, setRoute] = useState<AppRoute>('dashboard');
  const [activeCase, setActiveCase] = useState<ClinicalCase | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const allCases = [...CLINICAL_CASES, ...customCases];
  const t = getT(language);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.lang, language);
    document.documentElement.lang = language;
    document.title = `MEDSIM — ${t.subtitle}`;
  }, [language, t.subtitle]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.theme, theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.user);
    }
  }, [user]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.customCases, JSON.stringify(customCases));
  }, [customCases]);

  const handleCompleteRecord = (record: SimulationRecord) => {
    setHistory((prev) => [record, ...prev]);
  };

  const handleStartCase = (c: ClinicalCase) => {
    setActiveCase(c);
    setRoute('simulation');
    setMobileMenuOpen(false);
  };

  const handleNavigate = (r: AppRoute) => {
    setRoute(r);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCaseCreated = (c: ClinicalCase) => {
    setCustomCases((prev) => [c, ...prev]);
  };

  if (!user) {
    return (
      <WelcomeScreen
        language={language}
        onLanguageChange={setLanguage}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onEnter={(profile) => {
          setUser(profile);
          setRoute('dashboard');
        }}
      />
    );
  }

  const navItems: { id: AppRoute; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { id: 'cardiology', label: t.nav.cardiology, icon: HeartPulse },
    { id: 'simulation', label: t.nav.simulation, icon: Stethoscope },
    { id: 'specialties', label: t.nav.specialties, icon: Grid2x2 },
    { id: 'emergency', label: t.nav.emergency, icon: Siren },
    { id: 'exam', label: t.nav.exam, icon: ClipboardCheck },
    { id: 'professor', label: t.nav.professor, icon: GraduationCap },
    { id: 'radiology', label: t.nav.radiology, icon: ScanLine },
    { id: 'laboratory', label: t.nav.laboratory, icon: FlaskConical },
    { id: 'performance', label: t.nav.performance, icon: BarChart3 },
    { id: 'knowledge', label: t.nav.knowledge, icon: BookOpen },
    { id: 'generator', label: t.nav.generator, icon: Sparkles },
  ];

  const activeNavLabel = navItems.find((n) => n.id === route)?.label ?? t.nav.dashboard;

  return (
    <div className="min-h-screen flex bg-[#F6F8FB] dark:bg-[#0B1220] text-slate-900 dark:text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar Navigation */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-[252px] shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="flex items-center gap-2.5 text-left cursor-pointer whitespace-nowrap shrink-0"
          >
            <Stethoscope className="w-5 h-5 text-[#0B2341] dark:text-[#529CE0]" />
            <span className="font-display font-bold text-lg tracking-tight text-[#0B2341] dark:text-white">
              {t.brand}
            </span>
          </button>

          <button
            type="button"
            aria-label={t.close}
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full px-3 py-2.5 rounded-lg text-sm font-medium flex items-center gap-3 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#0B2341] text-white dark:bg-[#1E72C6]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="text-xs">
            <p className="font-semibold text-slate-900 dark:text-white truncate">{user.name}</p>
            <p className="text-slate-500 dark:text-slate-400">{t.levels[user.level]}</p>
          </div>
          <button
            type="button"
            onClick={() => setUser(null)}
            className="w-full py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t.switchUser}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">{t.brand}</span>
              <span className="text-slate-300 dark:text-slate-600 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 dark:text-white truncate">
                {activeNavLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Explicit AZ / TR Language Selector */}
            <div
              role="group"
              aria-label="Language"
              className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-0.5"
            >
              <button
                type="button"
                onClick={() => setLanguage('az')}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  language === 'az'
                    ? 'bg-[#0B2341] text-white dark:bg-[#1E72C6]'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                🇦🇿 AZ
              </button>
              <button
                type="button"
                onClick={() => setLanguage('tr')}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  language === 'tr'
                    ? 'bg-[#0B2341] text-white dark:bg-[#1E72C6]'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                🇹🇷 TR
              </button>
            </div>

            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? t.lightMode : t.darkMode}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {route === 'dashboard' && (
            <DashboardView
              language={language}
              user={user}
              cases={allCases}
              history={history}
              onNavigate={handleNavigate}
              onStartCase={handleStartCase}
            />
          )}

          {route === 'cardiology' && (
            <CardiologyModule
              language={language}
              darkMode={theme === 'dark'}
              onCompleteRecord={handleCompleteRecord}
            />
          )}

          {route === 'simulation' && (
            <SimulationWorkspace
              language={language}
              darkMode={theme === 'dark'}
              cases={allCases}
              activeCase={activeCase}
              onSelectCase={setActiveCase}
              onComplete={handleCompleteRecord}
              onGoDashboard={() => handleNavigate('dashboard')}
            />
          )}

          {route === 'specialties' && (
            <SpecialtiesView
              language={language}
              cases={allCases}
              onStartCase={handleStartCase}
              onOpenGenerator={() => handleNavigate('generator')}
            />
          )}

          {route === 'emergency' && (
            <EmergencyMode language={language} onComplete={handleCompleteRecord} />
          )}

          {route === 'exam' && (
            <ExamMode
              language={language}
              darkMode={theme === 'dark'}
              cases={allCases}
              onRecordComplete={handleCompleteRecord}
              onGoDashboard={() => handleNavigate('dashboard')}
            />
          )}

          {route === 'professor' && (
            <AiProfessor language={language} userLevel={user.level} />
          )}

          {route === 'radiology' && (
            <RadiologyLab language={language} darkMode={theme === 'dark'} />
          )}

          {route === 'laboratory' && <LaboratoryCenter language={language} />}

          {route === 'performance' && (
            <PerformanceView
              language={language}
              history={history}
              onClear={() => setHistory([])}
            />
          )}

          {route === 'knowledge' && <KnowledgeBaseView language={language} />}

          {route === 'generator' && (
            <CaseGenerator
              language={language}
              onCaseCreated={handleCaseCreated}
              onLaunchCase={handleStartCase}
            />
          )}
        </main>

        <footer className="mt-auto border-t border-slate-200 dark:border-slate-800 px-6 py-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="max-w-[1280px] mx-auto flex flex-wrap items-center justify-between gap-2">
            <span>{t.eduDisclaimer}</span>
            <span className="whitespace-nowrap">{t.brand} · {t.subtitle}</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
