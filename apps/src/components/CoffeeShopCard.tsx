import { useState } from "react";

export interface CoffeeShopItem {
  id: string;
  name: string;
  image: string;
  hoursNote?: string;
  wins?: number;
}

interface CoffeeShopCardProps {
  coffeeShop: CoffeeShopItem;
  hotkey?: string;
  onVote?: () => void;
  isWinner?: boolean;
  showVoteButton?: boolean;
}

const CoffeeShopCard = ({
  coffeeShop,
  hotkey,
  onVote,
  isWinner,
  showVoteButton = true,
}: CoffeeShopCardProps) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className="flex flex-col justify-between transition-colors"
      style={{
        borderTop: isWinner ? "2px solid var(--vdqi-red)" : "1.5px solid var(--vdqi-ink)",
        borderBottom: "1px solid var(--vdqi-rule)",
        padding: "16px 0 18px",
      }}
    >
      <div>
        <div className="flex items-baseline justify-between gap-2 mb-3">
          {hotkey ? (
            <span className="vdqi-mono text-[0.78rem]" style={{ color: "var(--vdqi-muted)" }}>
              [{hotkey}]
            </span>
          ) : (
            <span />
          )}
          <span className="vdqi-mono text-[0.78rem]" style={{ color: "var(--vdqi-muted)" }}>
            {coffeeShop.wins ? `${coffeeShop.wins}W` : "0W"}
          </span>
        </div>

        {!imgFailed ? (
          <div className="mb-3 overflow-hidden" style={{ border: "1px solid var(--vdqi-rule)" }}>
            <img
              src={coffeeShop.image}
              alt={coffeeShop.name}
              onError={() => setImgFailed(true)}
              className="w-full h-40 object-cover block"
            />
          </div>
        ) : (
          <div
            className="mb-3 flex items-end justify-between px-3 py-4"
            style={{
              height: "92px",
              background: "var(--vdqi-surface)",
              borderBottom: "1px solid var(--vdqi-rule)",
            }}
            aria-hidden="true"
          >
            <span
              className="text-[2.1rem] leading-none italic"
              style={{ color: "var(--vdqi-muted)", opacity: 0.55 }}
            >
              {coffeeShop.name
                .split(/\s+/)
                .slice(0, 2)
                .map((w) => w[0])
                .join("")}
            </span>
            <span className="vdqi-mono text-[0.72rem]" style={{ color: "var(--vdqi-muted)" }}>
              No. {coffeeShop.id.padStart(2, "0")}
            </span>
          </div>
        )}

        <h3 className="text-[1.4rem] leading-snug font-medium m-0">{coffeeShop.name}</h3>
        {coffeeShop.hoursNote && (
          <p className="text-[0.88rem] italic mt-1 mb-0" style={{ color: "var(--vdqi-muted)" }}>
            {coffeeShop.hoursNote}
          </p>
        )}
      </div>

      {showVoteButton && onVote && (
        <div className="mt-4">
          <button
            type="button"
            onClick={onVote}
            disabled={isWinner}
            className="vdqi-btn w-full"
          >
            {isWinner ? "Selected" : `Select ${coffeeShop.name}`}
          </button>
        </div>
      )}
    </div>
  );
};

export default CoffeeShopCard;
