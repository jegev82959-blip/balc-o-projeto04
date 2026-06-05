import { useState, useEffect } from "react";
import { db } from "../firebase";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";

const TIPO_LABEL = { entrada: "Entrada", saida: "Saída", ajuste: "Ajuste" };
const TIPO_COLOR = { entrada: "var(--success)", saida: "var(--danger)", ajuste: "var(--warning)" };
const TIPO_BG = { entrada: "var(--success-light)", saida: "var(--danger-light)", ajuste: "var(--warning-light)" };

export default function Historico() {
  const [movs, setMovs] = useState([]);
  const [busca, setBusca] = useState("");
  const [filtroTipo, setFiltroTipo] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");

  useEffect(() => {
    const q = query(collection(db, "movimentacoes"), orderBy("data", "desc"));
    return onSnapshot(q, s => setMovs(s.docs.map(d => ({ id: d.id, ...d.data() }))));
  }, []);

  function formatData(ts) {
    if (!ts?.toDate) return "—";
    const d = ts.toDate();
    return d.toLocaleDateString("pt-BR") + " " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  }

  const lista = movs.filter(m => {
    const b = busca.toLowerCase();
    const matchBusca = !busca || m.publicacaoNome?.toLowerCase().includes(b) || m.usuarioNome?.toLowerCase().includes(b) || m.publicacaoCodigo?.toLowerCase().includes(b);
    const matchTipo = !filtroTipo || m.tipo === filtroTipo;
    let matchData = true;
    if (m.data?.toDate) {
      const d = m.data.toDate();
      if (dataInicio) matchData = matchData && d >= new Date(dataInicio);
      if (dataFim) matchData = matchData && d <= new Date(dataFim + "T23:59:59");
    }
    return matchBusca && matchTipo && matchData;
  });

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700 }}>Histórico de Movimentações</h1>
        <p style={{ color: "var(--text2)", fontSize: 13 }}>{lista.length} registro(s)</p>
      </div>

      <div className="card" style={{ padding: 14, marginBottom: 16, display: "flex", gap: 10, flexWrap: "wrap" }}>
        <input placeholder="Buscar por publicação ou usuário..." value={busca} onChange={e => setBusca(e.target.value)} style={{ maxWidth: 260 }} />
        <select value={filtroTipo} onChange={e => setFiltroTipo(e.target.value)} style={{ maxWidth: 140 }}>
          <option value="">Todos os tipos</option>
          <option value="entrada">Entrada</option>
          <option value="saida">Saída</option>
          <option value="ajuste">Ajuste</option>
        </select>
        <input type="date" value={dataInicio} onChange={e => setDataInicio(e.target.value)} style={{ maxWidth: 160 }} />
        <input type="date" value={dataFim} onChange={e => setDataFim(e.target.value)} style={{ maxWidth: 160 }} />
        {(busca || filtroTipo || dataInicio || dataFim) && (
          <button className="btn btn-ghost btn-sm" onClick={() => { setBusca(""); setFiltroTipo(""); setDataInicio(""); setDataFim(""); }}>
            Limpar filtros
          </button>
        )}
      </div>

      <div className="card" style={{ overflow: "hidden" }}>
        <table>
          <thead><tr>
            <th>Data / Hora</th>
            <th>Usuário</th>
            <th>Tipo</th>
            <th>Publicação</th>
            <th>Código</th>
            <th>Quantidade</th>
            <th>Motivo</th>
          </tr></thead>
          <tbody>
            {lista.length === 0 && <tr><td colSpan={7} style={{ textAlign: "center", color: "var(--text3)", padding: 32 }}>Nenhuma movimentação encontrada</td></tr>}
            {lista.map(m => (
              <tr key={m.id}>
                <td style={{ fontFamily: "monospace", fontSize: 12, color: "var(--text2)" }}>{formatData(m.data)}</td>
                <td style={{ fontWeight: 500 }}>{m.usuarioNome}</td>
                <td>
                  <span className="badge" style={{ background: TIPO_BG[m.tipo], color: TIPO_COLOR[m.tipo] }}>
                    {TIPO_LABEL[m.tipo]}
                  </span>
                </td>
                <td>{m.publicacaoNome}</td>
                <td style={{ fontFamily: "monospace", color: "var(--text2)" }}>{m.publicacaoCodigo}</td>
                <td style={{ fontWeight: 700, color: TIPO_COLOR[m.tipo] }}>
                  {m.tipo === "saida" ? "−" : "+"}{m.quantidade}
                </td>
                <td style={{ color: "var(--text2)", maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {m.motivo || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
