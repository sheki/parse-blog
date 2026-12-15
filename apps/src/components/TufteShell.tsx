import type { ReactNode } from "react";
import { Link } from "react-router-dom";

interface TuftePageProps {
  plate?: string;
  title: string;
  subtitle?: string;
  wide?: boolean;
  showBack?: boolean;
  topRight?: ReactNode;
  colophon?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function TuftePage({
  plate,
  title,
  subtitle,
  wide = false,
  showBack = true,
  topRight,
  colophon,
  className = "",
  children,
}: TuftePageProps) {
  return (
    <div className={`vdqi-page ${className}`}>
      <div className={wide ? "vdqi-container-wide" : "vdqi-container"}>
        <nav className="vdqi-topbar" aria-label="Page navigation">
          <div>
            {showBack ? (
              <Link to="/" className="vdqi-back">
                <span aria-hidden="true">←</span> Index
              </Link>
            ) : (
              <span className="vdqi-plate-label">Index · App Collection</span>
            )}
          </div>
          <div className="vdqi-topbar-meta">
            {plate && <span className="vdqi-plate-label">{plate}</span>}
            {topRight}
          </div>
        </nav>

        <header className="vdqi-title-block">
          <h1>{title}</h1>
          {subtitle && <p className="vdqi-subtitle">{subtitle}</p>}
        </header>

        <main>{children}</main>

        {colophon && <footer className="vdqi-colophon">{colophon}</footer>}
      </div>
    </div>
  );
}
