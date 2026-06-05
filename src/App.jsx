import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import Login from "./pages/Login";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Publicacoes from "./pages/Publicacoes";
import Movimentacoes from "./pages/Movimentacoes";
import Historico from "./pages/Historico";
import Relatorios from "./pages/Relatorios";
import Usuarios from "./pages/Usuarios";

function PrivateRoute({ children, roles }) {
  const { user, perfil, loading } = useAuth();
  if (loading) return <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", color: "var(--text2)" }}>Carregando...</div>;
  if (!user) return <Navigate to="/login" />;
  if (roles && perfil && !roles.includes(perfil.perfil)) return <Navigate to="/" />;
  return children;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
              <Route index element={<Dashboard />} />
              <Route path="publicacoes" element={<PrivateRoute roles={["admin", "servo"]}><Publicacoes /></PrivateRoute>} />
              <Route path="movimentacoes" element={<PrivateRoute roles={["admin", "servo"]}><Movimentacoes /></PrivateRoute>} />
              <Route path="historico" element={<Historico />} />
              <Route path="relatorios" element={<Relatorios />} />
              <Route path="usuarios" element={<PrivateRoute roles={["admin"]}><Usuarios /></PrivateRoute>} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
