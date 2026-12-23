import Card from '../common/Card';

export default function StatCard({ label, value, hint, icon: Icon, tone = 'text-brand' }) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <p className="text-sm text-muted">{label}</p>
        {Icon && <Icon className={`h-5 w-5 ${tone}`} aria-hidden="true" />}
      </div>
      <p className="num mt-3 text-3xl font-semibold">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </Card>
  );
}
