import { useState, useEffect } from "react";
import { db } from "../firebase";
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, query, orderBy } from "firebase/firestore";
import { useAuth } from "../contexts/AuthContext";

const CATEGORIAS = ["Bíblia", "Livro", "Brochura", "A Sentinela", "Despertai!", "Folheto", "Formulários e Itens", "Outros"];

const EMPTY = { codigo: "", nome: "", categoria: "Livro", quantidade: 0, estoqueMinimo: 5 };

export default function Publicacoes() {
  const { perfil } = useAuth();
  const isAdmin = perfil?.perfil === "admin";
  const [pubs, setPubs] = useState([]);
  const [busca, setBusca] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState("");
  const [filtroEstoque, setFiltroEstoque] = useState(false);
  const [ordem, setOrdem] = useState("nome");
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [erro, setErro] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(null);

  useEffect(() => {
    const q = query(collection(db, "publicacoes"), orderBy("nome"));
    return onSnapshot(q, s => setPubs(s.docs.map(d => ({ id: d.id, ...d.data() }))));
  }, []);

  let lista = pubs
    .filter(p => {
      const b = busca.toLowerCase();
      return (!busca || p.nome?.toLowerCase().includes(b) || p.codigo?.toLowerCase().includes(b));
    })
    .filter(p => !filtroCategoria || p.categoria === filtroCategoria)
    .filter(p => !filtroEstoque || (p.estoqueMinimo && p.quantidade <= p.estoqueMinimo));

  if (ordem === "nome") lista = [...lista].sort((a, b) => a.nome?.localeCompare(b.nome));
  else if (ordem === "maior") lista = [...lista].sort((a, b) => b.quantidade - a.quantidade);
  else if (ordem === "menor") lista = [...lista].sort((a, b) => a.quantidade - b.quantidade);

  function abrirNova() { setForm(EMPTY); setErro(""); setModal("nova"); }
  function abrirEditar(pub) { setForm({ ...pub }); setErro(""); setModal("editar"); }

  async function salvar() {
    if (!form.nome?.trim()) return setErro("Nome é obrigatório.");
    if (!form.codigo?.trim()) return setErro("Código é obrigatório.");
    try {
      if (modal === "nova") {
        await addDoc(collection(db, "publicacoes"), { ...form, quantidade: Number(form.quantidade), estoqueMinimo: Number(form.estoqueMinimo), criadoEm: serverTimestamp() });
      } else {
        await updateDoc(doc(db, "publicacoes", form.id), { codigo: form.codigo, nome: form.nome, categoria: form.categoria, estoqueMinimo: Number(form.estoqueMinimo) });
      }
      setModal(null);
    } catch { setErro("Erro ao salvar."); }
  }

  async function excluir(id) {
    await deleteDoc(doc(db, "publicacoes", id));
    setConfirmDelete(null);
  }

  const estoqueColor = (p) => {
    if (p.estoqueMinimo && p.quantidade <= p.estoqueMinimo) return "var(--danger)";
    if (p.quantidade < 5) return "var(--warning)";
    return "var(--success)";
  };

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700 }}>Publicações</h1>
          <p style={{ color: "var(--text2)", fontSize: 13 }}>{lista.length} publicação(ões)</p>
        </div>
        {isAdmin && <button className="btn btn-primary" onClick={abrirNova}>+ Nova Publicação</button>}
      </div>

      {/* Filtros */}
      <div className="card" style={{ padding: 14, marginBottom: 16, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        <input placeholder="Buscar por código ou nome..." value={busca} onChange={e => setBusca(e.target.value)} style={{ maxWidth: 240 }} />
        <select value={filtroCategoria} onChange={e => setFiltroCategoria(e.target.value)} style={{ maxWidth: 180 }}>
          <option value="">Todas as categorias</option>
          {CATEGORIAS.map(c => <option key={c}>{c}</option>)}
        </select>
        <select value={ordem} onChange={e => setOrdem(e.target.value)} style={{ maxWidth: 160 }}>
          <option value="nome">A–Z</option>
          <option value="maior">Maior quantidade</option>
          <option value="menor">Menor quantidade</option>
        </select>
        <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer", color: "var(--text2)", marginBottom: 0 }}>
          <input type="checkbox" checked={filtroEstoque} onChange={e => setFiltroEstoque(e.target.checked)} style={{ width: "auto" }} />
          Estoque baixo
        </label>
      </div>

      <div className="card" style={{ overflow: "hidden" }}>
        <table>
          <thead><tr>
            <th>Código</th><th>Nome</th><th>Categoria</th><th>Quantidade</th><th>Mínimo</th>
            {isAdmin && <th>Ações</th>}
          </tr></thead>
          <tbody>
            {lista.length === 0 && <tr><td colSpan={6} style={{ textAlign: "center", color: "var(--text3)", padding: 32 }}>Nenhuma publicação encontrada</td></tr>}
            {lista.map(p => (
              <tr key={p.id}>
                <td style={{ fontFamily: "monospace", color: "var(--text2)" }}>{p.codigo}</td>
                <td style={{ fontWeight: 500 }}>{p.nome}</td>
                <td><span className="badge badge-blue">{p.categoria}</span></td>
                <td><span style={{ fontWeight: 700, color: estoqueColor(p) }}>{p.quantidade}</span></td>
                <td style={{ color: "var(--text2)" }}>{p.estoqueMinimo || "—"}</td>
                {isAdmin && <td>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => abrirEditar(p)}>✏️ Editar</button>
                    <button className="btn btn-sm" style={{ background: "var(--danger-light)", color: "var(--danger)", border: "none" }} onClick={() => setConfirmDelete(p)}>🗑️</button>
                  </div>
                </td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal nova/editar */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ fontSize: 16, fontWeight: 600 }}>{modal === "nova" ? "Nova Publicação" : "Editar Publicação"}</h2>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label>Código *</label><input value={form.codigo || ""} onChange={e => setForm(f => ({ ...f, codigo: e.target.value }))} /></div>
              <div className="form-group"><label>Nome *</label><input value={form.nome || ""} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} /></div>
              <div className="form-group"><label>Categoria</label>
                <select value={form.categoria || "Livro"} onChange={e => setForm(f => ({ ...f, categoria: e.target.value }))}>
                  {CATEGORIAS.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              {modal === "nova" && <div className="form-group"><label>Quantidade Inicial</label><input type="number" min="0" value={form.quantidade || 0} onChange={e => setForm(f => ({ ...f, quantidade: e.target.value }))} /></div>}
              <div className="form-group"><label>Estoque Mínimo</label><input type="number" min="0" value={form.estoqueMinimo || 0} onChange={e => setForm(f => ({ ...f, estoqueMinimo: e.target.value }))} /></div>
              {erro && <p style={{ color: "var(--danger)", fontSize: 13 }}>⚠ {erro}</p>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancelar</button>
              <button className="btn btn-primary" onClick={salvar}>Salvar</button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmar exclusão */}
      {confirmDelete && (
        <div className="modal-overlay" onClick={() => setConfirmDelete(null)}>
          <div className="modal" style={{ maxWidth: 360 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 style={{ fontSize: 16, fontWeight: 600 }}>Confirmar Exclusão</h2></div>
            <div className="modal-body">
              <p>Tem certeza que deseja excluir <strong>{confirmDelete.nome}</strong>? Esta ação não pode ser desfeita.</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setConfirmDelete(null)}>Cancelar</button>
              <button className="btn btn-danger" onClick={() => excluir(confirmDelete.id)}>Excluir</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
