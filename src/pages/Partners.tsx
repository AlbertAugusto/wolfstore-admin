import { useEffect, useState } from 'react';
import { Trash2, Plus } from 'lucide-react';
import { api } from '../hooks/useAuth';
import { money } from '../store';

interface Partner { id: string; name: string; share: number; profitShare: number; reimbursement: number; paid: number; balance: number; }
interface Month { month: string; sales: number; expenses: number; profit: number; shares: Record<string, number>; }
interface Payment { id: string; paid_on: string; partner: string; description: string | null; amount: number; }
interface Split {
  sales: number; expenses: number; profit: number; cash: number; partners: Partner[]; months: Month[]; payments: Payment[];
  names: Record<string, string>; supplierRecorded: number; supplierEstimated: number;
}

const today = () => new Date().toLocaleDateString('sv-SE');
const dateBr = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('pt-BR');
const monthBr = (m: string) => new Date(m + '-15T12:00:00').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
const muted = { fontSize: '0.8rem', color: 'var(--muted)' };

export default function Partners() {
  const [data, setData] = useState<Split | null>(null);
  const [form, setForm] = useState({ paidOn: today(), partner: 'victor', description: '', amount: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    api.get('/admin/split').then((r) => setData(r.data)).catch(() => setError('Não foi possível carregar a divisão.'));
  };
  useEffect(load, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = form.amount.trim();
    // Aceita "1.250,50" e "1250.50"
    const value = Number(text.includes(',') ? text.replace(/\./g, '').replace(',', '.') : text);
    if (!value || value <= 0) { setError('Informe um valor maior que zero.'); return; }
    setSaving(true); setError('');
    try {
      await api.post('/admin/partner-payments', { paidOn: form.paidOn, partner: form.partner, description: form.description || null, amount: value });
      setForm({ ...form, description: '', amount: '' });
      load();
    } catch {
      setError('Não foi possível salvar o repasse.');
    } finally { setSaving(false); }
  };

  const remove = async (id: string) => {
    if (!window.confirm('Apagar este repasse?')) return;
    await api.delete(`/admin/partner-payments/${id}`).catch(() => undefined);
    load();
  };

  if (!data) return <div className="empty-state">{error || 'Carregando...'}</div>;

  return (
    <div>
      <h1 className="page-title">Divisão de lucros</h1>

      <div className="stat-grid">
        <div className="card stat-card"><div><div className="stat-label">Vendas</div><div className="stat-value">{money(data.sales)}</div></div></div>
        <div className="card stat-card"><div><div className="stat-label">Gastos lançados</div><div className="stat-value">{money(data.expenses)}</div></div></div>
        <div className="card stat-card"><div><div className="stat-label">Lucro</div><div className="stat-value">{money(data.profit)}</div></div></div>
        <div className="card stat-card"><div><div className="stat-label">Deve estar no caixa</div><div className="stat-value">{money(data.cash)}</div></div></div>
      </div>

      {data.supplierRecorded < data.supplierEstimated && (
        <div className="card" style={{ marginBottom: '1.5rem', borderColor: 'var(--accent)' }}>
          <strong>Confira antes de dividir:</strong> há compras do fornecedor lançadas no valor de {money(data.supplierRecorded)},
          mas pelos pares vendidos o custo esperado é de cerca de {money(data.supplierEstimated)}. Lance as compras em Financeiro,
          senão o lucro fica maior do que é.
        </div>
      )}

      <div className="stat-grid">
        {data.partners.map((p) => (
          <div className="card" key={p.id}>
            <h2 className="section-title">{p.name} ({p.share}%)</h2>
            <div style={muted}>A receber agora</div>
            <div className="stat-value" style={{ marginBottom: '0.75rem' }}>{money(p.balance)}</div>
            <div style={muted}>Parte do lucro: {money(p.profitShare)}</div>
            <div style={muted}>Pagou do próprio bolso: {money(p.reimbursement)}</div>
            <div style={muted}>Já recebeu: {money(p.paid)}</div>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 className="section-title">Registrar repasse</h2>
        <form onSubmit={add} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.75rem', alignItems: 'end' }}>
          <label>Data<input type="date" value={form.paidOn} onChange={(e) => setForm({ ...form, paidOn: e.target.value })} required /></label>
          <label>Para quem
            <select value={form.partner} onChange={(e) => setForm({ ...form, partner: e.target.value })}>
              {Object.entries(data.names).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>Valor (R$)<input inputMode="decimal" placeholder="0,00" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required /></label>
          <label>Descrição (opcional)<input maxLength={200} placeholder="Ex.: Pix de dezembro" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          <button className="btn btn-primary" disabled={saving} type="submit"><Plus size={16} /> {saving ? 'Salvando...' : 'Registrar'}</button>
        </form>
        {error && <p style={{ color: 'var(--accent)', marginTop: '0.75rem', fontSize: '0.85rem' }}>{error}</p>}
        <p style={{ ...muted, marginTop: '0.75rem' }}>Isto só anota o que já foi pago. O painel não envia dinheiro.</p>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 className="section-title">Mês a mês</h2>
        {data.months.length === 0 ? <div className="empty-state">Ainda não há vendas nem gastos.</div> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Mês</th><th>Vendas</th><th>Gastos</th><th>Lucro</th>{data.partners.map((p) => <th key={p.id}>{p.name}</th>)}</tr></thead>
            <tbody>{data.months.map((m) => (
              <tr key={m.month}>
                <td>{monthBr(m.month)}</td>
                <td>{money(m.sales)}</td>
                <td>{money(m.expenses)}</td>
                <td>{money(m.profit)}</td>
                {data.partners.map((p) => <td key={p.id}>{money(m.shares[p.id])}</td>)}
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </div>

      <div className="card">
        <h2 className="section-title">Repasses feitos</h2>
        {data.payments.length === 0 ? <div className="empty-state">Nenhum repasse registrado.</div> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Data</th><th>Para</th><th>Descrição</th><th>Valor</th><th /></tr></thead>
            <tbody>{data.payments.map((x) => (
              <tr key={x.id}>
                <td>{dateBr(x.paid_on)}</td>
                <td>{data.names[x.partner] ?? x.partner}</td>
                <td>{x.description ?? '—'}</td>
                <td>{money(x.amount)}</td>
                <td><button className="btn btn-danger btn-sm" onClick={() => remove(x.id)} title="Apagar"><Trash2 size={14} /></button></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
    </div>
  );
}
