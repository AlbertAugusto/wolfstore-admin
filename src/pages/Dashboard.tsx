import { money, amount, currency, defaultCostPerUnit } from '../store';
import { useEffect, useState } from 'react';
import { BarChart, LineChart, Donut, short } from '../components/Charts';
import { api } from '../hooks/useAuth';
import { Package, CreditCard, Truck, AlertCircle, TrendingUp, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR, enUS } from 'date-fns/locale';

interface Stats {
  pending_payment: number;
  paid: number;
  failed: number;
  awaiting_purchase: number;
  purchased: number;
  shipped: number;
  delivered: number;
  cancelled: number;
  needs_attention: number;
}

interface DashboardData {
  stats: Stats;
  totalRevenue: number;
  unitsSold?: number;
  costPerUnit?: number;
  estimatedCost?: number;
  estimatedProfit?: number;
  stuckOrders?: { id: string; order_number: string; customer_name: string; total_amount_pln: string; reason: string; since: string }[];
  failedEmails7d?: number;
  expensesTotal?: number;
  adsTotal?: number;
  pendingAttention: any[];
  recentOrders: any[];
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [series, setSeries] = useState<{ day: string; orders: number; revenue: number; profit: number }[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await api.get('/admin/dashboard');
        setData(res.data);
      } catch (err) {
        console.error('Erro ao carregar dashboard:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    api.get('/admin/charts', { params: { days: 30 } }).then((r) => setSeries(r.data.series)).catch(() => undefined);
  }, []);

  if (loading) return <div className="empty-state">Carregando dashboard...</div>;
  if (!data) return <div className="empty-state">Erro ao carregar dados</div>;

  const { stats, totalRevenue, pendingAttention, recentOrders } = data;
  const estimatedProfit = data.estimatedProfit ?? 0;
  const expensesTotal = data.expensesTotal ?? 0;
  const adsTotal = data.adsTotal ?? 0;
  const stuckOrders = data.stuckOrders ?? [];
  const failedEmails = data.failedEmails7d ?? 0;
  const unitsSold = data.unitsSold ?? 0;
  const costPerUnit = data.costPerUnit ?? defaultCostPerUnit;

  const statCards = [
    { label: 'Aguardando Pagamento', value: stats.pending_payment, icon: Clock, color: '#ffc107' },
    { label: 'Pagos', value: stats.paid, icon: CreditCard, color: '#4caf50' },
    { label: 'Aguardando Compra', value: stats.awaiting_purchase, icon: Package, color: '#9c27b0' },
    { label: 'Comprados', value: stats.purchased, icon: Package, color: '#673ab7' },
    { label: 'Enviados', value: stats.shipped, icon: Truck, color: '#2196f3' },
    { label: 'Entregues', value: stats.delivered, icon: Truck, color: '#4caf50' },
    { label: 'Precisam Atenção', value: stats.needs_attention, icon: AlertCircle, color: '#FF0141' },
  ];

  const getStatusBadge = (payment: string, fulfilment: string) => {
    if (payment === 'refunded') return <span className="badge badge-cancelled">Reembolsado</span>;
    if (payment === 'partially_refunded') return <span className="badge badge-attention">Reembolso parcial</span>;
    if (fulfilment === 'needs_attention') return <span className="badge badge-attention">Atenção</span>;
    if (payment === 'paid' && fulfilment === 'awaiting_purchase') return <span className="badge badge-paid">Pago</span>;
    if (fulfilment === 'purchased') return <span className="badge badge-purchased">Comprado</span>;
    if (fulfilment === 'processing') return <span className="badge badge-processing">Processando</span>;
    if (fulfilment === 'shipped') return <span className="badge badge-shipped">Enviado</span>;
    if (fulfilment === 'delivered') return <span className="badge badge-delivered">Entregue</span>;
    if (fulfilment === 'cancelled') return <span className="badge badge-cancelled">Cancelado</span>;
    if (payment === 'failed') return <span className="badge badge-failed">Falhou</span>;
    return <span className="badge badge-pending">Pendente</span>;
  };

  return (
    <div>
      <h1 className="page-title">Dashboard</h1>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div className="card" style={{ background: 'linear-gradient(135deg, var(--surface), var(--surface-raised))' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <TrendingUp size={32} color="var(--accent)" />
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>Receita Total</div>
              <div style={{ fontSize: '2rem', fontWeight: 700 }}>{money(totalRevenue)}</div>
            </div>
          </div>
        </div>
        <div className="card" style={{ background: 'linear-gradient(135deg, var(--surface), var(--surface-raised))' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <TrendingUp size={32} color={estimatedProfit >= 0 ? '#4caf50' : '#FF0141'} />
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>Lucro Estimado</div>
              <div style={{ fontSize: '2rem', fontWeight: 700 }}>{money(estimatedProfit)}</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>
                Receita − {unitsSold} par(es) × {costPerUnit} {currency} − gastos lançados ({money(expensesTotal)}, dos quais {amount(adsTotal)} em anúncios). Valor aproximado.
              </div>
            </div>
          </div>
        </div>
        {statCards.map((card, i) => (
          <div key={i} className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <card.icon size={28} style={{ color: card.color }} />
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{card.label}</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{card.value}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {series.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
          <div className="card">
            <h2 className="section-title">Receita por dia (30 dias)</h2>
            <BarChart data={series.map((p) => ({ label: short(p.day), value: p.revenue }))} unit={` ${currency}`} />
          </div>
          <div className="card">
            <h2 className="section-title">Pedidos por dia (30 dias)</h2>
            <BarChart data={series.map((p) => ({ label: short(p.day), value: p.orders }))} color="#2196f3" />
          </div>
          <div className="card">
            <h2 className="section-title">Receita x lucro estimado</h2>
            <LineChart labels={series.map((p) => short(p.day))} series={[
              { name: 'Receita', color: '#FF0141', values: series.map((p) => p.revenue) },
              { name: 'Lucro estimado', color: '#4caf50', values: series.map((p) => Math.max(p.profit, 0)) },
            ]} />
          </div>
          <div className="card">
            <h2 className="section-title">Pedidos por situação</h2>
            <Donut data={[
              { label: 'Aguardando compra', value: stats.awaiting_purchase, color: '#9c27b0' },
              { label: 'Comprados', value: stats.purchased, color: '#673ab7' },
              { label: 'Enviados', value: stats.shipped, color: '#2196f3' },
              { label: 'Entregues', value: stats.delivered, color: '#4caf50' },
              { label: 'Precisam atenção', value: stats.needs_attention, color: '#FF0141' },
              { label: 'Cancelados', value: stats.cancelled, color: '#9e9e9e' },
            ]} />
          </div>
        </div>
      )}

      {(stuckOrders.length > 0 || failedEmails > 0) && (
        <div className="card" style={{ marginBottom: '2rem', borderColor: '#ff9800' }}>
          <h2 className="section-title" style={{ color: '#ff9800', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={20} /> Alertas operacionais
          </h2>
          {failedEmails > 0 && (
            <p style={{ marginBottom: '0.75rem', fontSize: '0.9rem' }}>⚠️ {failedEmails} e-mail(s) para clientes falharam nos últimos 7 dias. Verifique o SMTP.</p>
          )}
          {stuckOrders.length > 0 && (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Pedido</th><th>Cliente</th><th>Situação</th><th>Parado desde</th></tr></thead>
                <tbody>
                  {stuckOrders.map((o) => (
                    <tr key={o.id} style={{ cursor: 'pointer' }} onClick={() => (window.location.href = `/orders/${o.id}`)}>
                      <td><strong>{o.order_number}</strong></td>
                      <td>{o.customer_name}</td>
                      <td>{o.reason}</td>
                      <td>{new Date(o.since).toLocaleDateString('pt-BR')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {pendingAttention.length > 0 && (
        <div className="card" style={{ marginBottom: '2rem', borderColor: 'var(--accent)' }}>
          <h2 className="section-title" style={{ color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={20} /> Pedidos Precisando de Atenção
          </h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Pedido</th>
                  <th>Cliente</th>
                  <th>Total</th>
                  <th>Data</th>
                </tr>
              </thead>
              <tbody>
                {pendingAttention.map((order: any) => (
                  <tr key={order.id}>
                    <td><strong>{order.order_number}</strong></td>
                    <td>{order.customer_name}</td>
                    <td>{money(order.total_amount_pln)}</td>
                    <td>{format(new Date(order.created_at), 'dd/MM/yyyy HH:mm', { locale: ptBR })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 className="section-title">Pedidos Recentes</h2>
          <a href="/orders" className="btn btn-secondary btn-sm">Ver todos</a>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Cliente</th>
                <th>Total</th>
                <th>Pagamento</th>
                <th>Operação</th>
                <th>Data</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.map((order: any) => (
                <tr key={order.id} style={{ cursor: 'pointer' }} onClick={() => window.location.href = `/orders/${order.id}`}>
                  <td><strong>{order.order_number}</strong></td>
                  <td>{order.customer_name}</td>
                  <td>{money(order.total_amount_pln)}</td>
                  <td><span className={`badge badge-${order.payment_status === 'paid' ? 'paid' : order.payment_status === 'failed' ? 'failed' : 'pending'}`}>{order.payment_status}</span></td>
                  <td>{getStatusBadge(order.payment_status, order.fulfilment_status)}</td>
                  <td>{format(new Date(order.created_at), 'dd/MM/yyyy HH:mm', { locale: ptBR })}</td>
                </tr>
              ))}
              {recentOrders.length === 0 && (
                <tr><td colSpan={6} className="empty-state">Nenhum pedido encontrado</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}