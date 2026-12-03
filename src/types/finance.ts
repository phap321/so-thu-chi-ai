export type TransactionType = 'expense' | 'income';

export type CategoryIconKey =
  | 'food'
  | 'daily'
  | 'clothes'
  | 'cosmetics'
  | 'social'
  | 'medical'
  | 'education'
  | 'electricity'
  | 'transport'
  | 'telecom'
  | 'housing'
  | 'salary'
  | 'allowance'
  | 'bonus'
  | 'side_income'
  | 'investment'
  | 'temp_income'
  | 'shopping'
  | 'coffee'
  | 'entertainment'
  | 'pet'
  | 'gift'
  | 'other';

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  icon: CategoryIconKey;
  color: string;
  sortOrder: number;
  isDefault: boolean;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  categoryId: string;
  date: string; // YYYY-MM-DD
  note: string;
  merchant?: string;
  receiptUri?: string;
  ocrRawText?: string;
  createdAt: number;
}

export interface Budget {
  id: string;
  categoryId: string; // '__total__' for total budget
  monthKey: string; // YYYY-MM
  amount: number;
}

export type OcrEngineMode = 'auto' | 'gemini' | 'ocrspace' | 'offline';

export interface ScanSettings {
  ocrEngine: OcrEngineMode;
  geminiApiKey: string;
  ocrSpaceApiKey: string;
  enableQrScan: boolean;
}

export interface ReceiptLineItem {
  name: string;
  quantity?: number;
  price?: number;
}

export interface ScannedReceiptResult {
  imageUri: string;
  amount: number;
  candidateAmounts: number[];
  date: string; // YYYY-MM-DD
  merchant: string;
  note: string;
  suggestedCategoryId: string;
  suggestedType: TransactionType;
  items: ReceiptLineItem[];
  rawText: string;
  qrData?: string;
  engineUsed: 'gemini' | 'ocrspace' | 'mlkit' | 'tesseract' | 'qr' | 'offline';
  confidence: 'high' | 'medium' | 'low';
}
