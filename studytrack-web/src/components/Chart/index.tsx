import { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
  AreaChart,
  Area,
} from "recharts";
import type { Meta, Estudo } from "../../types";
import { horasPorMeta, ultimosDias } from "../../utils/stats";
import "./styles.css";

interface Props {
  metas: Meta[];
  estudos: Estudo[];
}

type Aba = "materias" | "semana" | "mes";

const tooltipStyle = {
  background: "var(--surface)",
  border: "1px solid var(--border)",
  borderRadius: 12,
  boxShadow: "var(--shadow)",
  color: "var(--text)",
  fontSize: 13,
};

const axisProps = {
  stroke: "var(--text-soft)",
  tickLine: false,
  axisLine: false,
  fontSize: 12,
};

export default function Chart({ metas, estudos }: Props) {
  const [aba, setAba] = useState<Aba>("materias");

  const porMeta = horasPorMeta(estudos);
  const dadosMaterias = metas.map((meta) => ({
    name: meta.materia,
    Meta: meta.horasMeta,
    Estudado: porMeta.get(meta.id) ?? 0,
  }));

  const dadosDias = ultimosDias(estudos, aba === "mes" ? 30 : 7);

  const vazio = aba === "materias" ? metas.length === 0 : estudos.length === 0;

  return (
    <div className="chart">
      <div className="chart-head">
        <h2>Progresso</h2>
        <div className="segmented" role="tablist">
          {(
            [
              ["materias", "Por matéria"],
              ["semana", "7 dias"],
              ["mes", "30 dias"],
            ] as [Aba, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={aba === id}
              className={aba === id ? "active" : ""}
              onClick={() => setAba(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="chart-body">
        {vazio ? (
          <div className="chart-empty">
            {aba === "materias"
              ? "Crie sua primeira meta para ver o progresso aqui."
              : "Registre um estudo para acompanhar sua atividade diária."}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            {aba === "materias" ? (
              <BarChart data={dadosMaterias} barGap={6} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
                <XAxis dataKey="name" {...axisProps} />
                <YAxis allowDecimals={false} {...axisProps} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--surface-2)" }} formatter={(v) => `${v}h`} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 13, paddingTop: 8 }} />
                <Bar dataKey="Meta" fill="var(--accent)" radius={[8, 8, 0, 0]} maxBarSize={40} />
                <Bar dataKey="Estudado" fill="var(--primary)" radius={[8, 8, 0, 0]} maxBarSize={40} />
              </BarChart>
            ) : (
              <AreaChart data={dadosDias} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
                <XAxis dataKey="name" {...axisProps} interval={aba === "mes" ? 4 : 0} />
                <YAxis allowDecimals={false} {...axisProps} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v}h`, "Horas"]} />
                <Area
                  type="monotone"
                  dataKey="horas"
                  stroke="var(--primary)"
                  strokeWidth={2.5}
                  fill="url(#areaFill)"
                  dot={aba === "semana" ? { r: 4, fill: "var(--primary)", strokeWidth: 0 } : false}
                  activeDot={{ r: 6 }}
                />
              </AreaChart>
            )}
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
