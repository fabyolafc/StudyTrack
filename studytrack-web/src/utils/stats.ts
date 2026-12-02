import type { Estudo, Meta } from "../types";

const DAY_MS = 24 * 60 * 60 * 1000;

const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export function horasPorMeta(estudos: Estudo[]): Map<number, number> {
  const map = new Map<number, number>();
  for (const e of estudos) {
    map.set(e.metaId, (map.get(e.metaId) ?? 0) + e.horas);
  }
  return map;
}

export function progressoMeta(meta: Meta, estudado: number) {
  if (!meta.horasMeta) return 0;
  return Math.min(100, Math.round((estudado / meta.horasMeta) * 100));
}

export function totalHoras(estudos: Estudo[]) {
  return estudos.reduce((acc, e) => acc + e.horas, 0);
}

/** Dias consecutivos com estudo, contando até hoje (ou até ontem, se hoje ainda não houve estudo). */
export function calcularSequencia(estudos: Estudo[]) {
  const dias = new Set(estudos.filter((e) => e.data).map((e) => dayKey(new Date(e.data))));
  if (dias.size === 0) return 0;

  let cursor = startOfDay(new Date());
  if (!dias.has(dayKey(cursor))) {
    cursor = new Date(cursor.getTime() - DAY_MS);
  }

  let streak = 0;
  while (dias.has(dayKey(cursor))) {
    streak++;
    cursor = new Date(cursor.getTime() - DAY_MS);
  }
  return streak;
}

/** Horas estudadas na semana corrente (segunda a domingo). */
export function horasNaSemana(estudos: Estudo[]) {
  const hoje = startOfDay(new Date());
  const diaSemana = (hoje.getDay() + 6) % 7; // segunda = 0
  const inicio = new Date(hoje.getTime() - diaSemana * DAY_MS);
  return estudos
    .filter((e) => e.data && new Date(e.data) >= inicio)
    .reduce((acc, e) => acc + e.horas, 0);
}

/** Série dos últimos N dias para o gráfico de atividade. */
export function ultimosDias(estudos: Estudo[], n = 7) {
  const hoje = startOfDay(new Date());
  const porDia = new Map<string, number>();
  for (const e of estudos) {
    if (!e.data) continue;
    const k = dayKey(new Date(e.data));
    porDia.set(k, (porDia.get(k) ?? 0) + e.horas);
  }

  return Array.from({ length: n }, (_, i) => {
    const d = new Date(hoje.getTime() - (n - 1 - i) * DAY_MS);
    const label = d
      .toLocaleDateString("pt-BR", { weekday: "short" })
      .replace(".", "");
    return {
      name: `${label.charAt(0).toUpperCase()}${label.slice(1)} ${d.getDate()}`,
      horas: porDia.get(dayKey(d)) ?? 0,
    };
  });
}

export function saudacao() {
  const h = new Date().getHours();
  if (h < 12) return "Bom dia";
  if (h < 18) return "Boa tarde";
  return "Boa noite";
}

const FRASES = [
  "Pequenos passos todos os dias levam a grandes conquistas.",
  "A disciplina é a ponte entre metas e realizações.",
  "Seu eu do futuro vai agradecer pelo estudo de hoje.",
  "Constância vence intensidade. Continue firme!",
  "Aprender é a única coisa que a mente nunca se cansa.",
  "Um capítulo de cada vez. Você chega lá.",
];

export function fraseDoDia() {
  const hoje = new Date();
  const idx = (hoje.getFullYear() + hoje.getMonth() * 31 + hoje.getDate()) % FRASES.length;
  return FRASES[idx];
}

export function exportarCSV(estudos: Estudo[], metas: Meta[]) {
  const nomeMeta = new Map(metas.map((m) => [m.id, m.materia]));
  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;

  const linhas = [
    ["Data", "Matéria", "Descrição", "Horas"].join(";"),
    ...estudos.map((e) =>
      [
        e.data ? new Date(e.data).toLocaleString("pt-BR") : "",
        escape(nomeMeta.get(e.metaId) ?? "—"),
        escape(e.descricao ?? ""),
        String(e.horas),
      ].join(";"),
    ),
  ];

  const blob = new Blob(["﻿" + linhas.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `studytrack-estudos-${dayKey(new Date())}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
