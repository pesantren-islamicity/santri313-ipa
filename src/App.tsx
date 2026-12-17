import { useEffect, useState } from 'react';
import { ArrowDownRight, ArrowRight, FlaskConical, Leaf, Moon, Sun, Zap } from 'lucide-react';
import { ScienceTutorPanel } from './components/ScienceTutorPanel';
import { VirtualScienceLabs } from './components/VirtualScienceLabs';
import { CurriculumAndQuiz } from './components/CurriculumAndQuiz';
import { ScienceGlossary } from './components/ScienceGlossary';
import { ScienceFlashcards } from './components/ScienceFlashcards';
import { ProgressAnalyticsDashboard } from './components/ProgressAnalyticsDashboard';
import { BeasiswaInfaqHub } from './components/BeasiswaInfaqHub';
import { DevAssistantStudio } from './components/DevAssistantStudio';
import {
  EducationLevel,
  QuizQuestion,
  ScienceTopic,
  SubjectId,
} from './data/scienceCurriculum';

const CUSTOM_TOPICS_KEY = 'santri313_custom_topics_v1';
const THEME_STORAGE_KEY = 'santri313_theme';

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('dark', next);
      }
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [bioImgFailed, setBioImgFailed] = useState(false);
  const [phyChemImgFailed, setPhyChemImgFailed] = useState(false);

  const [tutorTrigger, setTutorTrigger] = useState<{
    prompt: string;
    subject: SubjectId;
    nonce: number;
  } | null>(null);

  const [customTopics, setCustomTopics] = useState<ScienceTopic[]>(() => {
    try {
      const saved = localStorage.getItem(CUSTOM_TOPICS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_TOPICS_KEY, JSON.stringify(customTopics));
    } catch {
      // ignore
    }
  }, [customTopics]);

  const [externalQuizPayload, setExternalQuizPayload] = useState<{
    questions: QuizQuestion[];
    subject: 'campuran' | 'biologi' | 'kimia' | 'fisika';
    level: EducationLevel;
    nonce: number;
  } | null>(null);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleDispatchToTutor = (
    prompt: string,
    subject: Exclude<SubjectId, 'semua'>
  ) => {
    setTutorTrigger({
      prompt,
      subject,
      nonce: Date.now(),
    });
    scrollToSection('tanya-guru');
  };

  const handlePublishTopic = (topic: ScienceTopic) => {
    setCustomTopics((prev) => [topic, ...prev]);
    scrollToSection('materi-rumus');
  };

  const handleDeleteCustomTopic = (id: string) => {
    setCustomTopics((prev) => prev.filter((t) => t.id !== id));
  };

  const handlePublishQuiz = (
    questions: QuizQuestion[],
    subject: 'campuran' | 'biologi' | 'kimia' | 'fisika',
    level: EducationLevel
  ) => {
    setExternalQuizPayload({
      questions,
      subject,
      level,
      nonce: Date.now(),
    });
    scrollToSection('kuis-harian');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* STRICT 3-ZONE TOP BAR CONTRACT */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line brand wordmark */}
          <a
            href="#beranda"
            className="font-serif text-lg font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-slate-100"
          >
            Santri313 IPA
          </a>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            aria-label="Navigasi Utama"
            className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex dark:text-slate-300"
          >
            <a
              href="#tanya-guru"
              className="transition-colors hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0 dark:hover:text-white"
            >
              Tanya Guru
            </a>
            <a
              href="#lab-virtual"
              className="transition-colors hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0 dark:hover:text-white"
            >
              Lab Virtual
            </a>
            <a
              href="#materi-rumus"
              className="transition-colors hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0 dark:hover:text-white"
            >
              Materi & Rumus
            </a>
            <a
              href="#kuis-harian"
              className="transition-colors hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0 dark:hover:text-white"
            >
              Kuis Harian
            </a>
            <a
              href="#glosarium"
              className="transition-colors hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0 dark:hover:text-white"
            >
              Glosarium
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              onClick={() => scrollToSection('tanya-guru')}
              className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0 dark:bg-emerald-600 dark:hover:bg-emerald-500"
            >
              Mulai Konsultasi
            </button>
          </div>
        </div>
      </header>

      <main id="beranda">
        {/* HERO SPLIT SECTION */}
        <section className="mx-auto max-w-6xl px-4 pt-10 pb-8 sm:px-6 lg:px-8 lg:pt-14">
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
            {/* Left Copy Column */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-6 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    Pendamping Sains Santri313 · Biologi · Kimia · Fisika
                  </p>

                  <button
                    type="button"
                    onClick={toggleTheme}
                    aria-pressed={isDark}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    {isDark ? (
                      <>
                        <Sun className="h-3.5 w-3.5 text-amber-400" />
                        Tema Terang
                      </>
                    ) : (
                      <>
                        <Moon className="h-3.5 w-3.5 text-slate-700" />
                        Tema Malam
                      </>
                    )}
                  </button>
                </div>

                <h1 className="mt-3 font-serif text-3xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-4xl dark:text-slate-100">
                  Guru IPA Virtual Cerdas untuk Menalar Sains dari Akarnya.
                </h1>

                <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
                  Konsultasikan soal bergambar, pahami penurunan rumus langkah demi langkah, uji
                  variabel di laboratorium interaktif, dan ukur penguasaan materi dari jenjang
                  MTs hingga persiapan KSM dan OSN.
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3 pt-4">
                <button
                  onClick={() => scrollToSection('tanya-guru')}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap dark:bg-emerald-600 dark:hover:bg-emerald-500"
                >
                  Tanya Guru IPA Sekarang
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  onClick={() => scrollToSection('lab-virtual')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                >
                  Buka Lab Virtual
                  <ArrowDownRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Right Visual Column */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-6 dark:border-slate-800 dark:bg-slate-900">
              {!heroImgFailed ? (
                <img
                  src="/src/assets/images/hero_santri_science_atelier_1797404361026.jpg"
                  alt="Meja laboratorium sains Santri313 dengan mikroskop kuningan, labu erlenmeyer, prisma optik, dan buku catatan geometri"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="h-64 w-full object-cover sm:h-80 lg:h-full dark:brightness-90"
                />
              ) : (
                <div className="flex h-64 w-full flex-col items-center justify-center bg-slate-100 p-8 text-center lg:h-full dark:bg-slate-800">
                  <FlaskConical className="h-10 w-10 text-emerald-700 dark:text-emerald-400" />
                  <p className="mt-3 font-serif text-lg font-semibold text-slate-800 dark:text-slate-100">
                    Atelier Sains Santri313
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Biologi Seluler · Reaksi Kimia · Mekanika & Optik
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* 3-COLUMN DISCIPLINE OVERVIEW STRIP BELOW HERO */}
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <Leaf className="h-4 w-4" />
                  <span>Biologi & Ekosistem</span>
                </div>
                <h2 className="mt-2 text-base font-semibold text-slate-900 dark:text-slate-100">
                  Struktur Sel, Genetika & Fisiologi
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Pelajari organel sel, fotosintesis xilem-floem, hukum Mendel, hingga metabolisme
                  tubuh dengan diagram interaktif.
                </p>
              </div>
              <div className="mt-4 overflow-hidden rounded-lg border border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
                {!bioImgFailed ? (
                  <img
                    src="/src/assets/images/subject_biology_cell_1797404362247.jpg"
                    alt="Ilustrasi penampang sel tumbuhan dan pembuluh xilem floem"
                    referrerPolicy="no-referrer"
                    onError={() => setBioImgFailed(true)}
                    className="h-36 w-full object-cover dark:brightness-90"
                  />
                ) : (
                  <div className="flex h-36 items-center justify-center text-xs text-slate-500 dark:text-slate-400">
                    Diagram Sel & Jaringan Tumbuhan
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-400">
                  <FlaskConical className="h-4 w-4" />
                  <span>Kimia & Reaksi Zat</span>
                </div>
                <h2 className="mt-2 text-base font-semibold text-slate-900 dark:text-slate-100">
                  Stoikiometri, Ikatan & Titrasi pH
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Uji keseimbangan reaksi asam-basa, pahami orbital molekul, dan latih hitungan mol
                  secara sistematis.
                </p>
              </div>
              <div className="mt-4 overflow-hidden rounded-lg border border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
                {!phyChemImgFailed ? (
                  <img
                    src="/src/assets/images/subject_physics_chemistry_lab_1797404361397.jpg"
                    alt="Ilustrasi buret titrasi kimia, kisi molekul, dan prisma optik fisika"
                    referrerPolicy="no-referrer"
                    onError={() => setPhyChemImgFailed(true)}
                    className="h-36 w-full object-cover dark:brightness-90"
                  />
                ) : (
                  <div className="flex h-36 items-center justify-center text-xs text-slate-500 dark:text-slate-400">
                    Alat Titrasi & Kisi Molekul
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-sky-700 dark:text-sky-400">
                  <Zap className="h-4 w-4" />
                  <span>Fisika & Hukum Alam</span>
                </div>
                <h2 className="mt-2 text-base font-semibold text-slate-900 dark:text-slate-100">
                  Kinematika, Listrik & Optik Modern
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Simulasikan gerak parabola, kekekalan energi mekanik, rangkaian Hukum Ohm, dan
                  pembiasan cahaya dengan presisi satuan SI.
                </p>
              </div>
              <div className="mt-4 flex h-36 flex-col justify-between rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                <div className="space-y-1.5 font-mono text-xs text-slate-700 dark:text-slate-300">
                  <p>ΣF = m · a</p>
                  <p>Eₘ = ½ m·v² + m·g·h</p>
                  <p>V = I · R &nbsp;|&nbsp; n₁ sin θ₁ = n₂ sin θ₂</p>
                </div>
                <button
                  onClick={() => scrollToSection('lab-virtual')}
                  className="inline-flex items-center gap-1.5 self-start text-xs font-semibold text-sky-700 hover:text-sky-900 dark:text-sky-400 dark:hover:text-sky-300"
                >
                  Coba Simulator Fisika
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* AI TUTOR WORKSPACE */}
        <ScienceTutorPanel externalPromptRequest={tutorTrigger} />

        {/* INTERACTIVE VIRTUAL SCIENCE LABS */}
        <VirtualScienceLabs onAskTutorFromLab={handleDispatchToTutor} />

        {/* CURATED CURRICULUM & ADAPTIVE QUIZ */}
        <CurriculumAndQuiz
          customTopics={customTopics}
          onDeleteCustomTopic={handleDeleteCustomTopic}
          externalQuizPayload={externalQuizPayload}
          onAskTopicWithTutor={handleDispatchToTutor}
        />

        {/* PROGRESS ANALYTICS DASHBOARD (BELOW KUIS HARIAN) */}
        <ProgressAnalyticsDashboard
          isDark={isDark}
          customTopics={customTopics}
          onScrollToQuiz={() => scrollToSection('kuis-harian')}
          onScrollToFlashcards={() => scrollToSection('flashcard')}
        />

        {/* INTERACTIVE SCIENCE GLOSSARY */}
        <ScienceGlossary onAskTutorAboutTerm={handleDispatchToTutor} />

        {/* SPACED REPETITION FLASHCARDS */}
        <ScienceFlashcards
          customTopics={customTopics}
          onAskTutorFromFlashcard={handleDispatchToTutor}
        />

        {/* SCHOLARSHIP, SHODAQOH & INFAQ CERDAS */}
        <BeasiswaInfaqHub
          isDark={isDark}
          onScrollToQuiz={() => scrollToSection('kuis-harian')}
        />
      </main>

      <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8 dark:text-slate-400">
          <p>
            Santri313 Guru IPA Virtual — Pendamping belajar Biologi, Kimia, dan Fisika.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <a href="#tanya-guru" className="hover:text-slate-900 dark:hover:text-slate-100">
              Tanya Guru
            </a>
            <a href="#lab-virtual" className="hover:text-slate-900 dark:hover:text-slate-100">
              Lab Virtual
            </a>
            <a href="#materi-rumus" className="hover:text-slate-900 dark:hover:text-slate-100">
              Materi & Rumus
            </a>
            <a href="#kuis-harian" className="hover:text-slate-900 dark:hover:text-slate-100">
              Kuis Harian
            </a>
            <a href="#kemajuan-belajar" className="hover:text-slate-900 dark:hover:text-slate-100">
              Statistik
            </a>
            <a href="#glosarium" className="hover:text-slate-900 dark:hover:text-slate-100">
              Glosarium
            </a>
            <a href="#flashcard" className="hover:text-slate-900 dark:hover:text-slate-100">
              Flashcard
            </a>
            <a href="#beasiswa-infaq" className="hover:text-slate-900 dark:hover:text-slate-100">
              Beasiswa & Infaq
            </a>
          </div>
        </div>
      </footer>

      {/* VIRTUAL ASSISTANT & QUICK NIGHT-MODE ACCESS */}
      <DevAssistantStudio
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onPublishTopic={handlePublishTopic}
        onPublishQuiz={handlePublishQuiz}
      />
    </div>
  );
}
