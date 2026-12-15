import { money } from '../store';
import { useEffect, useState } from 'react';
import { api } from '../hooks/useAuth';
import { LineChart, BarChart, short } from '../components/Charts';
import { Eye, ShoppingCart, ShoppingBag, MousePointerClick } from 'lucide-react';

interface Row { id: string; brand: string; name_pl: string; views: number; adds: number; sold: number; }
interface Source { source: string; visits: number; orders: number; revenue: number; }
interface Data {
  days: number;
  totals: { views: number; adds: number; sold: number };
  products: Row[];
  sources?: Source[];
  funnel?: { views: number; adds: number; checkouts: number; orders: number };
  abandoned?: { sent: number; recovered: number };
}

const pct = (a: number, b: number) => (b > 0 ? `${((a / b) * 100).toFixed(1)}%` : '—');

export default function Analytics() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [series, setSeries] = useState<{ day: string; visits: number; views: number; adds: number }[]>([]);

  useEffect(() => {
    setLoading(true);
    api.get('/admin/analytics', { params: { days } })
      .then((r) => setData(r.data))
      .catch((e) => console.error('Erro ao carregar estatísticas:', e))
      .finally(() => setLoading(false));
  }, [days]);

  useEffect(() => {
    api.get('/admin/charts', { params: { days: Math.min(days, 90) } }).then((r) => setSeries(r.data.series)).catch(() => undefined);
  }, [days]);

  const t = data?.totals ?? { views: 0, adds: 0, sold: 0 };
  const cards = [
    { label: 'Visualizações de produto', value: t.views, icon: Eye, color: '#2196f3' },
    { label: 'Adições ao carrinho', value: t.adds, icon: ShoppingCart, color: '#ff9800' },
    { label: 'Pares vendidos', value: t.sold, icon: ShoppingBag, color: '#4caf50' },
    { label: 'Visita → carrinho', value: pct(t.adds, t.views), icon: MousePointerClick, color: '#9c27b0' },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <h1 className="page-title" style={{ marginBottom: 0 }}>Estatísticas de produtos</h1>
        <select value={days} onChange={(e) => setDays(Number(e.target.value))} style={{ width: 'auto' }}>
          <option value={7}>Últimos 7 dias</option>
          <option value={30}>Últimos 30 dias</option>
          <option value={90}>Últimos 90 dias</option>
          <option value={365}>Último ano</option>
        </select>
      </div>

      <div className="stat-grid">
        {cards.map((c) => (
          <div key={c.label} className="card stat-card">
            <c.icon size={26} style={{ color: c.color }} />
            <div>
              <div className="stat-label">{c.label}</div>
              <div className="stat-value">{c.value}</div>
            </div>
          </div>
        ))}
      </div>


      {series.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
          <div className="card">
            <h2 className="section-title">Visitas, produtos vistos e carrinho por dia</h2>
            <LineChart labels={series.map((p) => short(p.day))} series={[
              { name: 'Visitas', color: '#9c27b0', values: series.map((p) => p.visits) },
              { name: 'Produtos vistos', color: '#2196f3', values: series.map((p) => p.views) },
              { name: 'Adições ao carrinho', color: '#ff9800', values: series.map((p) => p.adds) },
            ]} />
          </div>
          <div className="card">
            <h2 className="section-title">Produtos mais vistos (top 8)</h2>
            <BarChart data={(data?.products ?? []).slice(0, 8).map((p) => ({ label: p.id.replace(/^ws-0*/i, '#'), value: p.views }))} color="#2196f3" />
          </div>
        </div>
      )}

      {data?.funnel && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h2 className="section-title">Funil de vendas</h2>
          {[
            { label: 'Viram um produto', value: data.funnel.views },
            { label: 'Adicionaram ao carrinho', value: data.funnel.adds },
            { label: 'Iniciaram o pagamento', value: data.funnel.checkouts },
            { label: 'Compraram (pedidos)', value: data.funnel.orders },
          ].map((step, i, arr) => {
            const max = Math.max(arr[0].value, 1);
            return (
              <div key={step.label} style={{ marginBottom: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.25rem' }}>
                  <span>{step.label}</span>
                  <span><strong>{step.value}</strong>{i > 0 && <span style={{ color: 'var(--muted)' }}> · {pct(step.value, arr[i - 1].value)} do passo anterior</span>}</span>
                </div>
                <div style={{ height: 10, background: 'var(--surface-raised)', borderRadius: 999 }}>
                  <div style={{ width: `${Math.min(100, (step.value / max) * 100)}%`, height: '100%', background: 'var(--accent)', borderRadius: 999 }} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <div className="card">
          <h2 className="section-title">De onde vêm os clientes</h2>
          {!data?.sources || data.sources.length === 0 ? <div className="empty-state">Sem dados ainda.</div> : (
            <div className="table-wrap"><table>
              <thead><tr><th>Origem</th><th>Visitas</th><th>Pedidos</th><th>Receita</th></tr></thead>
              <tbody>{data.sources.map((s) => (
                <tr key={s.source}><td>{s.source}</td><td>{s.visits}</td><td>{s.orders}</td><td>{money(s.revenue)}</td></tr>
              ))}</tbody>
            </table></div>
          )}
          <p style={{ marginTop: '0.75rem', fontSize: '0.75rem', color: 'var(--muted)' }}>
            Para medir um anúncio ou post, use o link com <code>?utm_source=instagram</code> no final (troque pelo nome da origem).
          </p>
        </div>
        <div className="card">
          <h2 className="section-title">Carrinhos abandonados</h2>
          <div style={{ fontSize: '0.9rem', lineHeight: 2 }}>
            <div>E-mails de lembrete enviados: <strong>{data?.abandoned?.sent ?? 0}</strong></div>
            <div>Compras recuperadas: <strong>{data?.abandoned?.recovered ?? 0}</strong></div>
            <div>Taxa de recuperação: <strong>{pct(data?.abandoned?.recovered ?? 0, data?.abandoned?.sent ?? 0)}</strong></div>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="section-title">Produtos mais vistos</h2>
        {loading ? <div className="empty-state">Carregando...</div> : !data || data.products.length === 0 ? (
          <div className="empty-state">Ainda não há dados. As contagens começam depois que o site novo for implantado.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>#</th><th>ID</th><th>Produto</th><th>Visualizações</th><th>No carrinho</th><th>Vendidos</th><th>Visita → carrinho</th></tr>
              </thead>
              <tbody>
                {data.products.map((p, i) => (
                  <tr key={p.id}>
                    <td>{i + 1}</td>
                    <td><code style={{ color: 'var(--accent)' }}>{p.id}</code></td>
                    <td>{p.brand && !p.name_pl.toLowerCase().startsWith(p.brand.toLowerCase()) && <strong>{p.brand} </strong>}{p.name_pl}</td>
                    <td>{p.views}</td>
                    <td>{p.adds}</td>
                    <td>{p.sold}</td>
                    <td>{pct(p.adds, p.views)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p style={{ marginTop: '1rem', fontSize: '0.75rem', color: 'var(--muted)' }}>
          Contagens anônimas: não guardamos quem visitou, só quantas vezes cada produto foi aberto. Uma pessoa conta uma vez por produto a cada sessão.
        </p>
      </div>
    </div>
  );
}
