import { useState, useEffect } from "react";
import { db, auth } from "../firebase";
import { collection, onSnapshot, setDoc, doc, deleteDoc, query, orderBy } from "firebase/firestore";
import { createUserWithEmailAndPassword } from "firebase/auth";

const PERFIS = [
  { value: "admin", label: "Administrador", desc: "Acesso total" },
  { value: "servo", label: "Servo de Publicações", desc: "Movimentações e consultas" },
  { value: "consulta", label: "Consulta", desc: "Somente visualização" },
];

const EMPTY = { nome: "", email: "", senha: "", perfil: "servo" };

export default function Usuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  useEffect(() => {
    return onSnapshot(query(collection(db, "usuarios"), orderBy("nome")), s =>
      setUsuarios(s.docs.map(d => ({ id: d.id, ...d.data() }))));
  }, []);

  async function salvar() {
    if (!form.nome?.trim()) return setErro("Nome é obrigatório.");
    if (!form.email?.trim()) return setErro("Email é obrigatório.");
    if (!form.senha || form.senha.length < 6) return setErro("Senha deve ter ao menos 6 caracteres.");
    if (usuarios.length >= 5) return setErro("Limite de 5 usuários atingido.");
    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, form.email, form.senha);
      await setDoc(doc(db, "usuarios", cred.user.uid), {
        nome: form.nome.trim(),
        email: form.email.trim(),
        perfil: form.perfil,
        criadoEm: new Date().toISOString(),
      });
      setModal(false);
      setForm(EMPTY);
    } catch (e) {
      if (e.code === "auth/email-already-in-use") setErro("Este email já está em uso.");
      else setErro("Erro ao criar usuário: " + e.message);
    }
    setLoading(false);
  }

  const perfilLabel = { admin: "Administrador", servo: "Servo de Publicações", consulta: "Consulta" };
  const perfilBadge = { admin: "badge-blue", servo: "badge-green", consulta: "badge-yellow" };

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700 }}>Usuários</h1>
          <p style={{ color: "var(--text2)", fontSize: 13 }}>{usuarios.length}/5 usuários cadastrados</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm(EMPTY); setErro(""); setModal(true); }}
          disabled={usuarios.length >= 5}>
          + Novo Usuário
        </button>
      </div>

      {/* Perfis info */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, marginBottom: 20 }}>
        {PERFIS.map(p => (
          <div key={p.value} className="card" style={{ padding: 16 }}>
            <span className={`badge ${perfilBadge[p.value]}`} style={{ marginBottom: 6 }}>{p.label}</span>
            <div style={{ fontSize: 12, color: "var(--text2)" }}>{p.desc}</div>
          </div>
        ))}
      </div>

      <div className="card" style={{ overflow: "hidden" }}>
        <table>
          <thead><tr><th>Nome</th><th>Email</th><th>Perfil</th><th>Criado em</th><th>Ações</th></tr></thead>
          <tbody>
            {usuarios.length === 0 && <tr><td colSpan={5} style={{ textAlign: "center", color: "var(--text3)", padding: 32 }}>Nenhum usuário cadastrado</td></tr>}
            {usuarios.map(u => (
              <tr key={u.id}>
                <td style={{ fontWeight: 600 }}>{u.nome}</td>
                <td style={{ color: "var(--text2)" }}>{u.email}</td>
                <td><span className={`badge ${perfilBadge[u.perfil]}`}>{perfilLabel[u.perfil]}</span></td>
                <td style={{ color: "var(--text2)", fontSize: 12 }}>{u.criadoEm ? new Date(u.criadoEm).toLocaleDateString("pt-BR") : "—"}</td>
                <td>
                  <button className="btn btn-sm" style={{ background: "var(--danger-light)", color: "var(--danger)", border: "none" }}
                    onClick={() => setConfirmDelete(u)}>
                    🗑️ Remover
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ fontSize: 16, fontWeight: 600 }}>Novo Usuário</h2>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label>Nome *</label><input value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} placeholder="Nome completo" /></div>
              <div className="form-group"><label>Email *</label><input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="email@exemplo.com" /></div>
              <div className="form-group"><label>Senha *</label><input type="password" value={form.senha} onChange={e => setForm(f => ({ ...f, senha: e.target.value }))} placeholder="Mínimo 6 caracteres" /></div>
              <div className="form-group">
                <label>Perfil de Acesso</label>
                <select value={form.perfil} onChange={e => setForm(f => ({ ...f, perfil: e.target.value }))}>
                  {PERFIS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                </select>
              </div>
              {erro && <p style={{ color: "var(--danger)", fontSize: 13 }}>⚠ {erro}</p>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setModal(false)}>Cancelar</button>
              <button className="btn btn-primary" onClick={salvar} disabled={loading}>{loading ? "Criando..." : "Criar Usuário"}</button>
            </div>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="modal-overlay" onClick={() => setConfirmDelete(null)}>
          <div className="modal" style={{ maxWidth: 360 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 style={{ fontSize: 16, fontWeight: 600 }}>Remover Usuário</h2></div>
            <div className="modal-body">
              <p>Remover <strong>{confirmDelete.nome}</strong> do sistema? O acesso será revogado.</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setConfirmDelete(null)}>Cancelar</button>
              <button className="btn btn-danger" onClick={async () => { await deleteDoc(doc(db, "usuarios", confirmDelete.id)); setConfirmDelete(null); }}>Remover</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
