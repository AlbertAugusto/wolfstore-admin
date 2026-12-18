import { money, amount, currency, isBR, payerNames } from '../store';
import { useEffect, useState } from 'react';
import { api } from '../hooks/useAuth';
import { Trash2, Plus, Landmark, Megaphone, Receipt } from 'lucide-react';

interface Expense { id: string; spent_on: string; category: string; description: string | null; amount_pln: number; paid_by?: string; }
interface Payout { id: string; amount: number; currency: string; status: string; created: string; arrivalDate: string; method: string; }

const CATEGORIES: Record<string, string> = {
  anuncios: 'Anúncios',
  ferramentas: 'Ferramentas / assinaturas',
  frete_devolucao: 'Frete / devoluções',
  impostos_taxas: 'Impostos / taxas',
  outros: 'Outros',
  // So na loja BR (usados na divisao de lucros)
  ...(isBR ? { fornecedor: 'Compra do fornecedor', reembolso: 'Reembolso parcial' } : {}),
};
const STATUS: Record<string, string> = {
  paid: 'Pago', pending: 'Pendente', in_transit: 'A caminho', canceled: 'Cancelado', failed: 'Falhou',
};
const today = () => new Date().toLocaleDateString('sv-SE');
const dateBr = (iso: string) => new Date(iso).toLocaleDateString('pt-BR');

export default function Finance() {
  const [days, setDays] = useState(90);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [byCategory, setByCategory] = useState<{ category: string; total: number }[]>([]);
  const [total, setTotal] = useState(0);
  const [payouts, setPayouts] = useState<Payout[] | null>(null);
  const [payoutError, setPayoutError] = useState(false);
  const [form, setForm] = useState({ spentOn: today(), category: 'anuncios', description: '', amount: '', paidBy: 'store' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    api.get('/admin/expenses', { params: { days } }).then((r) => {
      setExpenses(r.data.expenses); setByCategory(r.data.byCategory); setTotal(r.data.total);
    }).catch(() => setError('Não foi possível carregar os gastos.'));
  };
  useEffect(load, [days]);
  useEffect(() => {
    // Brasil: os saques do Stripe sao da conta inteira (inclui a Polonia), entao nao buscamos nem mostramos.
    if (isBR) return;
    api.get('/admin/payouts').then((r) => setPayouts(r.data.payouts)).catch(() => setPayoutError(true));
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(String(form.amount).replace(',', '.'));
    if (!amount || amount <= 0) { setError('Informe um valor maior que zero.'); return; }
    setSaving(true); setError('');
    try {
      await api.post('/admin/expenses', {
        spentOn: form.spentOn, category: form.category, description: form.description || null, amountPln: amount, ...(isBR ? { paidBy: form.paidBy } : {}),
      });
      setForm({ ...form, description: '', amount: '' });
      load();
    } catch {
      setError('Não foi possível salvar o gasto.');
    } finally { setSaving(false); }
  };

  const remove = async (id: string) => {
    if (!window.confirm('Apagar este gasto?')) return;
    await api.delete(`/admin/expenses/${id}`).catch(() => undefined);
    load();
  };

  const ads = byCategory.find((c) => c.category === 'anuncios')?.total ?? 0;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <h1 className="page-title" style={{ marginBottom: 0 }}>Financeiro</h1>
        <select value={days} onChange={(e) => setDays(Number(e.target.value))} style={{ width: 'auto' }}>
          <option value={30}>Últimos 30 dias</option>
          <option value={90}>Últimos 90 dias</option>
          <option value={365}>Último ano</option>
          <option value={3650}>Tudo</option>
        </select>
      </div>

      <div className="stat-grid">
        <div className="card stat-card"><Receipt size={26} style={{ color: '#FF0141' }} /><div><div className="stat-label">Total de gastos</div><div className="stat-value">{money(total)}</div></div></div>
        <div className="card stat-card"><Megaphone size={26} style={{ color: '#ff9800' }} /><div><div className="stat-label">Gasto com anúncios</div><div className="stat-value">{money(ads)}</div></div></div>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 className="section-title">Adicionar gasto</h2>
        <form onSubmit={add} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.75rem', alignItems: 'end' }}>
          <label>Data<input type="date" value={form.spentOn} onChange={(e) => setForm({ ...form, spentOn: e.target.value })} required /></label>
          <label>Tipo
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>Valor ({currency})<input inputMode="decimal" placeholder="0,00" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required /></label>
          <label>Descrição (opcional)<input maxLength={200} placeholder="Ex.: Meta Ads, campanha de dezembro" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          {isBR && (
            <label>Quem pagou
              <select value={form.paidBy} onChange={(e) => setForm({ ...form, paidBy: e.target.value })}>
                {Object.entries(payerNames).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          )}
          <button className="btn btn-primary" disabled={saving} type="submit"><Plus size={16} /> {saving ? 'Salvando...' : 'Adicionar'}</button>
        </form>
        {error && <p style={{ color: 'var(--accent)', marginTop: '0.75rem', fontSize: '0.85rem' }}>{error}</p>}
        <p style={{ marginTop: '0.75rem', fontSize: '0.75rem', color: 'var(--muted)' }}>
          {isBR ? 'Lance todos os gastos, inclusive cada compra do fornecedor, e marque quem pagou: a página Divisão usa estes valores. No Dashboard, a compra do fornecedor não é descontada de novo, porque ele já estima o custo dos pares.' : 'Tudo o que você lança aqui é descontado do lucro estimado do Dashboard.'} Se o anúncio for pago em outra moeda, converta para {currency}.
        </p>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 className="section-title">Gastos lançados</h2>
        {byCategory.length > 0 && (
          <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', marginBottom: '1rem', fontSize: '0.85rem', color: 'var(--muted)' }}>
            {byCategory.map((c) => <span key={c.category}>{CATEGORIES[c.category] ?? c.category}: <strong style={{ color: 'var(--text)' }}>{money(c.total)}</strong></span>)}
          </div>
        )}
        {expenses.length === 0 ? <div className="empty-state">Nenhum gasto lançado neste período.</div> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Data</th><th>Tipo</th><th>Descrição</th>{isBR && <th>Quem pagou</th>}<th>Valor</th><th /></tr></thead>
            <tbody>{expenses.map((x) => (
              <tr key={x.id}>
                <td>{dateBr(x.spent_on + 'T12:00:00')}</td>
                <td>{CATEGORIES[x.category] ?? x.category}</td>
                <td>{x.description ?? '—'}</td>
                {isBR && <td>{payerNames[x.paid_by ?? 'store']}</td>}
                <td>{money(x.amount_pln)}</td>
                <td><button className="btn btn-danger btn-sm" onClick={() => remove(x.id)} title="Apagar"><Trash2 size={14} /></button></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </div>

      {!isBR && <div className="card">
        <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Landmark size={20} /> Saques do Stripe para o banco</h2>
        {payoutError ? (
          <div className="empty-state">Não foi possível buscar os saques no Stripe agora. Verifique a chave do Stripe da API e tente de novo.</div>
        ) : payouts === null ? <div className="empty-state">Carregando...</div> : payouts.length === 0 ? (
          <div className="empty-state">Ainda não há saques. O Stripe faz o primeiro repasse alguns dias depois das primeiras vendas reais.</div>
        ) : (
          <div className="table-wrap"><table>
            <thead><tr><th>Criado em</th><th>Chega no banco</th><th>Valor</th><th>Situação</th></tr></thead>
            <tbody>{payouts.map((p) => (
              <tr key={p.id}>
                <td>{dateBr(p.created)}</td>
                <td>{dateBr(p.arrivalDate)}</td>
                <td>{amount(p.amount)} {p.currency}</td>
                <td>{STATUS[p.status] ?? p.status}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
        <p style={{ marginTop: '0.75rem', fontSize: '0.75rem', color: 'var(--muted)' }}>Buscado automaticamente do Stripe; não precisa lançar nada.</p>
      </div>}
    </div>
  );
}
