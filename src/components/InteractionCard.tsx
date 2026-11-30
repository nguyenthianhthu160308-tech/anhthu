import { Activity, FlaskConical, Stethoscope } from 'lucide-react';
import type { DrugInteractionItem } from '../types/pharmacology';
import { SeverityIndicator } from './SeverityIndicator';

interface InteractionCardProps {
  interaction: DrugInteractionItem;
  index: number;
  highlighted?: boolean;
}

export function InteractionCard({
  interaction,
  index,
  highlighted = false,
}: InteractionCardProps) {
  const borderClass = highlighted
    ? 'border-teal-600 ring-2 ring-teal-500/20'
    : 'border-slate-200';

  return (
    <article
      id={`interaction-${interaction.id}`}
      className={`bg-white border rounded-lg transition-all duration-200 ${borderClass}`}
    >
      {/* Header Row */}
      <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1.5">
            <span className="font-mono tabular-nums text-slate-400">
              {String(index + 1).padStart(2, '0')}
            </span>
            <span aria-hidden="true">·</span>
            <span>{interaction.interactionType}</span>
          </div>
          <h4 className="text-base font-semibold text-slate-900">
            {interaction.drugA}{' '}
            <span className="text-slate-400 font-normal mx-1">+</span>{' '}
            {interaction.drugB}
          </h4>
        </div>
        <SeverityIndicator level={interaction.severity} size="md" />
      </div>

      {/* Structured Clinical Body - Whitespace and Hairline Dividers Only */}
      <div className="px-5 py-4 space-y-4 text-sm leading-relaxed">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 mb-1">
            <FlaskConical className="w-3.5 h-3.5 text-teal-700 shrink-0" aria-hidden="true" />
            <span>Cơ chế tương tác</span>
          </div>
          <p className="text-slate-700">{interaction.mechanismSummary}</p>
        </div>

        <div className="pt-3 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 mb-1">
              <Activity className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
              <span>Hệ quả lâm sàng</span>
            </div>
            <p className="text-slate-600">{interaction.clinicalConsequence}</p>
          </div>

          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 mb-1">
              <Stethoscope className="w-3.5 h-3.5 text-teal-700 shrink-0" aria-hidden="true" />
              <span>Khuyến nghị của dược sĩ lâm sàng</span>
            </div>
            <p className="text-slate-700">{interaction.managementRecommendation}</p>
          </div>
        </div>

        {interaction.monitoringParameters.length > 0 && (
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs">
            <span className="font-semibold text-slate-700 shrink-0">
              Thông số theo dõi:
            </span>
            <span className="text-slate-600 font-mono">
              {interaction.monitoringParameters.join(' · ')}
            </span>
          </div>
        )}
      </div>
    </article>
  );
}
