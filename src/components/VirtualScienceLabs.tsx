import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  Leaf,
  MessageSquareText,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Waves,
  Zap,
} from 'lucide-react';
import { SubjectId } from '../data/scienceCurriculum';

type LabDiscipline = 'fisika' | 'gelombang' | 'kimia' | 'biologi';

interface VirtualScienceLabsProps {
  onAskTutorFromLab: (prompt: string, subject: Exclude<SubjectId, 'semua'>) => void;
}

export const VirtualScienceLabs: React.FC<VirtualScienceLabsProps> = ({
  onAskTutorFromLab,
}) => {
  const [activeLab, setActiveLab] = useState<LabDiscipline>('fisika');

  // --- PHYSICS STATE: Projectile Motion ---
  const [v0, setV0] = useState<number>(24);
  const [angleDeg, setAngleDeg] = useState<number>(45);
  const [gravity, setGravity] = useState<number>(9.8);
  const [simTime, setSimTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const animRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);

  const physicsMetrics = useMemo(() => {
    const rad = (angleDeg * Math.PI) / 180;
    const vx = v0 * Math.cos(rad);
    const vy0 = v0 * Math.sin(rad);
    const tTotal = (2 * vy0) / gravity;
    const tPeak = vy0 / gravity;
    const hMax = (vy0 * vy0) / (2 * gravity);
    const xMax = vx * tTotal;
    return { rad, vx, vy0, tTotal, tPeak, hMax, xMax };
  }, [v0, angleDeg, gravity]);

  useEffect(() => {
    if (activeLab !== 'fisika' || !isPlaying) {
      lastFrameRef.current = null;
      return;
    }

    const step = (timestamp: number) => {
      if (lastFrameRef.current !== null) {
        const dt = Math.min((timestamp - lastFrameRef.current) / 1000, 0.05);
        setSimTime((prev) => {
          const next = prev + dt;
          return next >= physicsMetrics.tTotal ? 0 : next;
        });
      }
      lastFrameRef.current = timestamp;
      animRef.current = requestAnimationFrame(step);
    };

    animRef.current = requestAnimationFrame(step);
    return () => {
      if (animRef.current !== null) cancelAnimationFrame(animRef.current);
      lastFrameRef.current = null;
    };
  }, [activeLab, isPlaying, physicsMetrics.tTotal]);

  const currentProjectile = useMemo(() => {
    const t = Math.min(simTime, physicsMetrics.tTotal);
    const x = physicsMetrics.vx * t;
    const y = Math.max(0, physicsMetrics.vy0 * t - 0.5 * gravity * t * t);
    const vy = physicsMetrics.vy0 - gravity * t;
    const speed = Math.hypot(physicsMetrics.vx, vy);
    const mass = 1; // 1 kg referensi
    const ek = 0.5 * mass * speed * speed;
    const ep = mass * gravity * y;
    const em = 0.5 * mass * v0 * v0;
    return { t, x, y, vy, speed, ek, ep, em };
  }, [simTime, physicsMetrics, gravity, v0]);

  // --- CHEMISTRY STATE: Acid-Base Titration ---
  const [hclVol, setHclVol] = useState<number>(25); // mL, 0.1 M
  const [naohVol, setNaohVol] = useState<number>(20); // mL, 0.1 M
  const [indicator, setIndicator] = useState<'universal' | 'pp' | 'lakmus'>('universal');

  const chemMetrics = useMemo(() => {
    const molarity = 0.1;
    const molH = (hclVol / 1000) * molarity;
    const molOH = (naohVol / 1000) * molarity;
    const totalVolL = (hclVol + naohVol) / 1000;
    const diff = molH - molOH;

    let pH = 7;
    if (Math.abs(diff) < 1e-7) {
      pH = 7;
    } else if (diff > 0) {
      const hConc = diff / totalVolL;
      pH = Math.max(0, Math.min(14, -Math.log10(hConc)));
    } else {
      const ohConc = Math.abs(diff) / totalVolL;
      const pOH = -Math.log10(ohConc);
      pH = Math.max(0, Math.min(14, 14 - pOH));
    }

    let stateLabel = 'Netral · Titik Ekuivalen';
    let stateTone: 'nominal' | 'acid' | 'base' = 'nominal';
    if (pH < 6.8) {
      stateLabel = pH < 3 ? 'Asam Kuat Dominan' : 'Asam Lemah / Sisa H⁺';
      stateTone = 'acid';
    } else if (pH > 7.2) {
      stateLabel = pH > 11 ? 'Basa Kuat Dominan' : 'Basa / Sisa OH⁻';
      stateTone = 'base';
    }

    let liquidColor = '#10B981'; // neutral emerald for universal
    if (indicator === 'universal') {
      if (pH < 3) liquidColor = '#EF4444';
      else if (pH < 5.5) liquidColor = '#F59E0B';
      else if (pH < 6.8) liquidColor = '#EAB308';
      else if (pH <= 7.2) liquidColor = '#10B981';
      else if (pH < 10) liquidColor = '#0EA5E9';
      else liquidColor = '#4F46E5';
    } else if (indicator === 'pp') {
      liquidColor = pH >= 8.2 ? '#EC4899' : '#E2E8F0';
    } else {
      liquidColor = pH < 6.8 ? '#EF4444' : pH > 7.2 ? '#2563EB' : '#8B5CF6';
    }

    return {
      molHmmol: molH * 1000,
      molOHmmol: molOH * 1000,
      totalVolMl: hclVol + naohVol,
      pH,
      stateLabel,
      stateTone,
      liquidColor,
    };
  }, [hclVol, naohVol, indicator]);

  // --- BIOLOGY STATE: Photosynthesis & Transpiration ---
  const [lightIntensity, setLightIntensity] = useState<number>(70); // %
  const [co2Ppm, setCo2Ppm] = useState<number>(450); // ppm
  const [tempC, setTempC] = useState<number>(28); // °C

  const bioMetrics = useMemo(() => {
    // Light factor (Michaelis-Menten saturation)
    const fLight = lightIntensity / (lightIntensity + 25);
    // CO2 factor
    const fCo2 = co2Ppm / (co2Ppm + 220);
    // Temperature enzymatic bell curve (optimum at 29°C, denatures above 40°C)
    const fTemp = Math.max(0.05, Math.exp(-Math.pow((tempC - 29) / 11.5, 2)));
    const rate = 32 * Math.min(fLight * 1.15, fCo2 * 1.15) * fTemp;
    const clampedRate = Math.max(0, Math.min(30, rate));
    const transpiration = Math.max(
      0.5,
      (0.35 * (lightIntensity / 100) + 0.65 * Math.max(0, (tempC - 5) / 40)) * 10
    );

    let limitingFactor = 'Seimbang & Optimal';
    let statusType: 'nominal' | 'warn' | 'alert' = 'nominal';
    if (tempC >= 39) {
      limitingFactor = 'Denaturasi Enzim RuBisCO (Suhu Terlalu Tinggi)';
      statusType = 'alert';
    } else if (tempC <= 13) {
      limitingFactor = 'Kinetika Enzim Melambat (Suhu Rendah)';
      statusType = 'warn';
    } else if (lightIntensity < 25) {
      limitingFactor = 'Terbatas oleh Intensitas Cahaya';
      statusType = 'warn';
    } else if (co2Ppm < 240) {
      limitingFactor = 'Terbatas oleh Konsentrasi CO₂';
      statusType = 'warn';
    }

    return {
      rate: clampedRate,
      transpiration,
      o2Bubbles: Math.round((clampedRate / 30) * 14),
      limitingFactor,
      statusType,
    };
  }, [lightIntensity, co2Ppm, tempC]);

  // --- PHYSICS WAVE & SOUND RESONANCE STATE ---
  const [waveFreq, setWaveFreq] = useState<number>(100); // Hz (50 - 500)
  const [waveAmpMm, setWaveAmpMm] = useState<number>(18); // mm (5 - 30)
  const [stringTensionN, setStringTensionN] = useState<number>(36); // N (10 - 80), mu = 0.001 kg/m
  const [mediumLengthM, setMediumLengthM] = useState<number>(0.85); // m (0.50 - 1.40)
  const [tubeType, setTubeType] = useState<'tertutup' | 'terbuka'>('tertutup');
  const [wavePlaying, setWavePlaying] = useState<boolean>(true);
  const [wavePhase, setWavePhase] = useState<number>(0);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const waveAnimRef = useRef<number | null>(null);
  const waveLastFrameRef = useRef<number | null>(null);

  const waveMetrics = useMemo(() => {
    const mu = 0.001; // 1 g/m linear mass density
    const vSound = 340; // m/s in air at ~15-20 C
    const vString = Math.sqrt(stringTensionN / mu); // Melde's law: v = sqrt(F/mu)
    const lambdaString = vString / waveFreq;
    const lambdaSound = vSound / waveFreq;

    // String standing wave harmonics (fixed both ends): f_n = n * v / (2L)
    const f1String = vString / (2 * mediumLengthM);
    const exactHarmonicFloat = waveFreq / f1String;
    const nearestStringN = Math.max(1, Math.round(exactHarmonicFloat));
    const nearestStringFreq = nearestStringN * f1String;
    const stringDeltaRatio = Math.abs(waveFreq - nearestStringFreq) / Math.max(1, f1String);
    // Lorentzian-like resonance sharpness
    const stringResonance = 1 / (1 + Math.pow(stringDeltaRatio / 0.09, 2));
    const isStringResonant = stringResonance >= 0.72;

    // Air column resonance:
    // Closed (pipa organa tertutup): f_k = (2k - 1) * v_sound / (4L)
    // Open (pipa organa terbuka): f_k = k * v_sound / (2L)
    const f1Tube =
      tubeType === 'tertutup'
        ? vSound / (4 * mediumLengthM)
        : vSound / (2 * mediumLengthM);

    let nearestTubeK = 1;
    let nearestTubeFreq = f1Tube;
    if (tubeType === 'tertutup') {
      const oddApprox = waveFreq / f1Tube;
      const kIdx = Math.max(1, Math.round((oddApprox + 1) / 2));
      nearestTubeK = kIdx;
      nearestTubeFreq = (2 * kIdx - 1) * f1Tube;
    } else {
      const kIdx = Math.max(1, Math.round(waveFreq / f1Tube));
      nearestTubeK = kIdx;
      nearestTubeFreq = kIdx * f1Tube;
    }

    const tubeDeltaRatio = Math.abs(waveFreq - nearestTubeFreq) / Math.max(1, f1Tube);
    const soundResonance = 1 / (1 + Math.pow(tubeDeltaRatio / 0.12, 2));
    const isSoundResonant = soundResonance >= 0.72;

    const soundIntensityRelDb = Math.round(
      45 + 25 * (waveAmpMm / 30) + 18 * soundResonance
    );

    return {
      vString,
      vSound,
      lambdaString,
      lambdaSound,
      f1String,
      nearestStringN,
      nearestStringFreq,
      stringResonance,
      isStringResonant,
      f1Tube,
      nearestTubeK,
      nearestTubeFreq,
      soundResonance,
      isSoundResonant,
      soundIntensityRelDb,
    };
  }, [waveFreq, waveAmpMm, stringTensionN, mediumLengthM, tubeType]);

  // Animation loop for String Wave & Sound Air Column
  useEffect(() => {
    if (activeLab !== 'gelombang' || !wavePlaying) {
      waveLastFrameRef.current = null;
      return;
    }

    const step = (ts: number) => {
      if (waveLastFrameRef.current !== null) {
        const dt = Math.min((ts - waveLastFrameRef.current) / 1000, 0.05);
        // Visual angular speed scaled smoothly to frequency so oscillation remains clearly visible
        const visualAngularFreq = 4 + (waveFreq / 500) * 14;
        setWavePhase((prev) => (prev + dt * visualAngularFreq) % (Math.PI * 200));
      }
      waveLastFrameRef.current = ts;
      waveAnimRef.current = requestAnimationFrame(step);
    };

    waveAnimRef.current = requestAnimationFrame(step);
    return () => {
      if (waveAnimRef.current !== null) cancelAnimationFrame(waveAnimRef.current);
      waveLastFrameRef.current = null;
    };
  }, [activeLab, wavePlaying, waveFreq]);

  // Optional Web Audio tone feedback for Sound Resonance
  useEffect(() => {
    const stopAudioNodes = () => {
      if (gainRef.current && audioCtxRef.current) {
        try {
          gainRef.current.gain.setTargetAtTime(0, audioCtxRef.current.currentTime, 0.02);
        } catch {
          // ignore
        }
      }
    };

    if (activeLab !== 'gelombang' || !audioEnabled || !wavePlaying) {
      stopAudioNodes();
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      if (!oscRef.current || !gainRef.current) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        gain.gain.value = 0;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        oscRef.current = osc;
        gainRef.current = gain;
      }

      oscRef.current.frequency.setTargetAtTime(waveFreq, ctx.currentTime, 0.03);
      const targetVol =
        0.02 + (waveAmpMm / 30) * 0.06 * (0.35 + 0.65 * waveMetrics.soundResonance);
      gainRef.current.gain.setTargetAtTime(targetVol, ctx.currentTime, 0.04);
    } catch {
      // ignore Web Audio restrictions
    }
  }, [activeLab, audioEnabled, wavePlaying, waveFreq, waveAmpMm, waveMetrics.soundResonance]);

  // Cleanup AudioContext on unmount
  useEffect(() => {
    return () => {
      try {
        oscRef.current?.stop();
        void audioCtxRef.current?.close();
      } catch {
        // ignore
      }
    };
  }, []);

  // Physics SVG coordinate scaling
  const svgW = 640;
  const svgH = 340;
  const padL = 48;
  const padB = 42;
  const padT = 24;
  const padR = 24;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const maxWorldX = Math.max(60, physicsMetrics.xMax * 1.12);
  const maxWorldY = Math.max(25, physicsMetrics.hMax * 1.25);
  const toSvgX = (wx: number) => padL + (wx / maxWorldX) * plotW;
  const toSvgY = (wy: number) => svgH - padB - (wy / maxWorldY) * plotH;

  const trajectoryPath = useMemo(() => {
    const pts: string[] = [];
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * physicsMetrics.tTotal;
      const wx = physicsMetrics.vx * t;
      const wy = Math.max(0, physicsMetrics.vy0 * t - 0.5 * gravity * t * t);
      pts.push(`${i === 0 ? 'M' : 'L'} ${toSvgX(wx).toFixed(1)} ${toSvgY(wy).toFixed(1)}`);
    }
    return pts.join(' ');
  }, [physicsMetrics, gravity, maxWorldX, maxWorldY]);

  return (
    <section
      id="lab-virtual"
      className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8"
      aria-labelledby="lab-heading"
    >
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end md:justify-between dark:border-slate-800">
        <div>
          <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
            Eksperimen Langsung · Fisika, Kimia & Biologi
          </p>
          <h2
            id="lab-heading"
            className="mt-1 font-serif text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100"
          >
            Laboratorium Virtual Santri313
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Ubah parameter fisis, kimiawi, dan biologis secara real-time untuk mengamati hukum alam
            bekerja di depan mata, lalu analisis hasilnya bersama Guru IPA.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Pilih Laboratorium"
          className="inline-flex flex-wrap items-center gap-1 self-start rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900"
        >
          <button
            role="tab"
            aria-selected={activeLab === 'fisika'}
            onClick={() => setActiveLab('fisika')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              activeLab === 'fisika'
                ? 'bg-white text-sky-700 shadow-sm dark:bg-slate-800 dark:text-sky-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            Fisika: Gerak Parabola
          </button>
          <button
            role="tab"
            aria-selected={activeLab === 'gelombang'}
            onClick={() => setActiveLab('gelombang')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              activeLab === 'gelombang'
                ? 'bg-white text-sky-700 shadow-sm dark:bg-slate-800 dark:text-sky-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <Waves className="h-3.5 w-3.5" />
            Fisika: Gelombang & Bunyi
          </button>
          <button
            role="tab"
            aria-selected={activeLab === 'kimia'}
            onClick={() => setActiveLab('kimia')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              activeLab === 'kimia'
                ? 'bg-white text-amber-700 shadow-sm dark:bg-slate-800 dark:text-amber-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <FlaskConical className="h-3.5 w-3.5" />
            Kimia: Titrasi pH
          </button>
          <button
            role="tab"
            aria-selected={activeLab === 'biologi'}
            onClick={() => setActiveLab('biologi')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              activeLab === 'biologi'
                ? 'bg-white text-emerald-700 shadow-sm dark:bg-slate-800 dark:text-emerald-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <Leaf className="h-3.5 w-3.5" />
            Biologi: Fotosintesis
          </button>
        </div>
      </div>

      {/* TWO-ZONE SANDBOX LAYOUT */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT ZONE: INTERACTIVE STAGE (60-65% -> 7 cols) */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          {activeLab === 'fisika' && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Lintasan Proyektil & Vektor Kecepatan
                  </h3>
                  <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    x(t) = (v₀ cos θ)·t · y(t) = (v₀ sin θ)·t − ½ g·t²
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsPlaying((p) => !p)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {isPlaying ? 'Jeda' : 'Putar'}
                  </button>
                  <button
                    onClick={() => {
                      setSimTime(0);
                      setIsPlaying(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </button>
                </div>
              </div>

              <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
                <svg
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  className="h-auto w-full"
                  role="img"
                  aria-label="Grafik simulasi gerak parabola"
                >
                  {/* Grid lines */}
                  {[0.25, 0.5, 0.75, 1].map((frac) => (
                    <g key={frac}>
                      <line
                        x1={padL}
                        y1={padT + plotH * (1 - frac)}
                        x2={svgW - padR}
                        y2={padT + plotH * (1 - frac)}
                        className="stroke-slate-200 dark:stroke-slate-800"
                        strokeDasharray="4 4"
                      />
                      <text
                        x={padL - 8}
                        y={padT + plotH * (1 - frac) + 4}
                        textAnchor="end"
                        className="fill-slate-400 font-mono text-[10px] dark:fill-slate-500"
                      >
                        {(maxWorldY * frac).toFixed(0)}m
                      </text>
                    </g>
                  ))}

                  {/* Ground & Y axis */}
                  <line x1={padL} y1={svgH - padB} x2={svgW - padR} y2={svgH - padB} stroke="#94A3B8" strokeWidth="1.5" />
                  <line x1={padL} y1={padT} x2={padL} y2={svgH - padB} stroke="#94A3B8" strokeWidth="1.5" />

                  {/* Trajectory curve */}
                  <path
                    d={trajectoryPath}
                    fill="none"
                    stroke="#0284C7"
                    strokeWidth="2.5"
                    strokeDasharray="6 4"
                  />

                  {/* Peak height marker */}
                  <line
                    x1={toSvgX(physicsMetrics.xMax / 2)}
                    y1={toSvgY(physicsMetrics.hMax)}
                    x2={toSvgX(physicsMetrics.xMax / 2)}
                    y2={svgH - padB}
                    stroke="#059669"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <circle
                    cx={toSvgX(physicsMetrics.xMax / 2)}
                    cy={toSvgY(physicsMetrics.hMax)}
                    r="4"
                    fill="#059669"
                  />
                  <text
                    x={toSvgX(physicsMetrics.xMax / 2)}
                    y={Math.max(14, toSvgY(physicsMetrics.hMax) - 10)}
                    textAnchor="middle"
                    className="fill-emerald-700 font-mono text-[11px] font-medium dark:fill-emerald-400"
                  >
                    h_max = {physicsMetrics.hMax.toFixed(1)} m
                  </text>

                  {/* Range marker */}
                  <circle
                    cx={toSvgX(physicsMetrics.xMax)}
                    cy={svgH - padB}
                    r="4"
                    fill="#D97706"
                  />
                  <text
                    x={toSvgX(physicsMetrics.xMax)}
                    y={svgH - padB + 18}
                    textAnchor="middle"
                    className="fill-amber-700 font-mono text-[11px] font-medium dark:fill-amber-400"
                  >
                    x_max = {physicsMetrics.xMax.toFixed(1)} m
                  </text>

                  {/* Projectile ball & velocity vectors */}
                  <g>
                    {/* vx vector */}
                    <line
                      x1={toSvgX(currentProjectile.x)}
                      y1={toSvgY(currentProjectile.y)}
                      x2={toSvgX(currentProjectile.x) + physicsMetrics.vx * 1.4}
                      y2={toSvgY(currentProjectile.y)}
                      stroke="#0284C7"
                      strokeWidth="2"
                    />
                    {/* vy vector */}
                    <line
                      x1={toSvgX(currentProjectile.x)}
                      y1={toSvgY(currentProjectile.y)}
                      x2={toSvgX(currentProjectile.x)}
                      y2={toSvgY(currentProjectile.y) - currentProjectile.vy * 1.4}
                      stroke="#DC2626"
                      strokeWidth="2"
                    />
                    <circle
                      cx={toSvgX(currentProjectile.x)}
                      cy={toSvgY(currentProjectile.y)}
                      r="7"
                      className="fill-slate-900 stroke-white dark:fill-emerald-400 dark:stroke-slate-950"
                      strokeWidth="2"
                    />
                  </g>
                </svg>
              </div>

              {/* Energy conservation bars */}
              <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3 dark:border-slate-800">
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/70">
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                    <span>Energi Kinetik (Eₖ)</span>
                    <span className="font-mono font-semibold text-sky-700 tabular-nums dark:text-sky-400">
                      {currentProjectile.ek.toFixed(1)} J
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className="h-full bg-sky-600 transition-all duration-75 dark:bg-sky-400"
                      style={{
                        width: `${Math.min(100, (currentProjectile.ek / Math.max(1, currentProjectile.em)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/70">
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                    <span>Energi Potensial (Eₚ)</span>
                    <span className="font-mono font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                      {currentProjectile.ep.toFixed(1)} J
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className="h-full bg-emerald-600 transition-all duration-75 dark:bg-emerald-400"
                      style={{
                        width: `${Math.min(100, (currentProjectile.ep / Math.max(1, currentProjectile.em)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/70">
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                    <span>Energi Mekanik Total</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                      {currentProjectile.em.toFixed(1)} J
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    Konstan (massa acuan 1 kg)
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeLab === 'gelombang' && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Gelombang Tali Stasioner & Tabung Resonansi Bunyi
                  </h3>
                  <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    v_tali = √(F/μ) · λ = v/f · Resonansi f_n
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAudioEnabled((prev) => !prev)}
                    aria-pressed={audioEnabled}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      audioEnabled
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {audioEnabled ? (
                      <>
                        <Volume2 className="h-3.5 w-3.5" />
                        Suara Aktif
                      </>
                    ) : (
                      <>
                        <VolumeX className="h-3.5 w-3.5" />
                        Putar Nada
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setWavePlaying((p) => !p)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    {wavePlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {wavePlaying ? 'Jeda' : 'Putar'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setWaveFreq(100);
                      setWaveAmpMm(18);
                      setStringTensionN(36);
                      setMediumLengthM(0.85);
                      setTubeType('tertutup');
                      setWavePhase(0);
                      setWavePlaying(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </button>
                </div>
              </div>

              {/* DUAL PHYSICS SVG STAGE: STRING WAVE + SOUND RESONANCE TUBE */}
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
                <svg
                  viewBox="0 0 640 370"
                  className="h-auto w-full"
                  role="img"
                  aria-label="Simulasi gelombang stasioner pada tali dan resonansi kolom udara"
                >
                  {/* --- TOP HALF: STRING WAVE (MELDE) --- */}
                  <text
                    x="24"
                    y="24"
                    className="fill-slate-700 font-sans text-[11px] font-semibold dark:fill-slate-300"
                  >
                    1. Gelombang Tali (Ujung Terikat · L = {mediumLengthM.toFixed(2)} m)
                  </text>
                  <text
                    x="616"
                    y="24"
                    textAnchor="end"
                    className={`font-mono text-[11px] font-semibold ${
                      waveMetrics.isStringResonant
                        ? 'fill-emerald-700 dark:fill-emerald-400'
                        : 'fill-slate-500 dark:fill-slate-400'
                    }`}
                  >
                    {waveMetrics.isStringResonant
                      ? `● RESONANSI TALI (Harmonik n=${waveMetrics.nearestStringN})`
                      : `Harmonik terdekat n=${waveMetrics.nearestStringN} (${waveMetrics.nearestStringFreq.toFixed(0)} Hz)`}
                  </text>

                  {/* Equilibrium centerline for string */}
                  <line
                    x1="56"
                    y1="96"
                    x2="584"
                    y2="96"
                    stroke="#94A3B8"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />

                  {/* Fixed boundary anchors */}
                  <rect x="44" y="64" width="12" height="64" rx="2" className="fill-slate-400 dark:fill-slate-600" />
                  <rect x="584" y="64" width="12" height="64" rx="2" className="fill-slate-400 dark:fill-slate-600" />

                  {(() => {
                    const startX = 56;
                    const endX = 584;
                    const spanX = endX - startX;
                    const baseY = 96;
                    const gainScale = 0.28 + 0.72 * waveMetrics.stringResonance;
                    const ampPx = (waveAmpMm / 30) * 44 * gainScale;
                    const kSpatial = (2 * Math.PI * mediumLengthM) / waveMetrics.lambdaString;

                    const envTop: string[] = [];
                    const envBot: string[] = [];
                    const stringPts: string[] = [];
                    const steps = 90;

                    for (let i = 0; i <= steps; i++) {
                      const frac = i / steps;
                      const x = startX + frac * spanX;
                      // Fixed-end standing-like superposition with traveling component when off-resonance
                      const spatialEnv = Math.sin(kSpatial * frac);
                      const travelingLeak =
                        (1 - waveMetrics.stringResonance) *
                        0.42 *
                        Math.sin(kSpatial * frac - wavePhase) *
                        Math.sin(Math.PI * frac);
                      const envY = Math.abs(spatialEnv) * ampPx;
                      const instY =
                        spatialEnv * ampPx * Math.cos(wavePhase) + travelingLeak * ampPx;

                      envTop.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${(baseY - envY).toFixed(1)}`);
                      envBot.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${(baseY + envY).toFixed(1)}`);
                      stringPts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${(baseY - instY).toFixed(1)}`);
                    }

                    // Compute node positions along string
                    const halfWaves = (2 * mediumLengthM) / waveMetrics.lambdaString;
                    const nodeDots: number[] = [];
                    const maxNodes = Math.min(10, Math.floor(halfWaves));
                    for (let m = 0; m <= maxNodes; m++) {
                      const frac = m / halfWaves;
                      if (frac >= 0 && frac <= 1.001) {
                        nodeDots.push(startX + Math.min(1, frac) * spanX);
                      }
                    }

                    return (
                      <g>
                        {/* Standing wave upper & lower envelope */}
                        <path
                          d={envTop.join(' ')}
                          fill="none"
                          stroke="#0EA5E9"
                          strokeOpacity="0.28"
                          strokeWidth="1.5"
                          strokeDasharray="3 3"
                        />
                        <path
                          d={envBot.join(' ')}
                          fill="none"
                          stroke="#0EA5E9"
                          strokeOpacity="0.28"
                          strokeWidth="1.5"
                          strokeDasharray="3 3"
                        />
                        {/* Active vibrating string */}
                        <path
                          d={stringPts.join(' ')}
                          fill="none"
                          stroke={waveMetrics.isStringResonant ? '#059669' : '#0284C7'}
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                        {/* Node markers */}
                        {nodeDots.map((nx, idx) => (
                          <circle
                            key={`node-${idx}`}
                            cx={nx}
                            cy={baseY}
                            r="3.2"
                            className="fill-amber-500 stroke-white dark:stroke-slate-950"
                            strokeWidth="1"
                          />
                        ))}
                      </g>
                    );
                  })()}

                  {/* Divider line */}
                  <line
                    x1="24"
                    y1="176"
                    x2="616"
                    y2="176"
                    className="stroke-slate-200 dark:stroke-slate-800"
                    strokeWidth="1"
                  />

                  {/* --- BOTTOM HALF: SOUND RESONANCE AIR COLUMN --- */}
                  <text
                    x="24"
                    y="202"
                    className="fill-slate-700 font-sans text-[11px] font-semibold dark:fill-slate-300"
                  >
                    2. Tabung Resonansi Bunyi ({tubeType === 'tertutup' ? 'Pipa Tertutup' : 'Pipa Terbuka'} · v = 340 m/s)
                  </text>
                  <text
                    x="616"
                    y="202"
                    textAnchor="end"
                    className={`font-mono text-[11px] font-semibold ${
                      waveMetrics.isSoundResonant
                        ? 'fill-amber-700 dark:fill-amber-400'
                        : 'fill-slate-500 dark:fill-slate-400'
                    }`}
                  >
                    {waveMetrics.isSoundResonant
                      ? `▲ RESONANSI BUNYI (Nada ke-${waveMetrics.nearestTubeK})`
                      : `Resonansi terdekat ${waveMetrics.nearestTubeFreq.toFixed(0)} Hz`}
                  </text>

                  {/* Speaker / Tuning fork source on left */}
                  <g>
                    <rect
                      x="38"
                      y="246"
                      width="20"
                      height="64"
                      rx="3"
                      className="fill-slate-700 dark:fill-slate-600"
                    />
                    <path
                      d="M58 256 L78 242 L78 314 L58 300 Z"
                      className="fill-sky-600 dark:fill-sky-500"
                    />
                    {/* Sound arcs pulsing */}
                    {[0, 1, 2].map((arc) => {
                      const pulse = ((wavePhase * 0.35 + arc * 0.33) % 1);
                      const arcX = 82 + pulse * 18;
                      return (
                        <path
                          key={`arc-${arc}`}
                          d={`M ${arcX} ${262 - pulse * 6} Q ${arcX + 8} 278 ${arcX} ${294 + pulse * 6}`}
                          fill="none"
                          stroke="#F59E0B"
                          strokeWidth="1.8"
                          strokeOpacity={(1 - pulse) * (0.4 + 0.6 * (waveAmpMm / 30))}
                        />
                      );
                    })}
                  </g>

                  {/* Air Column Glass Tube */}
                  <rect
                    x="104"
                    y="236"
                    width="476"
                    height="84"
                    rx="4"
                    fill={waveMetrics.isSoundResonant ? '#F59E0B' : '#0EA5E9'}
                    fillOpacity={waveMetrics.isSoundResonant ? 0.1 : 0.04}
                    className="stroke-slate-400 dark:stroke-slate-600"
                    strokeWidth="2"
                  />
                  {/* Right cap if closed tube */}
                  {tubeType === 'tertutup' ? (
                    <rect
                      x="576"
                      y="234"
                      width="12"
                      height="88"
                      rx="2"
                      className="fill-slate-700 dark:fill-slate-400"
                    />
                  ) : (
                    <line
                      x1="580"
                      y1="236"
                      x2="580"
                      y2="320"
                      stroke="#10B981"
                      strokeWidth="2"
                      strokeDasharray="4 4"
                    />
                  )}

                  {/* Acoustic Displacement / Pressure Standing Wave & Longitudinal Air Molecules */}
                  {(() => {
                    const tubeX = 104;
                    const tubeW = 472;
                    const tubeMidY = 278;
                    const ampScale =
                      (waveAmpMm / 30) * 30 * (0.3 + 0.7 * waveMetrics.soundResonance);
                    const kAir = (2 * Math.PI * mediumLengthM) / waveMetrics.lambdaSound;

                    const upperWave: string[] = [];
                    const lowerWave: string[] = [];
                    const steps = 84;
                    for (let i = 0; i <= steps; i++) {
                      const frac = i / steps;
                      const x = tubeX + frac * tubeW;
                      // Open-left (speaker), closed-right or open-right displacement envelope:
                      // If closed at right (x=L): displacement = 0 at right -> cos/sin shifted so |disp| at x=0 is antinode
                      const dispEnv =
                        tubeType === 'tertutup'
                          ? Math.cos(kAir * (1 - frac) - Math.PI / 2)
                          : Math.cos(kAir * frac);
                      const yOffset = dispEnv * ampScale * Math.cos(wavePhase);
                      upperWave.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${(tubeMidY - Math.abs(dispEnv) * ampScale).toFixed(1)}`);
                      lowerWave.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${(tubeMidY + yOffset).toFixed(1)}`);
                    }

                    // Oscillating longitudinal air particles inside tube
                    const cols = 18;
                    const rows = 3;
                    const particles: Array<{ cx: number; cy: number }> = [];
                    for (let r = 0; r < rows; r++) {
                      for (let c = 0; c < cols; c++) {
                        const frac = (c + 0.5) / cols;
                        const basePx = tubeX + frac * tubeW;
                        const dispEnv =
                          tubeType === 'tertutup'
                            ? Math.sin(kAir * (1 - frac))
                            : Math.cos(kAir * frac);
                        const dx = dispEnv * (ampScale * 0.45) * Math.cos(wavePhase);
                        particles.push({
                          cx: Math.max(tubeX + 6, Math.min(tubeX + tubeW - 6, basePx + dx)),
                          cy: 254 + r * 24,
                        });
                      }
                    }

                    return (
                      <g>
                        {particles.map((pt, i) => (
                          <circle
                            key={`air-${i}`}
                            cx={pt.cx}
                            cy={pt.cy}
                            r="2.4"
                            className={
                              waveMetrics.isSoundResonant
                                ? 'fill-amber-600 dark:fill-amber-400'
                                : 'fill-sky-600 dark:fill-sky-400'
                            }
                            fillOpacity="0.65"
                          />
                        ))}
                        <path
                          d={upperWave.join(' ')}
                          fill="none"
                          stroke="#D97706"
                          strokeOpacity="0.35"
                          strokeWidth="1.3"
                          strokeDasharray="3 3"
                        />
                        <path
                          d={lowerWave.join(' ')}
                          fill="none"
                          stroke={waveMetrics.isSoundResonant ? '#D97706' : '#0284C7'}
                          strokeWidth="2.2"
                        />
                      </g>
                    );
                  })()}

                  <text
                    x="340"
                    y="348"
                    textAnchor="middle"
                    className="fill-slate-500 font-mono text-[10px] dark:fill-slate-400"
                  >
                    f = {waveFreq} Hz · A = {waveAmpMm} mm · λ_tali = {waveMetrics.lambdaString.toFixed(2)} m · λ_bunyi = {waveMetrics.lambdaSound.toFixed(2)} m
                  </text>
                </svg>
              </div>

              {/* RESONANCE STATUS & TELEMETRY STRIP */}
              <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3 dark:border-slate-800">
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/70">
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                    <span>Resonansi Tali</span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        waveMetrics.isStringResonant
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {Math.round(waveMetrics.stringResonance * 100)}%
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className={`h-full transition-all duration-150 ${
                        waveMetrics.isStringResonant
                          ? 'bg-emerald-600 dark:bg-emerald-400'
                          : 'bg-sky-600 dark:bg-sky-400'
                      }`}
                      style={{ width: `${Math.round(waveMetrics.stringResonance * 100)}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/70">
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                    <span>Resonansi Bunyi</span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        waveMetrics.isSoundResonant
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {Math.round(waveMetrics.soundResonance * 100)}%
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className={`h-full transition-all duration-150 ${
                        waveMetrics.isSoundResonant
                          ? 'bg-amber-600 dark:bg-amber-400'
                          : 'bg-sky-600 dark:bg-sky-400'
                      }`}
                      style={{ width: `${Math.round(waveMetrics.soundResonance * 100)}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/70">
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                    <span>Taraf Intensitas Relatif</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                      {waveMetrics.soundIntensityRelDb} dB
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    {waveMetrics.isSoundResonant
                      ? 'Amplitudo akustik menguat maksimal'
                      : 'Amplitudo sesuai getaran sumber'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeLab === 'kimia' && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Bejana Reaksi Netralisasi & Skala pH
                  </h3>
                  <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    HCl(aq) + NaOH(aq) → NaCl(aq) + H₂O(l)
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ${
                    chemMetrics.stateTone === 'nominal'
                      ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : chemMetrics.stateTone === 'acid'
                      ? 'bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                      : 'bg-sky-50 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                  }`}
                >
                  {chemMetrics.stateTone === 'nominal' ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  )}
                  {chemMetrics.stateLabel}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-5 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-950">
                {/* Animated Beaker SVG */}
                <div className="flex flex-col items-center justify-center">
                  <svg viewBox="0 0 220 240" className="h-56 w-52" role="img" aria-label="Gelas kimia titrasi asam basa">
                    {/* Burette nozzle */}
                    <rect x="102" y="6" width="16" height="36" rx="2" className="fill-slate-300 dark:fill-slate-600" />
                    <path d="M106 42 L114 42 L110 54 Z" className="fill-slate-400 dark:fill-slate-500" />
                    {naohVol > 0 && (
                      <circle cx="110" cy="64" r="3.5" fill="#38BDF8" />
                    )}

                    {/* Beaker liquid */}
                    {(() => {
                      const fillRatio = Math.min(1, chemMetrics.totalVolMl / 110);
                      const liqHeight = Math.max(24, fillRatio * 118);
                      const liqY = 208 - liqHeight;
                      return (
                        <g>
                          <rect
                            x="54"
                            y={liqY}
                            width="112"
                            height={liqHeight}
                            rx="4"
                            fill={chemMetrics.liquidColor}
                            fillOpacity="0.82"
                            className="transition-all duration-200"
                          />
                          {/* H+ / OH- visual ion markers */}
                          <text
                            x="110"
                            y={liqY + liqHeight / 2 + 4}
                            textAnchor="middle"
                            className="fill-slate-900 font-mono text-xs font-bold"
                          >
                            pH {chemMetrics.pH.toFixed(2)}
                          </text>
                        </g>
                      );
                    })()}

                    {/* Glass outline */}
                    <path
                      d="M48 74 L52 210 Q52 216 58 216 L162 216 Q168 216 168 210 L172 74"
                      fill="none"
                      className="stroke-slate-700 dark:stroke-slate-400"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                    {/* Volume markings */}
                    <line x1="54" y1="175" x2="66" y2="175" className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="1.5" />
                    <line x1="54" y1="138" x2="66" y2="138" className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="1.5" />
                    <line x1="54" y1="100" x2="66" y2="100" className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="1.5" />
                    <text x="72" y="178" className="fill-slate-600 font-mono text-[9px] dark:fill-slate-300">30 mL</text>
                    <text x="72" y="141" className="fill-slate-600 font-mono text-[9px] dark:fill-slate-300">60 mL</text>
                    <text x="72" y="103" className="fill-slate-600 font-mono text-[9px] dark:fill-slate-300">90 mL</text>
                  </svg>
                  <p className="mt-1 font-mono text-xs text-slate-600 tabular-nums dark:text-slate-300">
                    Volume Total: {chemMetrics.totalVolMl} mL
                  </p>
                </div>

                {/* Live Titration Curve & pH Bar */}
                <div className="flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-200">
                      <span>Kurva Titrasi (HCl {hclVol} mL + NaOH)</span>
                      <span className="font-mono text-slate-500 dark:text-slate-400">0 – 14 pH</span>
                    </div>
                    <svg viewBox="0 0 260 150" className="mt-2 w-full rounded-md border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                      {/* Axis */}
                      <line x1="30" y1="15" x2="30" y2="128" stroke="#94A3B8" strokeWidth="1.2" />
                      <line x1="30" y1="128" x2="245" y2="128" stroke="#94A3B8" strokeWidth="1.2" />
                      {/* pH 7 neutral line */}
                      <line x1="30" y1="71.5" x2="245" y2="71.5" stroke="#10B981" strokeDasharray="3 3" />
                      <text x="24" y="75" textAnchor="end" className="fill-emerald-700 font-mono text-[9px] dark:fill-emerald-400">7</text>
                      <text x="24" y="20" textAnchor="end" className="fill-slate-400 font-mono text-[9px] dark:fill-slate-500">14</text>
                      <text x="24" y="130" textAnchor="end" className="fill-slate-400 font-mono text-[9px] dark:fill-slate-500">0</text>
                      {/* Titration curve */}
                      <path
                        d={(() => {
                          const pts: string[] = [];
                          for (let v = 0; v <= 60; v += 2) {
                            const mH = (hclVol / 1000) * 0.1;
                            const mOH = (v / 1000) * 0.1;
                            const volL = (hclVol + v) / 1000;
                            const d = mH - mOH;
                            let phVal = 7;
                            if (Math.abs(d) > 1e-7) {
                              phVal =
                                d > 0
                                  ? Math.max(0, -Math.log10(d / volL))
                                  : Math.min(14, 14 + Math.log10(Math.abs(d) / volL));
                            }
                            const px = 30 + (v / 60) * 210;
                            const py = 128 - (phVal / 14) * 112;
                            pts.push(`${v === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
                          }
                          return pts.join(' ');
                        })()}
                        fill="none"
                        stroke="#D97706"
                        strokeWidth="2"
                      />
                      {/* Current point */}
                      <circle
                        cx={30 + (naohVol / 60) * 210}
                        cy={128 - (chemMetrics.pH / 14) * 112}
                        r="4.5"
                        className="fill-slate-900 stroke-white dark:fill-amber-400 dark:stroke-slate-900"
                        strokeWidth="1.5"
                      />
                    </svg>
                  </div>

                  {/* Stoichiometry summary */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-md border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
                      <span className="block text-slate-500 dark:text-slate-400">Mol Awal H⁺</span>
                      <span className="mt-0.5 block font-mono font-semibold text-rose-700 tabular-nums dark:text-rose-400">
                        {chemMetrics.molHmmol.toFixed(2)} mmol
                      </span>
                    </div>
                    <div className="rounded-md border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
                      <span className="block text-slate-500 dark:text-slate-400">Mol Ditambah OH⁻</span>
                      <span className="mt-0.5 block font-mono font-semibold text-sky-700 tabular-nums dark:text-sky-400">
                        {chemMetrics.molOHmmol.toFixed(2)} mmol
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeLab === 'biologi' && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Sel Daun, Xilem-Floem & Laju Fotosintesis
                  </h3>
                  <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    6CO₂ + 6H₂O + Cahaya → C₆H₁₂O₆ + 6O₂
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ${
                    bioMetrics.statusType === 'nominal'
                      ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : bioMetrics.statusType === 'warn'
                      ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                      : 'bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                  }`}
                >
                  {bioMetrics.statusType === 'nominal' ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  )}
                  {bioMetrics.limitingFactor}
                </span>
              </div>

              <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                <svg viewBox="0 0 600 280" className="h-auto w-full" role="img" aria-label="Diagram interaktif fotosintesis dan transpor xilem floem">
                  {/* Sun intensity glow */}
                  <circle
                    cx="78"
                    cy="52"
                    r={16 + (lightIntensity / 100) * 16}
                    fill="#F59E0B"
                    fillOpacity={0.18 + (lightIntensity / 100) * 0.65}
                  />
                  <circle cx="78" cy="52" r="14" fill="#F59E0B" />
                  <text x="78" y="92" textAnchor="middle" className="fill-amber-700 font-mono text-[10px] font-semibold dark:fill-amber-400">
                    Cahaya {lightIntensity}%
                  </text>

                  {/* Photon rays to leaf */}
                  <line
                    x1="100"
                    y1="62"
                    x2="205"
                    y2="112"
                    stroke="#F59E0B"
                    strokeWidth={1 + (lightIntensity / 100) * 2.5}
                    strokeDasharray="6 4"
                    strokeOpacity={Math.max(0.15, lightIntensity / 100)}
                  />

                  {/* Plant Stem: Xylem (Blue) & Phloem (Gold) */}
                  <rect x="270" y="130" width="24" height="130" rx="4" className="fill-sky-100 dark:fill-sky-950" stroke="#0284C7" strokeWidth="1.5" />
                  <rect x="304" y="130" width="24" height="130" rx="4" className="fill-amber-100 dark:fill-amber-950" stroke="#D97706" strokeWidth="1.5" />
                  <text x="255" y="210" textAnchor="end" className="fill-sky-700 font-mono text-[10px] font-semibold dark:fill-sky-400">
                    Xilem (H₂O ↑)
                  </text>
                  <text x="342" y="210" textAnchor="start" className="fill-amber-700 font-mono text-[10px] font-semibold dark:fill-amber-400">
                    Floem (Glukosa ↓)
                  </text>

                  {/* Water molecules moving up Xylem */}
                  {[0, 1, 2, 3].map((i) => (
                    <circle
                      key={`xylem-${i}`}
                      cx="282"
                      cy={245 - i * 30}
                      r={2.5 + (bioMetrics.transpiration / 10) * 2}
                      fill="#0EA5E9"
                    />
                  ))}
                  {/* Sucrose molecules moving down Phloem */}
                  {[0, 1, 2].map((i) => (
                    <circle
                      key={`phloem-${i}`}
                      cx="316"
                      cy={155 + i * 36}
                      r={2 + (bioMetrics.rate / 30) * 3}
                      fill="#F59E0B"
                    />
                  ))}

                  {/* Leaf Chloroplast Canopy */}
                  <ellipse
                    cx="300"
                    cy="110"
                    rx="135"
                    ry="54"
                    fill={bioMetrics.statusType === 'alert' ? '#D97706' : '#10B981'}
                    fillOpacity={bioMetrics.statusType === 'alert' ? 0.25 : 0.22}
                    stroke={bioMetrics.statusType === 'alert' ? '#B45309' : '#059669'}
                    strokeWidth="2"
                  />
                  {/* Chloroplasts inside leaf */}
                  {[220, 265, 335, 380].map((cx, idx) => (
                    <ellipse
                      key={cx}
                      cx={cx}
                      cy={idx % 2 === 0 ? 102 : 120}
                      rx="16"
                      ry="9"
                      fill="#059669"
                      fillOpacity="0.85"
                    />
                  ))}
                  <text x="300" y="112" textAnchor="middle" className="fill-slate-900 font-sans text-xs font-semibold dark:fill-slate-100">
                    Kloroplas & Stomata Daun
                  </text>

                  {/* CO2 Intake */}
                  <text x="145" y="155" textAnchor="end" className="fill-slate-700 font-mono text-[11px] font-medium dark:fill-slate-300">
                    CO₂ masuk ({co2Ppm} ppm) →
                  </text>

                  {/* O2 Bubbles Released */}
                  {Array.from({ length: bioMetrics.o2Bubbles }).map((_, i) => (
                    <circle
                      key={`o2-${i}`}
                      cx={455 + (i % 4) * 22}
                      cy={44 + Math.floor(i / 4) * 24}
                      r="5"
                      fill="#38BDF8"
                      fillOpacity="0.7"
                      stroke="#0284C7"
                      strokeWidth="1"
                    />
                  ))}
                  <text x="515" y="138" textAnchor="middle" className="fill-sky-800 font-mono text-[11px] font-semibold dark:fill-sky-300">
                    O₂ dilepaskan ({bioMetrics.o2Bubbles} unit)
                  </text>
                </svg>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 dark:border-slate-800">
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/70">
                  <span className="text-xs text-slate-600 dark:text-slate-300">Laju Fotosintesis Bersih</span>
                  <p className="mt-1 font-mono text-xl font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                    {bioMetrics.rate.toFixed(1)} µmol O₂/m²·s
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/70">
                  <span className="text-xs text-slate-600 dark:text-slate-300">Laju Transpirasi Xilem</span>
                  <p className="mt-1 font-mono text-xl font-semibold text-sky-700 tabular-nums dark:text-sky-400">
                    {bioMetrics.transpiration.toFixed(1)} mmol H₂O/m²·s
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT ZONE: CONTROLS & CONCEPT DECK (35-40% -> 5 cols) */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          {activeLab === 'fisika' && (
            <div className="space-y-5">
              <div>
                <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Panel Parameter Fisika
                </h4>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Geser variabel awal dan amati perubahan puncak lintasan serta jangkauan horizontal.
                </p>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <label htmlFor="slider-v0">Kecepatan Awal (v₀)</label>
                  <span className="font-mono font-semibold text-sky-700 tabular-nums dark:text-sky-400">
                    {v0} m/s
                  </span>
                </div>
                <input
                  id="slider-v0"
                  type="range"
                  min={8}
                  max={36}
                  step={1}
                  value={v0}
                  onChange={(e) => {
                    setV0(Number(e.target.value));
                    setSimTime(0);
                  }}
                  className="mt-2 w-full accent-sky-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <label htmlFor="slider-angle">Sudut Elevasi (θ)</label>
                  <span className="font-mono font-semibold text-sky-700 tabular-nums dark:text-sky-400">
                    {angleDeg}°
                  </span>
                </div>
                <input
                  id="slider-angle"
                  type="range"
                  min={15}
                  max={80}
                  step={1}
                  value={angleDeg}
                  onChange={(e) => {
                    setAngleDeg(Number(e.target.value));
                    setSimTime(0);
                  }}
                  className="mt-2 w-full accent-sky-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <label htmlFor="slider-g">Percepatan Gravitasi (g)</label>
                  <span className="font-mono font-semibold text-sky-700 tabular-nums dark:text-sky-400">
                    {gravity.toFixed(1)} m/s²
                  </span>
                </div>
                <input
                  id="slider-g"
                  type="range"
                  min={1.6}
                  max={20}
                  step={0.2}
                  value={gravity}
                  onChange={(e) => {
                    setGravity(Number(e.target.value));
                    setSimTime(0);
                  }}
                  className="mt-2 w-full accent-sky-600"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[
                    { label: 'Bulan (1.6)', val: 1.6 },
                    { label: 'Bumi (9.8)', val: 9.8 },
                    { label: 'Kuat (15.0)', val: 15.0 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      onClick={() => {
                        setGravity(preset.val);
                        setSimTime(0);
                      }}
                      className={`rounded-md border px-2 py-1 text-xs font-medium transition-colors ${
                        Math.abs(gravity - preset.val) < 0.25
                          ? 'border-sky-600 bg-sky-50 text-sky-800 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-200'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/70">
                  <span className="text-slate-500 dark:text-slate-400">Waktu di Udara (t_total)</span>
                  <p className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {physicsMetrics.tTotal.toFixed(2)} s
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/70">
                  <span className="text-slate-500 dark:text-slate-400">Jangkauan Maksimum</span>
                  <p className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {physicsMetrics.xMax.toFixed(1)} m
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeLab === 'gelombang' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Panel Frekuensi, Amplitudo & Medium
                </h4>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Atur frekuensi dan amplitudo sumber untuk mencari titik resonansi gelombang tali
                  dan kolom udara bunyi.
                </p>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <label htmlFor="slider-wave-freq">Frekuensi Sumber (f)</label>
                  <span className="font-mono font-semibold text-sky-700 tabular-nums dark:text-sky-400">
                    {waveFreq} Hz
                  </span>
                </div>
                <input
                  id="slider-wave-freq"
                  type="range"
                  min={50}
                  max={500}
                  step={1}
                  value={waveFreq}
                  onChange={(e) => setWaveFreq(Number(e.target.value))}
                  className="mt-2 w-full accent-sky-600"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setWaveFreq(
                        Math.max(50, Math.min(500, Math.round(waveMetrics.f1String)))
                      )
                    }
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    Tali n=1 ({Math.round(waveMetrics.f1String)} Hz)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setWaveFreq(
                        Math.max(50, Math.min(500, Math.round(waveMetrics.f1String * 2)))
                      )
                    }
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    Tali n=2 ({Math.round(waveMetrics.f1String * 2)} Hz)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setWaveFreq(
                        Math.max(50, Math.min(500, Math.round(waveMetrics.f1Tube)))
                      )
                    }
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    Bunyi Nada Dasar ({Math.round(waveMetrics.f1Tube)} Hz)
                  </button>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <label htmlFor="slider-wave-amp">Amplitudo Getaran (A)</label>
                  <span className="font-mono font-semibold text-sky-700 tabular-nums dark:text-sky-400">
                    {waveAmpMm} mm
                  </span>
                </div>
                <input
                  id="slider-wave-amp"
                  type="range"
                  min={5}
                  max={30}
                  step={1}
                  value={waveAmpMm}
                  onChange={(e) => setWaveAmpMm(Number(e.target.value))}
                  className="mt-2 w-full accent-sky-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <label htmlFor="slider-string-tension">Tegangan Tali Melde (F)</label>
                  <span className="font-mono font-semibold text-sky-700 tabular-nums dark:text-sky-400">
                    {stringTensionN} N
                  </span>
                </div>
                <input
                  id="slider-string-tension"
                  type="range"
                  min={10}
                  max={80}
                  step={1}
                  value={stringTensionN}
                  onChange={(e) => setStringTensionN(Number(e.target.value))}
                  className="mt-2 w-full accent-sky-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <label htmlFor="slider-medium-len">Panjang Tali & Tabung (L)</label>
                  <span className="font-mono font-semibold text-sky-700 tabular-nums dark:text-sky-400">
                    {mediumLengthM.toFixed(2)} m
                  </span>
                </div>
                <input
                  id="slider-medium-len"
                  type="range"
                  min={0.5}
                  max={1.4}
                  step={0.05}
                  value={mediumLengthM}
                  onChange={(e) => setMediumLengthM(Number(e.target.value))}
                  className="mt-2 w-full accent-sky-600"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Jenis Tabung Resonansi Bunyi
                </span>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'tertutup', label: 'Pipa Tertutup' },
                      { id: 'terbuka', label: 'Pipa Terbuka' },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setTubeType(mode.id)}
                      className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        tubeType === mode.id
                          ? 'border-sky-600 bg-sky-50 text-sky-900 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-200'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/70">
                  <span className="text-slate-500 dark:text-slate-400">Cepat Rambat Tali</span>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {waveMetrics.vString.toFixed(1)} m/s
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/70">
                  <span className="text-slate-500 dark:text-slate-400">Panjang Gel. Tali</span>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {waveMetrics.lambdaString.toFixed(2)} m
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeLab === 'kimia' && (
            <div className="space-y-5">
              <div>
                <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Panel Parameter Titrasi Kimia
                </h4>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Campurkan larutan asam kuat HCl 0,1 M dengan basa kuat NaOH 0,1 M dan amati perubahan pH.
                </p>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <label htmlFor="slider-hcl">Volume Asam HCl (0,1 M)</label>
                  <span className="font-mono font-semibold text-amber-700 tabular-nums dark:text-amber-400">
                    {hclVol} mL
                  </span>
                </div>
                <input
                  id="slider-hcl"
                  type="range"
                  min={10}
                  max={50}
                  step={1}
                  value={hclVol}
                  onChange={(e) => setHclVol(Number(e.target.value))}
                  className="mt-2 w-full accent-amber-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <label htmlFor="slider-naoh">Volume Basa NaOH (0,1 M)</label>
                  <span className="font-mono font-semibold text-amber-700 tabular-nums dark:text-amber-400">
                    {naohVol} mL
                  </span>
                </div>
                <input
                  id="slider-naoh"
                  type="range"
                  min={0}
                  max={60}
                  step={1}
                  value={naohVol}
                  onChange={(e) => setNaohVol(Number(e.target.value))}
                  className="mt-2 w-full accent-amber-600"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Indikator Warna
                </span>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'universal' as const, label: 'Universal' },
                    { id: 'pp' as const, label: 'Fenolftalein' },
                    { id: 'lakmus' as const, label: 'Lakmus' },
                  ].map((ind) => (
                    <button
                      key={ind.id}
                      onClick={() => setIndicator(ind.id)}
                      className={`rounded-md border px-2 py-1.5 text-xs font-medium transition-colors ${
                        indicator === ind.id
                          ? 'border-amber-600 bg-amber-50 text-amber-900 dark:border-amber-500 dark:bg-amber-950/60 dark:text-amber-200'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      {ind.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-300">
                <span className="font-semibold text-slate-900 dark:text-slate-100">Catatan Stoikiometri: </span>
                Titik ekuivalen tercapai tepat ketika volume NaOH 0,1 M sama dengan {hclVol} mL
                (pH = 7,00). Saat ini pH terukur adalah{' '}
                <span className="font-mono font-semibold">{chemMetrics.pH.toFixed(2)}</span>.
              </div>
            </div>
          )}

          {activeLab === 'biologi' && (
            <div className="space-y-5">
              <div>
                <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Panel Faktor Pembatas Biologi
                </h4>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Sesuaikan cahaya, CO₂, dan suhu untuk menemukan kondisi optimum reaksi terang & siklus Calvin.
                </p>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <label htmlFor="slider-light">Intensitas Cahaya</label>
                  <span className="font-mono font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                    {lightIntensity} %
                  </span>
                </div>
                <input
                  id="slider-light"
                  type="range"
                  min={0}
                  max={100}
                  step={2}
                  value={lightIntensity}
                  onChange={(e) => setLightIntensity(Number(e.target.value))}
                  className="mt-2 w-full accent-emerald-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <label htmlFor="slider-co2">Konsentrasi CO₂</label>
                  <span className="font-mono font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                    {co2Ppm} ppm
                  </span>
                </div>
                <input
                  id="slider-co2"
                  type="range"
                  min={100}
                  max={1000}
                  step={25}
                  value={co2Ppm}
                  onChange={(e) => setCo2Ppm(Number(e.target.value))}
                  className="mt-2 w-full accent-emerald-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <label htmlFor="slider-temp">Suhu Lingkungan</label>
                  <span className="font-mono font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                    {tempC} °C
                  </span>
                </div>
                <input
                  id="slider-temp"
                  type="range"
                  min={10}
                  max={45}
                  step={1}
                  value={tempC}
                  onChange={(e) => setTempC(Number(e.target.value))}
                  className="mt-2 w-full accent-emerald-600"
                />
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-300">
                <span className="font-semibold text-slate-900 dark:text-slate-100">Hukum Faktor Pembatas Blackman: </span>
                Pada suhu 25–32 °C enzim RuBisCO bekerja optimum. Di atas 39 °C struktur tersier enzim
                mengalami denaturasi sehingga laju fiksasi karbon turun tajam.
              </div>
            </div>
          )}

          <button
            onClick={() => {
              if (activeLab === 'fisika') {
                onAskTutorFromLab(
                  `Saya baru mencoba Lab Fisika Gerak Parabola dengan parameter: kecepatan awal v₀ = ${v0} m/s, sudut elevasi θ = ${angleDeg}°, gravitasi g = ${gravity.toFixed(1)} m/s². Terukur tinggi maksimum ${physicsMetrics.hMax.toFixed(2)} m, waktu total ${physicsMetrics.tTotal.toFixed(2)} s, dan jarak mendatar ${physicsMetrics.xMax.toFixed(2)} m. Tolong jelaskan secara matematis mengapa nilai tersebut terjadi dan bagaimana perubahan energi kinetik dan potensialnya!`,
                  'fisika'
                );
              } else if (activeLab === 'gelombang') {
                onAskTutorFromLab(
                  `Saya baru menguji Lab Gelombang Tali & Resonansi Bunyi dengan frekuensi f = ${waveFreq} Hz, amplitudo A = ${waveAmpMm} mm, tegangan tali F = ${stringTensionN} N (μ = 0,001 kg/m), panjang L = ${mediumLengthM.toFixed(2)} m, dan jenis pipa organa ${tubeType}. Terukur cepat rambat tali ${waveMetrics.vString.toFixed(1)} m/s, λ_tali = ${waveMetrics.lambdaString.toFixed(2)} m, resonansi tali ${Math.round(waveMetrics.stringResonance * 100)}%, serta resonansi bunyi ${Math.round(waveMetrics.soundResonance * 100)}% (λ_bunyi = ${waveMetrics.lambdaSound.toFixed(2)} m). Tolong jelaskan bagaimana hukum Melde dan syarat resonansi kolom udara menghasilkan pola simpul dan perut tersebut!`,
                  'fisika'
                );
              } else if (activeLab === 'kimia') {
                onAskTutorFromLab(
                  `Saya sedang melakukan percobaan Lab Kimia Titrasi Asam-Basa: ${hclVol} mL larutan HCl 0,1 M dicampur dengan ${naohVol} mL larutan NaOH 0,1 M, menghasilkan pH terukur ${chemMetrics.pH.toFixed(2)} (${chemMetrics.stateLabel}). Tolong jelaskan perhitungan stoikiometri mol H⁺ dan OH⁻ dari percobaan ini langkah demi langkah!`,
                  'kimia'
                );
              } else {
                onAskTutorFromLab(
                  `Pada Lab Biologi Fotosintesis saya mengatur intensitas cahaya ${lightIntensity}%, konsentrasi CO₂ ${co2Ppm} ppm, dan suhu ${tempC} °C. Laju fotosintesis terukur ${bioMetrics.rate.toFixed(1)} µmol O₂/m²·s dengan status "${bioMetrics.limitingFactor}". Jelaskan mekanisme biokimia di tilakoid dan stroma yang memengaruhi hasil tersebut!`,
                  'biologi'
                );
              }
            }}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            <MessageSquareText className="h-4 w-4" />
            Analisis Hasil Lab dengan Guru IPA
          </button>
        </div>
      </div>
    </section>
  );
};
