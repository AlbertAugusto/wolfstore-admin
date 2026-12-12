// Gráficos SVG simples (sem dependências externas)
interface Point { label: string; value: number; }

const fmt = (n: number) => (Math.abs(n) >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(Math.round(n * 100) / 100));
const short = (d: string) => d.slice(8, 10) + '/' + d.slice(5, 7);

export function BarChart({ data, color = '#FF0141', unit = '', height = 200 }: { data: Point[]; color?: string; unit?: string; height?: number }) {
  const w = 700, padL = 40, padB = 24, padT = 10;
  const max = Math.max(...data.map((d) => d.value), 1);
  const bw = (w - padL) / Math.max(data.length, 1);
  const step = Math.ceil(data.length / 8);
  return (
    <svg viewBox={`0 0 ${w} ${height}`} style={{ width: '100%', height: 'auto' }} role="img">
      {[0, 0.5, 1].map((t) => {
        const y = padT + (height - padB - padT) * (1 - t);
        return (
          <g key={t}>
            <line x1={padL} x2={w} y1={y} y2={y} stroke="#2d2d34" strokeWidth={1} />
            <text x={padL - 6} y={y + 4} textAnchor="end" fontSize={11} fill="#8b8b9a">{fmt(max * t)}</text>
          </g>
        );
      })}
      {data.map((d, i) => {
        const h = ((height - padB - padT) * d.value) / max;
        const x = padL + i * bw + bw * 0.15;
        return (
          <g key={i}>
            <rect x={x} y={height - padB - h} width={bw * 0.7} height={Math.max(h, d.value > 0 ? 2 : 0)} rx={3} fill={color}>
              <title>{`${d.label}: ${fmt(d.value)}${unit}`}</title>
            </rect>
            {i % step === 0 && <text x={x + bw * 0.35} y={height - 6} textAnchor="middle" fontSize={10} fill="#8b8b9a">{d.label}</text>}
          </g>
        );
      })}
    </svg>
  );
}

export function LineChart({ series, labels, height = 200 }: { series: { name: string; color: string; values: number[] }[]; labels: string[]; height?: number }) {
  const w = 700, padL = 40, padB = 24, padT = 10;
  const max = Math.max(...series.flatMap((s) => s.values), 1);
  const n = Math.max(labels.length - 1, 1);
  const x = (i: number) => padL + ((w - padL - 8) * i) / n;
  const y = (v: number) => padT + (height - padB - padT) * (1 - v / max);
  const step = Math.ceil(labels.length / 8);
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${height}`} style={{ width: '100%', height: 'auto' }} role="img">
        {[0, 0.5, 1].map((t) => (
          <g key={t}>
            <line x1={padL} x2={w} y1={y(max * t)} y2={y(max * t)} stroke="#2d2d34" strokeWidth={1} />
            <text x={padL - 6} y={y(max * t) + 4} textAnchor="end" fontSize={11} fill="#8b8b9a">{fmt(max * t)}</text>
          </g>
        ))}
        {labels.map((l, i) => i % step === 0 && <text key={i} x={x(i)} y={height - 6} textAnchor="middle" fontSize={10} fill="#8b8b9a">{l}</text>)}
        {series.map((s) => (
          <polyline key={s.name} fill="none" stroke={s.color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round"
            points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
        ))}
      </svg>
      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', fontSize: '0.8rem', color: 'var(--muted)' }}>
        {series.map((s) => (
          <span key={s.name}><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: s.color, marginRight: 6 }} />{s.name}</span>
        ))}
      </div>
    </div>
  );
}

export function Donut({ data }: { data: { label: string; value: number; color: string }[] }) {
  const total = data.reduce((a, d) => a + d.value, 0);
  const r = 60, c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
      <svg viewBox="0 0 160 160" width={160} height={160} role="img">
        <circle cx={80} cy={80} r={r} fill="none" stroke="#1a1a1e" strokeWidth={22} />
        {total > 0 && data.map((d) => {
          const len = (d.value / total) * c;
          const el = (
            <circle key={d.label} cx={80} cy={80} r={r} fill="none" stroke={d.color} strokeWidth={22}
              strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} transform="rotate(-90 80 80)"><title>{`${d.label}: ${d.value}`}</title></circle>
          );
          offset += len;
          return el;
        })}
        <text x={80} y={86} textAnchor="middle" fontSize={26} fontWeight={700} fill="#f5f5f7">{total}</text>
      </svg>
      <div style={{ fontSize: '0.85rem', lineHeight: 1.9 }}>
        {data.map((d) => (
          <div key={d.label}><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: d.color, marginRight: 8 }} />{d.label}: <strong>{d.value}</strong></div>
        ))}
      </div>
    </div>
  );
}

export { short };
