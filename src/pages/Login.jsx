import { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../contexts/ThemeContext";

export default function Login() {
  const { login } = useAuth();
  const { dark, setDark } = useTheme();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setErro(""); setLoading(true);
    try {
      await login(email, senha);
      navigate("/");
    } catch {
      setErro("Email ou senha incorretos.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center",
      justifyContent: "center", background: "var(--bg)", padding: 16,
    }}>
      <div style={{ width: "100%", maxWidth: 380 }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ fontSize: 40, marginBottom: 8 }}>📚</div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: "var(--text)" }}>Balcão de Publicações</h1>
          <p style={{ color: "var(--text2)", fontSize: 13, marginTop: 4 }}>Faça login para continuar</p>
        </div>

        <div className="card" style={{ padding: 28 }}>
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label>Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="seu@email.com" required />
            </div>
            <div className="form-group">
              <label>Senha</label>
              <input type="password" value={senha} onChange={e => setSenha(e.target.value)} placeholder="••••••••" required />
            </div>
            {erro && <p style={{ color: "var(--danger)", fontSize: 13, marginBottom: 12 }}>⚠ {erro}</p>}
            <button type="submit" className="btn btn-primary" style={{ width: "100%", justifyContent: "center", padding: "10px" }} disabled={loading}>
              {loading ? "Entrando..." : "Entrar"}
            </button>
          </form>
        </div>

        <div style={{ textAlign: "center", marginTop: 16 }}>
          <button onClick={() => setDark(!dark)} className="btn btn-ghost btn-sm">
            {dark ? "☀️ Modo Claro" : "🌙 Modo Escuro"}
          </button>
        </div>
      </div>
    </div>
  );
}
