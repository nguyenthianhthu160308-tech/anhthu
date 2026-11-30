import { AlertOctagon, AlertTriangle, Check, Info } from 'lucide-react';
import type {
  DrugInteractionItem,
  RecognizedDrug,
  SeverityLevel,
} from '../types/pharmacology';

interface InteractionMatrixProps {
  drugs: RecognizedDrug[];
  interactions: DrugInteractionItem[];
  onSelectPair?: (interactionId: string) => void;
}

const SEVERITY_RANK: Record<SeverityLevel, number> = {
  'Nghiêm trọng': 3,
  'Trung bình': 2,
  'Nhẹ': 1,
};

function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\d+\s*(mg|mcg|g|ml|ui|iu)\b/gi, '')
    .trim();
}

function findPairInteraction(
  drugA: RecognizedDrug,
  drugB: RecognizedDrug,
  interactions: DrugInteractionItem[]
): DrugInteractionItem | null {
  const namesA = [normalizeName(drugA.genericName), normalizeName(drugA.inputName)];
  const namesB = [normalizeName(drugB.genericName), normalizeName(drugB.inputName)];

  let best: DrugInteractionItem | null = null;
  for (const item of interactions) {
    const iA = normalizeName(item.drugA);
    const iB = normalizeName(item.drugB);
    const matchForward =
      namesA.some((n) => iA.includes(n) || n.includes(iA)) &&
      namesB.some((n) => iB.includes(n) || n.includes(iB));
    const matchReverse =
      namesA.some((n) => iB.includes(n) || n.includes(iB)) &&
      namesB.some((n) => iA.includes(n) || n.includes(iA));

    if (matchForward || matchReverse) {
      if (!best || SEVERITY_RANK[item.severity] > SEVERITY_RANK[best.severity]) {
        best = item;
      }
    }
  }
  return best;
}

export function InteractionMatrix({
  drugs,
  interactions,
  onSelectPair,
}: InteractionMatrixProps) {
  if (drugs.length < 2) {
    return null;
  }

  return (
    <section aria-labelledby="matrix-heading" className="border border-slate-200 bg-white rounded-lg">
      <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3
            id="matrix-heading"
            className="text-sm font-semibold text-slate-900"
          >
            Ma trận tương tác theo cặp thuốc
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Chọn ô có cảnh báo để chuyển nhanh đến phần giải thích cơ chế bên dưới
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5 font-medium text-rose-700">
            <AlertOctagon className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Nghiêm trọng</span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-amber-800">
            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Trung bình</span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-sky-800">
            <Info className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Nhẹ</span>
          </span>
        </div>
      </div>

      <div className="overflow-x-auto p-4">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr>
              <th className="p-2 text-left font-medium text-slate-500 border-b border-slate-200 min-w-[130px]">
                Hoạt chất
              </th>
              {drugs.map((drug, idx) => (
                <th
                  key={`${drug.genericName}-${idx}`}
                  className="p-2 text-center font-medium text-slate-700 border-b border-slate-200 min-w-[100px]"
                >
                  <div className="font-mono text-[11px] text-slate-400 tabular-nums">
                    #{String(idx + 1).padStart(2, '0')}
                  </div>
                  <div className="truncate max-w-[120px] mx-auto" title={drug.genericName}>
                    {drug.genericName}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {drugs.map((rowDrug, rIdx) => (
              <tr key={`${rowDrug.genericName}-row-${rIdx}`} className="border-b border-slate-100 last:border-b-0">
                <th className="p-2 text-left font-medium text-slate-800 bg-slate-50/70">
                  <span className="font-mono text-[11px] text-slate-400 mr-1.5 tabular-nums">
                    #{String(rIdx + 1).padStart(2, '0')}
                  </span>
                  <span>{rowDrug.genericName}</span>
                </th>
                {drugs.map((colDrug, cIdx) => {
                  if (rIdx === cIdx) {
                    return (
                      <td
                        key={`${rIdx}-${cIdx}`}
                        className="p-2 text-center bg-slate-50 text-slate-300 font-mono"
                      >
                        —
                      </td>
                    );
                  }

                  const pair = findPairInteraction(rowDrug, colDrug, interactions);

                  if (!pair) {
                    return (
                      <td key={`${rIdx}-${cIdx}`} className="p-2 text-center text-slate-400">
                        <span
                          className="inline-flex items-center justify-center w-6 h-6 text-slate-300"
                          title="Không ghi nhận tương tác đáng kể"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </td>
                    );
                  }

                  const cellStyles =
                    pair.severity === 'Nghiêm trọng'
                      ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border-rose-200'
                      : pair.severity === 'Trung bình'
                      ? 'bg-amber-50 text-amber-800 hover:bg-amber-100 border-amber-200'
                      : 'bg-sky-50 text-sky-800 hover:bg-sky-100 border-sky-200';

                  const CellIcon =
                    pair.severity === 'Nghiêm trọng'
                      ? AlertOctagon
                      : pair.severity === 'Trung bình'
                      ? AlertTriangle
                      : Info;

                  return (
                    <td key={`${rIdx}-${cIdx}`} className="p-1.5 text-center">
                      <button
                        type="button"
                        onClick={() => onSelectPair?.(pair.id)}
                        className={`w-full px-2 py-1.5 rounded border text-[11px] font-medium inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${cellStyles}`}
                        title={`${rowDrug.genericName} + ${colDrug.genericName}: ${pair.severity}`}
                      >
                        <CellIcon className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{pair.severity}</span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
