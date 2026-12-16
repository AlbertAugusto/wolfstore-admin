import { isBR, amount, formatCpf, carriersHint, sizeLabel } from '../store';
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../hooks/useAuth';
import { Package, CreditCard, Truck, Mail, Phone, MapPin, AlertCircle, CheckCircle, Plus, Edit, Trash2, RefreshCw, Eye, Download } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface OrderItem {
  id: string;
  product_id: string;
  product_slug: string;
  product_name_pl: string;
  product_name_en: string;
  variant_option_type: string;
  variant_value: string;
  quantity: number;
  unit_price_pln: number;
  currency: string;
  gift_id: string;
  gift_name_pl: string;
  gift_name_en: string;
  image_url: string;
}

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
  items: any[];
}

interface Order {
  id: string;
  order_number: string;
  customer_email: string;
  customer_phone: string;
  customer_name: string;
  customer_locale: string;
  currency: string;
  total_amount_pln: number;
  payment_status: string;
  fulfilment_status: string;
  shipping_address: any;
  billing_address: any;
  paczkomat_code: string;
  customer_cpf?: string | null;
  notes: string;
  created_at: string;
  paid_at: string;
  items: OrderItem[];
  shipments: Shipment[];
  payments: any[];
  communications: any[];
  auditLog: any[];
}

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchOrder = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await api.get(`/admin/orders/${id}`);
      setOrder(res.data);
    } catch (err) {
      console.error('Erro ao buscar pedido:', err);
      navigate('/orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const handlePurchase = async (note: string) => {
    setActionLoading('purchase');
    try {
      await api.post(`/admin/orders/${id}/purchase`, { note });
      fetchOrder();
    } catch (err) {
      alert('Erro ao marcar compra: ' + (err.response?.data?.error || err.message));
    } finally {
      setActionLoading(null);
    }
  };

  const handleShip = async (data: { carrier: string; trackingNumber: string; trackingUrl: string; method: 'direct' | 'consolidated'; items: { orderItemId: string; quantity: number }[] }) => {
    setActionLoading('ship');
    try {
      await api.post(`/admin/orders/${id}/shipments`, data);
      fetchOrder();
    } catch (err) {
      alert('Erro ao criar envio: ' + (err.response?.data?.error || err.message));
    } finally {
      setActionLoading(null);
    }
  };

  const handleShipNoTrack = async (data: { carrier: string; method: 'direct' | 'consolidated'; items: { orderItemId: string; quantity: number }[] }) => {
    setActionLoading('ship_notrack');
    try {
      await api.post(`/admin/orders/${id}/shipments/notrack`, data);
      fetchOrder();
    } catch (err) {
      alert('Erro ao criar envio: ' + (err.response?.data?.error || err.message));
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeliver = async () => {
    setActionLoading('deliver');
    try {
      await api.post(`/admin/orders/${id}/deliver`);
      fetchOrder();
    } catch (err) {
      alert('Erro ao marcar entrega: ' + (err.response?.data?.error || err.message));
    } finally {
      setActionLoading(null);
    }
  };

  const handleAddTracking = async (shipmentId: string, trackingNumber: string, trackingUrl: string, carrier: string) => {
    setActionLoading(`tracking-${shipmentId}`);
    try {
      await api.patch(`/admin/shipments/${shipmentId}/tracking`, { trackingNumber, trackingUrl, carrier });
      fetchOrder();
    } catch (err) {
      alert('Erro ao adicionar rastreio: ' + (err.response?.data?.error || err.message));
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) return <div className="empty-state">Carregando pedido...</div>;
  if (!order) return <div className="empty-state">Pedido não encontrado</div>;

  const getStatusBadge = (payment: string, fulfilment: string) => {
    if (payment === 'refunded') return <span className="badge badge-cancelled">Reembolsado</span>;
    if (payment === 'partially_refunded') return <span className="badge badge-attention">Reembolso parcial</span>;
    if (fulfilment === 'needs_attention') return <span className="badge badge-attention">Precisa Atenção</span>;
    if (payment === 'paid' && fulfilment === 'awaiting_purchase') return <span className="badge badge-paid">Pago - Aguardando Compra</span>;
    if (fulfilment === 'purchased') return <span className="badge badge-purchased">Comprado</span>;
    if (fulfilment === 'processing') return <span className="badge badge-processing">Processando</span>;
    if (fulfilment === 'shipped') return <span className="badge badge-shipped">Enviado</span>;
    if (fulfilment === 'delivered') return <span className="badge badge-delivered">Entregue</span>;
    if (fulfilment === 'cancelled') return <span className="badge badge-cancelled">Cancelado</span>;
    if (payment === 'failed') return <span className="badge badge-failed">Pagamento Falhou</span>;
    return <span className="badge badge-pending">Pendente</span>;
  };

  const formatDate = (dateStr: string) => format(new Date(dateStr), 'dd/MM/yyyy HH:mm', { locale: ptBR });

  const locale = order.customer_locale || 'pl';
  const t = (pl: string, en: string) => locale === 'pl' ? pl : en;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1 className="page-title">{order.order_number}</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.5rem' }}>
            {getStatusBadge(order.payment_status, order.fulfilment_status)}
            <span style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>Criado em {formatDate(order.created_at)}</span>
          </div>
        </div>
        <button onClick={() => navigate('/orders')} className="btn btn-secondary">
          <Package size={18} /> Voltar
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
        {/* Cliente & Endereço */}
        <div className="card">
          <h2 className="section-title"><Mail size={18} style={{ verticalAlign: 'middle', marginRight: '0.5rem' }} /> Cliente</h2>
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            <div><strong>Nome:</strong> {order.customer_name}</div>
            <div><strong>E-mail:</strong> {order.customer_email}</div>
            {order.customer_phone && <div><strong>Telefone:</strong> {order.customer_phone}</div>}
            <div><strong>Idioma:</strong> {isBR ? 'Português' : order.customer_locale === 'pl' ? 'Polonês' : 'English'}</div>
            {isBR && <div><strong>CPF:</strong> {order.customer_cpf ? formatCpf(order.customer_cpf) : 'não informado'}</div>}
          </div>
        </div>

        <div className="card">
          <h2 className="section-title"><MapPin size={18} style={{ verticalAlign: 'middle', marginRight: '0.5rem' }} /> Endereço de Entrega</h2>
          <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: '0.85rem', color: 'var(--text)' }}>
            {order.customer_name}
            {order.shipping_address?.line1}
            {order.shipping_address?.line2}
            {order.shipping_address?.postal_code} {order.shipping_address?.city}{isBR && order.shipping_address?.state ? ` - ${order.shipping_address.state}` : ''}
            {order.shipping_address?.country}
          </pre>
          {order.paczkomat_code && (
            <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'rgba(33,150,243,0.1)', border: '1px solid #2196f3', borderRadius: 'var(--radius)' }}>
              <strong>Paczkomat:</strong> {order.paczkomat_code}
            </div>
          )}
        </div>

        {/* Resumo Financeiro */}
        <div className="card">
          <h2 className="section-title"><CreditCard size={18} style={{ verticalAlign: 'middle', marginRight: '0.5rem' }} /> Resumo Financeiro</h2>
          <div style={{ display: 'grid', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Subtotal</span><strong>{amount(order.total_amount_pln)} {order.currency}</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Frete</span><strong>Grátis</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '0.5rem', marginTop: '0.5rem' }}>
              <span><strong>Total</strong></span><strong style={{ fontSize: '1.1rem' }}>{amount(order.total_amount_pln)} {order.currency}</strong>
            </div>
            <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'var(--surface-raised)', borderRadius: 'var(--radius)' }}>
              <div><strong>Status Pagamento:</strong> {order.payment_status}</div>
              {order.paid_at && <div><strong>Pago em:</strong> {formatDate(order.paid_at)}</div>}
            </div>
          </div>
        </div>

        {/* Status Operação */}
        <div className="card">
          <h2 className="section-title"><Truck size={18} style={{ verticalAlign: 'middle', marginRight: '0.5rem' }} /> Status da Operação</h2>
          <div style={{ display: 'grid', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Status Atual:</span>
              <strong>{getStatusBadge(order.payment_status, order.fulfilment_status)}</strong>
            </div>
            {order.notes && (
              <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'var(--surface-raised)', borderRadius: 'var(--radius)', fontSize: '0.85rem', whiteSpace: 'pre-wrap' }}>
                <strong>Notas:</strong> {order.notes}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Itens do Pedido */}
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h2 className="section-title"><Package size={18} style={{ verticalAlign: 'middle', marginRight: '0.5rem' }} /> Itens do Pedido ({order.items.length})</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: '80px' }}>Imagem</th>
                <th>Produto</th>
                <th style={{ width: '100px' }}>Variante</th>
                <th style={{ width: '80px' }}>Qtd</th>
                <th style={{ width: '120px' }}>Preço Unit.</th>
                <th style={{ width: '120px' }}>Total</th>
                <th>Brinde</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map(item => (
                <tr key={item.id}>
                  <td>
                    {item.image_url && (
                      <img src={item.image_url} alt="" style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '6px' }} />
                    )}
                  </td>
                  <td>
                    <strong>{locale !== 'en' ? item.product_name_pl : item.product_name_en}</strong> <code style={{ color: 'var(--accent)', fontSize: '0.75rem' }}>[{item.product_id}]</code>
                    <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>{item.product_slug}</div>
                  </td>
                  <td>{sizeLabel(item.variant_value)} ({item.variant_option_type || 'size'})</td>
                  <td style={{ textAlign: 'center' }}>{item.quantity}</td>
                  <td>{amount(item.unit_price_pln)} {item.currency}</td>
                  <td><strong>{amount(Number(item.unit_price_pln) * item.quantity)} {item.currency}</strong></td>
                  <td>{item.gift_name_pl && <span className="badge" style={{ background: 'rgba(255,1,65,0.1)', color: 'var(--accent)' }}>{locale !== 'en' ? item.gift_name_pl : item.gift_name_en}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Ações de Operação */}
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h2 className="section-title"><AlertCircle size={18} style={{ verticalAlign: 'middle', marginRight: '0.5rem' }} /> Ações de Operação</h2>

        {order.fulfilment_status === 'awaiting_purchase' && (
          <div style={{ marginBottom: '1.5rem', padding: '1rem', background: 'rgba(255,193,7,0.1)', border: '1px solid #ffc107', borderRadius: 'var(--radius)' }}>
            <h3 style={{ marginBottom: '0.75rem', color: '#ffc107' }}>⏳ Aguardando Compra Manual</h3>
            <p style={{ marginBottom: '1rem', fontSize: '0.9rem' }}>Este pedido foi pago e precisa que o operador realize a compra junto ao fornecedor via WhatsApp.</p>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <div style={{ flex: 1, minWidth: '250px' }}>
                <label>Nota / Fornecedor (opcional)</label>
                <textarea id="purchase-note" rows={2} placeholder="Ex: Comprado do Stock-Sport, chega 3 dias úteis" style={{ minHeight: '80px' }}></textarea>
              </div>
              <button
                className="btn btn-primary"
                onClick={() => handlePurchase((document.getElementById('purchase-note') as HTMLTextAreaElement).value)}
                disabled={actionLoading === 'purchase'}
              >
                {actionLoading === 'purchase' ? 'Marcando...' : '✓ Marcar Compra Realizada'}
              </button>
            </div>
          </div>
        )}

        {['purchased', 'processing'].includes(order.fulfilment_status) && (
          <div style={{ marginBottom: '1.5rem', padding: '1rem', background: 'rgba(33,150,243,0.1)', border: '1px solid #2196f3', borderRadius: 'var(--radius)' }}>
            <h3 style={{ marginBottom: '0.75rem', color: '#2196f3' }}>📦 Criar Envio</h3>
            <p style={{ marginBottom: '1rem', fontSize: '0.9rem' }}>Registre o envio dos produtos. Pode criar múltiplos envios para um mesmo pedido.</p>

            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: '1rem' }}>
              <div style={{ minWidth: '180px' }}>
                <label>Transportadora</label>
                <input type="text" id="ship-carrier" placeholder={carriersHint} defaultValue={isBR ? 'Correios' : 'Manual'} />
              </div>
              <div style={{ minWidth: '200px' }}>
                <label>Número de Rastreio</label>
                <input type="text" id="ship-tracking" placeholder="Opcional - deixe em branco se não houver" />
              </div>
              <div style={{ minWidth: '250px' }}>
                <label>URL de Rastreio</label>
                <input type="url" id="ship-url" placeholder="https://..." />
              </div>
              <div style={{ minWidth: '150px' }}>
                <label>Método</label>
                <select id="ship-method">
                  <option value="direct">Direto</option>
                  <option value="consolidated">Consolidado</option>
                </select>
              </div>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label>Itens do Envio</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {order.items.map(item => (
                  <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.5rem', background: 'var(--surface-raised)', borderRadius: 'var(--radius)' }}>
                    <input type="checkbox" id={`ship-item-${item.id}`} defaultChecked />
                    <label htmlFor={`ship-item-${item.id}`} style={{ flex: 1, margin: 0 }}>
                      {locale !== 'en' ? item.product_name_pl : item.product_name_en} [{item.product_id}] — {sizeLabel(item.variant_value)} (Qtd: {item.quantity})
                    </label>
                    <input type="number" id={`ship-qty-${item.id}`} min="1" max={item.quantity} defaultValue={item.quantity} style={{ width: '80px' }} />
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1rem' }}>
              <button
                className="btn btn-primary"
                onClick={() => {
                  const items = order.items
                    .filter(item => (document.getElementById(`ship-item-${item.id}`) as HTMLInputElement).checked)
                    .map(item => ({
                      orderItemId: item.id,
                      quantity: parseInt((document.getElementById(`ship-qty-${item.id}`) as HTMLInputElement).value),
                    }));
                  if (items.length === 0) return alert('Selecione ao menos um item');
                  handleShip({
                    carrier: (document.getElementById('ship-carrier') as HTMLInputElement).value,
                    trackingNumber: (document.getElementById('ship-tracking') as HTMLInputElement).value || '',
                    trackingUrl: (document.getElementById('ship-url') as HTMLInputElement).value || null,
                    method: (document.getElementById('ship-method') as HTMLSelectElement).value as 'direct' | 'consolidated',
                    items,
                  });
                }}
                disabled={actionLoading === 'ship'}
              >
                {actionLoading === 'ship' ? 'Criando...' : '📦 Criar Envio com Rastreio'}
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => {
                  const items = order.items
                    .filter(item => (document.getElementById(`ship-item-${item.id}`) as HTMLInputElement).checked)
                    .map(item => ({
                      orderItemId: item.id,
                      quantity: parseInt((document.getElementById(`ship-qty-${item.id}`) as HTMLInputElement).value),
                    }));
                  if (items.length === 0) return alert('Selecione ao menos um item');
                  handleShipNoTrack({
                    carrier: (document.getElementById('ship-carrier') as HTMLInputElement).value,
                    method: (document.getElementById('ship-method') as HTMLSelectElement).value as 'direct' | 'consolidated',
                    items,
                  });
                }}
                disabled={actionLoading === 'ship_notrack'}
              >
                {actionLoading === 'ship_notrack' ? 'Criando...' : '📦 Enviar sem Rastreio'}
              </button>
            </div>
          </div>
        )}

        {order.fulfilment_status === 'shipped' && (
          <div style={{ marginBottom: '1.5rem', padding: '1rem', background: 'rgba(76,175,80,0.1)', border: '1px solid #4caf50', borderRadius: 'var(--radius)' }}>
            <h3 style={{ marginBottom: '0.75rem', color: '#4caf50' }}>✅ Marcar Entrega</h3>
            <p style={{ marginBottom: '1rem', fontSize: '0.9rem' }}>Confirme que todos os pacotes foram entregues ao cliente.</p>
            <button
              className="btn btn-primary"
              onClick={handleDeliver}
              disabled={actionLoading === 'deliver'}
            >
              {actionLoading === 'deliver' ? 'Confirmando...' : '✅ Marcar como Entregue'}
            </button>
          </div>
        )}
      </div>

      {/* Envios */}
      {order.shipments.length > 0 && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <h2 className="section-title"><Truck size={18} style={{ verticalAlign: 'middle', marginRight: '0.5rem' }} /> Envios ({order.shipments.length})</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Transportadora</th>
                  <th>Rastreio</th>
                  <th>Método</th>
                  <th>Status</th>
                  <th>Enviado em</th>
                  <th>Entregue em</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {order.shipments.map(shipment => (
                  <tr key={shipment.id}>
                    <td>#{shipment.shipment_number}</td>
                    <td>{shipment.carrier || '—'}</td>
                    <td>
                      {shipment.tracking_number ? (
                        <div>
                          <code>{shipment.tracking_number}</code>
                          {shipment.tracking_url && (
                            <a href={shipment.tracking_url} target="_blank" rel="noopener" style={{ marginLeft: '0.5rem' }}>
                              <Eye size={14} />
                            </a>
                          )}
                        </div>
                      ) : (
                        <span style={{ color: 'var(--muted)' }}>Sem rastreio</span>
                      )}
                    </td>
                    <td>{shipment.method === 'direct' ? 'Direto' : 'Consolidado'}</td>
                    <td>
                      <span className={`badge badge-${shipment.status === 'shipped' ? 'shipped' : shipment.status === 'delivered' ? 'delivered' : 'pending'}`}>
                        {shipment.status}
                      </span>
                    </td>
                    <td>{shipment.shipped_at ? formatDate(shipment.shipped_at) : '—'}</td>
                    <td>{shipment.delivered_at ? formatDate(shipment.delivered_at) : '—'}</td>
                    <td>
                      {!shipment.tracking_number && (
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            const tracking = prompt('Número de rastreio:');
                            const url = prompt('URL de rastreio (opcional):');
                            const carrier = prompt('Transportadora:', shipment.carrier);
                            if (tracking) handleAddTracking(shipment.id, tracking, url || '', carrier || '');
                          }}
                          disabled={actionLoading === `tracking-${shipment.id}`}
                        >
                          {actionLoading === `tracking-${shipment.id}` ? 'Adicionando...' : '+ Adicionar Rastreio'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagamentos */}
      {order.payments.length > 0 && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <h2 className="section-title"><CreditCard size={18} style={{ verticalAlign: 'middle', marginRight: '0.5rem' }} /> Pagamentos</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Stripe Session</th>
                  <th>Payment Intent</th>
                  <th>Status</th>
                  <th>Valor</th>
                  <th>Método</th>
                  <th>Data</th>
                </tr>
              </thead>
              <tbody>
                {order.payments.map(payment => (
                  <tr key={payment.id}>
                    <td><code>{payment.stripe_session_id?.slice(0, 20)}...</code></td>
                    <td><code>{payment.stripe_payment_intent_id?.slice(0, 20) || '—'}</code></td>
                    <td><span className={`badge badge-${payment.status === 'paid' ? 'paid' : payment.status === 'failed' ? 'failed' : 'pending'}`}>{payment.status}</span></td>
                    <td>{amount(payment.amount_pln)} {payment.currency}</td>
                    <td>{payment.payment_method || '—'}</td>
                    <td>{formatDate(payment.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Comunicações */}
      {order.communications.length > 0 && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <h2 className="section-title"><Mail size={18} style={{ verticalAlign: 'middle', marginRight: '0.5rem' }} /> Comunicações</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Canal</th>
                  <th>Destinatário</th>
                  <th>Status</th>
                  <th>Tentativas</th>
                  <th>Data</th>
                </tr>
              </thead>
              <tbody>
                {order.communications.map(comm => (
                  <tr key={comm.id}>
                    <td>{comm.type}</td>
                    <td>{comm.channel}</td>
                    <td>{comm.recipient}</td>
                    <td><span className={`badge badge-${comm.status === 'sent' ? 'paid' : comm.status === 'failed' ? 'failed' : 'pending'}`}>{comm.status}</span></td>
                    <td>{comm.attempts}</td>
                    <td>{formatDate(comm.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Auditoria */}
      {order.auditLog.length > 0 && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <h2 className="section-title"><RefreshCw size={18} style={{ verticalAlign: 'middle', marginRight: '0.5rem' }} /> Auditoria</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ação</th>
                  <th>Operador</th>
                  <th>Data</th>
                  <th>Mudanças</th>
                </tr>
              </thead>
              <tbody>
                {order.auditLog.map(log => (
                  <tr key={log.id}>
                    <td>{log.action}</td>
                    <td>{log.admin_name || log.admin_email || 'Sistema'}</td>
                    <td>{formatDate(log.created_at)}</td>
                    <td><pre style={{ fontSize: '0.7rem', maxHeight: '100px', overflow: 'auto' }}>{JSON.stringify(log.new_values, null, 2)}</pre></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}