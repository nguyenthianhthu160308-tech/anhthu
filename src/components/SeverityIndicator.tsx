import { AlertOctagon, AlertTriangle, Info, ShieldCheck } from 'lucide-react';
import type { OverallRiskLevel, SeverityLevel } from '../types/pharmacology';

interface SeverityIndicatorProps {
  level: SeverityLevel | OverallRiskLevel;
  size?: 'sm' | 'md';
}

const SEVERITY_CONFIG: Record<
  SeverityLevel | OverallRiskLevel,
  {
    label: string;
    textClass: string;
    surfaceClass: string;
    Icon: typeof AlertOctagon;
  }
> = {
  'Nghiêm trọng': {
    label: 'Nghiêm trọng',
    textClass: 'text-rose-700',
    surfaceClass: 'bg-rose-50 border-rose-200',
    Icon: AlertOctagon,
  },
  'Trung bình': {
    label: 'Trung bình',
    textClass: 'text-amber-800',
    surfaceClass: 'bg-amber-50 border-amber-200',
    Icon: AlertTriangle,
  },
  'Nhẹ': {
    label: 'Nhẹ',
    textClass: 'text-sky-800',
    surfaceClass: 'bg-sky-50 border-sky-200',
    Icon: Info,
  },
  'An toàn': {
    label: 'Không ghi nhận tương tác',
    textClass: 'text-emerald-800',
    surfaceClass: 'bg-emerald-50 border-emerald-200',
    Icon: ShieldCheck,
  },
};

export function SeverityIndicator({ level, size = 'sm' }: SeverityIndicatorProps) {
  const config = SEVERITY_CONFIG[level];
  const { Icon } = config;

  if (size === 'md') {
    return (
      <span
        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md border text-sm font-semibold whitespace-nowrap shrink-0 ${config.surfaceClass} ${config.textClass}`}
      >
        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{config.label}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${config.textClass}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}
