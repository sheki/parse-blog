import { useCallback, useEffect, useRef, useState } from "react";
import { TuftePage } from "@/components/TufteShell";
import { exercises } from "@/data/stretches";
import {
  generateWorkout,
  SLOTS_PER_WORKOUT,
  type Slot,
  SWITCH_SECONDS,
  WORK_SECONDS,
} from "@/lib/workout";

type Phase = "idle" | "running" | "done";
type PhaseKind = "work" | "switch";

const RADIO_URL = "https://stream.wqxr.org/wqxr";
const MUSIC_KEY = "stretches.music";
const SLOT_SECONDS = WORK_SECONDS + SWITCH_SECONDS;
const TOTAL_SECONDS = SLOTS_PER_WORKOUT * SLOT_SECONDS;

function assetUrl(path: string): string {
  return `${import.meta.env.BASE_URL}${path}`;
}

function formatMMSS(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function StretchesApp() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotIndex, setSlotIndex] = useState(0);
  const [phaseKind, setPhaseKind] = useState<PhaseKind>("work");
  const [secondsLeft, setSecondsLeft] = useState(WORK_SECONDS);
  const [musicOn, setMusicOn] = useState<boolean>(() => {
    try {
      return localStorage.getItem(MUSIC_KEY) === "1";
    } catch {
      return false;
    }
  });

  interface QueuedCue {
    url: string;
    onDone?: (completed: boolean) => void;
  }

  const radioRef = useRef<HTMLAudioElement | null>(null);
  const cueRef = useRef<HTMLAudioElement | null>(null);
  const cueQueueRef = useRef<QueuedCue[]>([]);
  const cuePlayingRef = useRef(false);
  const radioWasPlayingRef = useRef(false);
  const stoppedRef = useRef(false);
  const tickerRef = useRef<number | null>(null);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "10-Minute Stretch Break";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const drainCues = useCallback(() => {
    const cue = cueRef.current;
    if (!cue) return;
    const next = cueQueueRef.current.shift();
    if (!next) {
      cuePlayingRef.current = false;
      if (radioWasPlayingRef.current && radioRef.current && radioRef.current.paused) {
        radioRef.current.play().catch(() => {});
      }
      return;
    }
    if (!cuePlayingRef.current) {
      const r = radioRef.current;
      radioWasPlayingRef.current = !!r && !r.paused;
      if (radioWasPlayingRef.current) r!.pause();
    }
    cuePlayingRef.current = true;

    const finish = () => {
      cue.removeEventListener("ended", finish);
      cue.removeEventListener("error", finish);
      next.onDone?.(true);
      drainCues();
    };
    cue.addEventListener("ended", finish, { once: true });
    cue.addEventListener("error", finish, { once: true });
    cue.src = next.url;
    cue.currentTime = 0;
    cue.play().catch(() => finish());
  }, []);

  const playCue = useCallback(
    (path: string) => {
      cueQueueRef.current.push({ url: assetUrl(path) });
      if (!cuePlayingRef.current) drainCues();
    },
    [drainCues],
  );

  const playCueAndWait = useCallback(
    (path: string): Promise<boolean> => {
      return new Promise((resolve) => {
        cueQueueRef.current.push({ url: assetUrl(path), onDone: resolve });
        if (!cuePlayingRef.current) drainCues();
      });
    },
    [drainCues],
  );

  const clearCueQueue = useCallback(() => {
    for (const q of cueQueueRef.current) q.onDone?.(false);
    cueQueueRef.current = [];
    cuePlayingRef.current = false;
    if (cueRef.current) {
      try {
        cueRef.current.pause();
      } catch {
        /* noop */
      }
    }
  }, []);

  const stop = useCallback(() => {
    stoppedRef.current = true;
    clearCueQueue();
    const r = radioRef.current;
    if (r) {
      r.pause();
      r.removeAttribute("src");
      r.load();
    }
    if (tickerRef.current !== null) {
      window.clearTimeout(tickerRef.current);
      tickerRef.current = null;
    }
    setPhase("idle");
    setSlotIndex(0);
    setPhaseKind("work");
    setSecondsLeft(WORK_SECONDS);
  }, [clearCueQueue]);

  const runPhase = useCallback(
    (kind: PhaseKind, seconds: number, onDone: () => void) => {
      const start = performance.now();
      const total = seconds * 1000;
      const fired = new Set<string>();

      const tick = () => {
        if (stoppedRef.current) return;
        const elapsed = performance.now() - start;
        const remaining = Math.max(0, total - elapsed);
        const secsLeft = Math.ceil(remaining / 1000);
        setSecondsLeft(secsLeft);

        if (kind === "work") {
          const words: Record<number, string> = { 3: "three", 2: "two", 1: "one" };
          for (const n of [3, 2, 1]) {
            const key = `c${n}`;
            if (!fired.has(key) && secsLeft === n) {
              fired.add(key);
              playCue(`stretches/audio/cue_${words[n]}.mp3`);
            }
          }
        }

        if (remaining <= 0) {
          onDone();
          return;
        }
        tickerRef.current = window.setTimeout(tick, 100);
      };
      tick();
    },
    [playCue],
  );

  const runSlot = useCallback(
    async (workout: Slot[], i: number): Promise<void> => {
      if (stoppedRef.current) return;
      if (i >= workout.length) {
        for (const q of cueQueueRef.current) q.onDone?.(false);
        cueQueueRef.current = [];
        playCue("stretches/audio/cue_done.mp3");
        if (radioRef.current) radioRef.current.pause();
        setPhase("done");
        return;
      }
      const slot = workout[i];
      setSlotIndex(i);
      setPhaseKind("work");
      setSecondsLeft(WORK_SECONDS);

      const isPairContinuation =
        slot.side === "right" && i > 0 && workout[i - 1].slug === slot.slug;
      const announcement = isPairContinuation
        ? "stretches/audio/cue_switch_sides.mp3"
        : slot.audioPath;

      const completed = await playCueAndWait(announcement);
      if (stoppedRef.current || !completed) return;

      await new Promise<void>((resolve) => {
        runPhase("work", WORK_SECONDS, resolve);
      });
      if (stoppedRef.current) return;

      if (i < workout.length - 1) {
        setPhaseKind("switch");
        setSecondsLeft(SWITCH_SECONDS);
        await new Promise<void>((resolve) => {
          runPhase("switch", SWITCH_SECONDS, resolve);
        });
        if (stoppedRef.current) return;
      }

      runSlot(workout, i + 1);
    },
    [playCue, playCueAndWait, runPhase],
  );

  const start = useCallback(() => {
    stoppedRef.current = false;
    cueQueueRef.current = [];
    cuePlayingRef.current = false;

    const workout = generateWorkout();
    setSlots(workout);
    setPhase("running");

    if (musicOn && radioRef.current) {
      radioRef.current.src = RADIO_URL;
      radioRef.current.volume = 0.55;
      radioRef.current.play().catch((e) => console.warn("radio play deferred:", e));
    } else if (radioRef.current) {
      radioRef.current.removeAttribute("src");
      radioRef.current.load();
    }

    runSlot(workout, 0);
  }, [musicOn, runSlot]);

  useEffect(() => {
    return () => {
      stoppedRef.current = true;
      if (tickerRef.current !== null) window.clearTimeout(tickerRef.current);
    };
  }, []);

  const toggleMusic = (checked: boolean) => {
    setMusicOn(checked);
    try {
      localStorage.setItem(MUSIC_KEY, checked ? "1" : "0");
    } catch {
      /* noop */
    }
  };

  const current = slots[slotIndex];
  const next = slots[slotIndex + 1];

  const elapsedInSlot =
    phase === "done"
      ? SLOT_SECONDS
      : phase === "idle"
        ? 0
        : phaseKind === "work"
          ? WORK_SECONDS - secondsLeft
          : WORK_SECONDS + (SWITCH_SECONDS - secondsLeft);

  const totalElapsed =
    phase === "done"
      ? TOTAL_SECONDS
      : phase === "idle"
        ? 0
        : Math.min(TOTAL_SECONDS, slotIndex * SLOT_SECONDS + Math.max(0, elapsedInSlot));

  return (
    <TuftePage
      plate="Plate V · Mobility Protocol"
      title="10-Minute Stretch Break"
      subtitle="Ten randomized 60-second intervals (55 seconds work, 5 seconds transition) guided by spoken audio cues."
      topRight={
        phase === "running" ? (
          <button type="button" className="vdqi-btn vdqi-btn-subtle" onClick={stop}>
            Stop Session
          </button>
        ) : null
      }
      colophon={
        <>
          <span>Pool of {exercises.length} movements · Paired stretches automatically occupy consecutive Left/Right slots.</span>
          <span className="vdqi-mono">600s · 55/5 cadence</span>
        </>
      }
    >
      {/* Proportional 600-second Timeline Strip */}
      <section aria-label="10-minute session timeline" className="mb-8">
        <div className="flex items-baseline justify-between mb-2">
          <p className="vdqi-kicker" style={{ margin: 0 }}>
            Fig. 1 — Session Cadence (0:00 – 10:00)
          </p>
          <span className="vdqi-mono text-[0.84rem]" style={{ color: "var(--vdqi-ink-2)" }}>
            {formatMMSS(totalElapsed)} / {formatMMSS(TOTAL_SECONDS)}
          </span>
        </div>

        <svg viewBox="0 0 800 44" className="w-full h-auto block" role="img" aria-label="Proportional 10-slot interval timeline">
          {Array.from({ length: SLOTS_PER_WORKOUT }, (_, i) => {
            const slotX = i * 80;
            const workW = (WORK_SECONDS / SLOT_SECONDS) * 80;
            const switchW = (SWITCH_SECONDS / SLOT_SECONDS) * 80;
            const isPast = phase === "done" || (phase === "running" && i < slotIndex);
            const isCurrent = phase === "running" && i === slotIndex;
            const workFill = isPast
              ? "#111111"
              : isCurrent && phaseKind === "work"
                ? "#9e2a2b"
                : isCurrent && phaseKind === "switch"
                  ? "#111111"
                  : "#e6e1d3";
            const switchFill = isPast
              ? "#8f621f"
              : isCurrent && phaseKind === "switch"
                ? "#9e2a2b"
                : "#f2efe4";
            return (
              <g key={i}>
                <rect x={slotX} y="10" width={workW - 1} height="10" fill={workFill} />
                {i < SLOTS_PER_WORKOUT - 1 && (
                  <rect x={slotX + workW} y="10" width={switchW - 1} height="10" fill={switchFill} />
                )}
                <text
                  x={slotX + 2}
                  y="36"
                  fontSize="9.5"
                  fill={isCurrent ? "#9e2a2b" : "#706c62"}
                  fontFamily="var(--font-mono)"
                >
                  {i}:00
                </text>
              </g>
            );
          })}
          {/* Live cursor */}
          {phase === "running" && (
            <line
              x1={(totalElapsed / TOTAL_SECONDS) * 800}
              y1="4"
              x2={(totalElapsed / TOTAL_SECONDS) * 800}
              y2="26"
              stroke="#9e2a2b"
              strokeWidth="1.8"
            />
          )}
        </svg>
      </section>

      <div className="vdqi-grid">
        {/* Main Column */}
        <div>
          {phase === "idle" && (
            <section>
              <div className="vdqi-stats">
                <div>
                  <span className="vdqi-stat-label">Duration</span>
                  <span className="vdqi-stat-value vdqi-mono">10:00</span>
                </div>
                <div>
                  <span className="vdqi-stat-label">Intervals</span>
                  <span className="vdqi-stat-value vdqi-mono">{SLOTS_PER_WORKOUT}</span>
                </div>
                <div>
                  <span className="vdqi-stat-label">Work / Switch</span>
                  <span className="vdqi-stat-value vdqi-mono">
                    {WORK_SECONDS}s / {SWITCH_SECONDS}s
                  </span>
                </div>
                <div>
                  <span className="vdqi-stat-label">Movement Pool</span>
                  <span className="vdqi-stat-value vdqi-mono">{exercises.length}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5 my-6">
                <button type="button" onClick={start} className="vdqi-btn vdqi-btn-primary px-7 py-2.5 text-[1.08rem]">
                  Start Workout
                </button>
                <label className="inline-flex items-center gap-2.5 cursor-pointer select-none text-[1rem]">
                  <input
                    type="checkbox"
                    checked={musicOn}
                    onChange={(e) => toggleMusic(e.target.checked)}
                    className="h-4 w-4 accent-[#111111]"
                  />
                  <span>Play WQXR classical stream in background</span>
                </label>
              </div>

              <hr className="vdqi-rule" />
              <p className="vdqi-kicker">Exercise Pool ({exercises.length} movements)</p>
              <table className="vdqi-table" style={{ fontSize: "0.95rem" }}>
                <thead>
                  <tr>
                    <th>Movement</th>
                    <th>Description</th>
                    <th className="num" style={{ width: "76px" }}>Sides</th>
                  </tr>
                </thead>
                <tbody>
                  {exercises.map((ex) => (
                    <tr key={ex.slug}>
                      <td className="font-medium whitespace-nowrap">{ex.name}</td>
                      <td style={{ color: "var(--vdqi-ink-2)" }}>{ex.description}</td>
                      <td className="num vdqi-mono" style={{ color: "var(--vdqi-muted)" }}>
                        {ex.pair ? "L + R" : "Single"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {phase === "running" && current && (
            <section aria-live="polite">
              <div
                className="py-6 mb-8"
                style={{
                  borderTop: "2px solid var(--vdqi-ink)",
                  borderBottom: "1px solid var(--vdqi-rule)",
                }}
              >
                <div className="flex items-baseline justify-between gap-4">
                  <span
                    className="vdqi-kicker"
                    style={{
                      margin: 0,
                      color: phaseKind === "switch" ? "var(--vdqi-red)" : "var(--vdqi-muted)",
                    }}
                  >
                    {phaseKind === "switch"
                      ? `Transition to Slot ${slotIndex + 2}`
                      : `Slot ${String(slotIndex + 1).padStart(2, "0")} of ${slots.length}${current.side ? ` · ${current.side.toUpperCase()} SIDE` : ""}`}
                  </span>
                  <span className="vdqi-mono text-[0.85rem]" style={{ color: "var(--vdqi-muted)" }}>
                    {phaseKind === "work" ? "Work" : "Switch"}
                  </span>
                </div>

                <div className="flex flex-wrap items-baseline gap-x-8 gap-y-2 mt-2">
                  <div
                    className="vdqi-mono font-medium leading-none"
                    style={{
                      fontSize: "clamp(4.2rem, 11vw, 6.2rem)",
                      color:
                        phaseKind === "switch" || secondsLeft <= 3
                          ? "var(--vdqi-red)"
                          : "var(--vdqi-ink)",
                    }}
                  >
                    {String(secondsLeft).padStart(2, "0")}
                  </div>
                  <div className="flex-1 min-w-[220px]">
                    <h2 className="text-[2rem] font-normal leading-tight m-0">
                      {phaseKind === "switch" && next
                        ? `Prepare: ${next.name}${next.side ? ` (${next.side})` : ""}`
                        : current.name}
                    </h2>
                    <p className="mt-2 mb-0 text-[1.1rem]" style={{ color: "var(--vdqi-ink-2)" }}>
                      {phaseKind === "switch" && next ? next.description : current.description}
                    </p>
                  </div>
                </div>
              </div>

              {/* Full 10-slot generated schedule table */}
              <p className="vdqi-kicker">Table 1 — Active 10-Slot Sequence</p>
              <table className="vdqi-table">
                <thead>
                  <tr>
                    <th style={{ width: "54px" }}>Slot</th>
                    <th style={{ width: "74px" }}>Start</th>
                    <th>Movement</th>
                    <th className="num" style={{ width: "74px" }}>Side</th>
                  </tr>
                </thead>
                <tbody>
                  {slots.map((s, i) => {
                    const isCur = i === slotIndex;
                    const isPast = i < slotIndex;
                    return (
                      <tr
                        key={i}
                        style={{
                          background: isCur ? "var(--vdqi-surface)" : "transparent",
                          color: isPast ? "var(--vdqi-muted)" : "var(--vdqi-ink)",
                        }}
                      >
                        <td
                          className="vdqi-mono"
                          style={{ color: isCur ? "var(--vdqi-red)" : "var(--vdqi-muted)" }}
                        >
                          {String(i + 1).padStart(2, "0")}
                        </td>
                        <td className="vdqi-mono">{formatMMSS(i * SLOT_SECONDS)}</td>
                        <td style={{ fontWeight: isCur ? 600 : 400 }}>{s.name}</td>
                        <td className="num vdqi-mono" style={{ color: isCur ? "var(--vdqi-red)" : "var(--vdqi-muted)" }}>
                          {s.side ? s.side.toUpperCase() : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
          )}

          {phase === "done" && (
            <section className="py-8" style={{ borderTop: "2px solid var(--vdqi-ink)" }}>
              <p className="vdqi-kicker" style={{ color: "var(--vdqi-green)" }}>
                Protocol Complete
              </p>
              <h2 className="text-[2.1rem] font-normal mt-1 mb-3">Ten minutes completed.</h2>
              <p className="mb-6" style={{ color: "var(--vdqi-ink-2)" }}>
                All {slots.length} intervals finished ({SLOTS_PER_WORKOUT * WORK_SECONDS} seconds of
                active stretching).
              </p>
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={start} className="vdqi-btn vdqi-btn-primary">
                  Start Another Sequence
                </button>
                <button type="button" onClick={stop} className="vdqi-btn">
                  Return to Overview
                </button>
              </div>
            </section>
          )}
        </div>

        {/* Sidenote Column */}
        <aside className="vdqi-sidenote">
          <p className="vdqi-kicker">Audio Protocol</p>
          <p style={{ marginTop: 0 }}>
            Spoken cues announce each stretch, side switches, and the final{" "}
            <span className="vdqi-mono">3 · 2 · 1</span> countdown of every 55-second work block.
            When background radio is enabled, WQXR pauses automatically during each spoken cue and
            resumes afterward.
          </p>
          {phase === "running" && next && (
            <>
              <hr className="vdqi-rule" />
              <p className="vdqi-kicker">Up Next (Slot {slotIndex + 2})</p>
              <p className="font-medium m-0" style={{ color: "var(--vdqi-ink)" }}>
                {next.name}
                {next.side ? ` · ${next.side}` : ""}
              </p>
              <p className="mt-1 mb-0">{next.description}</p>
            </>
          )}
        </aside>
      </div>

      <audio ref={radioRef} preload="none" crossOrigin="anonymous" />
      <audio ref={cueRef} preload="auto" />
    </TuftePage>
  );
}
