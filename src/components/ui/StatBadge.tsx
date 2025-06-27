import { ComponentType, SVGProps } from 'react';

interface StatBadgeProps {
  title: string;
  value: number;
  percentage?: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  iconColor: string;
}

export function StatBadge({ title, value, percentage, icon: Icon, iconColor }: StatBadgeProps) {
  return (
    <div className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[var(--background)] shadow-sm whitespace-nowrap">
      <Icon className={`w-4 h-4 ${iconColor}`} />
      <span className="text-xs font-medium text-[var(--text-primary)]">{title}: {value}</span>
      {percentage && <span className="text-xs text-[var(--text-secondary)]">({percentage})</span>}
    </div>
  );
} 