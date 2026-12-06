import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { ScanSettings, ScannedReceiptResult } from '@/types/finance';
import { getTodayISO } from '@/utils/format';
import {
  classifyVietnameseCategory,
  parseReceiptQR,
} from '@/utils/receiptParser';

interface GeminiReceiptJson {
  amount?: number;
  date?: string;
  merchant?: string;
  categoryId?: string;
  type?: 'expense' | 'income';
  items?: { name: string; quantity?: number; price?: number }[];
  rawText?: string;
}

const VALID_EXPENSE_IDS = new Set([
  'food',
  'daily',
  'clothes',
  'cosmetics',
  'social',
  'medical',
  'education',
  'electricity',
  'transport',
  'telecom',
  'housing',
]);

async function prepareImageForOcr(uri: string): Promise<{
  uri: string;
  base64: string;
}> {
  try {
    const context = ImageManipulator.manipulate(uri);
    context.resize({ width: 1100 });
    const rendered = await context.renderAsync();
    const saved = await rendered.saveAsync({
      format: SaveFormat.JPEG,
      compress: 0.78,
      base64: true,
    });
    if (saved.base64) {
      return { uri: saved.uri, base64: saved.base64 };
    }
    const file = new File(saved.uri);
    return { uri: saved.uri, base64: await file.base64() };
  } catch {
    const file = new File(uri);
    return { uri, base64: await file.base64() };
  }
}

async function scanWithGeminiVision(
  base64: string,
  apiKey: string
): Promise<GeminiReceiptJson | null> {
  const prompt = `Bạn là hệ thống OCR trích xuất hóa đơn chính xác cho ứng dụng quản lý thu chi Việt Nam.
Hãy đọc ảnh hóa đơn / biên lai / chuyển khoản này (bao gồm hóa đơn nhiệt siêu thị, quán ăn, viết tay, hóa đơn điện nước, Grab/ShopeeFood, hóa đơn điện tử) và trả về DUY NHẤT một JSON hợp lệ (không markdown) với cấu trúc:
{
  "amount": <số nguyên VNĐ tổng tiền thanh toán cuối cùng, ví dụ 150000>,
  "date": "<YYYY-MM-DD nếu đọc được, không thì chuỗi rỗng>",
  "merchant": "<tên cửa hàng/đơn vị bán>",
  "type": "expense" hoặc "income",
  "categoryId": "<chọn 1 trong: food, daily, clothes, cosmetics, social, medical, education, electricity, transport, telecom, housing>",
  "items": [{"name": "<tên món>", "quantity": 1, "price": 50000}],
  "rawText": "<tóm tắt nội dung chính trên hóa đơn>"
}`;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey.trim()
  )}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: 'image/jpeg',
                data: base64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini API HTTP ${response.status}`);
  }

  const data = await response.json();
  const textResponse: string | undefined =
    data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!textResponse) return null;

  const cleaned = textResponse
    .replace(/^```json\s*/i, '')
    .replace(/```$/i, '')
    .trim();

  return JSON.parse(cleaned) as GeminiReceiptJson;
}

export async function scanReceiptImage(
  rawImageUri: string,
  settings: ScanSettings,
  qrData?: string,
  _localOcrFn?: (base64Jpeg: string) => Promise<string>
): Promise<ScannedReceiptResult> {
  const prepared = await prepareImageForOcr(rawImageUri);
  const qrParsed = qrData ? parseReceiptQR(qrData) : null;

  // 1. Gemini Vision AI if user configured a key
  if (
    (settings.ocrEngine === 'gemini' || settings.ocrEngine === 'auto') &&
    settings.geminiApiKey.trim().length > 10
  ) {
    try {
      const gemini = await scanWithGeminiVision(
        prepared.base64,
        settings.geminiApiKey
      );
      if (gemini) {
        const amount = Math.round(
          Number(gemini.amount) || qrParsed?.amount || 0
        );
        const itemsSummary =
          gemini.items && gemini.items.length > 0
            ? gemini.items
                .slice(0, 3)
                .map((it) => it.name)
                .join(', ')
            : '';
        const note = itemsSummary || 'Hóa đơn quét AI';
        const categoryId =
          gemini.categoryId && VALID_EXPENSE_IDS.has(gemini.categoryId)
            ? gemini.categoryId
            : classifyVietnameseCategory(
                `${gemini.merchant ?? ''} ${gemini.rawText ?? ''}`
              ).categoryId;

        return {
          imageUri: prepared.uri,
          amount,
          candidateAmounts: amount > 0 ? [amount] : [],
          date: getTodayISO(),
          merchant: '',
          note,
          suggestedCategoryId: categoryId,
          suggestedType: gemini.type === 'income' ? 'income' : 'expense',
          items: gemini.items ?? [],
          rawText: gemini.rawText ?? '',
          qrData,
          engineUsed: 'gemini',
          confidence: amount > 0 ? 'high' : 'medium',
        };
      }
    } catch {
      // Fall through
    }
  }

  // Fallback mặc định trước khi bổ sung chuỗi OCR.space / ML Kit / Tesseract ở commit sau
  return {
    imageUri: prepared.uri,
    amount: qrParsed?.amount ?? 0,
    candidateAmounts: qrParsed?.amount ? [qrParsed.amount] : [],
    date: getTodayISO(),
    merchant: qrParsed?.merchant ?? '',
    note: qrParsed?.note ?? 'Ảnh hóa đơn đã chụp',
    suggestedCategoryId: qrParsed?.suggestedCategoryId ?? 'food',
    suggestedType: qrParsed?.suggestedType ?? 'expense',
    items: [],
    rawText: qrData ? `QR: ${qrData}` : '',
    qrData,
    engineUsed: qrParsed ? 'qr' : 'offline',
    confidence: qrParsed?.amount ? 'medium' : 'low',
  };
}