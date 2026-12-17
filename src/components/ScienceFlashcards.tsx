import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FlipHorizontal2,
  Layers,
  RotateCcw,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import {
  SCIENCE_TOPICS,
  ScienceTopic,
  SubjectId,
} from '../data/scienceCurriculum';
import { GlossaryEntry, SCIENCE_GLOSSARY } from '../data/scienceGlossary';

interface ScienceFlashcardsProps {
  customTopics: ScienceTopic[];
  onAskTutorFromFlashcard: (prompt: string, subject: Exclude<SubjectId, 'semua'>) => void;
}

type DeckCategory = 'semua' | 'glosarium' | 'rumus';
type StudyMode = 'due' | 'all';
type SrsQuality = 1 | 3 | 4 | 5;

interface FlashcardItem {
  id: string;
  kind: 'glosarium' | 'rumus';
  subject: 'biologi' | 'kimia' | 'fisika';
  frontTitle: string;
  frontPromptHint: string;
  backMain: string;
  backDetail: string;
  backExtraLabel: string;
  backExtraText: string;
  tutorPrompt: string;
}

interface CardSrsProgress {
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  nextReviewAt: number;
  lastReviewedAt: number;
  totalReviews: number;
}

const SRS_STORAGE_KEY = 'santri313_flashcards_srs_v1';
const CUSTOM_GLOSSARY_KEY = 'santri313_custom_glossary_v1';
const ONE_MINUTE_MS = 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function computeNextSrs(
  current: CardSrsProgress | undefined,
  quality: SrsQuality,
  now: number
): CardSrsProgress {
  const prevReps = current?.repetitions ?? 0;
  const prevInterval = current?.intervalDays ?? 0;
  const prevEase = current?.easeFactor ?? 2.5;
  const prevTotal = current?.totalReviews ?? 0;

  if (quality === 1) {
    // Again: reset repetitions, show again in 1 minute
    return {
      repetitions: 0,
      intervalDays: 0,
      easeFactor: Math.max(1.3, Number((prevEase - 0.2).toFixed(2))),
      nextReviewAt: now + ONE_MINUTE_MS,
      lastReviewedAt: now,
      totalReviews: prevTotal + 1,
    };
  }

  let nextReps = prevReps + 1;
  let nextInterval = 1;

  if (quality === 3) {
    // Hard
    if (prevReps === 0) {
      nextInterval = 1;
    } else if (prevReps === 1) {
      nextInterval = 3;
    } else {
      nextInterval = Math.max(prevInterval + 1, Math.round(prevInterval * 1.2));
    }
  } else if (quality === 4) {
    // Good (classic SM-2)
    if (prevReps === 0) {
      nextInterval = 1;
    } else if (prevReps === 1) {
      nextInterval = 6;
    } else {
      nextInterval = Math.max(prevInterval + 1, Math.round(prevInterval * prevEase));
    }
  } else {
    // Easy (quality === 5)
    if (prevReps === 0) {
      nextInterval = 4;
    } else if (prevReps === 1) {
      nextInterval = 8;
    } else {
      nextInterval = Math.max(prevInterval + 2, Math.round(prevInterval * prevEase * 1.3));
    }
  }

  const qualityDelta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02);
  const nextEase = Math.max(1.3, Number((prevEase + qualityDelta).toFixed(2)));

  return {
    repetitions: nextReps,
    intervalDays: nextInterval,
    easeFactor: nextEase,
    nextReviewAt: now + nextInterval * ONE_DAY_MS,
    lastReviewedAt: now,
    totalReviews: prevTotal + 1,
  };
}

function formatIntervalLabel(intervalDays: number): string {
  if (intervalDays <= 0) return '1 mnt';
  if (intervalDays === 1) return '1 hari';
  if (intervalDays < 30) return `${intervalDays} hari`;
  const months = Math.round(intervalDays / 30);
  return `${months} bln`;
}

export const ScienceFlashcards: React.FC<ScienceFlashcardsProps> = ({
  customTopics,
  onAskTutorFromFlashcard,
}) => {
  const [deckCategory, setDeckCategory] = useState<DeckCategory>('semua');
  const [subjectFilter, setSubjectFilter] = useState<SubjectId>('semua');
  const [studyMode, setStudyMode] = useState<StudyMode>('due');
  const [isFlipped, setIsFlipped] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [sessionReviewedCount, setSessionReviewedCount] = useState(0);
  const [shuffleNonce, setShuffleNonce] = useState(0);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const [srsMap, setSrsMap] = useState<Record<string, CardSrsProgress>>(() => {
    try {
      const saved = localStorage.getItem(SRS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return parsed as Record<string, CardSrsProgress>;
        }
      }
    } catch {
      // ignore storage errors
    }
    return {};
  });

  useEffect(() => {
    try {
      localStorage.setItem(SRS_STORAGE_KEY, JSON.stringify(srsMap));
      window.dispatchEvent(new Event('santri313:progress-updated'));
    } catch {
      // ignore storage errors
    }
  }, [srsMap]);

  // Periodically refresh current timestamp so due cards become visible smoothly
  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const [glossaryVersion, setGlossaryVersion] = useState(0);

  useEffect(() => {
    const onUpdate = () => setGlossaryVersion((v) => v + 1);
    window.addEventListener('santri313:glossary-updated', onUpdate);
    return () => window.removeEventListener('santri313:glossary-updated', onUpdate);
  }, []);

  const customGlossaryEntries = useMemo<GlossaryEntry[]>(() => {
    try {
      const saved = localStorage.getItem(CUSTOM_GLOSSARY_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed as GlossaryEntry[];
      }
    } catch {
      // ignore
    }
    return [];
  }, [shuffleNonce, glossaryVersion]);

  const allCards = useMemo<FlashcardItem[]>(() => {
    const glossaryCards: FlashcardItem[] = [...customGlossaryEntries, ...SCIENCE_GLOSSARY].map(
      (entry) => ({
        id: `fc-gloss-${entry.id}`,
        kind: 'glosarium',
        subject: entry.subject,
        frontTitle: entry.term,
        frontPromptHint: 'Ingat definisi ilmiah serta simbol atau satuannya sebelum membalik kartu.',
        backMain: entry.symbolOrUnit,
        backDetail: entry.shortDefinition,
        backExtraLabel: 'Contoh Penerapan',
        backExtraText: entry.example,
        tutorPrompt: `Tolong jelaskan istilah "${entry.term}" (${entry.symbolOrUnit}) dengan analogi sederhana dan 1 contoh soal singkat.`,
      })
    );

    const formulaCards: FlashcardItem[] = [...customTopics, ...SCIENCE_TOPICS].map((topic) => ({
      id: `fc-topic-${topic.id}`,
      kind: 'rumus',
      subject: topic.subject,
      frontTitle: topic.title,
      frontPromptHint: 'Sebutkan rumus atau persamaan inti beserta prinsip utamanya.',
      backMain: topic.formulaOrPrinciple,
      backDetail: topic.summary,
      backExtraLabel: 'Poin Kunci',
      backExtraText: topic.keyPoints[0] ?? topic.realWorldExample,
      tutorPrompt: topic.samplePrompt,
    }));

    return [...glossaryCards, ...formulaCards];
  }, [customGlossaryEntries, customTopics]);

  const filteredDeck = useMemo(() => {
    return allCards.filter((card) => {
      const matchCategory = deckCategory === 'semua' || card.kind === deckCategory;
      const matchSubject = subjectFilter === 'semua' || card.subject === subjectFilter;
      return matchCategory && matchSubject;
    });
  }, [allCards, deckCategory, subjectFilter]);

  const stats = useMemo(() => {
    let dueCount = 0;
    let masteredCount = 0;
    let totalReviews = 0;

    filteredDeck.forEach((card) => {
      const p = srsMap[card.id];
      if (!p || p.nextReviewAt <= nowTick) {
        dueCount += 1;
      }
      if (p && p.repetitions >= 2 && p.intervalDays >= 6) {
        masteredCount += 1;
      }
      if (p) {
        totalReviews += p.totalReviews;
      }
    });

    return {
      total: filteredDeck.length,
      dueCount,
      masteredCount,
      totalReviews,
    };
  }, [filteredDeck, srsMap, nowTick]);

  // Build ordered study queue based on filters, studyMode, and shuffleNonce
  const [queueIds, setQueueIds] = useState<string[]>([]);

  useEffect(() => {
    const now = Date.now();
    const candidates = filteredDeck.filter((card) => {
      if (studyMode === 'all') return true;
      const p = srsMap[card.id];
      return !p || p.nextReviewAt <= now;
    });

    const sorted = [...candidates].sort((a, b) => {
      const pa = srsMap[a.id];
      const pb = srsMap[b.id];
      // Prioritize cards explicitly marked "Ulangi" (intervalDays === 0) or earlier due timestamps, then new cards
      const aDue = pa ? pa.nextReviewAt : Number.MAX_SAFE_INTEGER - 1;
      const bDue = pb ? pb.nextReviewAt : Number.MAX_SAFE_INTEGER - 1;
      return aDue - bDue;
    });

    if (shuffleNonce > 0) {
      for (let i = sorted.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [sorted[i], sorted[j]] = [sorted[j], sorted[i]];
      }
    }

    setQueueIds(sorted.map((c) => c.id));
    setIsFlipped(false);
  }, [filteredDeck, studyMode, shuffleNonce]);

  const cardById = useMemo(() => {
    return new Map(allCards.map((c) => [c.id, c]));
  }, [allCards]);

  const activeCard = queueIds.length > 0 ? cardById.get(queueIds[0]) ?? null : null;

  const handleRateCard = useCallback(
    (quality: SrsQuality) => {
      if (!activeCard) return;
      const now = Date.now();
      const updatedProgress = computeNextSrs(srsMap[activeCard.id], quality, now);

      setSrsMap((prev) => ({
        ...prev,
        [activeCard.id]: updatedProgress,
      }));
      setNowTick(now);
      setSessionReviewedCount((c) => c + 1);
      setIsFlipped(false);

      setQueueIds((prev) => {
        const rest = prev.slice(1);
        if (quality === 1) {
          // Re-insert "Ulangi" card near the end of current session queue (or 3 cards later)
          const insertIdx = Math.min(rest.length, 3);
          return [...rest.slice(0, insertIdx), activeCard.id, ...rest.slice(insertIdx)];
        }
        return rest;
      });
    },
    [activeCard, srsMap]
  );

  // Keyboard shortcuts when studying inside section (Space/Enter to flip, 1-4 to rate)
  const handleCardKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      setIsFlipped((prev) => !prev);
      return;
    }
    if (!isFlipped) return;
    if (e.key === '1') handleRateCard(1);
    else if (e.key === '2') handleRateCard(3);
    else if (e.key === '3') handleRateCard(4);
    else if (e.key === '4') handleRateCard(5);
  };

  const handleResetProgress = () => {
    setSrsMap({});
    setSessionReviewedCount(0);
    setConfirmReset(false);
    setNowTick(Date.now());
    setShuffleNonce((n) => n + 1);
  };

  const subjectLabel = (s: 'biologi' | 'kimia' | 'fisika') =>
    s === 'biologi' ? 'Biologi' : s === 'kimia' ? 'Kimia' : 'Fisika';

  const subjectTone = (s: 'biologi' | 'kimia' | 'fisika') =>
    s === 'biologi'
      ? 'text-emerald-700 dark:text-emerald-400'
      : s === 'kimia'
      ? 'text-amber-700 dark:text-amber-400'
      : 'text-sky-700 dark:text-sky-400';

  const activeProgress = activeCard ? srsMap[activeCard.id] : undefined;

  const previewSchedules = useMemo(() => {
    const now = Date.now();
    return {
      again: formatIntervalLabel(computeNextSrs(activeProgress, 1, now).intervalDays),
      hard: formatIntervalLabel(computeNextSrs(activeProgress, 3, now).intervalDays),
      good: formatIntervalLabel(computeNextSrs(activeProgress, 4, now).intervalDays),
      easy: formatIntervalLabel(computeNextSrs(activeProgress, 5, now).intervalDays),
    };
  }, [activeProgress]);

  return (
    <section
      id="flashcard"
      className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8"
      aria-labelledby="flashcard-heading"
    >
      {/* Header & Deck Controls */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between dark:border-slate-800">
        <div>
          <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
            Pengulangan Berjarak (Spaced Repetition) · {stats.dueCount} Kartu Siap Diulang ·{' '}
            <span className="tabular-nums">{stats.masteredCount}</span>/{stats.total} Dikuasai
          </p>
          <h2
            id="flashcard-heading"
            className="mt-1 font-serif text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50"
          >
            Flashcard Hafalan Istilah & Rumus
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Latih ingatan aktif istilah glosarium dan rumus inti Biologi, Kimia, serta Fisika.
            Jadwal pengulangan menyesuaikan tingkat kemudahan ingatan Anda secara otomatis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Category Filter */}
          <div
            role="group"
            aria-label="Pilih Jenis Kartu Flashcard"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-800/80"
          >
            {(
              [
                { id: 'semua', label: 'Semua' },
                { id: 'glosarium', label: 'Istilah' },
                { id: 'rumus', label: 'Rumus' },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setDeckCategory(cat.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  deckCategory === cat.id
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Subject Filter */}
          <select
            aria-label="Filter bidang sains flashcard"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value as SubjectId)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-emerald-500"
          >
            <option value="semua">Semua Bidang</option>
            <option value="biologi">Biologi</option>
            <option value="kimia">Kimia</option>
            <option value="fisika">Fisika</option>
          </select>
        </div>
      </div>

      {/* Main Two-Zone Study Workbench */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left / Primary Study Card (8 cols) */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
          {/* Card Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-slate-800 tabular-nums dark:text-slate-200">
                Sisa Antrean: {queueIds.length} kartu
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Diulas sesi ini: {sessionReviewedCount}</span>
            </div>

            <div className="flex items-center gap-2">
              <div
                role="group"
                aria-label="Mode antrean belajar"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800"
              >
                <button
                  type="button"
                  onClick={() => setStudyMode('due')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                    studyMode === 'due'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  Jatuh Tempo ({stats.dueCount})
                </button>
                <button
                  type="button"
                  onClick={() => setStudyMode('all')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                    studyMode === 'all'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  Latih Semua ({stats.total})
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShuffleNonce((n) => n + 1)}
                title="Acak urutan antrean kartu"
                aria-label="Acak urutan kartu"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Shuffle className="h-3.5 w-3.5" />
                Acak
              </button>
            </div>
          </div>

          {/* Active Card Face or Completed Queue Empty State */}
          {!activeCard ? (
            <div className="flex flex-1 flex-col items-center justify-center py-14 text-center">
              <CheckCircle2 className="h-10 w-10 text-emerald-600 dark:text-emerald-400" />
              <h3 className="mt-3 font-serif text-2xl font-semibold text-slate-900 dark:text-slate-50">
                Target Hafalan Hari Ini Selesai
              </h3>
              <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
                Seluruh kartu pada dek ini telah dijadwalkan untuk pengulangan berikutnya. Anda
                masih bisa mengulang seluruh kartu kapan saja dengan mode{' '}
                <strong>Latih Semua</strong>.
              </p>
              <button
                type="button"
                onClick={() => setStudyMode('all')}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-emerald-700 dark:hover:bg-emerald-600"
              >
                <Layers className="h-3.5 w-3.5" />
                Latih Semua Kartu ({stats.total})
              </button>
            </div>
          ) : (
            <div className="mt-5 flex flex-1 flex-col justify-between">
              {/* Interactive Card Surface */}
              <div
                tabIndex={0}
                role="button"
                onClick={() => setIsFlipped((f) => !f)}
                onKeyDown={handleCardKeyDown}
                aria-label={
                  isFlipped
                    ? `Sisi jawaban untuk ${activeCard.frontTitle}. Tekan Spasi untuk membalik.`
                    : `Sisi pertanyaan untuk ${activeCard.frontTitle}. Tekan Spasi untuk melihat jawaban.`
                }
                className="group flex min-h-[260px] cursor-pointer flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/80 p-6 transition-colors hover:border-emerald-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-emerald-500"
              >
                {/* Card Metadata */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-2">
                    <span className={`font-semibold ${subjectTone(activeCard.subject)}`}>
                      {subjectLabel(activeCard.subject)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {activeCard.kind === 'glosarium' ? 'Istilah Glosarium' : 'Rumus & Prinsip'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{isFlipped ? 'Sisi Jawaban' : 'Sisi Pertanyaan'}</span>
                  </div>

                  <span className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                    {activeProgress
                      ? `Ulasan ke-${activeProgress.totalReviews + 1} · Interval ${formatIntervalLabel(
                          activeProgress.intervalDays
                        )}`
                      : 'Kartu Baru'}
                  </span>
                </div>

                {/* Card Center Content */}
                {!isFlipped ? (
                  <div className="my-6 text-center">
                    <h3 className="font-serif text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
                      {activeCard.frontTitle}
                    </h3>
                    <p className="mx-auto mt-3 max-w-lg text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
                      {activeCard.frontPromptHint}
                    </p>
                  </div>
                ) : (
                  <div className="my-4 space-y-3 text-left">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-50">
                        {activeCard.frontTitle}
                      </h3>
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-emerald-300">
                      {activeCard.backMain}
                    </div>

                    <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                      {activeCard.backDetail}
                    </p>

                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      <strong className="text-slate-700 dark:text-slate-300">
                        {activeCard.backExtraLabel}:
                      </strong>{' '}
                      {activeCard.backExtraText}
                    </p>
                  </div>
                )}

                {/* Card Footer Hint */}
                <div className="flex items-center justify-between gap-2 border-t border-slate-200/70 pt-3 text-xs text-slate-500 dark:border-slate-700/70 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
                    <FlipHorizontal2 className="h-3.5 w-3.5" />
                    {isFlipped ? 'Klik untuk kembali ke pertanyaan' : 'Klik atau tekan Spasi untuk lihat jawaban'}
                  </span>

                  {isFlipped && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAskTutorFromFlashcard(activeCard.tutorPrompt, activeCard.subject);
                      }}
                      className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-emerald-700 whitespace-nowrap dark:text-slate-300 dark:hover:text-emerald-400"
                    >
                      Tanya Guru IPA
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Action Bar Below Card */}
              <div className="mt-5">
                {!isFlipped ? (
                  <button
                    type="button"
                    onClick={() => setIsFlipped(true)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                  >
                    <FlipHorizontal2 className="h-4 w-4" />
                    Tampilkan Jawaban & Rumus
                  </button>
                ) : (
                  <div>
                    <p className="mb-2 text-center text-xs font-medium text-slate-600 dark:text-slate-400">
                      Seberapa lancar Anda mengingatnya? (Pintasan keyboard: 1–4)
                    </p>
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      <button
                        type="button"
                        onClick={() => handleRateCard(1)}
                        className="flex flex-col items-center rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-center transition-colors hover:bg-rose-100 dark:border-rose-800/80 dark:bg-rose-950/50 dark:hover:bg-rose-950"
                      >
                        <span className="text-xs font-semibold text-rose-800 dark:text-rose-300">
                          1 · Ulangi
                        </span>
                        <span className="mt-0.5 font-mono text-[11px] text-rose-700 tabular-nums dark:text-rose-400">
                          {previewSchedules.again}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRateCard(3)}
                        className="flex flex-col items-center rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-center transition-colors hover:bg-amber-100 dark:border-amber-800/80 dark:bg-amber-950/50 dark:hover:bg-amber-950"
                      >
                        <span className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                          2 · Sulit
                        </span>
                        <span className="mt-0.5 font-mono text-[11px] text-amber-700 tabular-nums dark:text-amber-400">
                          {previewSchedules.hard}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRateCard(4)}
                        className="flex flex-col items-center rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-center transition-colors hover:bg-emerald-100 dark:border-emerald-800/80 dark:bg-emerald-950/50 dark:hover:bg-emerald-950"
                      >
                        <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                          3 · Baik
                        </span>
                        <span className="mt-0.5 font-mono text-[11px] text-emerald-700 tabular-nums dark:text-emerald-400">
                          {previewSchedules.good}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRateCard(5)}
                        className="flex flex-col items-center rounded-lg border border-sky-200 bg-sky-50 px-3 py-2.5 text-center transition-colors hover:bg-sky-100 dark:border-sky-800/80 dark:bg-sky-950/50 dark:hover:bg-sky-950"
                      >
                        <span className="text-xs font-semibold text-sky-800 dark:text-sky-300">
                          4 · Mudah
                        </span>
                        <span className="mt-0.5 font-mono text-[11px] text-sky-700 tabular-nums dark:text-sky-400">
                          {previewSchedules.easy}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Summary & SM-2 Guide Deck (4 cols) */}
        <aside className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <BookOpen className="h-4 w-4" />
              <span>Statistik Pengulangan Berjarak</span>
            </div>

            <dl className="mt-4 divide-y divide-slate-100 text-xs dark:divide-slate-800">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-600 dark:text-slate-400">Total Kartu di Dek</dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                  {stats.total}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-600 dark:text-slate-400">Jatuh Tempo / Baru</dt>
                <dd className="font-mono font-semibold text-amber-700 tabular-nums dark:text-amber-400">
                  {stats.dueCount}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-600 dark:text-slate-400">Sudah Dikuasai (≥ 6 hari)</dt>
                <dd className="font-mono font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                  {stats.masteredCount}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-600 dark:text-slate-400">Total Ulasan Tercatat</dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                  {stats.totalReviews}
                </dd>
              </div>
            </dl>

            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <Sparkles className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>Cara Kerja Metode Berjarak</span>
              </div>
              <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                <li>• <strong>Ulangi</strong>: kartu diulang lagi di akhir sesi (1 menit).</li>
                <li>• <strong>Sulit / Baik</strong>: interval bertahap dari 1 hari hingga 6+ hari.</li>
                <li>• <strong>Mudah</strong>: interval melompat lebih jauh agar hafalan hemat waktu.</li>
              </ul>
            </div>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-4 dark:border-slate-800">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Jadwal Hafalan
              </button>
            ) : (
              <div className="space-y-2">
                <p className="text-center text-xs font-medium text-rose-700 dark:text-rose-400">
                  Hapus semua jadwal & progres hafalan?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleResetProgress}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    Ya, Reset
                  </button>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
};
