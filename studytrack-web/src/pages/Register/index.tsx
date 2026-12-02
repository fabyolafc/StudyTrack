import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { FaUser, FaEnvelope, FaArrowRight } from "react-icons/fa";
import { register } from "../../services/api";
import AuthLayout from "../../components/AuthLayout";
import PasswordInput from "../../components/PasswordInput";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function forcaSenha(s: string) {
  let score = 0;
  if (s.length >= 6) score++;
  if (s.length >= 10) score++;
  if (/[A-Z]/.test(s) && /[a-z]/.test(s)) score++;
  if (/\d/.test(s) && /[^A-Za-z0-9]/.test(s)) score++;
  return score;
}

const NIVEIS = [
  { label: "Muito fraca", color: "var(--danger)" },
  { label: "Fraca", color: "var(--danger)" },
  { label: "Razoável", color: "var(--warning)" },
  { label: "Boa", color: "var(--primary)" },
  { label: "Forte", color: "var(--primary-strong)" },
];

export default function Register() {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const forca = forcaSenha(password);
  const emailInvalido = email.length > 0 && !EMAIL_RE.test(email.trim());
  const senhasDiferentes = confirmacao.length > 0 && confirmacao !== password;

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim() || !email.trim() || !password.trim()) {
      toast.error("Preencha todos os campos");
      return;
    }
    if (!EMAIL_RE.test(email.trim())) {
      toast.error("Informe um email válido");
      return;
    }
    if (password.length < 6) {
      toast.error("A senha precisa ter pelo menos 6 caracteres");
      return;
    }
    if (password !== confirmacao) {
      toast.error("As senhas não coincidem");
      return;
    }

    setLoading(true);
    try {
      await register(nome.trim(), email.trim(), password);
      toast.success("Cadastro realizado! Faça login para começar.");
      navigate("/");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Crie sua conta ✨" subtitle="Comece hoje a transformar suas metas em conquistas.">
      <form className="auth-form" onSubmit={handleRegister} noValidate>
        <div>
          <label className="auth-label" htmlFor="nome">
            Nome
          </label>
          <div className="input-icon">
            <FaUser />
            <input
              id="nome"
              className="field"
              placeholder="Seu nome"
              autoComplete="name"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="auth-label" htmlFor="email">
            Email
          </label>
          <div className="input-icon">
            <FaEnvelope />
            <input
              id="email"
              className={`field ${emailInvalido ? "invalid" : ""}`}
              type="email"
              placeholder="voce@email.com"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          {emailInvalido && <p className="field-hint error">Email inválido</p>}
        </div>

        <div>
          <label className="auth-label" htmlFor="password">
            Senha
          </label>
          <PasswordInput id="password" value={password} onChange={setPassword} autoComplete="new-password" />
          {password && (
            <>
              <div className="strength" aria-hidden="true">
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} style={i < forca ? { background: NIVEIS[forca].color } : undefined} />
                ))}
              </div>
              <p className="field-hint">Força da senha: {NIVEIS[forca].label}</p>
            </>
          )}
        </div>

        <div>
          <label className="auth-label" htmlFor="confirmacao">
            Confirmar senha
          </label>
          <PasswordInput
            id="confirmacao"
            value={confirmacao}
            onChange={setConfirmacao}
            autoComplete="new-password"
            invalid={senhasDiferentes}
          />
          {senhasDiferentes && <p className="field-hint error">As senhas não coincidem</p>}
        </div>

        <button type="submit" className="btn btn-primary btn-block auth-submit" disabled={loading}>
          {loading ? <span className="spinner" /> : null}
          {loading ? "Criando conta..." : "Criar conta"}
          {!loading && <FaArrowRight />}
        </button>
      </form>

      <p className="auth-switch">
        Já tem conta? <Link to="/">Entrar</Link>
      </p>
    </AuthLayout>
  );
}
