import { useState, useEffect } from "react";
import { db } from "../firebase";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";

export default function Relatorios() {
  const [pubs, setPubs] = useState([]);
  const [movs, setMovs] = useState([]);
  const [mes, setMes] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });

  useEffect(() => {
    const u1 = onSnapshot(query(collection(db, "publicacoes"), orderBy("nome")), s => setPubs(s.docs.map(d => ({ id: d.id, ...d.data() }))));
    const u2 = onSnapshot(query(collection(db, "movimentacoes"), orderBy("data", "desc")), s => setMovs(s.docs.map(d => ({ id: d.id, ...d.data() }))));
    return () => { u1(); u2(); };
  }, []);

  const [ano, mesNum] = mes.split("-").map(Number);
  const inicio = new Date(ano, mesNum - 1, 1);
  const fim = new Date(ano, mesNum, 0, 23, 59, 59);

  const movsDoMes = movs.filter(m => {
    if (!m.data?.toDate) return false;
    const d = m.data.toDate();
    return d >= inicio && d <= fim;
  });

  const entradas = movsDoMes.filter(m => m.tipo === "entrada");
  const saidas = movsDoMes.filter(m => m.tipo === "saida");
  const totalEntradas = entradas.reduce((a, m) => a + m.quantidade, 0);
  const totalSaidas = saidas.reduce((a, m) => a + m.quantidade, 0);

  // Ranking por categoria
  const rankingMap = {};
  saidas.forEach(m => {
    rankingMap[m.publicacaoNome] = (rankingMap[m.publicacaoNome] || 0) + m.quantidade;
  });
  const ranking = Object.entries(rankingMap).sort((a, b) => b[1] - a[1]).slice(0, 10);

  function formatData(ts) {
    if (!ts?.toDate) return "—";
    return ts.toDate().toLocaleDateString("pt-BR");
  }

  async function exportarPDF() {
    const { default: jsPDF } = await import("jspdf");
    const { default: autoTable } = await import("jspdf-autotable");
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text(`Relatório Mensal — ${mes}`, 14, 18);
    doc.setFontSize(11);
    doc.text(`Total de entradas: ${totalEntradas} | Total de saídas: ${totalSaidas}`, 14, 28);
    autoTable(doc, {
      startY: 35,
      head: [["Data", "Usuário", "Tipo", "Publicação", "Qtd", "Motivo"]],
      body: movsDoMes.map(m => [
        formatData(m.data), m.usuarioNome, m.tipo, m.publicacaoNome, m.quantidade, m.motivo || ""
      ]),
    });
    doc.save(`relatorio-${mes}.pdf`);
  }

  async function exportarExcel() {
    const XLSX = await import("xlsx");
    const dados = movsDoMes.map(m => ({
      Data: formatData(m.data),
      Usuário: m.usuarioNome,
      Tipo: m.tipo,
      Publicação: m.publicacaoNome,
      Código: m.publicacaoCodigo,
      Quantidade: m.quantidade,
      Motivo: m.motivo || "",
    }));
    const ws = XLSX.utils.json_to_sheet(dados);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Movimentações");

    // Estoque atual
    const estoque = pubs.map(p => ({ Código: p.codigo, Nome: p.nome, Categoria: p.categoria, Quantidade: p.quantidade, "Estoque Mínimo": p.estoqueMinimo || "" }));
    const ws2 = XLSX.utils.json_to_sheet(estoque);
    XLSX.utils.book_append_sheet(wb, ws2, "Estoque Atual");

    XLSX.writeFile(wb, `relatorio-${mes}.xlsx`);
  }

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700 }}>Relatórios</h1>
          <p style={{ color: "var(--text2)", fontSize: 13 }}>Resumo mensal do acervo</p>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <input type="month" value={mes} onChange={e => setMes(e.target.value)} style={{ width: "auto" }} />
          <button className="btn btn-ghost" onClick={exportarPDF}>📄 PDF</button>
          <button className="btn btn-success" onClick={exportarExcel}>📊 Excel</button>
        </div>
      </div>

      {/* Resumo */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16, marginBottom: 24 }}>
        {[
          { label: "Total de Entradas", value: totalEntradas, color: "var(--success)" },
          { label: "Total de Saídas", value: totalSaidas, color: "var(--danger)" },
          { label: "Saldo do Mês", value: totalEntradas - totalSaidas, color: totalEntradas >= totalSaidas ? "var(--success)" : "var(--danger)" },
          { label: "Movimentações", value: movsDoMes.length, color: "var(--primary)" },
        ].map(c => (
          <div key={c.label} className="card" style={{ padding: 20 }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: c.color }}>{c.value}</div>
            <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 4 }}>{c.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        {/* Ranking de saídas */}
        <div className="card" style={{ overflow: "hidden" }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", fontWeight: 600, fontSize: 14 }}>
            🏆 Mais Distribuídas no Mês
          </div>
          <table>
            <thead><tr><th>#</th><th>Publicação</th><th>Qtd Saída</th></tr></thead>
            <tbody>
              {ranking.length === 0 && <tr><td colSpan={3} style={{ textAlign: "center", color: "var(--text3)", padding: 24 }}>Sem dados</td></tr>}
              {ranking.map(([nome, qtd], i) => (
                <tr key={nome}>
                  <td style={{ fontWeight: 700, color: i === 0 ? "#f59e0b" : "var(--text2)" }}>{i + 1}º</td>
                  <td>{nome}</td>
                  <td style={{ fontWeight: 700, color: "var(--danger)" }}>{qtd}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Estoque atual */}
        <div className="card" style={{ overflow: "hidden" }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", fontWeight: 600, fontSize: 14 }}>
            📦 Estoque Atual
          </div>
          <table>
            <thead><tr><th>Publicação</th><th>Categoria</th><th>Qtd</th></tr></thead>
            <tbody>
              {pubs.map(p => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 500 }}>{p.nome}</td>
                  <td><span className="badge badge-blue">{p.categoria}</span></td>
                  <td style={{ fontWeight: 700, color: p.estoqueMinimo && p.quantidade <= p.estoqueMinimo ? "var(--danger)" : "var(--success)" }}>{p.quantidade}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Histórico do mês */}
      <div className="card" style={{ marginTop: 16, overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", fontWeight: 600, fontSize: 14 }}>
          Histórico Completo — {mes}
        </div>
        <table>
          <thead><tr><th>Data</th><th>Usuário</th><th>Tipo</th><th>Publicação</th><th>Quantidade</th><th>Motivo</th></tr></thead>
          <tbody>
            {movsDoMes.length === 0 && <tr><td colSpan={6} style={{ textAlign: "center", color: "var(--text3)", padding: 24 }}>Nenhuma movimentação neste mês</td></tr>}
            {movsDoMes.map(m => (
              <tr key={m.id}>
                <td>{formatData(m.data)}</td>
                <td>{m.usuarioNome}</td>
                <td><span className="badge" style={{
                  background: m.tipo === "entrada" ? "var(--success-light)" : m.tipo === "saida" ? "var(--danger-light)" : "var(--warning-light)",
                  color: m.tipo === "entrada" ? "var(--success)" : m.tipo === "saida" ? "var(--danger)" : "var(--warning)"
                }}>{m.tipo}</span></td>
                <td>{m.publicacaoNome}</td>
                <td style={{ fontWeight: 700, color: m.tipo === "saida" ? "var(--danger)" : "var(--success)" }}>
                  {m.tipo === "saida" ? "−" : "+"}{m.quantidade}
                </td>
                <td style={{ color: "var(--text2)" }}>{m.motivo || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
