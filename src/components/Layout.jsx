import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { useState } from "react";

const NAV = [
  { to: "/", label: "Dashboard", icon: "📊", roles: ["admin", "servo", "consulta"] },
  { to: "/publicacoes", label: "Publicações", icon: "📚", roles: ["admin", "servo"] },
  { to: "/movimentacoes", label: "Movimentações", icon: "🔄", roles: ["admin", "servo"] },
  { to: "/historico", label: "Histórico", icon: "📋", roles: ["admin", "servo", "consulta"] },
  { to: "/relatorios", label: "Relatórios", icon: "📈", roles: ["admin", "servo", "consulta"] },
  { to: "/usuarios", label: "Usuários", icon: "👥", roles: ["admin"] },
];

export default function Layout() {
  const { perfil, logout } = useAuth();
  const { dark, setDark } = useTheme();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  const navItems = NAV.filter(n => !perfil || n.roles.includes(perfil.perfil));

  const perfilLabel = { admin: "Administrador", servo: "Servo de Publicações", consulta: "Consulta" };
  const perfilColor = { admin: "badge-blue", servo: "badge-green", consulta: "badge-yellow" };

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      {/* Sidebar desktop */}
      <aside style={{
        width: 220, background: "var(--bg2)", borderRight: "1px solid var(--border)",
        display: "flex", flexDirection: "column", position: "fixed",
        top: 0, left: 0, bottom: 0, zIndex: 100,
        transform: menuOpen ? "translateX(0)" : undefined,
        transition: "transform 0.2s",
      }} className="sidebar">
        <div style={{ padding: "20px 16px 12px", borderBottom: "1px solid var(--border)" }}>
          <div style={{ fontSize: 22, marginBottom: 4 }}>📚</div>
          <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text)" }}>Balcão de Publicações</div>
        </div>

        <nav style={{ flex: 1, padding: "12px 8px", overflowY: "auto" }}>
          {navItems.map(({ to, label, icon }) => (
            <NavLink key={to} to={to} end={to === "/"} style={({ isActive }) => ({
              display: "flex", alignItems: "center", gap: 10,
              padding: "9px 12px", borderRadius: 8, marginBottom: 2,
              textDecoration: "none", fontSize: 13, fontWeight: 500,
              color: isActive ? "var(--primary)" : "var(--text2)",
              background: isActive ? "var(--primary-light)" : "transparent",
              transition: "all 0.15s",
            })}>
              <span>{icon}</span> {label}
            </NavLink>
          ))}
        </nav>

        <div style={{ padding: "12px 16px", borderTop: "1px solid var(--border)" }}>
          <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>{perfil?.nome || "Usuário"}</div>
            <span className={`badge ${perfilColor[perfil?.perfil] || "badge-blue"}`} style={{ marginTop: 3 }}>
              {perfilLabel[perfil?.perfil] || perfil?.perfil}
            </span>
          </div>
          <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
            <button onClick={() => setDark(!dark)} className="btn btn-ghost btn-sm" style={{ flex: 1, justifyContent: "center" }}>
              {dark ? "☀️" : "🌙"}
            </button>
            <button onClick={handleLogout} className="btn btn-ghost btn-sm" style={{ flex: 1, justifyContent: "center" }}>
              Sair
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile header */}
      <header style={{
        display: "none", position: "fixed", top: 0, left: 0, right: 0,
        background: "var(--bg2)", borderBottom: "1px solid var(--border)",
        padding: "12px 16px", alignItems: "center", justifyContent: "space-between",
        zIndex: 200,
      }} className="mobile-header">
        <div style={{ fontWeight: 700, fontSize: 14 }}>📚 Balcão</div>
        <button onClick={() => setMenuOpen(!menuOpen)} className="btn btn-ghost btn-sm">☰</button>
      </header>

      {menuOpen && <div onClick={() => setMenuOpen(false)} style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 99,
      }} />}

      <main style={{ flex: 1, marginLeft: 220, padding: "24px", minHeight: "100vh" }} className="main-content">
        <Outlet />
      </main>

      <style>{`
        @media (max-width: 768px) {
          .sidebar { transform: translateX(-100%); }
          .sidebar.open { transform: translateX(0) !important; }
          .mobile-header { display: flex !important; }
          .main-content { margin-left: 0 !important; padding-top: 64px !important; }
        }
      `}</style>
    </div>
  );
}
