import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const MANDATORY_DISCLAIMER =
  'Cảnh báo miễn trừ trách nhiệm y khoa: Nội dung phân tích được tạo bởi trợ lý AI nhằm mục đích hỗ trợ học tập, ôn luyện Dược lý và Dược lâm sàng cho sinh viên Dược. Kết quả không thay thế cho chẩn đoán y khoa, quyết định kê đơn hoặc tư vấn chuyên môn trực tiếp từ bác sĩ và dược sĩ lâm sàng. Trong thực hành điều trị, luôn đối chiếu với Dược thư Quốc gia Việt Nam, tờ hướng dẫn sử dụng thuốc chính thức và cơ sở dữ liệu chuyên ngành (Micromedex, Lexicomp) dựa trên hồ sơ bệnh án cụ thể.';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ANALYSIS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    recognizedDrugs: {
      type: Type.ARRAY,
      description: 'Danh sách các thuốc đã được nhận diện và chuẩn hóa tên hoạt chất.',
      items: {
        type: Type.OBJECT,
        properties: {
          inputName: {
            type: Type.STRING,
            description: 'Tên thuốc người dùng nhập ban đầu.',
          },
          genericName: {
            type: Type.STRING,
            description: 'Tên hoạt chất quốc tế (INN) kèm hàm lượng nếu có.',
          },
          drugClass: {
            type: Type.STRING,
            description: 'Nhóm dược lý bằng tiếng Việt (ví dụ: Chống đông kháng vitamin K).',
          },
          primaryPathway: {
            type: Type.STRING,
            description: 'Enzyme chuyển hóa hoặc đích tác dụng chính (ví dụ: CYP2C9, VKORC1).',
          },
        },
        required: ['inputName', 'genericName', 'drugClass', 'primaryPathway'],
      },
    },
    overallRiskLevel: {
      type: Type.STRING,
      enum: ['Nghiêm trọng', 'Trung bình', 'Nhẹ', 'An toàn'],
      description: 'Mức độ nguy cơ tổng thể cao nhất của đơn thuốc.',
    },
    clinicalSummary: {
      type: Type.STRING,
      description:
        'Nhận định tổng quan ngắn gọn của dược sĩ lâm sàng (2-3 câu, tiếng Việt chuẩn xác).',
    },
    interactions: {
      type: Type.ARRAY,
      description:
        'Danh sách các cặp tương tác thuốc tiềm ẩn phát hiện được, sắp xếp từ Nghiêm trọng đến Nhẹ.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            description: 'Mã định danh ngắn gọn cho cặp tương tác (ví dụ: int-1).',
          },
          drugA: {
            type: Type.STRING,
            description: 'Tên hoạt chất thuốc thứ nhất.',
          },
          drugB: {
            type: Type.STRING,
            description: 'Tên hoạt chất thuốc thứ hai.',
          },
          severity: {
            type: Type.STRING,
            enum: ['Nghiêm trọng', 'Trung bình', 'Nhẹ'],
            description: 'Phân loại mức độ nghiêm trọng.',
          },
          interactionType: {
            type: Type.STRING,
            enum: ['Dược động học (PK)', 'Dược lực học (PD)', 'Hỗn hợp (PK/PD)'],
            description: 'Bản chất cơ chế tương tác.',
          },
          mechanismSummary: {
            type: Type.STRING,
            description:
              'Giải thích ngắn gọn, rõ ràng cơ chế tương tác (2-3 câu, nêu rõ enzym/receptor/con đường).',
          },
          clinicalConsequence: {
            type: Type.STRING,
            description: 'Hệ quả lâm sàng hoặc biểu hiện bất lợi có thể gặp ở bệnh nhân.',
          },
          managementRecommendation: {
            type: Type.STRING,
            description: 'Hướng xử trí lâm sàng cụ thể dành cho dược sĩ/sinh viên Dược.',
          },
          monitoringParameters: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Các chỉ số cận lâm sàng hoặc triệu chứng cần theo dõi (2-4 mục ngắn).',
          },
        },
        required: [
          'id',
          'drugA',
          'drugB',
          'severity',
          'interactionType',
          'mechanismSummary',
          'clinicalConsequence',
          'managementRecommendation',
          'monitoringParameters',
        ],
      },
    },
    studyNotes: {
      type: Type.STRING,
      description:
        'Điểm cần ghi nhớ trọng tâm (Clinical Pearl) giúp sinh viên Dược ôn thi và thực hành lâm sàng.',
    },
    disclaimer: {
      type: Type.STRING,
      description: 'Dòng cảnh báo miễn trừ trách nhiệm y khoa bằng tiếng Việt.',
    },
  },
  required: [
    'recognizedDrugs',
    'overallRiskLevel',
    'clinicalSummary',
    'interactions',
    'studyNotes',
    'disclaimer',
  ],
};

const SYSTEM_INSTRUCTION = `Bạn là một Dược sĩ Lâm sàng giàu kinh nghiệm đang hướng dẫn sinh viên Dược tại Việt Nam.
Nhiệm vụ của bạn khi nhận danh sách thuốc bệnh nhân đang dùng:
1. Nhận diện và quy đổi mọi tên thuốc (bao gồm biệt dược phổ biến tại Việt Nam hoặc tên tiếng Anh/tiếng Việt) về tên hoạt chất quốc tế (INN), xác định nhóm dược lý và con đường chuyển hóa/đích tác dụng chính (ví dụ: CYP3A4, CYP2C9, CYP2C19, P-gp, COX-1/2, kênh K+ hERG...).
2. Kiểm tra toàn diện các tương tác thuốc - thuốc tiềm ẩn giữa từng cặp thuốc trong đơn, có tính đến yếu tố nguy cơ của bệnh nhân (tuổi cao, suy thận, suy gan) nếu được cung cấp.
3. Phân loại chính xác mức độ nghiêm trọng theo đúng 3 bậc:
   - "Nghiêm trọng": Nguy cơ đe dọa tính mạng, độc tính nặng hoặc chống chỉ định phối hợp.
   - "Trung bình": Cần thận trọng, hiệu chỉnh liều, giãn cách thời điểm dùng hoặc theo dõi chỉ số cận lâm sàng.
   - "Nhẹ": Ảnh hưởng lâm sàng hạn chế, ít khi phải đổi thuốc nhưng cần lưu ý tư vấn.
   Nếu không có tương tác đáng kể nào giữa các thuốc đã nhập, trả về mảng interactions rỗng và overallRiskLevel là "An toàn".
4. Giải thích cơ chế tương tác ngắn gọn, chính xác về mặt dược học (phân biệt rõ Dược động học PK hay Dược lực học PD), nêu hệ quả lâm sàng và hướng xử trí thực tế.
5. Viết hoàn toàn bằng tiếng Việt chuyên ngành Dược rõ ràng, mạch lạc, súc tích.
6. Luôn điền trường disclaimer với cảnh báo miễn trừ trách nhiệm y khoa rõ ràng.`;

interface AnalyzeRequestBody {
  medications?: string;
  patientFactors?: {
    elderly?: boolean;
    renalImpairment?: boolean;
    hepaticImpairment?: boolean;
  };
}

async function callGeminiWithRetry(prompt: string, maxRetries = 2) {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: ANALYSIS_SCHEMA,
        },
      });
      return response;
    } catch (error) {
      lastError = error;
      if (attempt < maxRetries) {
        const delayMs = 600 * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/analyze-interactions', async (req, res) => {
    try {
      const body = (req.body ?? {}) as AnalyzeRequestBody;
      const medications = typeof body.medications === 'string' ? body.medications.trim() : '';

      if (!medications) {
        res.status(400).json({
          error: 'Vui lòng nhập danh sách ít nhất 2 loại thuốc bệnh nhân đang sử dụng.',
        });
        return;
      }

      if (medications.length > 2500) {
        res.status(400).json({
          error: 'Danh sách thuốc quá dài (tối đa 2.500 ký tự). Vui lòng rút gọn lại.',
        });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error:
            'Chưa cấu hình khóa API Gemini trên máy chủ. Vui lòng kiểm tra mục Settings > Secrets.',
        });
        return;
      }

      const factors = body.patientFactors ?? {};
      const activeFactors: string[] = [];
      if (factors.elderly) activeFactors.push('Người cao tuổi (≥ 65 tuổi)');
      if (factors.renalImpairment) activeFactors.push('Suy giảm chức năng thận');
      if (factors.hepaticImpairment) activeFactors.push('Suy giảm chức năng gan');

      const prompt = [
        `Danh sách thuốc bệnh nhân đang dùng:\n${medications}`,
        activeFactors.length > 0
          ? `Đặc điểm lâm sàng bổ sung của bệnh nhân: ${activeFactors.join(', ')}.`
          : 'Đặc điểm lâm sàng bổ sung: Không có ghi nhận đặc biệt.',
        'Hãy phân tích tất cả các tương tác thuốc tiềm ẩn theo vai trò Dược sĩ lâm sàng.',
      ].join('\n\n');

      const response = await callGeminiWithRetry(prompt);
      const rawText = (response.text ?? '').trim();

      if (!rawText) {
        res.status(502).json({
          error: 'Không nhận được phản hồi phân tích từ AI. Vui lòng thử lại.',
        });
        return;
      }

      const parsed = JSON.parse(rawText);

      // Ensure severity sorting: Nghiêm trọng -> Trung bình -> Nhẹ
      const severityRank: Record<string, number> = {
        'Nghiêm trọng': 0,
        'Trung bình': 1,
        'Nhẹ': 2,
      };
      const sortedInteractions = Array.isArray(parsed.interactions)
        ? [...parsed.interactions].sort(
            (a, b) => (severityRank[a.severity] ?? 9) - (severityRank[b.severity] ?? 9)
          )
        : [];

      res.json({
        recognizedDrugs: Array.isArray(parsed.recognizedDrugs) ? parsed.recognizedDrugs : [],
        overallRiskLevel: parsed.overallRiskLevel || 'An toàn',
        clinicalSummary: parsed.clinicalSummary || '',
        interactions: sortedInteractions,
        studyNotes: parsed.studyNotes || '',
        disclaimer: parsed.disclaimer || MANDATORY_DISCLAIMER,
        analyzedAt: new Date().toISOString(),
      });
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      console.error('Gemini API analysis error:', error);

      if (errObj?.status === 400 || errObj?.status === 403) {
        res.status(errObj.status).json({
          error:
            'Khóa API Gemini không hợp lệ hoặc chưa đủ quyền truy cập. Vui lòng kiểm tra lại trong Settings > Secrets.',
        });
        return;
      }

      if (errObj?.status === 429) {
        res.status(429).json({
          error:
            'Hệ thống đang vượt giới hạn truy cập tạm thời. Vui lòng đợi vài giây rồi nhấn Phân tích lại.',
        });
        return;
      }

      res.status(500).json({
        error: 'Đã xảy ra lỗi khi phân tích tương tác thuốc. Vui lòng thử lại sau.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Clinical Pharmacology Server listening on http://localhost:${PORT}`);
  });
}

startServer();
