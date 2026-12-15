interface TournamentHeaderProps {
  title?: string;
  subtitle?: string;
}

const TournamentHeader = ({
  title = "Coffee Shop Tournament",
  subtitle = "Single-elimination pairwise comparison across local coffee spots.",
}: TournamentHeaderProps) => {
  return (
    <div className="mb-6 pb-4" style={{ borderBottom: "1px solid var(--vdqi-rule)" }}>
      <h2 className="text-[1.75rem] font-normal leading-tight m-0">{title}</h2>
      <p className="italic mt-1 mb-0" style={{ color: "var(--vdqi-ink-2)" }}>
        {subtitle}
      </p>
    </div>
  );
};

export default TournamentHeader;
