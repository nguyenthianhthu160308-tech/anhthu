import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Clock,
  Loader2,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { InteractionCard } from './components/InteractionCard';
import { InteractionMatrix } from './components/InteractionMatrix';
import { SeverityIndicator } from './components/SeverityIndicator';
import {
  MANDATORY_MEDICAL_DISCLAIMER,
  SAMPLE_CLINICAL_CASES,
  SEVERITY_CLASSIFICATION_GUIDE,
} from './data/sampleCases';
import type {
  AnalysisResponse,
  HistoryEntry,
  PatientFactors,
  SampleClinicalCase,
  SeverityLevel,
} from './types/pharmacology';

const HISTORY_STORAGE_KEY = 'pharmacy_ddi_history_v1';

const DEFAULT_FACTORS: PatientFactors = {
  elderly: false,
  renalImpairment: false,
  hepaticImpairment: false,
};

type SeverityFilter = 'Tất cả' | SeverityLevel;

export default function App() {
  const [medicationsInput, setMedicationsInput] = useState<string>('');
  const [patientFactors, setPatientFactors] = useState<PatientFactors>(DEFAULT_FACTORS);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResponse | null>(null);
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('Tất cả');
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const parsedDrugCount = useMemo(() => {
    return medicationsInput
      .split(/[\n,;]+/)
      .map((item) => item.trim())
      .filter(Boolean).length;
  }, [medicationsInput]);

  const severityCounts = useMemo(() => {
    const counts = {
      'Nghiêm trọng': 0,
      'Trung bình': 0,
      'Nhẹ': 0,
    };
    if (!analysisResult) return counts;
    for (const item of analysisResult.interactions) {
      if (item.severity in counts) {
        counts[item.severity] += 1;
      }
    }
    return counts;
  }, [analysisResult]);

  const filteredInteractions = useMemo(() => {
    if (!analysisResult) return [];
    if (severityFilter === 'Tất cả') return analysisResult.interactions;
    return analysisResult.interactions.filter((item) => item.severity === severityFilter);
  }, [analysisResult, severityFilter]);

  async function handleAnalyze(overrideMeds?: string, overrideFactors?: PatientFactors) {
    const medsToAnalyze = (overrideMeds ?? medicationsInput).trim();
    const factorsToUse = overrideFactors ?? patientFactors;

    if (!medsToAnalyze) {
      setErrorMessage('Vui lòng nhập danh sách các loại thuốc bệnh nhân đang dùng trước khi phân tích.');
      inputRef.current?.focus();
      return;
    }

    const tokenCount = medsToAnalyze
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean).length;

    if (tokenCount < 2) {
      setErrorMessage(
        'Cần nhập ít nhất 2 loại thuốc (cách nhau bằng dấu phẩy hoặc xuống dòng) để kiểm tra tương tác.'
      );
      inputRef.current?.focus();
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setSeverityFilter('Tất cả');
    setHighlightedId(null);

    try {
      const response = await fetch('/api/analyze-interactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          medications: medsToAnalyze,
          patientFactors: factorsToUse,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error || 'Không thể phân tích tương tác thuốc. Vui lòng thử lại.');
      }

      const result: AnalysisResponse = {
        recognizedDrugs: Array.isArray(data.recognizedDrugs) ? data.recognizedDrugs : [],
        overallRiskLevel: data.overallRiskLevel || 'An toàn',
        clinicalSummary: data.clinicalSummary || '',
        interactions: Array.isArray(data.interactions) ? data.interactions : [],
        studyNotes: data.studyNotes || '',
        disclaimer: data.disclaimer || MANDATORY_MEDICAL_DISCLAIMER,
        analyzedAt: data.analyzedAt || new Date().toISOString(),
      };

      setAnalysisResult(result);

      const newEntry: HistoryEntry = {
        id: `${Date.now()}`,
        medicationsInput: medsToAnalyze,
        patientFactors: factorsToUse,
        result,
      };
      setHistory((prev) => [newEntry, ...prev].slice(0, 6));
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Đã xảy ra lỗi kết nối máy chủ. Vui lòng thử lại.';
      setErrorMessage(message);
    } finally {
      setIsLoading(false);
    }
  }

  function handleReset() {
    setMedicationsInput('');
    setPatientFactors(DEFAULT_FACTORS);
    setAnalysisResult(null);
    setErrorMessage(null);
    setSeverityFilter('Tất cả');
    setHighlightedId(null);
    inputRef.current?.focus();
  }

  function handleLoadSampleCase(sample: SampleClinicalCase) {
    setMedicationsInput(sample.medications);
    setPatientFactors(sample.factors);
    setErrorMessage(null);
    inputRef.current?.focus();
  }

  function handleLoadHistory(entry: HistoryEntry) {
    setMedicationsInput(entry.medicationsInput);
    setPatientFactors(entry.patientFactors);
    setAnalysisResult(entry.result);
    setErrorMessage(null);
    setSeverityFilter('Tất cả');
    setHighlightedId(null);
  }

  function handleClearHistory() {
    setHistory([]);
  }

  function handleSelectMatrixPair(interactionId: string) {
    setSeverityFilter('Tất cả');
    setHighlightedId(interactionId);
    const el = document.getElementById(`interaction-${interactionId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function handleToggleFactor(key: keyof PatientFactors) {
    setPatientFactors((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }

  function handleClearInputOnly() {
    setMedicationsInput('');
    setErrorMessage(null);
    inputRef.current?.focus();
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      {/* Top Bar Contract: Brand wordmark — Concise Nav Links — Single Primary Action */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1360px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
          <a
            href="#workspace"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            DượcLâmSàng
          </a>

          <nav
            aria-label="Điều hướng chính"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#workspace"
              className="hover:text-teal-800 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Tra cứu tương tác
            </a>
            <a
              href="#sample-cases"
              className="hover:text-teal-800 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Ca lâm sàng mẫu
            </a>
            <a
              href="#severity-guide"
              className="hover:text-teal-800 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Thang phân loại
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Làm mới đơn</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="workspace" className="flex-1 max-w-[1360px] w-full mx-auto px-6 lg:px-10 py-8 lg:py-10">
        {/* Title Band */}
        <section className="mb-8 pb-6 border-b border-slate-200">
          <p className="text-xs font-medium text-teal-800 mb-2">
            Hỗ trợ học tập Dược lâm sàng · Sinh viên ngành Dược
          </p>
          <h1
            className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 max-w-3xl"
            style={{ textWrap: 'balance' }}
          >
            Trợ lý Tra cứu &amp; Cảnh báo Tương tác Thuốc
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-2 max-w-3xl leading-relaxed">
            Nhập danh sách thuốc bệnh nhân đang sử dụng để kiểm tra tương tác thuốc tiềm ẩn, phân loại mức độ nghiêm trọng và phân tích cơ chế dược động học / dược lực học.
          </p>
        </section>

        {/* Two-Column Asymmetric Clinical Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Control & Regimen Input Column */}
          <aside className="lg:col-span-5 xl:col-span-4 space-y-6">
            <div className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
              <div className="flex items-baseline justify-between gap-4 mb-2">
                <label
                  htmlFor="medications-input"
                  className="text-sm font-semibold text-slate-900"
                >
                  Danh sách thuốc bệnh nhân đang dùng
                </label>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {parsedDrugCount} thuốc
                </span>
              </div>

              <p className="text-xs text-slate-500 mb-3 leading-relaxed">
                Nhập tên hoạt chất hoặc biệt dược, phân cách bằng dấu phẩy hoặc xuống dòng (ví dụ: Warfarin 5mg, Aspirin 81mg, Omeprazole 20mg).
              </p>

              <textarea
                ref={inputRef}
                id="medications-input"
                rows={5}
                value={medicationsInput}
                onChange={(e) => setMedicationsInput(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !isLoading) {
                    e.preventDefault();
                    handleAnalyze();
                  }
                }}
                placeholder="Ví dụ:&#10;Warfarin 5mg&#10;Aspirin 81mg&#10;Amiodarone 200mg&#10;Omeprazole 20mg"
                className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15 resize-y min-h-[128px]"
              />

              {/* Patient Context Factors */}
              <div className="mt-4 pt-4 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-700 mb-2.5">
                  Yếu tố lâm sàng kèm theo (tùy chọn)
                </p>
                <div className="space-y-2">
                  <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={patientFactors.elderly}
                      onChange={() => handleToggleFactor('elderly')}
                      className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                    />
                    <span>Người cao tuổi (≥ 65 tuổi)</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={patientFactors.renalImpairment}
                      onChange={() => handleToggleFactor('renalImpairment')}
                      className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                    />
                    <span>Suy giảm chức năng thận</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={patientFactors.hepaticImpairment}
                      onChange={() => handleToggleFactor('hepaticImpairment')}
                      className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                    />
                    <span>Suy giảm chức năng gan</span>
                  </label>
                </div>
              </div>

              {/* Action Row */}
              <div className="mt-5 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleAnalyze()}
                  disabled={isLoading}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-teal-700 hover:bg-teal-800 disabled:bg-teal-700/60 text-white text-sm font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Đang phân tích...</span>
                    </>
                  ) : (
                    <>
                      <Search className="w-4 h-4" aria-hidden="true" />
                      <span>Phân tích</span>
                    </>
                  )}
                </button>

                {medicationsInput && (
                  <button
                    type="button"
                    onClick={handleClearInputOnly}
                    disabled={isLoading}
                    className="px-3.5 py-2.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Xóa ô nhập
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-2.5">
                Mẹo: Nhấn Ctrl + Enter (hoặc Cmd + Enter) để phân tích nhanh.
              </p>
            </div>

            {/* Sample Clinical Cases */}
            <section
              id="sample-cases"
              aria-labelledby="sample-cases-heading"
              className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6"
            >
              <div className="flex items-center gap-2 mb-1">
                <BookOpen className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                <h2 id="sample-cases-heading" className="text-sm font-semibold text-slate-900">
                  Ca lâm sàng mẫu cho sinh viên Dược
                </h2>
              </div>
              <p className="text-xs text-slate-500 mb-4">
                Chọn một ca bệnh bên dưới để nạp nhanh đơn thuốc vào ô nhập liệu.
              </p>

              <div className="divide-y divide-slate-100">
                {SAMPLE_CLINICAL_CASES.map((sample) => (
                  <div key={sample.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs text-slate-500 mb-0.5">
                          {sample.specialty}
                        </div>
                        <h3 className="text-sm font-semibold text-slate-900">
                          {sample.title}
                        </h3>
                        <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                          {sample.medications}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleLoadSampleCase(sample)}
                        className="px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded border border-teal-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Nạp ca này
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Recent History */}
            {history.length > 0 && (
              <section
                aria-labelledby="history-heading"
                className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6"
              >
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                    <h2 id="history-heading" className="text-sm font-semibold text-slate-900">
                      Tra cứu gần đây
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearHistory}
                    className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-700 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Xóa lịch sử</span>
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {history.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleLoadHistory(item)}
                      className="w-full text-left py-2.5 first:pt-0 last:pb-0 hover:bg-slate-50/80 transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <SeverityIndicator level={item.result.overallRiskLevel} />
                        <span className="text-[11px] font-mono tabular-nums text-slate-400">
                          {item.result.interactions.length} tương tác
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 group-hover:text-slate-950 truncate">
                        {item.medicationsInput}
                      </p>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </aside>

          {/* Right Clinical Pharmacist Assessment Stage */}
          <section
            aria-live="polite"
            className="lg:col-span-7 xl:col-span-8 space-y-6"
          >
            {/* Error Banner */}
            {errorMessage && (
              <div
                role="alert"
                className="bg-rose-50 border border-rose-200 rounded-lg p-5 flex items-start gap-3"
              >
                <AlertCircle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="flex-1 text-sm">
                  <h3 className="font-semibold text-rose-900">
                    Không thể hoàn tất phân tích
                  </h3>
                  <p className="text-rose-800 mt-1">{errorMessage}</p>
                </div>
              </div>
            )}

            {/* Loading State */}
            {isLoading && (
              <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
                <Loader2
                  className="w-7 h-7 text-teal-700 animate-spin mx-auto mb-3"
                  aria-hidden="true"
                />
                <h2 className="text-base font-semibold text-slate-900">
                  Dược sĩ lâm sàng đang rà soát phác đồ thuốc
                </h2>
                <p className="text-sm text-slate-500 mt-1.5 max-w-md mx-auto">
                  Đang chuẩn hóa tên hoạt chất, đối chiếu chuyển hóa CYP450, P-gp và đánh giá tương tác dược lực học...
                </p>
              </div>
            )}

            {/* Empty / Initial Guide State */}
            {!isLoading && !analysisResult && (
              <div className="space-y-6">
                <div
                  id="severity-guide"
                  className="bg-white border border-slate-200 rounded-lg p-6"
                >
                  <h2 className="text-base font-semibold text-slate-900">
                    Quy chuẩn phân loại mức độ tương tác thuốc
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Trợ lý AI đóng vai trò dược sĩ lâm sàng sẽ đánh giá từng cặp thuốc theo 3 mức độ dưới đây kèm cơ chế tác động và hướng xử trí.
                  </p>

                  <div className="mt-5 divide-y divide-slate-100">
                    {SEVERITY_CLASSIFICATION_GUIDE.map((item) => (
                      <div
                        key={item.level}
                        className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-6"
                      >
                        <div className="sm:w-44 shrink-0">
                          <SeverityIndicator level={item.level} size="md" />
                          <div className="text-[11px] font-mono text-slate-400 mt-1.5">
                            {item.englishTerm}
                          </div>
                        </div>
                        <div className="flex-1">
                          <div className="text-sm font-semibold text-slate-900">
                            {item.clinicalAction}
                          </div>
                          <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                            {item.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Always-visible Medical Disclaimer */}
                <div className="bg-slate-100 border border-slate-200 rounded-lg p-5 flex items-start gap-3">
                  <ShieldAlert className="w-5 h-5 text-slate-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {MANDATORY_MEDICAL_DISCLAIMER}
                  </p>
                </div>
              </div>
            )}

            {/* Analysis Results State */}
            {!isLoading && analysisResult && (
              <div className="space-y-6">
                {/* 1. Clinical Assessment Overview & Tabular KPI Strip */}
                <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                  <div className="px-6 py-5 border-b border-slate-200 flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="text-xs text-slate-500 mb-1">
                        Đánh giá của dược sĩ lâm sàng ·{' '}
                        <span className="font-mono tabular-nums">
                          {new Date(analysisResult.analyzedAt).toLocaleTimeString('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <h2 className="text-lg font-bold text-slate-900">
                        Kết quả kiểm tra tương tác thuốc
                      </h2>
                    </div>
                    <SeverityIndicator level={analysisResult.overallRiskLevel} size="md" />
                  </div>

                  {/* 4-Column KPI Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border-b border-slate-200 bg-slate-50/50">
                    <div className="px-5 py-3.5">
                      <div className="text-xs text-slate-500">Số thuốc nhận diện</div>
                      <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                        {analysisResult.recognizedDrugs.length}
                      </div>
                    </div>
                    <div className="px-5 py-3.5">
                      <div className="text-xs text-rose-700 font-medium">Nghiêm trọng</div>
                      <div className="text-2xl font-bold font-mono tabular-nums text-rose-700 mt-0.5">
                        {severityCounts['Nghiêm trọng']}
                      </div>
                    </div>
                    <div className="px-5 py-3.5">
                      <div className="text-xs text-amber-800 font-medium">Trung bình</div>
                      <div className="text-2xl font-bold font-mono tabular-nums text-amber-800 mt-0.5">
                        {severityCounts['Trung bình']}
                      </div>
                    </div>
                    <div className="px-5 py-3.5">
                      <div className="text-xs text-sky-800 font-medium">Nhẹ</div>
                      <div className="text-2xl font-bold font-mono tabular-nums text-sky-800 mt-0.5">
                        {severityCounts['Nhẹ']}
                      </div>
                    </div>
                  </div>

                  {/* Clinical Summary */}
                  {analysisResult.clinicalSummary && (
                    <div className="px-6 py-4 text-sm text-slate-700 leading-relaxed">
                      {analysisResult.clinicalSummary}
                    </div>
                  )}
                </div>

                {/* 2. Recognized Medications Table */}
                {analysisResult.recognizedDrugs.length > 0 && (
                  <section
                    aria-labelledby="recognized-drugs-heading"
                    className="bg-white border border-slate-200 rounded-lg overflow-hidden"
                  >
                    <div className="px-5 py-3.5 border-b border-slate-200">
                      <h3
                        id="recognized-drugs-heading"
                        className="text-sm font-semibold text-slate-900"
                      >
                        Chuẩn hóa hoạt chất &amp; Con đường chuyển hóa
                      </h3>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                            <th className="py-2.5 px-4 w-12 font-mono">#</th>
                            <th className="py-2.5 px-4">Hoạt chất (INN)</th>
                            <th className="py-2.5 px-4">Nhóm dược lý</th>
                            <th className="py-2.5 px-4">Enzym / Đích tác dụng</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {analysisResult.recognizedDrugs.map((drug, idx) => (
                            <tr key={`${drug.genericName}-${idx}`} className="hover:bg-slate-50/50">
                              <td className="py-2.5 px-4 font-mono tabular-nums text-xs text-slate-400">
                                {String(idx + 1).padStart(2, '0')}
                              </td>
                              <td className="py-2.5 px-4 font-medium text-slate-900">
                                <div>{drug.genericName}</div>
                                {drug.inputName.toLowerCase() !==
                                  drug.genericName.toLowerCase() && (
                                  <div className="text-xs font-normal text-slate-500">
                                    Nhập vào: {drug.inputName}
                                  </div>
                                )}
                              </td>
                              <td className="py-2.5 px-4 text-slate-700">{drug.drugClass}</td>
                              <td className="py-2.5 px-4 font-mono text-xs text-slate-600">
                                {drug.primaryPathway}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}

                {/* 3. Pairwise Interaction Matrix */}
                <InteractionMatrix
                  drugs={analysisResult.recognizedDrugs}
                  interactions={analysisResult.interactions}
                  onSelectPair={handleSelectMatrixPair}
                />

                {/* 4. Detailed Interactions Section with Filter Tabs */}
                <section aria-labelledby="interactions-list-heading" className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <h3
                      id="interactions-list-heading"
                      className="text-base font-semibold text-slate-900"
                    >
                      Chi tiết tương tác &amp; Cơ chế dược học
                    </h3>

                    {analysisResult.interactions.length > 0 && (
                      <div
                        role="tablist"
                        aria-label="Lọc theo mức độ nghiêm trọng"
                        className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
                      >
                        {(
                          [
                            { key: 'Tất cả', count: analysisResult.interactions.length },
                            { key: 'Nghiêm trọng', count: severityCounts['Nghiêm trọng'] },
                            { key: 'Trung bình', count: severityCounts['Trung bình'] },
                            { key: 'Nhẹ', count: severityCounts['Nhẹ'] },
                          ] as const
                        ).map((tab) => {
                          const isActive = severityFilter === tab.key;
                          return (
                            <button
                              key={tab.key}
                              type="button"
                              role="tab"
                              aria-selected={isActive}
                              onClick={() => setSeverityFilter(tab.key)}
                              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                isActive
                                  ? 'bg-white text-slate-900 shadow-xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {tab.key}{' '}
                              <span className="font-mono tabular-nums text-slate-400 ml-0.5">
                                ({tab.count})
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {analysisResult.interactions.length === 0 ? (
                    <div className="bg-emerald-50/60 border border-emerald-200 rounded-lg p-6 flex items-start gap-3">
                      <ShieldCheck
                        className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div>
                        <h4 className="text-sm font-semibold text-emerald-900">
                          Không phát hiện tương tác thuốc có ý nghĩa lâm sàng
                        </h4>
                        <p className="text-sm text-emerald-800 mt-1 leading-relaxed">
                          Các thuốc trong danh sách hiện không ghi nhận tương tác bất lợi đáng kể với nhau. Tuy nhiên, vẫn cần kiểm tra liều dùng theo chức năng gan thận và thời điểm uống hợp lý.
                        </p>
                      </div>
                    </div>
                  ) : filteredInteractions.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-lg p-6 text-center text-sm text-slate-600">
                      Không có cặp tương tác nào ở mức độ{' '}
                      <span className="font-semibold text-slate-900">{severityFilter}</span>.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filteredInteractions.map((interaction, index) => (
                        <InteractionCard
                          key={interaction.id || `${interaction.drugA}-${interaction.drugB}-${index}`}
                          interaction={interaction}
                          index={index}
                          highlighted={highlightedId === interaction.id}
                        />
                      ))}
                    </div>
                  )}
                </section>

                {/* 5. Clinical Pearl / Study Note */}
                {analysisResult.studyNotes && (
                  <section className="bg-white border border-slate-200 rounded-lg p-5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-teal-800 mb-1.5">
                      <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Ghi chú ôn tập Dược lâm sàng</span>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {analysisResult.studyNotes}
                    </p>
                  </section>
                )}

                {/* 6. Mandatory Medical Disclaimer Always Displayed at the Bottom of Results */}
                <aside
                  aria-label="Cảnh báo miễn trừ trách nhiệm y khoa"
                  className="bg-slate-100 border border-slate-300 rounded-lg p-5 flex items-start gap-3"
                >
                  <ShieldAlert
                    className="w-5 h-5 text-slate-700 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="text-xs text-slate-700 leading-relaxed space-y-1">
                    <p className="font-semibold text-slate-900">
                      Miễn trừ trách nhiệm y khoa
                    </p>
                    <p>{analysisResult.disclaimer || MANDATORY_MEDICAL_DISCLAIMER}</p>
                    {analysisResult.disclaimer &&
                      !analysisResult.disclaimer
                        .toLowerCase()
                        .includes('miễn trừ trách nhiệm') && (
                        <p>{MANDATORY_MEDICAL_DISCLAIMER}</p>
                      )}
                  </div>
                </aside>
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1360px] mx-auto px-6 lg:px-10 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>Trợ lý Tra cứu &amp; Cảnh báo Tương tác Thuốc · Công cụ học tập Dược lâm sàng</span>
          <span>Chỉ phục vụ mục đích tham khảo và đào tạo chuyên môn</span>
        </div>
      </footer>
    </div>
  );
}
