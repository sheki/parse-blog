import { useEffect, useMemo, useState } from "react";
import { busSchedule } from "@/data/busSchedule";
import { TuftePage } from "@/components/TufteShell";

type ScheduleKind = "weekday" | "weekend";

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function formatClock(date: Date): string {
  const h = String(date.getHours()).padStart(2, "0");
  const m = String(date.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

function formatWait(deltaMin: number): string {
  if (deltaMin <= 0) return "now";
  if (deltaMin < 60) return `in ${deltaMin} min`;
  const h = Math.floor(deltaMin / 60);
  const m = deltaMin % 60;
  return m === 0 ? `in ${h}h` : `in ${h}h ${m}m`;
}

function groupByHour(times: string[]): Array<{ hour: string; minutes: Array<{ time: string; min: string }> }> {
  const map = new Map<string, Array<{ time: string; min: string }>>();
  for (const t of times) {
    const [h, m] = t.split(":");
    const list = map.get(h) ?? [];
    list.push({ time: t, min: m });
    map.set(h, list);
  }
  return Array.from(map.entries()).map(([hour, minutes]) => ({ hour, minutes }));
}

function isWeekendDate(d: Date): boolean {
  const day = d.getDay();
  return day === 0 || day === 6;
}

const DAY_START = 6 * 60; // 06:00
const DAY_END = 23 * 60; // 23:00
const DAY_SPAN = DAY_END - DAY_START;

const BusApp = () => {
  const [now, setNow] = useState<Date>(() => new Date());
  const todayKind: ScheduleKind = isWeekendDate(now) ? "weekend" : "weekday";
  const [scheduleKind, setScheduleKind] = useState<ScheduleKind>(todayKind);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "West Oakland Bus Timetable";
    const interval = window.setInterval(() => setNow(new Date()), 15_000);
    return () => {
      document.title = previousTitle;
      window.clearInterval(interval);
    };
  }, []);

  const currentTime = formatClock(now);
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const fromList =
    scheduleKind === "weekend"
      ? busSchedule.fromWestOaklandBartWeekend
      : busSchedule.fromWestOaklandBartWeekday;
  const toList =
    scheduleKind === "weekend"
      ? busSchedule.toWestOaklandBartWeekends
      : busSchedule.toWestOaklandBartWeekday;

  const nextFrom = useMemo(
    () => fromList.filter((t) => t >= currentTime).slice(0, 3),
    [fromList, currentTime],
  );
  const nextTo = useMemo(
    () => toList.filter((t) => t >= currentTime).slice(0, 3),
    [toList, currentTime],
  );

  const nextFromSet = useMemo(() => new Set(nextFrom), [nextFrom]);
  const nextToSet = useMemo(() => new Set(nextTo), [nextTo]);

  const fromGrouped = useMemo(() => groupByHour(fromList), [fromList]);
  const toGrouped = useMemo(() => groupByHour(toList), [toList]);
  const allHours = useMemo(() => {
    const set = new Set<string>([
      ...fromGrouped.map((g) => g.hour),
      ...toGrouped.map((g) => g.hour),
    ]);
    return Array.from(set).sort();
  }, [fromGrouped, toGrouped]);

  const fromByHour = useMemo(
    () => new Map(fromGrouped.map((g) => [g.hour, g.minutes])),
    [fromGrouped],
  );
  const toByHour = useMemo(
    () => new Map(toGrouped.map((g) => [g.hour, g.minutes])),
    [toGrouped],
  );

  const xPos = (mins: number) => {
    const clamped = Math.max(DAY_START, Math.min(DAY_END, mins));
    return 44 + ((clamped - DAY_START) / DAY_SPAN) * 872;
  };

  const nowInRange = currentMinutes >= DAY_START && currentMinutes <= DAY_END;
  const remainingFromCount = fromList.filter((t) => t >= currentTime).length;
  const remainingToCount = toList.filter((t) => t >= currentTime).length;

  return (
    <TuftePage
      plate="Plate IV · Transit Schedule"
      title="West Oakland BART Bus Timetable"
      subtitle="Opposing daily departures plotted on a common 24-hour axis, with exact countdowns and full hour–minute service table."
      topRight={
        <div className="inline-flex items-center gap-1" role="group" aria-label="Schedule type">
          <button
            type="button"
            className={`vdqi-btn vdqi-btn-subtle ${scheduleKind === "weekday" ? "vdqi-btn-active" : ""}`}
            onClick={() => setScheduleKind("weekday")}
          >
            Weekday{todayKind === "weekday" ? " · Today" : ""}
          </button>
          <button
            type="button"
            className={`vdqi-btn vdqi-btn-subtle ${scheduleKind === "weekend" ? "vdqi-btn-active" : ""}`}
            onClick={() => setScheduleKind("weekend")}
          >
            Weekend{todayKind === "weekend" ? " · Today" : ""}
          </button>
        </div>
      }
      colophon={
        <>
          <span>All times 24-hour local · Headways range 28–34 min across {fromList.length} daily runs per direction.</span>
          <span className="vdqi-mono">Clock {currentTime}</span>
        </>
      }
    >
      {/* Key Telemetry Strip */}
      <div className="vdqi-stats">
        <div>
          <span className="vdqi-stat-label">Local Time</span>
          <span className="vdqi-stat-value vdqi-mono">{currentTime}</span>
        </div>
        <div>
          <span className="vdqi-stat-label">Next From BART</span>
          <span className="vdqi-stat-value" style={{ color: "var(--vdqi-blue)" }}>
            {nextFrom[0] ? (
              <>
                <span className="vdqi-mono">{nextFrom[0]}</span>{" "}
                <span style={{ fontSize: "0.95rem", color: "var(--vdqi-ink-2)" }}>
                  ({formatWait(parseMinutes(nextFrom[0]) - currentMinutes)})
                </span>
              </>
            ) : (
              <span style={{ fontSize: "1.1rem", color: "var(--vdqi-muted)" }}>Service ended</span>
            )}
          </span>
        </div>
        <div>
          <span className="vdqi-stat-label">Next To BART</span>
          <span className="vdqi-stat-value" style={{ color: "var(--vdqi-green)" }}>
            {nextTo[0] ? (
              <>
                <span className="vdqi-mono">{nextTo[0]}</span>{" "}
                <span style={{ fontSize: "0.95rem", color: "var(--vdqi-ink-2)" }}>
                  ({formatWait(parseMinutes(nextTo[0]) - currentMinutes)})
                </span>
              </>
            ) : (
              <span style={{ fontSize: "1.1rem", color: "var(--vdqi-muted)" }}>Service ended</span>
            )}
          </span>
        </div>
        <div>
          <span className="vdqi-stat-label">Remaining Today</span>
          <span className="vdqi-stat-value vdqi-mono">
            {remainingFromCount} / {remainingToCount}
          </span>
        </div>
      </div>

      {/* Graphical Full-Day Schedule (Marey-inspired opposing rug plot) */}
      <section aria-label="Graphical daily timetable" className="mb-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
          <p className="vdqi-kicker" style={{ marginBottom: 0 }}>
            Fig. 1 — Full-Day Service Frequency ({scheduleKind}, 06:00–23:00)
          </p>
          <p className="text-[0.9rem]" style={{ color: "var(--vdqi-muted)", margin: 0 }}>
            <span style={{ color: "var(--vdqi-blue)" }}>▲ From BART</span>
            {" · "}
            <span style={{ color: "var(--vdqi-green)" }}>▼ To BART</span>
            {" · "}
            <span style={{ color: "var(--vdqi-red)" }}>| Current time ({currentTime})</span>
          </p>
        </div>

        <svg
          viewBox="0 0 940 128"
          className="w-full h-auto block"
          role="img"
          aria-label={`Graphical bus timetable showing ${fromList.length} departures from BART and ${toList.length} departures to BART between 06:00 and 23:00`}
        >
          {/* Direct row labels on left */}
          <text x="2" y="39" fontSize="11" fill="#264d73" fontFamily="var(--font-serif)" fontStyle="italic">
            From
          </text>
          <text x="2" y="88" fontSize="11" fill="#2c5e44" fontFamily="var(--font-serif)" fontStyle="italic">
            To
          </text>

          {/* Shared baseline */}
          <line x1="44" y1="60" x2="916" y2="60" stroke="#111111" strokeWidth="1" />

          {/* Hour tick marks and labels */}
          {Array.from({ length: 18 }, (_, i) => {
            const hour = 6 + i;
            const x = xPos(hour * 60);
            const major = hour % 2 === 0;
            return (
              <g key={hour}>
                <line
                  x1={x}
                  y1={major ? 56 : 58}
                  x2={x}
                  y2={major ? 64 : 62}
                  stroke="#706c62"
                  strokeWidth={major ? 1 : 0.7}
                />
                {major && (
                  <text
                    x={x}
                    y="118"
                    textAnchor="middle"
                    fontSize="10.5"
                    fill="#44423c"
                    fontFamily="var(--font-mono)"
                  >
                    {String(hour).padStart(2, "0")}:00
                  </text>
                )}
              </g>
            );
          })}

          {/* From West Oakland BART ticks (above line) */}
          {fromList.map((t) => {
            const m = parseMinutes(t);
            const x = xPos(m);
            const isPast = m < currentMinutes;
            const isNext = nextFromSet.has(t);
            const isFirst = nextFrom[0] === t;
            return (
              <g key={`f-${t}`}>
                <title>{`From West Oakland BART: ${t}`}</title>
                <line
                  x1={x}
                  y1={isFirst ? 22 : isNext ? 29 : 36}
                  x2={x}
                  y2={56}
                  stroke={isNext ? "#264d73" : isPast ? "#cfc9ba" : "#7492b0"}
                  strokeWidth={isFirst ? 2.4 : isNext ? 1.8 : 1.15}
                />
                {isFirst && (
                  <text
                    x={x}
                    y="15"
                    textAnchor="middle"
                    fontSize="10"
                    fill="#264d73"
                    fontFamily="var(--font-mono)"
                    fontWeight="500"
                  >
                    {t}
                  </text>
                )}
              </g>
            );
          })}

          {/* To West Oakland BART ticks (below line) */}
          {toList.map((t) => {
            const m = parseMinutes(t);
            const x = xPos(m);
            const isPast = m < currentMinutes;
            const isNext = nextToSet.has(t);
            const isFirst = nextTo[0] === t;
            return (
              <g key={`t-${t}`}>
                <title>{`To West Oakland BART: ${t}`}</title>
                <line
                  x1={x}
                  y1={64}
                  x2={x}
                  y2={isFirst ? 98 : isNext ? 91 : 84}
                  stroke={isNext ? "#2c5e44" : isPast ? "#cfc9ba" : "#7ca28c"}
                  strokeWidth={isFirst ? 2.4 : isNext ? 1.8 : 1.15}
                />
                {isFirst && (
                  <text
                    x={x}
                    y="108"
                    textAnchor="middle"
                    fontSize="10"
                    fill="#2c5e44"
                    fontFamily="var(--font-mono)"
                    fontWeight="500"
                  >
                    {t}
                  </text>
                )}
              </g>
            );
          })}

          {/* Current time vermilion hairline */}
          {nowInRange && (
            <g>
              <line
                x1={xPos(currentMinutes)}
                y1="18"
                x2={xPos(currentMinutes)}
                y2="102"
                stroke="#9e2a2b"
                strokeWidth="1.5"
                strokeDasharray="3 2"
              />
              <circle cx={xPos(currentMinutes)} cy="60" r="3" fill="#9e2a2b" />
            </g>
          )}
        </svg>
      </section>

      {/* Main Content + Sidenote Grid */}
      <div className="vdqi-grid">
        {/* Next 3 Departures Side-by-Side + Full Stem-and-Leaf Matrix */}
        <div>
          <p className="vdqi-kicker">Table 1 — Next Three Departures</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 mb-10">
            <NextDeparturesTable
              heading="From West Oakland BART"
              accent="var(--vdqi-blue)"
              times={nextFrom}
              currentMinutes={currentMinutes}
            />
            <NextDeparturesTable
              heading="To West Oakland BART"
              accent="var(--vdqi-green)"
              times={nextTo}
              currentMinutes={currentMinutes}
            />
          </div>

          <p className="vdqi-kicker">Table 2 — Complete Daily Timetable (Hour | Minutes)</p>
          <table className="vdqi-table">
            <thead>
              <tr>
                <th style={{ width: "68px" }}>Hour</th>
                <th>From West Oakland BART</th>
                <th>To West Oakland BART</th>
              </tr>
            </thead>
            <tbody>
              {allHours.map((hour) => {
                const fMins = fromByHour.get(hour) ?? [];
                const tMins = toByHour.get(hour) ?? [];
                return (
                  <tr key={hour}>
                    <td className="vdqi-mono font-medium" style={{ color: "var(--vdqi-ink)" }}>
                      {hour}
                    </td>
                    <td className="vdqi-mono">
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        {fMins.map(({ time, min }) => {
                          const isNext = nextFromSet.has(time);
                          const isPast = time < currentTime;
                          return (
                            <span
                              key={time}
                              style={{
                                color: isNext
                                  ? "var(--vdqi-blue)"
                                  : isPast
                                    ? "#b8b2a4"
                                    : "var(--vdqi-ink)",
                                fontWeight: isNext ? 600 : 400,
                                textDecoration: nextFrom[0] === time ? "underline" : "none",
                                textUnderlineOffset: "3px",
                              }}
                            >
                              :{min}
                            </span>
                          );
                        })}
                      </div>
                    </td>
                    <td className="vdqi-mono">
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        {tMins.map(({ time, min }) => {
                          const isNext = nextToSet.has(time);
                          const isPast = time < currentTime;
                          return (
                            <span
                              key={time}
                              style={{
                                color: isNext
                                  ? "var(--vdqi-green)"
                                  : isPast
                                    ? "#b8b2a4"
                                    : "var(--vdqi-ink)",
                                fontWeight: isNext ? 600 : 400,
                                textDecoration: nextTo[0] === time ? "underline" : "none",
                                textUnderlineOffset: "3px",
                              }}
                            >
                              :{min}
                            </span>
                          );
                        })}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Sidenote Column */}
        <aside className="vdqi-sidenote">
          <p className="vdqi-kicker">Notes on the Schedule</p>
          <p style={{ marginTop: 0 }}>
            <strong>Stem-and-leaf timetable.</strong> Rather than repeating the hour on every row,
            Table 2 factors out the hour on the left and lists departure minutes across each line—a
            classic railway convention that exposes drift in service cadence at a glance (e.g.
            weekday departures from BART shift from <code>:01 / :31</code> to <code>:03 / :33</code>{" "}
            at 11:33 and back to <code>:01 / :31</code> at 19:01).
          </p>
          <hr className="vdqi-rule" />
          <p className="vdqi-kicker">Service Span</p>
          <table className="vdqi-table" style={{ fontSize: "0.92rem" }}>
            <thead>
              <tr>
                <th>Direction</th>
                <th className="num">First</th>
                <th className="num">Last</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ color: "var(--vdqi-blue)" }}>From BART</td>
                <td className="num vdqi-mono">{fromList[0]}</td>
                <td className="num vdqi-mono">{fromList[fromList.length - 1]}</td>
              </tr>
              <tr>
                <td style={{ color: "var(--vdqi-green)" }}>To BART</td>
                <td className="num vdqi-mono">{toList[0]}</td>
                <td className="num vdqi-mono">{toList[toList.length - 1]}</td>
              </tr>
            </tbody>
          </table>
          {scheduleKind !== todayKind && (
            <p className="mt-4 italic" style={{ color: "var(--vdqi-red)" }}>
              Showing {scheduleKind} schedule for reference. Today follows the {todayKind} schedule.
            </p>
          )}
        </aside>
      </div>
    </TuftePage>
  );
};

function NextDeparturesTable({
  heading,
  accent,
  times,
  currentMinutes,
}: {
  heading: string;
  accent: string;
  times: string[];
  currentMinutes: number;
}) {
  return (
    <div>
      <h2 className="vdqi-section-head" style={{ color: accent, fontSize: "1.2rem" }}>
        {heading}
      </h2>
      <table className="vdqi-table">
        <thead>
          <tr>
            <th>Departs</th>
            <th className="num">Wait</th>
            <th className="num">Headway</th>
          </tr>
        </thead>
        <tbody>
          {times.length > 0 ? (
            times.map((time, idx) => {
              const mins = parseMinutes(time);
              const wait = mins - currentMinutes;
              const headway = idx === 0 ? null : mins - parseMinutes(times[idx - 1]);
              return (
                <tr key={time}>
                  <td
                    className="vdqi-mono"
                    style={{
                      fontSize: idx === 0 ? "1.12rem" : "0.95rem",
                      fontWeight: idx === 0 ? 600 : 400,
                      color: idx === 0 ? accent : "var(--vdqi-ink)",
                    }}
                  >
                    {time}
                  </td>
                  <td className="num" style={{ color: idx === 0 ? "var(--vdqi-ink)" : "var(--vdqi-ink-2)" }}>
                    {formatWait(wait)}
                  </td>
                  <td className="num vdqi-mono" style={{ color: "var(--vdqi-muted)" }}>
                    {headway === null ? "—" : `+${headway}m`}
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={3} className="italic" style={{ color: "var(--vdqi-muted)" }}>
                No remaining departures today.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default BusApp;
