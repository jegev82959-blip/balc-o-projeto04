import { useEffect, useState } from "react";
import { db } from "../firebase";
import { collection, onSnapshot, query, orderBy, limit, where, Timestamp } from "firebase/firestore";

function StatCard({ icon, label, value, color, sub }) {
  return (
    <div className="card" style={{ padding: 20, display: "flex", alignItems: "flex-start", gap: 14 }}>
      <div style={{
        width: 44, height: 44, borderRadius: 10, display: "flex",
        alignItems: "center", justifyContent: "center", fontSize: 20,
        background: color + "22", flexShrink: 0,
      }}>{icon}</div>
      <div>
        <div style={{ fontSize: 24, fontWeight: 700, color: "var(--text)" }}>{value}</div>
        <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 1 }}>{label}</div>
        {sub && <div style={{ fontSize: 11, color: color, marginTop: 3 }}>{sub}</div>}
      </div>
    </div>
  );
}

const TIPO_LABEL = { entrada: "Entrada", saida: "Saída", ajuste: "Ajuste" };
const TIPO_COLOR = { entrada: "var(--success)", saida: "var(--danger)", ajuste: "var(--warning)" };

export default function Dashboard() {
  const [pubs, setPubs] = useState([]);
  const [movs, setMovs] = useState([]);
  const [ultimos, setUltimos] = useState([]);

  useEffect(() => {
    const u1 = onSnapshot(collection(db, "publicacoes"), s => setPubs(s.docs.map(d => ({ id: d.id, ...d.data() }))));
    const u2 = onSnapshot(collection(db, "movimentacoes"), s => setMovs(s.docs.map(d => ({ id: d.id, ...d.data() }))));
    const q = query(collection(db, "movimentacoes"), orderBy("data", "desc"), limit(8));
    const u3 = onSnapshot(q, s => setUltimos(s.docs.map(d => ({ id: d.id, ...d.data() }))));
    return () => { u1(); u2(); u3(); };
  }, []);

  const agora = new Date();
  const inicioMes = new Date(agora.getFullYear(), agora.getMonth(), 1);
  const movsDoMes = movs.filter(m => m.data?.toDate?.() >= inicioMes);
  const entradasMes = movsDoMes.filter(m => m.tipo === "entrada").reduce((a, m) => a + m.quantidade, 0);
  const saidasMes = movsDoMes.filter(m => m.tipo === "saida").reduce((a, m) => a + m.quantidade, 0);
  const estoqueBaixo = pubs.filter(p => p.estoqueMinimo && p.quantidade <= p.estoqueMinimo);

  function formatData(ts) {
    if (!ts?.toDate) return "—";
    return ts.toDate().toLocaleDateString("pt-BR");
  }

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700 }}>Dashboard</h1>
        <p style={{ color: "var(--text2)", fontSize: 13 }}>Visão geral do acervo</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginBottom: 24 }}>
        <StatCard icon="📚" label="Total de Publicações" value={pubs.length} color="#2563eb" />
        <StatCard icon="📥" label="Entradas do Mês" value={entradasMes} color="#16a34a" />
        <StatCard icon="📤" label="Saídas do Mês" value={saidasMes} color="#dc2626" />
        <StatCard icon="⚠️" label="Estoque Baixo" value={estoqueBaixo.length} color="#d97706"
          sub={estoqueBaixo.length > 0 ? estoqueBaixo.slice(0, 2).map(p => p.nome).join(", ") : "Tudo ok"} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        {/* Últimas movimentações */}
        <div className="card" style={{ padding: 0, overflow: "hidden" }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", fontWeight: 600, fontSize: 14 }}>
            Últimas Movimentações
          </div>
          <table>
            <thead><tr>
              <th>Data</th><th>Tipo</th><th>Publicação</th><th>Qtd</th>
            </tr></thead>
            <tbody>
              {ultimos.length === 0 && <tr><td colSpan={4} style={{ textAlign: "center", color: "var(--text3)" }}>Nenhuma movimentação</td></tr>}
              {ultimos.map(m => (
                <tr key={m.id}>
                  <td>{formatData(m.data)}</td>
                  <td><span className="badge" style={{ background: TIPO_COLOR[m.tipo] + "22", color: TIPO_COLOR[m.tipo] }}>{TIPO_LABEL[m.tipo]}</span></td>
                  <td style={{ maxWidth: 120, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.publicacaoNome}</td>
                  <td style={{ color: m.tipo === "saida" ? "var(--danger)" : "var(--success)", fontWeight: 600 }}>
                    {m.tipo === "saida" ? "-" : "+"}{m.quantidade}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Estoque baixo */}
        <div className="card" style={{ padding: 0, overflow: "hidden" }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", fontWeight: 600, fontSize: 14 }}>
            ⚠️ Atenção — Estoque Baixo
          </div>
          <table>
            <thead><tr><th>Publicação</th><th>Qtd</th><th>Mínimo</th></tr></thead>
            <tbody>
              {estoqueBaixo.length === 0 && <tr><td colSpan={3} style={{ textAlign: "center", color: "var(--text3)" }}>Nenhum item crítico</td></tr>}
              {estoqueBaixo.map(p => (
                <tr key={p.id}>
                  <td>{p.nome}</td>
                  <td style={{ color: "var(--danger)", fontWeight: 700 }}>{p.quantidade}</td>
                  <td style={{ color: "var(--text2)" }}>{p.estoqueMinimo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
