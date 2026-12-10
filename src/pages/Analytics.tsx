import { useEffect, useState } from 'react';
import { api } from '../hooks/useAuth';
import { Eye, ShoppingCart, ShoppingBag, MousePointerClick } from 'lucide-react';

interface Row { id: string; brand: string; name_pl: string; views: number; adds: number; sold: number; }
interface Data { days: number; totals: { views: number; adds: number; sold: number }; products: Row[]; }

const pct = (a: number, b: number) => (b > 0 ? `${((a / b) * 100).toFixed(1)}%` : '—');

export default function Analytics() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get('/admin/analytics', { params: { days } })
      .then((r) => setData(r.data))
      .catch((e) => console.error('Erro ao carregar estatísticas:', e))
      .finally(() => setLoading(false));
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

      <div className="card">
        <h2 className="section-title">Produtos mais vistos</h2>
        {loading ? <div className="empty-state">Carregando...</div> : !data || data.products.length === 0 ? (
          <div className="empty-state">Ainda não há dados. As contagens começam depois que o site novo for implantado.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>#</th><th>Produto</th><th>Visualizações</th><th>No carrinho</th><th>Vendidos</th><th>Visita → carrinho</th></tr>
              </thead>
              <tbody>
                {data.products.map((p, i) => (
                  <tr key={p.id}>
                    <td>{i + 1}</td>
                    <td><strong>{p.brand}</strong> {p.name_pl}</td>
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
