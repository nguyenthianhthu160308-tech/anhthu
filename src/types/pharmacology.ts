export type SeverityLevel = 'Nghiêm trọng' | 'Trung bình' | 'Nhẹ';

export type OverallRiskLevel = 'Nghiêm trọng' | 'Trung bình' | 'Nhẹ' | 'An toàn';

export type InteractionType =
  | 'Dược động học (PK)'
  | 'Dược lực học (PD)'
  | 'Hỗn hợp (PK/PD)';

export interface RecognizedDrug {
  inputName: string;
  genericName: string;
  drugClass: string;
  primaryPathway: string;
}

export interface DrugInteractionItem {
  id: string;
  drugA: string;
  drugB: string;
  severity: SeverityLevel;
  interactionType: InteractionType;
  mechanismSummary: string;
  clinicalConsequence: string;
  managementRecommendation: string;
  monitoringParameters: string[];
}

export interface PatientFactors {
  elderly: boolean;
  renalImpairment: boolean;
  hepaticImpairment: boolean;
}

export interface AnalysisResponse {
  recognizedDrugs: RecognizedDrug[];
  overallRiskLevel: OverallRiskLevel;
  clinicalSummary: string;
  interactions: DrugInteractionItem[];
  studyNotes: string;
  disclaimer: string;
  analyzedAt: string;
}

export interface HistoryEntry {
  id: string;
  medicationsInput: string;
  patientFactors: PatientFactors;
  result: AnalysisResponse;
}

export interface SampleClinicalCase {
  id: string;
  title: string;
  specialty: string;
  medications: string;
  patientContext: string;
  factors: PatientFactors;
}
