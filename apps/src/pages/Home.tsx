import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { TuftePage } from "@/components/TufteShell";

interface AppEntry {
  id: string;
  plate: string;
  title: string;
  description: string;
  scope: string;
  path: string;
  standalone?: boolean;
  glyph: ReactNode;
}

const apps: AppEntry[] = [
  {
    id: "floor-plan",
    plate: "I",
    title: "Emotional Floor Plan",
    description:
      "Map seven core emotional rooms, furnish them, connect them with doors, and compute shortest paths.",
    scope: "7 rooms · planar graph",
    path: "/floor-plan",
    glyph: (
      <svg viewBox="0 0 96 26" width="96" height="26" aria-hidden="true">
        <line x1="12" y1="7" x2="38" y2="7" stroke="#b5afa0" strokeWidth="1" />
        <line x1="38" y1="7" x2="66" y2="6" stroke="#b5afa0" strokeWidth="1" />
        <line x1="38" y1="7" x2="48" y2="19" stroke="#9e2a2b" strokeWidth="1.25" />
        <line x1="12" y1="7" x2="22" y2="20" stroke="#b5afa0" strokeWidth="1" />
        <line x1="48" y1="19" x2="78" y2="19" stroke="#9e2a2b" strokeWidth="1.25" />
        <line x1="66" y1="6" x2="84" y2="12" stroke="#b5afa0" strokeWidth="1" />
        {[
          [12, 7, "#2c5e44"],
          [38, 7, "#9e2a2b"],
          [66, 6, "#264d73"],
          [84, 12, "#8f621f"],
          [22, 20, "#5a4678"],
          [48, 19, "#9e2a2b"],
          [78, 19, "#111111"],
        ].map(([cx, cy, fill], i) => (
          <circle key={i} cx={cx as number} cy={cy as number} r="2.6" fill={fill as string} />
        ))}
      </svg>
    ),
  },
  {
    id: "feel-good",
    plate: "II",
    title: "Feel Good",
    description:
      "Twenty-one daily practices advancing at local midnight in a recurring three-week cycle.",
    scope: "21 days · 3×7 cycle",
    path: "/feel-good",
    glyph: (
      <svg viewBox="0 0 96 26" width="96" height="26" aria-hidden="true">
        {Array.from({ length: 21 }, (_, i) => {
          const x = 4 + i * 4.3;
          const active = i === 11;
          const past = i < 11;
          return (
            <line
              key={i}
              x1={x}
              y1={active ? 4 : 9}
              x2={x}
              y2={active ? 22 : 19}
              stroke={active ? "#9e2a2b" : past ? "#111111" : "#c6c0b2"}
              strokeWidth={active ? 2 : 1.1}
            />
          );
        })}
      </svg>
    ),
  },
  {
    id: "coffee",
    plate: "III",
    title: "Coffee Tournament",
    description:
      "Single-elimination pairwise comparison across local coffee shops filtered by current opening hours.",
    scope: "10 shops · pairwise",
    path: "/coffee",
    glyph: (
      <svg viewBox="0 0 96 26" width="96" height="26" aria-hidden="true">
        <path
          d="M6 5 H28 V11 H6 M6 15 H28 V21 H6 M28 8 H56 V18 H28 M56 13 H88"
          fill="none"
          stroke="#111111"
          strokeWidth="1"
        />
        <circle cx="88" cy="13" r="2.4" fill="#9e2a2b" />
      </svg>
    ),
  },
  {
    id: "bus",
    plate: "IV",
    title: "West Oakland Bus Timetable",
    description:
      "Graphical full-day schedule and exact countdowns for buses departing and arriving at West Oakland BART.",
    scope: "66 departures · 06:30–22:45",
    path: "/bus",
    glyph: (
      <svg viewBox="0 0 96 26" width="96" height="26" aria-hidden="true">
        <line x1="4" y1="13" x2="92" y2="13" stroke="#b5afa0" strokeWidth="0.9" />
        {Array.from({ length: 14 }, (_, i) => {
          const x = 8 + i * 6.2;
          return (
            <g key={i}>
              <line x1={x} y1="6" x2={x} y2="12" stroke="#264d73" strokeWidth="1" />
              <line x1={x + 1.5} y1="14" x2={x + 1.5} y2="20" stroke="#2c5e44" strokeWidth="1" />
            </g>
          );
        })}
        <line x1="49" y1="3" x2="49" y2="23" stroke="#9e2a2b" strokeWidth="1.4" />
      </svg>
    ),
  },
  {
    id: "stretches",
    plate: "V",
    title: "Stretch Break",
    description:
      "Randomized ten-minute mobility protocol — ten 60-second slots (55s work, 5s switch) with spoken cues.",
    scope: "10 × 60s · 600s total",
    path: "/stretches",
    glyph: (
      <svg viewBox="0 0 96 26" width="96" height="26" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => (
          <rect
            key={i}
            x={4 + i * 9}
            y="10"
            width="7.2"
            height="6"
            fill={i < 4 ? "#111111" : i === 4 ? "#9e2a2b" : "#ded9cc"}
          />
        ))}
      </svg>
    ),
  },
  {
    id: "night-run",
    plate: "VI",
    title: "Night Run",
    description:
      "Trade across New York City in 1984. Ride the subway, follow market tips, and pay off a loan shark to save your club.",
    scope: "30 nights · 6 stops",
    path: "/night-run/index.html",
    standalone: true,
    glyph: (
      <svg viewBox="0 0 96 26" width="96" height="26" aria-hidden="true">
        <path d="M4 14H92" stroke="#b5afa0" strokeDasharray="2 2" />
        <path
          d="M4 19H14V9H24V13H34V21H44V16H54V5H64V11H74V7H84V4H92"
          fill="none"
          stroke="#2c5e44"
          strokeWidth="1.5"
        />
      </svg>
    ),
  },
];

const HomePage = () => {
  return (
    <TuftePage
      showBack={false}
      plate="6 Instruments"
      title="App Collection"
      subtitle="Small interactive instruments arranged for direct reading, high data density, and minimal non-data ink."
      colophon={
        <>
          <span>Every plate preserves full client-side state and audio/local storage behavior.</span>
          <span className="vdqi-mono">Plates I–VI</span>
        </>
      }
    >
      <div className="vdqi-grid">
        <section aria-label="Catalogue of applications">
          <p className="vdqi-kicker">Table of Plates</p>
          <table className="vdqi-table">
            <thead>
              <tr>
                <th style={{ width: "44px" }}>No.</th>
                <th>Instrument</th>
                <th style={{ width: "110px" }}>Structure</th>
                <th className="num" style={{ width: "160px" }}>Scope</th>
              </tr>
            </thead>
            <tbody>
              {apps.map((app) => (
                <tr
                  key={app.id}
                  className="group transition-colors hover:bg-[var(--vdqi-surface)]"
                >
                  <td className="vdqi-mono" style={{ color: "var(--vdqi-muted)" }}>
                    {app.plate}
                  </td>
                  <td>
                    <Link to={app.path} reloadDocument={app.standalone} className="block py-1">
                      <span
                        className="block text-[1.22rem] leading-snug font-medium group-hover:underline"
                        style={{ textUnderlineOffset: "3px" }}
                      >
                        {app.title}
                      </span>
                      <span
                        className="block text-[0.96rem] leading-snug mt-0.5"
                        style={{ color: "var(--vdqi-ink-2)" }}
                      >
                        {app.description}
                      </span>
                    </Link>
                  </td>
                  <td>
                    <Link
                      to={app.path}
                      reloadDocument={app.standalone}
                      tabIndex={-1}
                      aria-hidden="true"
                      className="inline-block"
                    >
                      {app.glyph}
                    </Link>
                  </td>
                  <td
                    className="num vdqi-mono"
                    style={{ color: "var(--vdqi-muted)", fontSize: "0.8rem" }}
                  >
                    {app.scope}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <aside className="vdqi-sidenote">
          <p className="vdqi-kicker">Editorial Note</p>
          <p style={{ marginTop: 0 }}>
            Each instrument in this collection follows the visual grammar of Edward Tufte’s{" "}
            <em>The Visual Display of Quantitative Information</em>: warm paper ground, crisp ink
            rules in place of boxed containers, tabular figures, direct labeling, and small
            embedded graphics placed at the point of reading.
          </p>
          <hr className="vdqi-rule" />
          <p className="vdqi-kicker">Reading the Miniatures</p>
          <p style={{ margin: 0 }}>
            The small graphic beside each entry depicts its underlying quantitative structure—a
            planar room graph, 21-day cycle rug, elimination tree, opposing bus timetable,
            ten-slot interval strip, or street price chart.
          </p>
        </aside>
      </div>
    </TuftePage>
  );
};

export default HomePage;
