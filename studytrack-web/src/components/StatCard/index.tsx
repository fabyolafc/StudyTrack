import type { ReactNode } from "react";
import "./styles.css";

interface Props {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "green" | "indigo" | "amber" | "rose";
  children?: ReactNode;
}

export default function StatCard({ icon, label, value, hint, tone = "green", children }: Props) {
  return (
    <div className={`stat-card tone-${tone}`}>
      <div className="stat-top">
        <span className="stat-icon">{icon}</span>
        <span className="stat-label">{label}</span>
      </div>
      <div className="stat-value">{value}</div>
      {hint && <div className="stat-hint">{hint}</div>}
      {children}
    </div>
  );
}
