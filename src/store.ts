// Um codigo so, duas lojas. STORE_COUNTRY (variavel do servico) chega por /store-env.js.
// Sem a variavel, ou com qualquer valor diferente de BR, o painel e o da Polonia.
const env = (window as unknown as { WOLF_STORE_ENV?: { country?: string } }).WOLF_STORE_ENV;
export const isBR = String(env?.country ?? '').trim().toUpperCase() === 'BR';

// Nome mostrado abaixo da marca, para nao confundir os dois paineis.
export const panelName = isBR ? 'Painel Brasil' : 'Painel Polônia';

export const currency = isBR ? 'BRL' : 'PLN';
export const defaultCostPerUnit = isBR ? 345 : 250;
export const carriersHint = isBR ? 'Correios, Jadlog...' : 'InPost, DPD, Poczta Polska...';
export const adminEmailHint = isBR ? 'seu-email@exemplo.com' : 'admin@wolfstore.pl';

// PL: "199.90" (como sempre foi) | BR: "1.199,90"
export const amount = (n: number | string) =>
  isBR
    ? Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : Number(n).toFixed(2);

// PL: "199.90 PLN" | BR: "R$ 1.199,90"
export const money = (n: number | string) => (isBR ? `R$ ${amount(n)}` : `${amount(n)} PLN`);

export const formatCpf = (cpf: string) => cpf.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');

// Na loja BR o tamanho salvo e o brasileiro; o fornecedor trabalha com EU (BR + 2).
export const sizeLabel = (size: string) => {
  if (!isBR) return size;
  const eu = String(size).replace(/^\d{2}(?!\d)/, n => String(Number(n) + 2));
  return eu === String(size) ? size : `BR ${size} (EU ${eu})`;
};

// Quem pode ter pago um gasto na loja BR (divisao de lucros)
export const payerNames: Record<string, string> = { store: 'Caixa da loja', albert: 'Albert', victor: 'Victor', gustavo: 'Gustavo' };
