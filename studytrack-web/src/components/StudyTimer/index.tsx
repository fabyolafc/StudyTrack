import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { FaPause, FaPlay, FaRedo, FaSave } from "react-icons/fa";
import "./styles.css";

type Mode = "foco" | "pausa" | "livre";

const DURACAO: Record<Exclude<Mode, "livre">, number> = {
  foco: 25 * 60 * 1000,
  pausa: 5 * 60 * 1000,
};

const MODOS: { id: Mode; label: string }[] = [
  { id: "foco", label: "Foco 25" },
  { id: "pausa", label: "Pausa 5" },
  { id: "livre", label: "Livre" },
];

function formatar(ms: number) {
  const total = Math.round(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function beep() {
  try {
    const ctx = new AudioContext();
    [0, 0.25, 0.5].forEach((delay) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.15, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + 0.2);
    });
  } catch {
    /* áudio indisponível */
  }
}

interface Props {
  onRegister: (horas: number) => void;
}

export default function StudyTimer({ onRegister }: Props) {
  const [mode, setMode] = useState<Mode>("foco");
  const [running, setRunning] = useState(false);
  const [remaining, setRemaining] = useState(DURACAO.foco);
  const [elapsed, setElapsed] = useState(0);
  const [focusMs, setFocusMs] = useState(0);
  const [ciclos, setCiclos] = useState(0);

  const endAt = useRef<number | null>(null);
  const lastTick = useRef(0);

  useEffect(() => {
    if (!running) return;

    lastTick.current = Date.now();
    if (mode !== "livre") endAt.current = Date.now() + remaining;

    const id = window.setInterval(() => {
      const t = Date.now();
      const delta = t - lastTick.current;
      lastTick.current = t;

      if (mode !== "pausa") setFocusMs((f) => f + delta);

      if (mode === "livre") {
        setElapsed((e) => e + delta);
        return;
      }

      const restante = Math.max(0, (endAt.current ?? t) - t);
      setRemaining(restante);

      if (restante === 0) {
        setRunning(false);
        endAt.current = null;
        beep();
        if (mode === "foco") {
          setCiclos((c) => c + 1);
          toast.success("🍅 Ciclo de foco concluído! Hora de uma pausa.");
          setMode("pausa");
          setRemaining(DURACAO.pausa);
        } else {
          toast.info("☕ Pausa encerrada. Bora voltar ao foco!");
          setMode("foco");
          setRemaining(DURACAO.foco);
        }
      }
    }, 250);

    return () => window.clearInterval(id);
    // remaining só é lido ao iniciar; o intervalo usa endAt a partir daí
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, mode]);

  const display = mode === "livre" ? elapsed : remaining;

  useEffect(() => {
    if (!running) {
      document.title = "StudyTrack";
      return;
    }
    document.title = `${formatar(display)} · ${mode === "pausa" ? "Pausa" : "Foco"} | StudyTrack`;
  }, [display, running, mode]);

  useEffect(() => () => {
    document.title = "StudyTrack";
  }, []);

  const trocarModo = (m: Mode) => {
    setRunning(false);
    endAt.current = null;
    setMode(m);
    if (m === "livre") setElapsed(0);
    else setRemaining(DURACAO[m]);
  };

  const reiniciar = () => trocarModo(mode);

  const progresso =
    mode === "livre" ? (elapsed % 3_600_000) / 3_600_000 : 1 - remaining / DURACAO[mode];

  const horasRegistro = Math.max(1, Math.round(focusMs / 3_600_000));
  const minutosFoco = Math.floor(focusMs / 60_000);

  const registrar = () => {
    onRegister(horasRegistro);
    setFocusMs(0);
    setCiclos(0);
  };

  const R = 70;
  const C = 2 * Math.PI * R;

  return (
    <div className={`timer mode-${mode}`}>
      <div className="timer-tabs" role="tablist">
        {MODOS.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={mode === m.id}
            className={mode === m.id ? "active" : ""}
            onClick={() => trocarModo(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="timer-ring">
        <svg viewBox="0 0 160 160" aria-hidden="true">
          <circle className="ring-bg" cx="80" cy="80" r={R} />
          <circle
            className="ring-fg"
            cx="80"
            cy="80"
            r={R}
            strokeDasharray={C}
            strokeDashoffset={C * (1 - progresso)}
          />
        </svg>
        <div className="timer-time">
          <strong>{formatar(display)}</strong>
          <span>{mode === "pausa" ? "descanso" : mode === "livre" ? "cronômetro" : "foco"}</span>
        </div>
      </div>

      <div className="timer-controls">
        <button type="button" className="btn btn-ghost timer-icon" onClick={reiniciar} aria-label="Reiniciar">
          <FaRedo />
        </button>
        <button type="button" className="btn btn-primary timer-main" onClick={() => setRunning((r) => !r)}>
          {running ? <FaPause /> : <FaPlay />}
          {running ? "Pausar" : "Iniciar"}
        </button>
      </div>

      <div className="timer-footer">
        <div>
          <span className="timer-stat">{minutosFoco} min</span> de foco
          {ciclos > 0 && <> · <span className="timer-stat">{ciclos}</span> 🍅</>}
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={registrar}
          disabled={minutosFoco < 1}
          title="A API registra horas inteiras (mínimo de 1h)"
        >
          <FaSave /> Registrar {horasRegistro}h
        </button>
      </div>
    </div>
  );
}
