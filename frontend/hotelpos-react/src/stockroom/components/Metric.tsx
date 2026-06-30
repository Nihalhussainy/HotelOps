export function Metric({ title, value, tone }: { title: string; value: string; tone: 'blue' | 'amber' | 'rose' | 'emerald' }) {
  return <article className={`metric tone-${tone}`}><span>{title}</span><strong>{value}</strong></article>;
}
