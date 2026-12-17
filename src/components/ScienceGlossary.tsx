import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookA,
  FlaskConical,
  Leaf,
  Loader2,
  Search,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { SubjectId } from '../data/scienceCurriculum';
import { GlossaryEntry, SCIENCE_GLOSSARY } from '../data/scienceGlossary';

interface ScienceGlossaryProps {
  onAskTutorAboutTerm: (prompt: string, subject: Exclude<SubjectId, 'semua'>) => void;
}

const CUSTOM_GLOSSARY_KEY = 'santri313_custom_glossary_v1';

export const ScienceGlossary: React.FC<ScienceGlossaryProps> = ({
  onAskTutorAboutTerm,
}) => {
  const [subjectFilter, setSubjectFilter] = useState<SubjectId>('semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeLetter, setActiveLetter] = useState<string>('SEMUA');

  const [customEntries, setCustomEntries] = useState<GlossaryEntry[]>(() => {
    try {
      const saved = localStorage.getItem(CUSTOM_GLOSSARY_KEY);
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
      localStorage.setItem(CUSTOM_GLOSSARY_KEY, JSON.stringify(customEntries));
      window.dispatchEvent(new Event('santri313:glossary-updated'));
    } catch {
      // ignore
    }
  }, [customEntries]);

  const allEntries = useMemo(() => {
    return [...customEntries, ...SCIENCE_GLOSSARY].sort((a, b) =>
      a.term.localeCompare(b.term, 'id')
    );
  }, [customEntries]);

  const availableLetters = useMemo(() => {
    const letters = new Set<string>();
    allEntries.forEach((entry) => {
      if (subjectFilter === 'semua' || entry.subject === subjectFilter) {
        const first = entry.term.trim().charAt(0).toUpperCase();
        if (first) letters.add(first);
      }
    });
    return Array.from(letters).sort((a, b) => a.localeCompare(b, 'id'));
  }, [allEntries, subjectFilter]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allEntries.filter((entry) => {
      const matchSubject = subjectFilter === 'semua' || entry.subject === subjectFilter;
      const matchLetter =
        activeLetter === 'SEMUA' ||
        entry.term.trim().charAt(0).toUpperCase() === activeLetter;
      const matchQuery =
        !q ||
        entry.term.toLowerCase().includes(q) ||
        entry.shortDefinition.toLowerCase().includes(q) ||
        entry.symbolOrUnit.toLowerCase().includes(q) ||
        entry.example.toLowerCase().includes(q);
      return matchSubject && matchLetter && matchQuery;
    });
  }, [allEntries, subjectFilter, activeLetter, searchQuery]);

  const [selectedId, setSelectedId] = useState<string>(SCIENCE_GLOSSARY[0]?.id ?? '');
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const activeEntry = useMemo(() => {
    return (
      filteredEntries.find((e) => e.id === selectedId) ??
      filteredEntries[0] ??
      allEntries.find((e) => e.id === selectedId) ??
      null
    );
  }, [filteredEntries, allEntries, selectedId]);

  const handleLookupTerm = async (termToLookup: string) => {
    const cleanTerm = termToLookup.trim();
    if (!cleanTerm || isLookingUp) return;

    // If term already exists in allEntries (case-insensitive), jump straight to it
    const existing = allEntries.find(
      (e) => e.term.toLowerCase() === cleanTerm.toLowerCase()
    );
    if (existing) {
      setSubjectFilter('semua');
      setActiveLetter('SEMUA');
      setSearchQuery(existing.term);
      setSelectedId(existing.id);
      return;
    }

    setIsLookingUp(true);
    setLookupError(null);
    try {
      const res = await fetch('/api/glossary/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          term: cleanTerm,
          subjectHint: subjectFilter,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mencari definisi istilah.');
      }
      if (data.entry) {
        const created = data.entry as GlossaryEntry;
        setCustomEntries((prev) => [created, ...prev]);
        setSubjectFilter('semua');
        setActiveLetter('SEMUA');
        setSearchQuery(created.term);
        setSelectedId(created.id);
      }
    } catch (err) {
      setLookupError(
        err instanceof Error ? err.message : 'Kendala jaringan saat mencari istilah.'
      );
    } finally {
      setIsLookingUp(false);
    }
  };

  const handleJumpRelatedTerm = (relatedName: string) => {
    const match = allEntries.find(
      (e) =>
        e.term.toLowerCase() === relatedName.toLowerCase() ||
        e.term.toLowerCase().includes(relatedName.toLowerCase())
    );
    if (match) {
      setSubjectFilter('semua');
      setActiveLetter('SEMUA');
      setSearchQuery('');
      setSelectedId(match.id);
    } else {
      void handleLookupTerm(relatedName);
    }
  };

  const handleDeleteCustomEntry = (id: string) => {
    setCustomEntries((prev) => prev.filter((item) => item.id !== id));
  };

  const subjectLabel = (s: 'biologi' | 'kimia' | 'fisika') =>
    s === 'biologi' ? 'Biologi' : s === 'kimia' ? 'Kimia' : 'Fisika';

  const subjectTextTone = (s: 'biologi' | 'kimia' | 'fisika') =>
    s === 'biologi'
      ? 'text-emerald-700 dark:text-emerald-400'
      : s === 'kimia'
      ? 'text-amber-700 dark:text-amber-400'
      : 'text-sky-700 dark:text-sky-400';

  return (
    <section
      id="glosarium"
      className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8"
      aria-labelledby="glosarium-heading"
    >
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between dark:border-slate-800">
        <div>
          <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
            Kamus Istilah & Satuan SI · {allEntries.length} Entri Tersedia
          </p>
          <h2
            id="glosarium-heading"
            className="mt-1 font-serif text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50"
          >
            Glosarium Istilah Sains
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Cari cepat istilah kunci Biologi, Kimia, dan Fisika beserta simbol, satuan, contoh
            penerapan, atau{' '}
            <a
              href="#flashcard"
              className="font-semibold text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-400"
            >
              latih hafalan di Flashcard
            </a>
            .
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              type="search"
              aria-label="Cari istilah sains"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setActiveLetter('SEMUA');
              }}
              placeholder="Cari istilah, rumus, simbol..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none sm:w-64 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Bersihkan pencarian glosarium"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Filter Bidang Glosarium"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-800/80"
          >
            {(
              [
                { id: 'semua', label: 'Semua', icon: BookA },
                { id: 'biologi', label: 'Biologi', icon: Leaf },
                { id: 'kimia', label: 'Kimia', icon: FlaskConical },
                { id: 'fisika', label: 'Fisika', icon: Zap },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setSubjectFilter(tab.id);
                    setActiveLetter('SEMUA');
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    subjectFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Alphabetical Quick Index Bar */}
      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setActiveLetter('SEMUA')}
          className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
            activeLetter === 'SEMUA'
              ? 'border-slate-900 bg-slate-900 text-white dark:border-emerald-600 dark:bg-emerald-700'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          Semua Abjad
        </button>
        {availableLetters.map((letter) => (
          <button
            key={letter}
            type="button"
            onClick={() => setActiveLetter(letter)}
            className={`h-7 min-w-[28px] rounded-md border px-2 font-mono text-xs font-semibold transition-colors ${
              activeLetter === letter
                ? 'border-emerald-700 bg-emerald-700 text-white dark:border-emerald-600 dark:bg-emerald-600'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {letter}
          </button>
        ))}
      </div>

      {lookupError && (
        <div
          role="alert"
          className="mt-4 flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/60 dark:text-rose-300"
        >
          <span>{lookupError}</span>
          <button
            type="button"
            onClick={() => setLookupError(null)}
            aria-label="Tutup pesan"
            className="text-rose-700 hover:text-rose-900 dark:text-rose-300 dark:hover:text-rose-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Two-Column Split Explorer */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left List */}
        <div className="rounded-xl border border-slate-200 bg-white p-3 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 px-2 pb-2.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span>Daftar Istilah</span>
            <span className="font-mono tabular-nums">{filteredEntries.length} istilah</span>
          </div>

          {filteredEntries.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Istilah <strong className="text-slate-900 dark:text-slate-50">"{searchQuery}"</strong> belum ada di
                daftar glosarium lokal.
              </p>
              {searchQuery.trim().length > 1 && (
                <button
                  type="button"
                  disabled={isLookingUp}
                  onClick={() => void handleLookupTerm(searchQuery)}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-50 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                >
                  {isLookingUp ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Search className="h-3.5 w-3.5" />
                  )}
                  Jelaskan "{searchQuery.trim()}" dengan Guru AI
                </button>
              )}
            </div>
          ) : (
            <div className="mt-2 max-h-[380px] space-y-1 overflow-y-auto pr-1">
              {filteredEntries.map((entry) => {
                const isSelected = activeEntry?.id === entry.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setSelectedId(entry.id)}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                      isSelected
                        ? 'bg-slate-900 text-white dark:border dark:border-emerald-700/60 dark:bg-emerald-950/80'
                        : 'text-slate-800 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{entry.term}</p>
                      <p
                        className={`truncate font-mono text-[11px] ${
                          isSelected ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {entry.symbolOrUnit}
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                        isSelected ? 'text-emerald-300' : subjectTextTone(entry.subject)
                      }`}
                    >
                      {subjectLabel(entry.subject)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {searchQuery.trim().length > 1 && filteredEntries.length > 0 && (
            <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-800">
              <button
                type="button"
                disabled={isLookingUp}
                onClick={() => void handleLookupTerm(searchQuery)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {isLookingUp ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Search className="h-3.5 w-3.5" />
                )}
                Tambahkan entri baru untuk "{searchQuery.trim()}"
              </button>
            </div>
          )}
        </div>

        {/* Right Detail Card */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 sm:p-7 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          {activeEntry ? (
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className={`font-semibold ${subjectTextTone(activeEntry.subject)}`}>
                    {subjectLabel(activeEntry.subject)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Glosarium Sains Santri313</span>
                  {activeEntry.id.startsWith('glossary-ai-') && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-slate-700 dark:text-slate-300">Entri Tambahan</span>
                    </>
                  )}
                </div>

                {activeEntry.id.startsWith('glossary-ai-') && (
                  <button
                    type="button"
                    onClick={() => handleDeleteCustomEntry(activeEntry.id)}
                    title="Hapus entri glosarium ini"
                    aria-label={`Hapus entri ${activeEntry.term}`}
                    className="rounded p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-700 dark:text-slate-500 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              <h3 className="mt-2 font-serif text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
                {activeEntry.term}
              </h3>

              <div className="mt-3 inline-block rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
                {activeEntry.symbolOrUnit}
              </div>

              <div className="mt-5 space-y-4">
                <div>
                  <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">Definisi Ilmiah</h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-800 sm:text-base dark:text-slate-200">
                    {activeEntry.shortDefinition}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/70">
                  <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Contoh Nyata & Penerapan
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
                    {activeEntry.example}
                  </p>
                </div>

                {activeEntry.relatedTerms.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">Istilah Terkait</h4>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {activeEntry.relatedTerms.map((rel) => (
                        <button
                          key={rel}
                          type="button"
                          onClick={() => handleJumpRelatedTerm(rel)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-emerald-500 hover:text-emerald-800 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-emerald-500 dark:hover:text-emerald-300"
                        >
                          {rel}
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex h-full items-center justify-center py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              Pilih salah satu istilah di daftar kiri untuk melihat definisi lengkapnya.
            </div>
          )}

          {activeEntry && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ingin contoh soal atau pendalaman lebih lanjut?
              </p>
              <button
                type="button"
                onClick={() =>
                  onAskTutorAboutTerm(
                    `Tolong jelaskan secara mendalam konsep "${activeEntry.term}" (${activeEntry.symbolOrUnit}) dalam bidang ${subjectLabel(
                      activeEntry.subject
                    )}, lengkap dengan contoh penerapan dan 1 latihan soal singkat.`,
                    activeEntry.subject
                  )
                }
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap dark:bg-emerald-700 dark:hover:bg-emerald-600"
              >
                Tanya Guru IPA tentang {activeEntry.term}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
