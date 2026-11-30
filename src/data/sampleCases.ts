import type { SampleClinicalCase, SeverityLevel } from '../types/pharmacology';

export const SAMPLE_CLINICAL_CASES: SampleClinicalCase[] = [
  {
    id: 'case-cardio-anticoag',
    title: 'Tim mạch & Chống đông',
    specialty: 'Nội tim mạch',
    medications: 'Warfarin 5mg, Aspirin 81mg, Amiodarone 200mg, Omeprazole 20mg',
    patientContext: 'Bệnh nhân 72 tuổi, rung nhĩ kèm bệnh mạch vành mạn',
    factors: {
      elderly: true,
      renalImpairment: false,
      hepaticImpairment: false,
    },
  },
  {
    id: 'case-diabetes-infection',
    title: 'Đái tháo đường & Nhiễm khuẩn',
    specialty: 'Nội tiết',
    medications: 'Metformin 850mg, Glibenclamide 5mg, Ciprofloxacin 500mg, Ibuprofen 400mg',
    patientContext: 'Bệnh nhân đái tháo đường type 2, nhiễm khuẩn tiết niệu, suy thận nhẹ',
    factors: {
      elderly: false,
      renalImpairment: true,
      hepaticImpairment: false,
    },
  },
  {
    id: 'case-lipid-antifungal',
    title: 'Rối loạn lipid & Kháng nấm',
    specialty: 'Nội tổng quát',
    medications: 'Simvastatin 40mg, Itraconazole 200mg, Amlodipine 5mg, Clarithromycin 500mg',
    patientContext: 'Bệnh nhân tăng lipid máu đang điều trị nhiễm nấm và viêm phổi',
    factors: {
      elderly: false,
      renalImpairment: false,
      hepaticImpairment: true,
    },
  },
  {
    id: 'case-psych-pain',
    title: 'Trầm cảm & Giảm đau',
    specialty: 'Thần kinh',
    medications: 'Fluoxetine 20mg, Tramadol 50mg, Alprazolam 0.5mg, Paracetamol 500mg',
    patientContext: 'Bệnh nhân đau mạn tính kèm rối loạn lo âu - trầm cảm',
    factors: {
      elderly: true,
      renalImpairment: false,
      hepaticImpairment: false,
    },
  },
];

export interface SeverityGuideItem {
  level: SeverityLevel;
  englishTerm: string;
  clinicalAction: string;
  description: string;
}

export const SEVERITY_CLASSIFICATION_GUIDE: SeverityGuideItem[] = [
  {
    level: 'Nghiêm trọng',
    englishTerm: 'Major / Contraindicated',
    clinicalAction: 'Tránh phối hợp hoặc chống chỉ định',
    description:
      'Tương tác có nguy cơ đe dọa tính mạng, gây tổn thương cơ quan không hồi phục hoặc mất hoàn toàn hiệu lực điều trị. Cần đổi thuốc thay thế.',
  },
  {
    level: 'Trung bình',
    englishTerm: 'Moderate',
    clinicalAction: 'Thận trọng, theo dõi chặt chẽ & hiệu chỉnh liều',
    description:
      'Có thể làm thay đổi đáng kể nồng độ thuốc hoặc tình trạng lâm sàng của bệnh nhân. Cần giám sát chỉ số sinh học hoặc giãn cách thời gian dùng.',
  },
  {
    level: 'Nhẹ',
    englishTerm: 'Minor',
    clinicalAction: 'Ít có ý nghĩa lâm sàng, tiếp tục theo dõi thường quy',
    description:
      'Tác động hạn chế, ít khi đòi hỏi thay đổi phác đồ nhưng sinh viên Dược cần nhận biết để tư vấn bệnh nhân các dấu hiệu bất thường nhẹ.',
  },
];

export const MANDATORY_MEDICAL_DISCLAIMER =
  'Cảnh báo miễn trừ trách nhiệm y khoa: Nội dung phân tích được tạo bởi trợ lý AI nhằm mục đích hỗ trợ học tập, ôn luyện Dược lý và Dược lâm sàng cho sinh viên Dược. Kết quả không thay thế cho chẩn đoán y khoa, quyết định kê đơn hoặc tư vấn chuyên môn trực tiếp từ bác sĩ và dược sĩ lâm sàng. Trong thực hành điều trị, luôn đối chiếu với Dược thư Quốc gia Việt Nam, tờ hướng dẫn sử dụng thuốc chính thức và cơ sở dữ liệu chuyên ngành (Micromedex, Lexicomp) dựa trên hồ sơ bệnh án cụ thể.';
