import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  getMetas,
  createMeta,
  deleteMeta,
  updateMeta,
  getEstudos,
  createEstudo,
  updateEstudo,
  deleteEstudo,
} from "../../services/api";

import MetaCard from "../../components/MetaCard";
import EstudoCard from "../../components/EstudoCard";
import Chart from "../../components/Chart";
import StatCard from "../../components/StatCard";
import StudyTimer from "../../components/StudyTimer";
import ConfirmModal from "../../components/ConfirmModal";
import ThemeToggle from "../../components/ThemeToggle";

import {
  FaSignOutAlt,
  FaPlus,
  FaLinkedin,
  FaGithub,
  FaInstagram,
  FaClock,
  FaFire,
  FaTrophy,
  FaCalendarWeek,
  FaBullseye,
  FaBookOpen,
  FaSearch,
  FaFileDownload,
  FaStopwatch,
  FaPen,
} from "react-icons/fa";

import type { Estudo, Meta } from "../../types";
import {
  calcularSequencia,
  exportarCSV,
  fraseDoDia,
  horasNaSemana,
  horasPorMeta,
  progressoMeta,
  saudacao,
  totalHoras,
} from "../../utils/stats";

import "./styles.css";

const PALETTE = ["#10b981", "#84cc16", "#0ea5e9", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4", "#f43f5e"];
const WEEKLY_GOAL_KEY = "studytrack_weekly_goal";
const PAGE_SIZE = 6;

type Ordem = "recentes" | "antigos" | "horas";
type Confirmacao = { tipo: "meta"; meta: Meta } | { tipo: "estudo"; estudo: Estudo } | null;

const errMsg = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);

function lerMetaSemanal() {
  try {
    const v = Number(localStorage.getItem(WEEKLY_GOAL_KEY));
    return v > 0 ? v : 10;
  } catch {
    return 10;
  }
}

export default function Dashboard() {
  const navigate = useNavigate();

  const [metas, setMetas] = useState<Meta[]>([]);
  const [estudos, setEstudos] = useState<Estudo[]>([]);
  const [loading, setLoading] = useState(true);

  const [materia, setMateria] = useState("");
  const [horasMeta, setHorasMeta] = useState(0);
  const [savingMeta, setSavingMeta] = useState(false);

  const [descricao, setDescricao] = useState("");
  const [horas, setHoras] = useState(0);
  const [metaId, setMetaId] = useState(0);
  const [savingEstudo, setSavingEstudo] = useState(false);

  const [busca, setBusca] = useState("");
  const [filtroMeta, setFiltroMeta] = useState(0);
  const [ordem, setOrdem] = useState<Ordem>("recentes");
  const [limite, setLimite] = useState(PAGE_SIZE);

  const [confirmacao, setConfirmacao] = useState<Confirmacao>(null);
  const [deleting, setDeleting] = useState(false);

  const [metaSemanal, setMetaSemanal] = useState(lerMetaSemanal);
  const [editandoSemanal, setEditandoSemanal] = useState(false);

  const estudoFormRef = useRef<HTMLFormElement>(null);
  const descricaoRef = useRef<HTMLInputElement>(null);

  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("session_user") || "{}") as { nome?: string; email?: string };
    } catch {
      return {};
    }
  }, []);
  const nome = (user.nome || user.email || "estudante").split(" ")[0];
  const iniciais = (user.nome || user.email || "?")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const loadData = useCallback(async () => {
    try {
      const [metasData, estudosData] = await Promise.all([getMetas(), getEstudos()]);
      setMetas(metasData);
      setEstudos(estudosData);
    } catch (error) {
      toast.error(errMsg(error, "Erro ao carregar seus dados."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ================= DERIVADOS =================

  const porMeta = useMemo(() => horasPorMeta(estudos), [estudos]);
  const corDaMeta = useMemo(() => {
    const m = new Map<number, string>();
    metas.forEach((meta, i) => m.set(meta.id, PALETTE[i % PALETTE.length]));
    return m;
  }, [metas]);
  const metaPorId = useMemo(() => new Map(metas.map((m) => [m.id, m])), [metas]);

  const total = totalHoras(estudos);
  const semana = horasNaSemana(estudos);
  const sequencia = calcularSequencia(estudos);
  const concluidas = metas.filter((m) => progressoMeta(m, porMeta.get(m.id) ?? 0) >= 100).length;
  const pctSemana = Math.min(100, Math.round((semana / metaSemanal) * 100));

  const estudosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const lista = estudos.filter((e) => {
      if (filtroMeta && e.metaId !== filtroMeta) return false;
      if (!termo) return true;
      const materiaNome = metaPorId.get(e.metaId)?.materia ?? "";
      return `${e.descricao ?? ""} ${materiaNome}`.toLowerCase().includes(termo);
    });

    return lista.sort((a, b) => {
      if (ordem === "horas") return b.horas - a.horas;
      const diff = new Date(b.data).getTime() - new Date(a.data).getTime();
      return ordem === "recentes" ? diff : -diff;
    });
  }, [estudos, busca, filtroMeta, ordem, metaPorId]);

  const estudosVisiveis = estudosFiltrados.slice(0, limite);

  // ================= METAS =================

  const handleCreateMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!materia.trim() || horasMeta <= 0) {
      toast.error("Preencha matéria e horas antes de criar a meta.");
      return;
    }

    setSavingMeta(true);
    try {
      await createMeta({ materia: materia.trim(), horasMeta });
      toast.success("Meta criada com sucesso!");
      setMateria("");
      setHorasMeta(0);
      await loadData();
    } catch (error) {
      toast.error(errMsg(error, "Erro ao criar meta."));
    } finally {
      setSavingMeta(false);
    }
  };

  const handleUpdateMeta = async (id: number, meta: Meta) => {
    try {
      await updateMeta(id, { materia: meta.materia, horasMeta: meta.horasMeta });
      toast.success("Meta atualizada!");
      await loadData();
      return true;
    } catch (error) {
      toast.error(errMsg(error, "Erro ao atualizar meta."));
      return false;
    }
  };

  // ================= ESTUDOS =================

  const handleCreateEstudo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!metaId) {
      toast.error("Selecione uma meta para o estudo.");
      return;
    }
    if (horas <= 0 || !Number.isInteger(horas)) {
      toast.error("Informe um número inteiro de horas.");
      return;
    }

    setSavingEstudo(true);
    try {
      const meta = metaPorId.get(metaId);
      const antes = meta ? progressoMeta(meta, porMeta.get(metaId) ?? 0) : 0;
      const depois = meta ? progressoMeta(meta, (porMeta.get(metaId) ?? 0) + horas) : 0;

      await createEstudo({ descricao: descricao.trim(), horas, metaId });
      if (meta && antes < 100 && depois >= 100) {
        toast.success(`🏆 Parabéns! Você concluiu a meta "${meta.materia}"!`, { autoClose: 5000 });
      } else {
        toast.success("Estudo registrado!");
      }
      setDescricao("");
      setHoras(0);
      await loadData();
    } catch (error) {
      toast.error(errMsg(error, "Erro ao criar estudo."));
    } finally {
      setSavingEstudo(false);
    }
  };

  const handleUpdateEstudo = async (id: number, estudo: Estudo) => {
    try {
      await updateEstudo(id, { descricao: estudo.descricao, horas: estudo.horas, metaId: estudo.metaId });
      toast.success("Estudo atualizado!");
      await loadData();
      return true;
    } catch (error) {
      toast.error(errMsg(error, "Erro ao atualizar estudo."));
      return false;
    }
  };

  const handleTimerRegister = (h: number) => {
    setHoras(h);
    if (!metaId && metas.length === 1) setMetaId(metas[0].id);
    estudoFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => descricaoRef.current?.focus(), 400);
    toast.info(`${h}h preenchida no formulário de estudo. Escolha a meta e salve!`);
  };

  // ================= EXCLUSÃO =================

  const confirmarExclusao = async () => {
    if (!confirmacao) return;
    setDeleting(true);
    try {
      if (confirmacao.tipo === "meta") {
        const id = confirmacao.meta.id;
        const estudosDaMeta = estudos.filter((e) => e.metaId === id);
        await Promise.all(estudosDaMeta.map((e) => deleteEstudo(e.id)));
        await deleteMeta(id);
        if (filtroMeta === id) setFiltroMeta(0);
        if (metaId === id) setMetaId(0);
        toast.success("Meta excluída.");
      } else {
        await deleteEstudo(confirmacao.estudo.id);
        toast.success("Estudo excluído.");
      }
      setConfirmacao(null);
      await loadData();
    } catch (error) {
      toast.error(errMsg(error, "Erro ao excluir."));
    } finally {
      setDeleting(false);
    }
  };

  const fecharConfirmacao = useCallback(() => {
    if (!deleting) setConfirmacao(null);
  }, [deleting]);

  const mensagemConfirmacao = (() => {
    if (!confirmacao) return "";
    if (confirmacao.tipo === "estudo") return "Este registro de estudo será removido permanentemente.";
    const n = estudos.filter((e) => e.metaId === confirmacao.meta.id).length;
    return n > 0
      ? `A meta "${confirmacao.meta.materia}" e ${n} estudo${n > 1 ? "s" : ""} vinculado${n > 1 ? "s" : ""} serão removidos permanentemente.`
      : `A meta "${confirmacao.meta.materia}" será removida permanentemente.`;
  })();

  // ================= META SEMANAL =================

  const salvarMetaSemanal = (valor: number) => {
    const v = Math.max(1, Math.round(valor) || 1);
    setMetaSemanal(v);
    setEditandoSemanal(false);
    try {
      localStorage.setItem(WEEKLY_GOAL_KEY, String(v));
    } catch {
      /* storage indisponível */
    }
  };

  // ================= LOGOUT =================

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("session_user");
    navigate("/");
  };

  return (
    <div className="dashboard">
      {/* TOPBAR */}
      <header className="topbar">
        <div className="brand">
          <span className="brand-logo">
            <FaBookOpen />
          </span>
          <span className="brand-name">
            Study<span>Track</span>
          </span>
        </div>

        <div className="topbar-right">
          <ThemeToggle />
          <div className="user-chip" title={user.email}>
            <span className="avatar">{iniciais}</span>
            <span className="user-name">{user.nome || user.email}</span>
          </div>
          <button className="btn btn-ghost logout" onClick={logout} aria-label="Sair">
            <FaSignOutAlt />
            <span>Sair</span>
          </button>
        </div>
      </header>

      <main className="content">
        {/* BOAS-VINDAS */}
        <section className="welcome">
          <div className="welcome-text">
            <span className="eyebrow">{new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</span>
            <h1>
              {saudacao()}, {nome}! 👋
            </h1>
            <p>{fraseDoDia()}</p>
            {!loading && (
              <p className="welcome-summary">
                {semana > 0
                  ? `Você já estudou ${semana}h nesta semana${sequencia > 1 ? ` e está há ${sequencia} dias seguidos no ritmo 🔥` : "."}`
                  : "Que tal começar a semana registrando sua primeira sessão?"}
              </p>
            )}
          </div>
          <img className="welcome-img" src="/meta.png" alt="Pessoas comemorando metas alcançadas" />
        </section>

        {/* ESTATÍSTICAS */}
        <section className="stats">
          {loading ? (
            Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton stat-skeleton" />)
          ) : (
            <>
              <StatCard icon={<FaClock />} label="Horas estudadas" value={<>{total}<small>h</small></>} hint={`${estudos.length} sessões registradas`} />

              <StatCard
                icon={<FaCalendarWeek />}
                label="Esta semana"
                tone="indigo"
                value={
                  <>
                    {semana}
                    <small>/{metaSemanal}h</small>
                  </>
                }
              >
                <div className="mini-progress">
                  <div style={{ width: `${pctSemana}%` }} />
                </div>
                {editandoSemanal ? (
                  <form
                    className="weekly-edit"
                    onSubmit={(e) => {
                      e.preventDefault();
                      salvarMetaSemanal(Number(new FormData(e.currentTarget).get("meta")));
                    }}
                  >
                    <input className="field" name="meta" type="number" min={1} defaultValue={metaSemanal} autoFocus aria-label="Meta semanal em horas" />
                    <button className="btn btn-primary btn-sm" type="submit">OK</button>
                  </form>
                ) : (
                  <button type="button" className="link-btn" onClick={() => setEditandoSemanal(true)}>
                    <FaPen /> {pctSemana >= 100 ? "Meta semanal batida! Ajustar" : "Ajustar meta semanal"}
                  </button>
                )}
              </StatCard>

              <StatCard
                icon={<FaFire />}
                label="Sequência"
                tone="rose"
                value={<>{sequencia}<small> {sequencia === 1 ? "dia" : "dias"}</small></>}
                hint={sequencia > 0 ? "Não quebre a corrente!" : "Estude hoje para começar"}
              />

              <StatCard
                icon={<FaTrophy />}
                label="Metas concluídas"
                tone="amber"
                value={<>{concluidas}<small>/{metas.length}</small></>}
                hint={metas.length ? `${Math.round((concluidas / metas.length) * 100)}% das metas` : "Crie sua primeira meta"}
              />
            </>
          )}
        </section>

        {/* GRÁFICO + TIMER */}
        <section className="row row-chart">
          <div className="panel">
            {loading ? <div className="skeleton" style={{ height: 340 }} /> : <Chart metas={metas} estudos={estudos} />}
          </div>

          <div className="panel">
            <div className="panel-head">
              <h2>
                <FaStopwatch /> Sessão de foco
              </h2>
            </div>
            <StudyTimer onRegister={handleTimerRegister} />
          </div>
        </section>

        {/* METAS + ESTUDOS */}
        <section className="row row-lists">
          {/* METAS */}
          <div className="panel">
            <div className="panel-head">
              <h2>
                <FaBullseye /> Metas
              </h2>
              <span className="count">{metas.length}</span>
            </div>

            <form className="inline-form" onSubmit={handleCreateMeta}>
              <input className="field" placeholder="Matéria (ex.: Matemática)" value={materia} onChange={(e) => setMateria(e.target.value)} />
              <input
                className="field field-hours"
                type="number"
                min={1}
                placeholder="Horas"
                value={horasMeta === 0 ? "" : horasMeta}
                onChange={(e) => setHorasMeta(e.target.value === "" ? 0 : Number(e.target.value))}
              />
              <button className="btn btn-primary" type="submit" disabled={savingMeta}>
                {savingMeta ? <span className="spinner" /> : <FaPlus />} Criar
              </button>
            </form>

            <div className="list">
              {loading ? (
                Array.from({ length: 3 }, (_, i) => <div key={i} className="skeleton item-skeleton" />)
              ) : metas.length === 0 ? (
                <div className="empty">
                  <FaBullseye />
                  <strong>Nenhuma meta ainda</strong>
                  <span>Defina quantas horas quer dedicar a cada matéria.</span>
                </div>
              ) : (
                metas.map((meta) => (
                  <MetaCard
                    key={meta.id}
                    meta={meta}
                    estudado={porMeta.get(meta.id) ?? 0}
                    color={corDaMeta.get(meta.id) ?? PALETTE[0]}
                    onDelete={(m) => setConfirmacao({ tipo: "meta", meta: m })}
                    onUpdate={handleUpdateMeta}
                  />
                ))
              )}
            </div>
          </div>

          {/* ESTUDOS */}
          <div className="panel">
            <div className="panel-head">
              <h2>
                <FaBookOpen /> Estudos
              </h2>
              <span className="count">{estudos.length}</span>
              <button
                type="button"
                className="btn btn-ghost btn-sm push-right"
                onClick={() => exportarCSV(estudosFiltrados, metas)}
                disabled={estudosFiltrados.length === 0}
                title="Exportar estudos filtrados em CSV"
              >
                <FaFileDownload /> CSV
              </button>
            </div>

            <form className="estudo-form" onSubmit={handleCreateEstudo} ref={estudoFormRef}>
              <input
                ref={descricaoRef}
                className="field"
                placeholder="O que você estudou?"
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
              />
              <div className="inline-form">
                <select className="field" value={metaId} onChange={(e) => setMetaId(Number(e.target.value))} disabled={metas.length === 0}>
                  <option value={0}>{metas.length ? "Selecione a meta" : "Crie uma meta primeiro"}</option>
                  {metas.map((meta) => (
                    <option key={meta.id} value={meta.id}>
                      {meta.materia}
                    </option>
                  ))}
                </select>
                <input
                  className="field field-hours"
                  type="number"
                  min={1}
                  step={1}
                  placeholder="Horas"
                  value={horas === 0 ? "" : horas}
                  onChange={(e) => setHoras(e.target.value === "" ? 0 : Number(e.target.value))}
                />
                <button className="btn btn-primary" type="submit" disabled={savingEstudo || metas.length === 0}>
                  {savingEstudo ? <span className="spinner" /> : <FaPlus />} Registrar
                </button>
              </div>
            </form>

            {estudos.length > 0 && (
              <div className="filters">
                <div className="search">
                  <FaSearch />
                  <input
                    className="field"
                    placeholder="Buscar estudos..."
                    value={busca}
                    onChange={(e) => {
                      setBusca(e.target.value);
                      setLimite(PAGE_SIZE);
                    }}
                  />
                </div>
                <select
                  className="field"
                  value={filtroMeta}
                  onChange={(e) => {
                    setFiltroMeta(Number(e.target.value));
                    setLimite(PAGE_SIZE);
                  }}
                  aria-label="Filtrar por meta"
                >
                  <option value={0}>Todas as metas</option>
                  {metas.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.materia}
                    </option>
                  ))}
                </select>
                <select className="field" value={ordem} onChange={(e) => setOrdem(e.target.value as Ordem)} aria-label="Ordenar">
                  <option value="recentes">Mais recentes</option>
                  <option value="antigos">Mais antigos</option>
                  <option value="horas">Mais horas</option>
                </select>
              </div>
            )}

            <div className="list">
              {loading ? (
                Array.from({ length: 3 }, (_, i) => <div key={i} className="skeleton item-skeleton" />)
              ) : estudos.length === 0 ? (
                <div className="empty">
                  <FaBookOpen />
                  <strong>Nenhum estudo registrado</strong>
                  <span>Use o timer de foco ou registre suas horas manualmente.</span>
                </div>
              ) : estudosFiltrados.length === 0 ? (
                <div className="empty">
                  <FaSearch />
                  <strong>Nada encontrado</strong>
                  <span>Tente outro termo ou filtro.</span>
                </div>
              ) : (
                <>
                  {estudosVisiveis.map((estudo) => (
                    <EstudoCard
                      key={estudo.id}
                      estudo={estudo}
                      meta={metaPorId.get(estudo.metaId)}
                      color={corDaMeta.get(estudo.metaId) ?? PALETTE[0]}
                      onDelete={(e) => setConfirmacao({ tipo: "estudo", estudo: e })}
                      onUpdate={handleUpdateEstudo}
                    />
                  ))}
                  {estudosFiltrados.length > limite && (
                    <button type="button" className="btn btn-ghost btn-block" onClick={() => setLimite((l) => l + PAGE_SIZE)}>
                      Ver mais ({estudosFiltrados.length - limite} restantes)
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="dashboard-footer">
        <span>
          Desenvolvido com 💚 por <strong>Fabyola Campos</strong>
        </span>
        <div className="social-links">
          <a href="https://www.linkedin.com/in/fabyola-campos" target="_blank" rel="noreferrer" aria-label="LinkedIn">
            <FaLinkedin />
          </a>
          <a href="https://github.com/fabyolafc" target="_blank" rel="noreferrer" aria-label="GitHub">
            <FaGithub />
          </a>
          <a href="https://www.instagram.com/fabyolacampos" target="_blank" rel="noreferrer" aria-label="Instagram">
            <FaInstagram />
          </a>
        </div>
      </footer>

      <ConfirmModal
        open={confirmacao !== null}
        title={confirmacao?.tipo === "meta" ? "Excluir meta?" : "Excluir estudo?"}
        message={mensagemConfirmacao}
        loading={deleting}
        onConfirm={confirmarExclusao}
        onCancel={fecharConfirmacao}
      />
    </div>
  );
}
