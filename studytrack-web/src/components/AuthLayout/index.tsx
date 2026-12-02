import type { ReactNode } from "react";
import { FaBookOpen, FaChartLine, FaFire, FaStopwatch } from "react-icons/fa";
import ThemeToggle from "../ThemeToggle";
import "./styles.css";

interface Props {
  title: string;
  subtitle: string;
  children: ReactNode;
}

const FEATURES = [
  { icon: <FaChartLine />, text: "Gráficos de progresso por matéria e por dia" },
  { icon: <FaStopwatch />, text: "Timer Pomodoro integrado aos seus registros" },
  { icon: <FaFire />, text: "Sequência de dias e meta semanal para manter o ritmo" },
];

export default function AuthLayout({ title, subtitle, children }: Props) {
  return (
    <div className="auth">
      <aside className="auth-hero">
        <div className="auth-brand">
          <span className="auth-logo">
            <FaBookOpen />
          </span>
          StudyTrack
        </div>

        <div className="auth-hero-body">
          <h2>Transforme metas em conquistas 🚀</h2>
          <p>Organize suas metas de estudo, registre suas horas e acompanhe sua evolução de forma simples.</p>
          <ul>
            {FEATURES.map((f) => (
              <li key={f.text}>
                <span>{f.icon}</span>
                {f.text}
              </li>
            ))}
          </ul>
        </div>

        <img src="/meta.png" alt="" className="auth-hero-img" />
      </aside>

      <main className="auth-main">
        <ThemeToggle className="auth-theme" />
        <div className="auth-card">
          <div className="auth-brand auth-brand-mobile">
            <span className="auth-logo">
              <FaBookOpen />
            </span>
            StudyTrack
          </div>
          <h1>{title}</h1>
          <p className="auth-subtitle">{subtitle}</p>
          {children}
        </div>
      </main>
    </div>
  );
}
