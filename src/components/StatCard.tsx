import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: number;
    direction: 'up' | 'down';
  };
}

export default function StatCard({ title, value, subtitle, icon: Icon, trend }: StatCardProps) {
  return (
    <div className="bg-white rounded-lg p-6 border border-neutral-200 hover:shadow-sm transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div>
          <p className="text-xs font-medium text-neutral-500 uppercase tracking-wider mb-2">{title}</p>
          <h3 className="text-3xl font-serif font-bold text-neutral-900">{value}</h3>
          {subtitle && <p className="text-xs text-neutral-500 mt-1">{subtitle}</p>}
        </div>
        <div className="w-10 h-10 bg-neutral-100 rounded flex items-center justify-center flex-shrink-0">
          <Icon size={20} className="text-neutral-500" />
        </div>
      </div>

      {trend && (
        <div className="flex items-center gap-1 text-sm pt-3 border-t border-neutral-100">
          <span className={`font-semibold ${trend.direction === 'up' ? 'text-green-700' : 'text-red-700'}`}>
            {trend.direction === 'up' ? '↑' : '↓'} {Math.abs(trend.value)}%
          </span>
          <span className="text-neutral-500">vs. semana anterior</span>
        </div>
      )}
    </div>
  );
}
