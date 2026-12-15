import { money } from '../store';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../hooks/useAuth';
import { Search, Filter, ChevronDown, Package, CreditCard, Truck, AlertCircle, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  total_amount_pln: number;
  payment_status: string;
  fulfilment_status: string;
  created_at: string;
  items_count: number;
}

export default function Orders() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize] = useState(20);
  const [filters, setFilters] = useState({
    search: '',
    payment_status: '',
    fulfilment_status: '',
  });

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        limit: String(pageSize),
        offset: String(page * pageSize),
      });
      if (filters.search) params.append('search', filters.search);
      if (filters.payment_status) params.append('payment', filters.payment_status);
      if (filters.fulfilment_status) params.append('status', filters.fulfilment_status);

      const res = await api.get(`/admin/orders?${params}`);
      setOrders(res.data.orders);
      setTotal(res.data.total);
    } catch (err) {
      console.error('Erro ao buscar pedidos:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [page, filters]);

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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1 className="page-title">Pedidos</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>{total} pedidos no total</span>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ flex: 1, minWidth: '250px' }}>
            <label htmlFor="search">Busca</label>
            <div style={{ position: 'relative' }}>
              <Search size={18} style={{ position: 'absolute', left: '0.9rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
              <input
                id="search"
                type="text"
                value={filters.search}
                onChange={e => setFilters({ ...filters, search: e.target.value, page: 0 })}
                placeholder="Número do pedido, cliente, e-mail..."
                style={{ paddingLeft: '2.5rem' }}
              />
            </div>
          </div>
          <div style={{ minWidth: '180px' }}>
            <label htmlFor="payment">Status Pagamento</label>
            <select
              id="payment"
              value={filters.payment_status}
              onChange={e => setFilters({ ...filters, payment_status: e.target.value, page: 0 })}
            >
              <option value="">Todos</option>
              <option value="pending">Pendente</option>
              <option value="paid">Pago</option>
              <option value="failed">Falhou</option>
              <option value="refunded">Reembolsado</option>
              <option value="partially_refunded">Reembolso parcial</option>
            </select>
          </div>
          <div style={{ minWidth: '180px' }}>
            <label htmlFor="fulfilment">Status Operação</label>
            <select
              id="fulfilment"
              value={filters.fulfilment_status}
              onChange={e => setFilters({ ...filters, fulfilment_status: e.target.value, page: 0 })}
            >
              <option value="">Todos</option>
              <option value="awaiting_purchase">Aguardando Compra</option>
              <option value="purchased">Comprado</option>
              <option value="processing">Processando</option>
              <option value="shipped">Enviado</option>
              <option value="delivered">Entregue</option>
              <option value="cancelled">Cancelado</option>
              <option value="needs_attention">Precisa Atenção</option>
            </select>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: '140px' }}>Pedido</th>
                <th>Cliente</th>
                <th style={{ width: '120px' }}>Total</th>
                <th style={{ width: '120px' }}>Pagamento</th>
                <th style={{ width: '150px' }}>Operação</th>
                <th style={{ width: '160px' }}>Data</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="empty-state">Carregando...</td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan={6} className="empty-state">Nenhum pedido encontrado</td></tr>
              ) : (
                orders.map(order => (
                  <tr key={order.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/orders/${order.id}`)}>
                    <td><strong>{order.order_number}</strong></td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{order.customer_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>{order.customer_email}</div>
                    </td>
                    <td>{money(order.total_amount_pln)}</td>
                    <td>
                      <span className={`badge badge-${order.payment_status === 'paid' ? 'paid' : order.payment_status === 'failed' ? 'failed' : order.payment_status === 'refunded' ? 'paid' : 'pending'}`}>
                        {order.payment_status}
                      </span>
                    </td>
                    <td>{getStatusBadge(order.payment_status, order.fulfilment_status)}</td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                      {format(new Date(order.created_at), 'dd/MM/yyyy HH:mm', { locale: ptBR })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {total > pageSize && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '1.5rem' }}>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setPage(p => Math.max(0, p - 1))}
              disabled={page === 0}
            >
              Anterior
            </button>
            <span style={{ display: 'flex', alignItems: 'center', padding: '0 1rem', color: 'var(--muted)' }}>
              Página {page + 1} de {Math.ceil(total / pageSize)}
            </span>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setPage(p => Math.min(Math.ceil(total / pageSize) - 1, p + 1))}
              disabled={page >= Math.ceil(total / pageSize) - 1}
            >
              Próxima
            </button>
          </div>
        )}
      </div>
    </div>
  );
}