import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { FaEnvelope, FaArrowRight } from "react-icons/fa";
import { login } from "../../services/api";
import AuthLayout from "../../components/AuthLayout";
import PasswordInput from "../../components/PasswordInput";
import type { AuthResponse } from "../../types";

const REMEMBER_KEY = "studytrack_remember_email";

function emailLembrado() {
  try {
    return localStorage.getItem(REMEMBER_KEY) ?? "";
  } catch {
    return "";
  }
}

export default function Login() {
  const [email, setEmail] = useState(emailLembrado);
  const [password, setPassword] = useState("");
  const [lembrar, setLembrar] = useState(() => emailLembrado() !== "");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      toast.error("Preencha email e senha");
      return;
    }

    setLoading(true);
    try {
      const data: AuthResponse = await login(email.trim(), password);

      localStorage.setItem("token", data.token);
      localStorage.setItem(
        "session_user",
        JSON.stringify({
          nome: data.nome ?? email,
          email,
        }),
      );
      if (lembrar) localStorage.setItem(REMEMBER_KEY, email.trim());
      else localStorage.removeItem(REMEMBER_KEY);

      toast.success("Login realizado!");
      navigate("/dashboard");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Bem-vindo de volta 👋" subtitle="Entre para continuar acompanhando seus estudos.">
      <form className="auth-form" onSubmit={handleLogin} noValidate>
        <div>
          <label className="auth-label" htmlFor="email">
            Email
          </label>
          <div className="input-icon">
            <FaEnvelope />
            <input
              id="email"
              className="field"
              type="email"
              placeholder="voce@email.com"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="auth-label" htmlFor="password">
            Senha
          </label>
          <PasswordInput id="password" value={password} onChange={setPassword} autoComplete="current-password" />
        </div>

        <div className="auth-row">
          <label className="checkbox">
            <input type="checkbox" checked={lembrar} onChange={(e) => setLembrar(e.target.checked)} />
            Lembrar meu email
          </label>
        </div>

        <button type="submit" className="btn btn-primary btn-block auth-submit" disabled={loading}>
          {loading ? <span className="spinner" /> : null}
          {loading ? "Entrando..." : "Entrar"}
          {!loading && <FaArrowRight />}
        </button>
      </form>

      {loading && <p className="auth-note">O servidor pode levar alguns segundos para acordar na primeira requisição.</p>}

      <p className="auth-switch">
        Não tem conta? <Link to="/register">Criar conta grátis</Link>
      </p>
    </AuthLayout>
  );
}
