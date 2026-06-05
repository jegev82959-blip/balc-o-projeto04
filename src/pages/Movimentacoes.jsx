import { useState, useEffect } from "react";
import { db } from "../firebase";
import { collection, onSnapshot, addDoc, updateDoc, doc, serverTimestamp, query, orderBy } from "firebase/firestore";
import { useAuth } from "../contexts/AuthContext";

const TIPOS = [
  { value: "entrada", label: "Entrada", icon: "📥", color: "var(--success)" },
  { value: "saida", label: "Saída", icon: "📤", color: "var(--danger)" },
  { value: "ajuste", label: "Ajuste", icon: "🔧", color: "var(--warning)" },
];

export default function Movimentacoes() {
  const { perfil, user } = useAuth();
  const [pubs, setPubs] = useState([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ tipo: "entrada", publicacaoId: "", quantidade: 1, motivo: "" });
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return onSnapshot(query(collection(db, "publicacoes"), orderBy("nome")), s =>
      setPubs(s.docs.map(d => ({ id: d.id, ...d.data() }))));
  }, []);

  const pubSel = pubs.find(p => p.id === form.publicacaoId);

  async function registrar() {
    if (!form.publicacaoId) return setErro("Selecione uma publicação.");
    const qtd = parseInt(form.quantidade);
    if (!qtd || qtd < 1) return setErro("Quantidade deve ser ao menos 1.");
    if (form.tipo === "saida" && pubSel && qtd > pubSel.quantidade) return setErro(`Estoque insuficiente. Disponível: ${pubSel.quantidade}`);
    setLoading(true);
    try {
      const novaQtd = form.tipo === "entrada"
        ? (pubSel.quantidade || 0) + qtd
        : form.tipo === "saida"
          ? (pubSel.quantidade || 0) - qtd
          : parseInt(form.ajusteQtd || pubSel.quantidade);

      await updateDoc(doc(db, "publicacoes", form.publicacaoId), { quantidade: novaQtd });
      await addDoc(collection(db, "movimentacoes"), {
        tipo: form.tipo,
        publicacaoId: form.publicacaoId,
        publicacaoNome: pubSel.nome,
        publicacaoCodigo: pubSel.codigo,
        quantidade: qtd,
        motivo: form.motivo || "",
        usuarioId: user.uid,
        usuarioNome: perfil?.nome || user.email,
        data: serverTimestamp(),
      });
      setModal(false);
      setForm({ tipo: "entrada", publicacaoId: "", quantidade: 1, motivo: "" });
    } catch { setErro("Erro ao registrar."); }
    setLoading(false);
  }

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700 }}>Movimentações</h1>
          <p style={{ color: "var(--text2)", fontSize: 13 }}>Registre entradas, saídas e ajustes</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setErro(""); setModal(true); }}>+ Nova Movimentação</button>
      </div>

      {/* Cards de tipo */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginBottom: 24 }}>
        {TIPOS.map(t => (
          <div key={t.value} className="card" style={{ padding: 20, cursor: "pointer", borderLeft: `4px solid ${t.color}` }}
            onClick={() => { setForm(f => ({ ...f, tipo: t.value })); setErro(""); setModal(true); }}>
            <div style={{ fontSize: 28, marginBottom: 8 }}>{t.icon}</div>
            <div style={{ fontWeight: 600, color: t.color }}>{t.label}</div>
            <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 4 }}>
              {t.value === "entrada" ? "Recebimento de publicações" : t.value === "saida" ? "Distribuição de publicações" : "Correção de inventário"}
            </div>
          </div>
        ))}
      </div>

      {/* Estoque rápido */}
      <div className="card" style={{ overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", fontWeight: 600, fontSize: 14 }}>
          Estoque Atual
        </div>
        <table>
          <thead><tr><th>Código</th><th>Publicação</th><th>Categoria</th><th>Quantidade</th><th>Ação</th></tr></thead>
          <tbody>
            {pubs.map(p => (
              <tr key={p.id}>
                <td style={{ fontFamily: "monospace", color: "var(--text2)" }}>{p.codigo}</td>
                <td style={{ fontWeight: 500 }}>{p.nome}</td>
                <td><span className="badge badge-blue">{p.categoria}</span></td>
                <td style={{ fontWeight: 700, color: p.estoqueMinimo && p.quantidade <= p.estoqueMinimo ? "var(--danger)" : "var(--success)" }}>{p.quantidade}</td>
                <td>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button className="btn btn-sm" style={{ background: "var(--success-light)", color: "var(--success)", border: "none" }}
                      onClick={() => { setForm({ tipo: "entrada", publicacaoId: p.id, quantidade: 1, motivo: "" }); setErro(""); setModal(true); }}>
                      + Entrada
                    </button>
                    <button className="btn btn-sm" style={{ background: "var(--danger-light)", color: "var(--danger)", border: "none" }}
                      onClick={() => { setForm({ tipo: "saida", publicacaoId: p.id, quantidade: 1, motivo: "" }); setErro(""); setModal(true); }}>
                      − Saída
                    </button>
                  </div>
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
              <h2 style={{ fontSize: 16, fontWeight: 600 }}>Nova Movimentação</h2>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Tipo</label>
                <div style={{ display: "flex", gap: 8 }}>
                  {TIPOS.map(t => (
                    <button key={t.value} className="btn btn-sm" onClick={() => setForm(f => ({ ...f, tipo: t.value }))}
                      style={{ flex: 1, justifyContent: "center", background: form.tipo === t.value ? t.color : "var(--bg3)", color: form.tipo === t.value ? "#fff" : "var(--text2)", border: "none" }}>
                      {t.icon} {t.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label>Publicação *</label>
                <select value={form.publicacaoId} onChange={e => setForm(f => ({ ...f, publicacaoId: e.target.value }))}>
                  <option value="">Selecione...</option>
                  {pubs.map(p => <option key={p.id} value={p.id}>{p.nome} (Qtd: {p.quantidade})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Quantidade *</label>
                <input type="number" min="1" value={form.quantidade} onChange={e => setForm(f => ({ ...f, quantidade: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Motivo / Observação</label>
                <input placeholder={form.tipo === "entrada" ? "Ex: Recebido da filial" : form.tipo === "saida" ? "Ex: Distribuição" : "Ex: Correção de inventário"}
                  value={form.motivo} onChange={e => setForm(f => ({ ...f, motivo: e.target.value }))} />
              </div>
              {pubSel && <div style={{ background: "var(--bg3)", borderRadius: 8, padding: 12, fontSize: 13, color: "var(--text2)" }}>
                Estoque atual de <strong style={{ color: "var(--text)" }}>{pubSel.nome}</strong>: <strong>{pubSel.quantidade}</strong> unidades
              </div>}
              {erro && <p style={{ color: "var(--danger)", fontSize: 13, marginTop: 12 }}>⚠ {erro}</p>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setModal(false)}>Cancelar</button>
              <button className="btn btn-primary" onClick={registrar} disabled={loading}>{loading ? "Registrando..." : "Confirmar"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
