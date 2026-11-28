import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../hooks/useAuth';
import { Search, Filter, Truck, Eye, Plus, Edit, Clock, CheckCircle, AlertCircle, MapPin } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Shipment {
  id: string;
  shipment_number: number;
  carrier: string;
  tracking_number: string;
  tracking_url: string;
  method: string;
  status: string;
  shipped_at: string;
  delivered_at: string;
  created_at: string;
  order_id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  items: any[];
}

export default function Shipments() {
  const navigate = useNavigate();
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    status: '',
  });
  const [page, setPage] = useState(0);
  const [pageSize] = useState(20);
  const [total, setTotal] = useState(0);

  const fetchShipments = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        limit: String(pageSize),
        offset: String(page * pageSize),
      });
      if (filters.search) params.append('search', filters.search);
      if (filters.status) params.append('status', filters.status);

      const res = await api.get(`/admin/shipments?${params}`);
      setShipments(res.data.shipments);
      // Total não vem da API, estimamos
    } catch (err) {
      console.error('Erro ao buscar envios:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShipments();
  }, [page, filters]);

  const getStatusBadge = (status: string) => {
    const badges: Record<string, string> = {
      pending: 'badge-pending',
      shipped: 'badge-shipped',
      delivered: 'badge-delivered',
      exception: 'badge-failed',
      returned: 'badge-cancelled',
    };
    const labels: Record<string, string> = {
      pending: 'Pendente',
      shipped: 'Enviado',
      delivered: 'Entregue',
      exception: 'Exceção',
      returned: 'Devolvido',
    };
    return <span className={`badge ${badges[status] || 'badge-pending'}`}>{labels[status] || status}</span>;
  };

  const formatDate = (dateStr: string) => format(new Date(dateStr), 'dd/MM/yyyy HH:mm', { locale: ptBR });

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1 className="page-title">Envios</h1>
        <button className="btn btn-primary" onClick={() => navigate('/orders')}>
          <Plus size={18} /> Novo Pedido
        </button>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ flex: 1, minWidth: '300px' }}>
            <label htmlFor="search">Busca</label>
            <div style={{ position: 'relative' }}>
              <Search size={18} style={{ position: 'absolute', left: '0.9rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
              <input
                id="search"
                type="text"
                value={filters.search}
                onChange={e => setFilters({ ...filters, search: e.target.value, page: 0 })}
                placeholder="Número do pedido, cliente, rastreio..."
                style={{ paddingLeft: '2.5rem' }}
              />
            </div>
          </div>
          <div style={{ minWidth: '180px' }}>
            <label htmlFor="status">Status</label>
            <select
              id="status"
              value={filters.status}
              onChange={e => setFilters({ ...filters, status: e.target.value, page: 0 })}
            >
              <option value="">Todos</option>
              <option value="pending">Pendente</option>
              <option value="shipped">Enviado</option>
              <option value="delivered">Entregue</option>
              <option value="exception">Exceção</option>
              <option value="returned">Devolvido</option>
            </select>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: '60px' }}>#</th>
                <th>Pedido</th>
                <th>Cliente</th>
                <th>Transportadora</th>
                <th>Rastreio</th>
                <th>Método</th>
                <th>Status</th>
                <th>Enviado</th>
                <th>Entregue</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} className="empty-state">Carregando...</td></tr>
              ) : shipments.length === 0 ? (
                <tr><td colSpan={9} className="empty-state">Nenhum envio encontrado</td></tr>
              ) : (
                shipments.map(shipment => (
                  <tr key={shipment.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/orders/${shipment.order_id}`)}>
                    <td>#{shipment.shipment_number}</td>
                    <td><strong>{shipment.order_number}</strong></td>
                    <td>
                      <div>{shipment.customer_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>{shipment.customer_email}</div>
                    </td>
                    <td>{shipment.carrier || '—'}</td>
                    <td>
                      {shipment.tracking_number ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <code>{shipment.tracking_number}</code>
                          {shipment.tracking_url && (
                            <a href={shipment.tracking_url} target="_blank" rel="noopener" onClick={e => e.stopPropagation()} style={{ color: 'var(--accent)' }}>
                              <Eye size={14} />
                            </a>
                          )}
                        </div>
                      ) : (
                        <span style={{ color: 'var(--muted)' }}>Sem rastreio</span>
                      )}
                    </td>
                    <td>{shipment.method === 'direct' ? 'Direto' : 'Consolidado'}</td>
                    <td>{getStatusBadge(shipment.status)}</td>
                    <td>{shipment.shipped_at ? formatDate(shipment.shipped_at) : '—'}</td>
                    <td>{shipment.delivered_at ? formatDate(shipment.delivered_at) : '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}