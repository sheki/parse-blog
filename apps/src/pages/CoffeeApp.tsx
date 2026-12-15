import { useCallback, useEffect, useState } from "react";
import CoffeeShopCard from "@/components/CoffeeShopCard";
import { TuftePage } from "@/components/TufteShell";

interface CoffeeShop {
  id: string;
  name: string;
  image: string;
  hoursNote: string;
  eligibilityFilter?: (dateTime: Date) => boolean;
}

interface Match {
  id: string;
  shop1: CoffeeShop;
  shop2: CoffeeShop;
}

interface MatchRecord {
  round: number;
  winner: CoffeeShop;
  loser: CoffeeShop;
}

const initialCoffeeShops: CoffeeShop[] = [
  {
    id: "1",
    name: "Proyecto Diaz Coffee",
    image: `${import.meta.env.BASE_URL}images/proyecto-diaz-coffee.jpg`,
    hoursNote: "Mon–Sat, 08:00–15:00",
    eligibilityFilter: (dateTime: Date) => {
      const hour = dateTime.getHours();
      const day = dateTime.getDay();
      if (day === 0) return false;
      return hour >= 8 && hour < 15;
    },
  },
  {
    id: "2",
    name: "Mother Tongue Coffee",
    image: `${import.meta.env.BASE_URL}images/mother-tongue-coffee.jpg`,
    hoursNote: "Always eligible",
  },
  {
    id: "3",
    name: "Crown Coffee",
    image: `${import.meta.env.BASE_URL}images/crown-coffee.jpg`,
    hoursNote: "Always eligible",
  },
  {
    id: "4",
    name: "Timeless Coffee",
    image: `${import.meta.env.BASE_URL}images/timeless-coffee.jpg`,
    hoursNote: "Always eligible",
  },
  {
    id: "5",
    name: "Bicycle Coffee",
    image: `${import.meta.env.BASE_URL}images/bicycle-coffee.jpg`,
    hoursNote: "Always eligible",
  },
  {
    id: "6",
    name: "Pizzaiolo",
    image: `${import.meta.env.BASE_URL}images/pizzaiolo.jpg`,
    hoursNote: "Wed–Sun, 08:00–12:00",
    eligibilityFilter: (dateTime: Date) => {
      const hour = dateTime.getHours();
      const day = dateTime.getDay();
      if (day < 3) return false;
      return hour >= 8 && hour < 12;
    },
  },
  {
    id: "7",
    name: "Third Culture Berkeley",
    image: `${import.meta.env.BASE_URL}images/third-culture-berkeley.jpg`,
    hoursNote: "Always eligible",
  },
  {
    id: "8",
    name: "Xochi the Dog Cafe",
    image: `${import.meta.env.BASE_URL}images/xochi-dog-cafe.jpg`,
    hoursNote: "Always eligible",
  },
  {
    id: "9",
    name: "Starter Bakery",
    image: `${import.meta.env.BASE_URL}images/starter-bakery.jpg`,
    hoursNote: "Always eligible",
  },
  {
    id: "10",
    name: "Haddon Hill Cafe",
    image: `${import.meta.env.BASE_URL}images/haddon-hill-cafe.jpg`,
    hoursNote: "Always eligible",
  },
];

function createNextMatch(shops: CoffeeShop[]): Match | null {
  if (shops.length < 2) return null;
  const copy = [...shops];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return {
    id: `match-${Date.now()}-${Math.random()}`,
    shop1: copy[0],
    shop2: copy[1],
  };
}

function initTournamentState(showAll: boolean) {
  const now = new Date();
  const eligible = showAll
    ? initialCoffeeShops
    : initialCoffeeShops.filter((shop) =>
        shop.eligibilityFilter ? shop.eligibilityFilter(now) : true,
      );
  return {
    eligible,
    remaining: eligible,
    champion: eligible.length === 1 ? eligible[0] : null,
    match: createNextMatch(eligible),
  };
}

const CoffeeApp = () => {
  const [includeClosed, setIncludeClosed] = useState(false);
  const [initial] = useState(() => initTournamentState(false));
  const [eligibleShops, setEligibleShops] = useState<CoffeeShop[]>(initial.eligible);
  const [remainingShops, setRemainingShops] = useState<CoffeeShop[]>(initial.remaining);
  const [currentMatch, setCurrentMatch] = useState<Match | null>(initial.match);
  const [champion, setChampion] = useState<CoffeeShop | null>(initial.champion);
  const [history, setHistory] = useState<MatchRecord[]>([]);

  const startTournament = useCallback((showAll: boolean) => {
    const next = initTournamentState(showAll);
    setEligibleShops(next.eligible);
    setRemainingShops(next.remaining);
    setChampion(next.champion);
    setCurrentMatch(next.match);
    setHistory([]);
  }, []);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Coffee Tournament";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const handleVote = useCallback(
    (winnerId: string) => {
      if (!currentMatch) return;
      const winner =
        currentMatch.shop1.id === winnerId ? currentMatch.shop1 : currentMatch.shop2;
      const loser =
        winner.id === currentMatch.shop1.id ? currentMatch.shop2 : currentMatch.shop1;

      const updated = remainingShops.filter((s) => s.id !== loser.id);
      setHistory((prev) => [...prev, { round: prev.length + 1, winner, loser }]);
      setRemainingShops(updated);

      if (updated.length === 1) {
        setChampion(updated[0]);
        setCurrentMatch(null);
      } else {
        setCurrentMatch(createNextMatch(updated));
      }
    },
    [currentMatch, remainingShops],
  );

  useEffect(() => {
    if (!currentMatch) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "1") handleVote(currentMatch.shop1.id);
      if (e.key === "2") handleVote(currentMatch.shop2.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [currentMatch, handleVote]);

  const totalMatches = Math.max(0, eligibleShops.length - 1);
  const winsByShop = new Map<string, number>();
  const eliminatedBy = new Map<string, string>();
  for (const record of history) {
    winsByShop.set(record.winner.id, (winsByShop.get(record.winner.id) ?? 0) + 1);
    eliminatedBy.set(record.loser.id, record.winner.name);
  }
  const excludedShops = initialCoffeeShops.filter(
    (s) => !eligibleShops.some((e) => e.id === s.id),
  );

  return (
    <TuftePage
      plate="Plate III · Pairwise Elimination"
      title="Coffee Tournament"
      subtitle="Single-elimination pairwise choices among open local coffee shops. Press 1 or 2 to decide without delay."
      topRight={
        <div className="inline-flex items-center gap-2">
          <button
            type="button"
            className={`vdqi-btn vdqi-btn-subtle ${includeClosed ? "vdqi-btn-active" : ""}`}
            onClick={() => {
              const next = !includeClosed;
              setIncludeClosed(next);
              startTournament(next);
            }}
          >
            {includeClosed ? "Showing all 10" : `Open now (${eligibleShops.length}/10)`}
          </button>
          <button
            type="button"
            className="vdqi-btn vdqi-btn-subtle"
            onClick={() => startTournament(includeClosed)}
          >
            Restart
          </button>
        </div>
      }
      colophon={
        <>
          <span>Eliminates one shop per comparison ({totalMatches} total decisions to determine a winner).</span>
          <span className="vdqi-mono">
            {history.length}/{totalMatches} matches decided
          </span>
        </>
      }
    >
      {/* Progress rug */}
      <div className="mb-7">
        <div className="flex items-baseline justify-between mb-1.5 text-[0.9rem]">
          <span className="vdqi-kicker" style={{ margin: 0 }}>
            {champion
              ? "Tournament Complete"
              : `Match ${history.length + 1} of ${totalMatches} · ${remainingShops.length} contenders remaining`}
          </span>
          <span className="vdqi-mono text-[0.82rem]" style={{ color: "var(--vdqi-muted)" }}>
            {totalMatches > 0 ? Math.round((history.length / totalMatches) * 100) : 100}%
          </span>
        </div>
        <div className="flex gap-1" aria-hidden="true">
          {Array.from({ length: Math.max(1, totalMatches) }, (_, i) => (
            <span
              key={i}
              className="h-[3px] flex-1"
              style={{
                background:
                  i < history.length
                    ? "var(--vdqi-ink)"
                    : i === history.length && !champion
                      ? "var(--vdqi-red)"
                      : "var(--vdqi-rule)",
              }}
            />
          ))}
        </div>
      </div>

      <div className="vdqi-grid">
        {/* Main Matchup or Champion Plate */}
        <div>
          {champion ? (
            <section aria-label="Tournament champion">
              <p className="vdqi-kicker" style={{ color: "var(--vdqi-red)" }}>
                Champion Selected
              </p>
              <div className="max-w-md">
                <CoffeeShopCard
                  coffeeShop={{
                    ...champion,
                    wins: winsByShop.get(champion.id) ?? 0,
                  }}
                  isWinner
                  showVoteButton={false}
                />
              </div>

              <div className="mt-6">
                <button
                  type="button"
                  className="vdqi-btn vdqi-btn-primary"
                  onClick={() => startTournament(includeClosed)}
                >
                  Start New Tournament
                </button>
              </div>

              {history.length > 0 && (
                <div className="mt-10">
                  <p className="vdqi-kicker">Table 1 — Decision Log</p>
                  <table className="vdqi-table">
                    <thead>
                      <tr>
                        <th style={{ width: "44px" }}>#</th>
                        <th>Selected</th>
                        <th>Eliminated</th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.map((m) => (
                        <tr key={m.round}>
                          <td className="vdqi-mono" style={{ color: "var(--vdqi-muted)" }}>
                            {String(m.round).padStart(2, "0")}
                          </td>
                          <td className="font-medium">{m.winner.name}</td>
                          <td style={{ color: "var(--vdqi-muted)" }}>{m.loser.name}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : currentMatch ? (
            <section aria-label="Current head-to-head matchup">
              <p className="vdqi-kicker">Choose Your Preference</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                <CoffeeShopCard
                  coffeeShop={{
                    ...currentMatch.shop1,
                    wins: winsByShop.get(currentMatch.shop1.id) ?? 0,
                  }}
                  hotkey="1"
                  onVote={() => handleVote(currentMatch.shop1.id)}
                />
                <CoffeeShopCard
                  coffeeShop={{
                    ...currentMatch.shop2,
                    wins: winsByShop.get(currentMatch.shop2.id) ?? 0,
                  }}
                  hotkey="2"
                  onVote={() => handleVote(currentMatch.shop2.id)}
                />
              </div>
            </section>
          ) : (
            <p className="italic" style={{ color: "var(--vdqi-muted)" }}>
              Not enough eligible shops right now. Toggle “Open now” above to include all 10 shops.
            </p>
          )}
        </div>

        {/* Sidenote: Live Standings Table */}
        <aside className="vdqi-sidenote">
          <p className="vdqi-kicker">Field Standings ({eligibleShops.length})</p>
          <table className="vdqi-table" style={{ fontSize: "0.9rem" }}>
            <thead>
              <tr>
                <th>Shop</th>
                <th className="num">W</th>
                <th className="num">Status</th>
              </tr>
            </thead>
            <tbody>
              {eligibleShops.map((shop) => {
                const wins = winsByShop.get(shop.id) ?? 0;
                const elimBy = eliminatedBy.get(shop.id);
                const isChamp = champion?.id === shop.id;
                const inMatch =
                  currentMatch?.shop1.id === shop.id || currentMatch?.shop2.id === shop.id;
                return (
                  <tr key={shop.id}>
                    <td
                      style={{
                        color: elimBy ? "var(--vdqi-muted)" : "var(--vdqi-ink)",
                        textDecoration: elimBy ? "line-through" : "none",
                        fontWeight: isChamp || inMatch ? 600 : 400,
                      }}
                    >
                      {shop.name}
                    </td>
                    <td className="num vdqi-mono" style={{ color: "var(--vdqi-ink-2)" }}>
                      {wins}
                    </td>
                    <td
                      className="num text-[0.82rem]"
                      style={{
                        color: isChamp
                          ? "var(--vdqi-red)"
                          : inMatch
                            ? "var(--vdqi-blue)"
                            : "var(--vdqi-muted)",
                      }}
                    >
                      {isChamp ? "Winner" : elimBy ? "Out" : inMatch ? "Current" : "Active"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {excludedShops.length > 0 && (
            <div className="mt-5">
              <p className="vdqi-kicker">Excluded by Opening Hours</p>
              <ul className="m-0 p-0 list-none space-y-1 text-[0.88rem]" style={{ color: "var(--vdqi-muted)" }}>
                {excludedShops.map((shop) => (
                  <li key={shop.id}>
                    {shop.name} — <span className="italic">{shop.hoursNote}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </TuftePage>
  );
};

export default CoffeeApp;
