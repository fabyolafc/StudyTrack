import { useState } from "react";
import { FaCheck, FaClock, FaPen, FaTimes, FaTrash } from "react-icons/fa";
import type { Estudo, Meta } from "../../types";
import "../MetaCard/styles.css";
import "./styles.css";

interface Props {
  estudo: Estudo;
  meta?: Meta;
  color: string;
  onDelete: (estudo: Estudo) => void;
  onUpdate: (id: number, data: Estudo) => Promise<boolean>;
}

function formatarData(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  const hoje = new Date();
  const ontem = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 1);
  const hora = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

  if (d.toDateString() === hoje.toDateString()) return `Hoje, ${hora}`;
  if (d.toDateString() === ontem.toDateString()) return `Ontem, ${hora}`;
  return d.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

export default function EstudoCard({ estudo, meta, color, onDelete, onUpdate }: Props) {
  const [editing, setEditing] = useState(false);
  const [descricao, setDescricao] = useState(estudo.descricao ?? "");
  const [horas, setHoras] = useState(estudo.horas);

  const startEdit = () => {
    setDescricao(estudo.descricao ?? "");
    setHoras(estudo.horas);
    setEditing(true);
  };

  const save = async () => {
    if (horas <= 0 || !Number.isInteger(horas)) return;
    const ok = await onUpdate(estudo.id, { ...estudo, descricao: descricao.trim(), horas });
    if (ok) setEditing(false);
  };

  if (editing) {
    return (
      <form
        className="item-card estudo-card editing"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <input
          className="field"
          value={descricao}
          placeholder="Descrição"
          onChange={(e) => setDescricao(e.target.value)}
          autoFocus
          aria-label="Descrição"
        />
        <div className="edit-row">
          <input
            className="field"
            type="number"
            min={1}
            step={1}
            value={horas}
            onChange={(e) => setHoras(Number(e.target.value))}
            aria-label="Horas"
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
    <div className="item-card estudo-card" style={{ "--meta-color": color } as React.CSSProperties}>
      <div className="estudo-hours">
        <strong>{estudo.horas}</strong>
        <span>h</span>
      </div>

      <div className="estudo-body">
        <p className={estudo.descricao ? "" : "muted"}>{estudo.descricao || "Sessão de estudo"}</p>
        <div className="estudo-meta">
          {meta && <span className="tag">{meta.materia}</span>}
          <span className="estudo-date">
            <FaClock /> {formatarData(estudo.data)}
          </span>
        </div>
      </div>

      <div className="item-actions">
        <button type="button" className="icon-button icon-edit" onClick={startEdit} aria-label="Editar estudo">
          <FaPen />
        </button>
        <button type="button" className="icon-button icon-delete" onClick={() => onDelete(estudo)} aria-label="Excluir estudo">
          <FaTrash />
        </button>
      </div>
    </div>
  );
}
