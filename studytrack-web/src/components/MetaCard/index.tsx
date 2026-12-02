import { useState } from "react";
import { FaCheck, FaPen, FaTimes, FaTrash, FaTrophy } from "react-icons/fa";
import type { Meta } from "../../types";
import { progressoMeta } from "../../utils/stats";
import "./styles.css";

interface Props {
  meta: Meta;
  estudado: number;
  color: string;
  onDelete: (meta: Meta) => void;
  onUpdate: (id: number, data: Meta) => Promise<boolean>;
}

export default function MetaCard({ meta, estudado, color, onDelete, onUpdate }: Props) {
  const [editing, setEditing] = useState(false);
  const [materia, setMateria] = useState(meta.materia);
  const [horas, setHoras] = useState(meta.horasMeta);

  const pct = progressoMeta(meta, estudado);
  const concluida = pct >= 100;
  const faltam = Math.max(0, meta.horasMeta - estudado);

  const startEdit = () => {
    setMateria(meta.materia);
    setHoras(meta.horasMeta);
    setEditing(true);
  };

  const save = async () => {
    if (!materia.trim() || horas <= 0) return;
    const ok = await onUpdate(meta.id, { ...meta, materia: materia.trim(), horasMeta: horas });
    if (ok) setEditing(false);
  };

  if (editing) {
    return (
      <form
        className="item-card meta-card editing"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <input className="field" value={materia} onChange={(e) => setMateria(e.target.value)} autoFocus aria-label="Matéria" />
        <div className="edit-row">
          <input
            className="field"
            type="number"
            min={1}
            value={horas}
            onChange={(e) => setHoras(Number(e.target.value))}
            aria-label="Horas da meta"
          />
          <button type="submit" className="icon-button icon-save" aria-label="Salvar">
            <FaCheck />
          </button>
          <button type="button" className="icon-button" onClick={() => setEditing(false)} aria-label="Cancelar">
            <FaTimes />
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className={`item-card meta-card ${concluida ? "done" : ""}`} style={{ "--meta-color": color } as React.CSSProperties}>
      <div className="meta-head">
        <span className="meta-dot" />
        <h3 title={meta.materia}>{meta.materia}</h3>
        {concluida && (
          <span className="badge badge-done">
            <FaTrophy /> Concluída
          </span>
        )}
        <div className="item-actions">
          <button type="button" className="icon-button icon-edit" onClick={startEdit} aria-label="Editar meta">
            <FaPen />
          </button>
          <button type="button" className="icon-button icon-delete" onClick={() => onDelete(meta)} aria-label="Excluir meta">
            <FaTrash />
          </button>
        </div>
      </div>

      <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>

      <div className="meta-foot">
        <span>
          <strong>{estudado}h</strong> de {meta.horasMeta}h
        </span>
        <span>{concluida ? "Meta batida! 🎉" : `faltam ${faltam}h · ${pct}%`}</span>
      </div>
    </div>
  );
}
