import { useEffect, useState } from "react";
import { TuftePage } from "@/components/TufteShell";
import {
  calendarDay,
  dayIndex,
  DONE_COOKIE,
  nextMidnight,
  readCookie,
  readStart,
  START_COOKIE,
  writeCookie,
} from "@/lib/feelGood";
import "@/pages/FeelGoodApp.css";

const sources = import.meta.glob("../../../feel-good/day-*.md", {
  query: "?raw",
  import: "default",
  eager: true,
});
const prompts = Object.entries(sources)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([, source]) => {
    const blocks = (source as string).trim().split(/\n\s*\n/).slice(1);
    return {
      title: blocks.find((block) => block.startsWith("## "))?.slice(3) ?? "",
      blocks,
    };
  });

function Message({ blocks }: { blocks: string[] }) {
  return (
    <div className="feel-message">
      {blocks.map((block, index) => {
        if (block.startsWith("## ")) return <h2 key={index}>{block.slice(3)}</h2>;
        if (block.startsWith("- "))
          return (
            <ul key={index}>
              <li>{block.slice(2)}</li>
            </ul>
          );
        const numbered = block.match(/^(\d+)\. (.*)$/s);
        if (numbered)
          return (
            <ol key={index} start={Number(numbered[1])}>
              <li>{numbered[2]}</li>
            </ol>
          );
        return <p key={index}>{block}</p>;
      })}
    </div>
  );
}

export default function FeelGoodApp() {
  const [today, setToday] = useState(() => calendarDay());
  const [start, setStart] = useState(() => readStart());
  const [done, setDone] = useState(() => readCookie(DONE_COOKIE) === String(calendarDay()));
  const [browsing, setBrowsing] = useState<number | null>(null);
  const [cookieError, setCookieError] = useState(false);
  const current = dayIndex(start);
  const selected = browsing ?? current;

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Feel Good · 21-Day Cycle";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    setCookieError(
      !writeCookie(START_COOKIE, String(start), new Date(Date.now() + 365 * 86_400_000)),
    );
  }, [start]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const sync = () => {
      const now = new Date();
      const nextDay = calendarDay(now);
      if (nextDay !== today) setBrowsing(null);
      setToday(nextDay);
      setStart(readStart(now));
      setDone(readCookie(DONE_COOKIE) === String(nextDay));
      clearTimeout(timer);
      timer = setTimeout(sync, nextMidnight(now).getTime() - now.getTime() + 25);
    };
    sync();
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [today]);

  const complete = () => {
    const now = new Date();
    setToday(calendarDay(now));
    setCookieError(!writeCookie(DONE_COOKIE, String(calendarDay(now)), nextMidnight(now)));
    setDone(true);
  };

  const restart = () => {
    const now = new Date();
    const reset = calendarDay(now);
    setCookieError(
      !writeCookie(START_COOKIE, String(reset), new Date(now.getTime() + 365 * 86_400_000)),
    );
    writeCookie(DONE_COOKIE, "", new Date(0));
    setStart(reset);
    setToday(reset);
    setDone(false);
    setBrowsing(null);
  };

  return (
    <TuftePage
      plate={`Plate II · Day ${String(current + 1).padStart(2, "0")} of 21`}
      title="Feel Good"
      subtitle="Twenty-one daily practices for quiet self-regard. One reading per calendar day, advancing at local midnight."
      topRight={
        <button type="button" className="vdqi-btn vdqi-btn-subtle" onClick={restart}>
          Restart at Day 1
        </button>
      }
      colophon={
        <>
          <span>Progress stored locally via browser cookies · Daily completion resets at 00:00 local time.</span>
          <span className="vdqi-mono">
            Cycle position {current + 1}/21 ({Math.round(((current + 1) / 21) * 100)}%)
          </span>
        </>
      }
    >
      {cookieError && (
        <p role="alert" className="feel-warning">
          Cookies are unavailable. Your progress may not persist after you leave this page.
        </p>
      )}

      {/* 21-Day Linear Cycle Rug */}
      <div className="feel-rug" aria-hidden="true">
        {prompts.map((_, i) => (
          <span
            key={i}
            className={
              i === current
                ? done
                  ? "feel-rug-done"
                  : "feel-rug-today"
                : i < current
                  ? "feel-rug-past"
                  : "feel-rug-future"
            }
          />
        ))}
      </div>

      <div className="vdqi-grid">
        <article className="feel-reading" aria-label={`Day ${selected + 1} prompt`}>
          <div className="feel-reading-meta">
            <span className="vdqi-mono">
              DAY {String(selected + 1).padStart(2, "0")} / 21
            </span>
            <span className="italic">
              {selected === current ? "Today’s practice" : "Reading from archive"}
            </span>
          </div>

          <Message blocks={prompts[selected].blocks} />

          <footer className="feel-reading-footer">
            {selected === current ? (
              <>
                <p className="feel-prompt-note">
                  Carry this thought with you. Tonight, take a moment to notice how it shaped your
                  day.
                </p>
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    className={`vdqi-btn ${done ? "feel-btn-done" : "vdqi-btn-primary"}`}
                    onClick={complete}
                    disabled={done}
                  >
                    {done ? "✓ Taken in today" : "Mark today’s moment complete"}
                  </button>
                  <span className="feel-status" role="status">
                    {done
                      ? "Done for today. Next reading unlocks at midnight."
                      : "No rush. This moment is yours."}
                  </span>
                </div>
              </>
            ) : (
              <button
                type="button"
                className="vdqi-btn"
                onClick={() => setBrowsing(null)}
              >
                Return to Day {current + 1} (today)
              </button>
            )}
          </footer>
        </article>

        <aside className="vdqi-sidenote">
          <p className="vdqi-kicker">Three-Week Cycle Matrix</p>
          <p style={{ marginTop: 0 }}>
            Select any day to read ahead or revisit without altering your position. The underlined
            cell marks today.
          </p>

          <div className="feel-matrix" role="group" aria-label="Browse all 21 daily messages">
            {[0, 1, 2].map((week) => (
              <div key={week} className="feel-matrix-row">
                <span className="vdqi-mono feel-week-label">W{week + 1}</span>
                {prompts.slice(week * 7, week * 7 + 7).map((prompt, offset) => {
                  const index = week * 7 + offset;
                  const isToday = index === current;
                  const isSelected = index === selected;
                  const isPast = index < current;
                  return (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setBrowsing(index)}
                      aria-label={`Day ${index + 1}: ${prompt.title}`}
                      aria-pressed={isSelected}
                      className={`feel-day-cell ${isSelected ? "is-selected" : ""} ${isToday ? "is-today" : ""} ${isPast ? "is-past" : ""}`}
                    >
                      {index + 1}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          <p className="feel-matrix-legend">
            <span>
              <i className="legend-mark legend-today" /> Today{done ? " (completed)" : ""}
            </span>
            <span>
              <i className="legend-mark legend-selected" /> Viewing
            </span>
          </p>

          <hr className="vdqi-rule" />

          <blockquote className="feel-epigraph">
            “You don’t have to become someone else to be worth caring for.”
          </blockquote>
        </aside>
      </div>
    </TuftePage>
  );
}
