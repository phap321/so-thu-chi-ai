import { ReceiptLineItem, TransactionType } from '@/types/finance';
import { getTodayISO } from '@/utils/format';

export interface ParsedReceiptData {
  amount: number;
  candidateAmounts: number[];
  date: string;
  merchant: string;
  note: string;
  suggestedCategoryId: string;
  suggestedType: TransactionType;
  items: ReceiptLineItem[];
  confidence: 'high' | 'medium' | 'low';
}
// Step 2: OCR noise normalization, VietQR decoder & today date lock
const TOTAL_KEYWORDS = [
  'tong cong thanh toan',
  'tong thanh toan',
  'so tien thanh toan',
  'khach phai tra',
  'phai thanh toan',
  'tong tien hang',
  'tong tien thanh toan',
  'tong cong',
  'tong c0ng',
  't0ng cong',
  't0ng',
  'thanh tien',
  'thanh t1en',
  'tong tien',
  'da thanh toan',
  'tien thanh toan',
  'phai tra',
  'tong hoa don',
  'tong so',
  'cong tien',
  'so tien',
  's0 tien',
  'total amount',
  'grand total',
  'amount due',
  'net total',
  'balance due',
  'total',
  'subtotal',
  'cong:',
  'tong:',
];

const PAYMENT_KEYWORDS = [
  'chuyen khoan',
  'tien mat',
  'vietqr',
  'momo',
  'zalopay',
  'vnpay',
  'quet the',
  'thanh toan the',
  'visa',
  'mastercard',
];

const IGNORE_NUMBER_KEYWORDS = [
  'mst',
  'ma so thue',
  'tax id',
  'tel',
  'dien thoai',
  'sdt',
  'hotline',
  'so hd',
  'so hoa don',
  'hoa don so',
  'invoice no',
  'receipt no',
  'pos',
  'terminal',
  'ma gd',
  'ma giao dich',
  'stk',
  'so tai khoan',
  'tien khach dua',
  'khach dua',
  'tien thua',
  'tien thoi',
  'tra lai',
  'change',
  'cash given',
  'diem tich luy',
  'diem thuong',
  'giam gia',
  'chiet khau',
  'discount',
];

const KNOWN_MERCHANTS: { pattern: RegExp; displayName: string }[] = [
  { pattern: /w[i1]nmart|v[i1]nmart/i, displayName: 'WinMart' },
  { pattern: /bach\s*hoa\s*xanh|bhx/i, displayName: 'Bách Hóa Xanh' },
  { pattern: /co\.?op\s*mart|coopmart|co\.?op\s*food/i, displayName: 'Co.opmart' },
  { pattern: /c[i1]rcle\s*k/i, displayName: 'Circle K' },
  { pattern: /\bgs\s*25\b/i, displayName: 'GS25' },
  { pattern: /fam[i1]ly\s*mart/i, displayName: 'FamilyMart' },
  { pattern: /m[i1]n[i1]stop/i, displayName: 'Ministop' },
  { pattern: /7[\-\s]?eleven/i, displayName: '7-Eleven' },
  { pattern: /lotte\s*mart/i, displayName: 'Lotte Mart' },
  { pattern: /\baeon\b/i, displayName: 'AEON' },
  { pattern: /\bbig\s*c\b|\bgo!\s*market/i, displayName: 'GO! / Big C' },
  { pattern: /mega\s*market/i, displayName: 'MM Mega Market' },
  { pattern: /h[i1]ghlands\s*coffee/i, displayName: 'Highlands Coffee' },
  { pattern: /phuc\s*long/i, displayName: 'Phúc Long' },
  { pattern: /kat[i1]nat/i, displayName: 'Katinat' },
  { pattern: /starbucks/i, displayName: 'Starbucks' },
  { pattern: /the\s*coffee\s*house/i, displayName: 'The Coffee House' },
  { pattern: /cong\s*ca\s*phe/i, displayName: 'Cộng Cà Phê' },
  { pattern: /m[i1]x[i1]e/i, displayName: 'Mixue' },
  { pattern: /tocotoco/i, displayName: 'ToCoToCo' },
  { pattern: /kfc/i, displayName: 'KFC' },
  { pattern: /lotter[i1]a/i, displayName: 'Lotteria' },
  { pattern: /joll[i1]bee/i, displayName: 'Jollibee' },
  { pattern: /mcdonald/i, displayName: "McDonald's" },
  { pattern: /p[i1]zza\s*hut/i, displayName: 'Pizza Hut' },
  { pattern: /p[i1]zza\s*4p/i, displayName: "Pizza 4P's" },
  { pattern: /ha[i1]d[i1]lao/i, displayName: 'Haidilao' },
  { pattern: /gog[i1]\s*house/i, displayName: 'Gogi House' },
  { pattern: /k[i1]ch[i1]\s*k[i1]ch[i1]/i, displayName: 'Kichi-Kichi' },
  { pattern: /grabfood/i, displayName: 'GrabFood' },
  { pattern: /\bgrab\b/i, displayName: 'Grab' },
  { pattern: /shopeefood/i, displayName: 'ShopeeFood' },
  { pattern: /xanh\s*sm/i, displayName: 'Xanh SM' },
  { pattern: /petrol[i1]mex/i, displayName: 'Petrolimex' },
  { pattern: /pvo[i1]l/i, displayName: 'PVOIL' },
  { pattern: /pharmac[i1]ty/i, displayName: 'Pharmacity' },
  { pattern: /long\s*chau/i, displayName: 'Nhà thuốc Long Châu' },
  { pattern: /an\s*khang/i, displayName: 'Nhà thuốc An Khang' },
  { pattern: /hasak[i1]/i, displayName: 'Hasaki' },
  { pattern: /guard[i1]an/i, displayName: 'Guardian' },
  { pattern: /watsons/i, displayName: 'Watsons' },
  { pattern: /un[i1]qlo/i, displayName: 'Uniqlo' },
  { pattern: /can[i1]fa/i, displayName: 'Canifa' },
  { pattern: /yody/i, displayName: 'YODY' },
  { pattern: /fahasa/i, displayName: 'Nhà sách Fahasa' },
  { pattern: /the\s*g[i1]o[i1]\s*d[i1]\s*dong/i, displayName: 'Thế Giới Di Động' },
  { pattern: /d[i1]en\s*may\s*xanh/i, displayName: 'Điện Máy Xanh' },
  { pattern: /fpt\s*shop/i, displayName: 'FPT Shop' },
  { pattern: /cellphones/i, displayName: 'CellphoneS' },
  { pattern: /\bevn\b|d[i1]en\s*luc/i, displayName: 'Điện lực EVN' },
  { pattern: /v[i1]ettel/i, displayName: 'Viettel' },
  { pattern: /vnpt/i, displayName: 'VNPT' },
  { pattern: /mob[i1]fone/i, displayName: 'MobiFone' },
  { pattern: /cgv/i, displayName: 'CGV Cinemas' },
];

const CATEGORY_RULES: {
  categoryId: string;
  keywords: string[];
}[] = [
  {
    categoryId: 'food',
    keywords: [
      'an uong',
      'nha hang',
      'quan an',
      'com ',
      'pho ',
      'bun ',
      'banh mi',
      'lau ',
      'nuong ',
      'cafe',
      'ca phe',
      'coffee',
      'tra sua',
      'highlands',
      'phuc long',
      'katinat',
      'starbucks',
      'the coffee house',
      'cong ca phe',
      'mixue',
      'tocotoco',
      'kfc',
      'lotteria',
      'jollibee',
      'pizza',
      'mcdonald',
      'burger',
      'haidilao',
      'gogi',
      'kichi',
      'manwah',
      'shopeefood',
      'grabfood',
      'befood',
      'do an',
      'thuc an',
      'nuoc uong',
      'tra chanh',
      'sinh to',
      'buffet',
      'bakery',
      'banh ngot',
      'tous les jours',
      'paris baguette',
    ],
  },
  {
    categoryId: 'daily',
    keywords: [
      'winmart',
      'vinmart',
      'bach hoa xanh',
      'co.opmart',
      'coopmart',
      'co.op',
      'lotte mart',
      'aeon',
      'big c',
      'go!',
      'mega market',
      'circle k',
      'gs25',
      'ministop',
      'familymart',
      '7-eleven',
      'sieu thi',
      'tap hoa',
      'cua hang tien loi',
      'nuoc giat',
      'dau goi',
      'sua tam',
      'giay ve sinh',
      'xa phong',
      'kem danh rang',
      'vat dung',
      'do gia dung',
    ],
  },
  {
    categoryId: 'transport',
    keywords: [
      'grab',
      'be ',
      'xanh sm',
      'mai linh',
      'vinasun',
      'taxi',
      'xe om',
      'xang',
      'petrolimex',
      'pvoil',
      'dau nhot',
      'gui xe',
      'giu xe',
      've xe',
      've tau',
      've may bay',
      'vietjet',
      'vietnam airlines',
      'bamboo',
      'vexere',
      'metro',
      'buyt',
      'bus',
      'sua xe',
      'rua xe',
      'cao toc',
      'etc',
      'epass',
      'vetc',
      'parking',
    ],
  },
  {
    categoryId: 'electricity',
    keywords: [
      'tien dien',
      'dien luc',
      'evn',
      'hoa don dien',
      'kwh',
      'tien nuoc',
      'cap nuoc',
      'sawaco',
      'hawaco',
      'nuoc sach',
      'dien nuoc',
    ],
  },
  {
    categoryId: 'telecom',
    keywords: [
      'viettel',
      'vinaphone',
      'mobifone',
      'vnpt',
      'fpt telecom',
      'internet',
      'wifi',
      'cuoc vien thong',
      'nap the',
      'data 4g',
      '5g',
      'dien thoai',
      'cuoc di dong',
    ],
  },
  {
    categoryId: 'medical',
    keywords: [
      'nha thuoc',
      'pharmacity',
      'long chau',
      'an khang',
      'benh vien',
      'phong kham',
      'y te',
      'kham benh',
      'xet nghiem',
      'nha khoa',
      'thuoc ',
      'duoc pham',
      'hospital',
      'clinic',
      'pharmacy',
      'vitamin',
    ],
  },
  {
    categoryId: 'cosmetics',
    keywords: [
      'hasaki',
      'guardian',
      'watsons',
      'innisfree',
      'the body shop',
      'sephora',
      'my pham',
      'son moi',
      'kem chong nang',
      'sua rua mat',
      'skincare',
      'makeup',
      'nuoc hoa',
      'spa',
      'lam dep',
      'toc ',
      'salon',
      'nail',
    ],
  },
  {
    categoryId: 'clothes',
    keywords: [
      'uniqlo',
      'zara',
      'h&m',
      'yody',
      'canifa',
      'routine',
      'ivymoda',
      'coolmate',
      'owen',
      'bitis',
      'nike',
      'adidas',
      'quan ao',
      'thoi trang',
      'ao thun',
      'ao so mi',
      'quan jean',
      'giay dep',
      'tui xach',
      'fashion',
    ],
  },
  {
    categoryId: 'education',
    keywords: [
      'nha sach',
      'fahasa',
      'phuong nam',
      'hoc phi',
      'giao duc',
      'trung tam',
      'tieng anh',
      'ielts',
      'sach ',
      'vo ',
      'but ',
      'van phong pham',
      'khoa hoc',
      'udemy',
      'coursera',
      'school',
      'tuition',
    ],
  },
  {
    categoryId: 'housing',
    keywords: [
      'tien nha',
      'tien phong',
      'thue nha',
      'thue phong',
      'chung cu',
      'phi quan ly',
      'ban quan ly',
      'nha tro',
      'dat coc',
      'noi that',
      'ikea',
      'dien may xanh',
      'nguyen kim',
    ],
  },
  {
    categoryId: 'social',
    keywords: [
      'bia ',
      'heineken',
      'tiger',
      'karaoke',
      'bar ',
      'pub ',
      'sinh nhat',
      'dam cuoi',
      'mung cuoi',
      'tiec ',
      'giao luu',
      'lien hoan',
      'rap chieu phim',
      'cgv',
      'lotte cinema',
      'galaxy cinema',
      'bida',
      'bowling',
      've xem phim',
    ],
  },
];

export function stripVietnameseDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export function classifyVietnameseCategory(text: string): {
  categoryId: string;
  type: TransactionType;
} {
  const normalized = stripVietnameseDiacritics(text);

  if (
    normalized.includes('nhan luong') ||
    normalized.includes('tien luong') ||
    normalized.includes('salary') ||
    (/\+\s*[\d.,]+/.test(text) &&
      (normalized.includes('nhan tien') || normalized.includes('bien dong')))
  ) {
    return {
      categoryId:
        normalized.includes('luong') || normalized.includes('salary')
          ? 'salary'
          : 'temp_income',
      type: 'income',
    };
  }

  let bestCategory = 'daily';
  let bestScore = 0;

  for (const rule of CATEGORY_RULES) {
    let score = 0;
    for (const kw of rule.keywords) {
      if (normalized.includes(kw)) {
        score += kw.length >= 6 ? 2 : 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestCategory = rule.categoryId;
    }
  }

  return {
    categoryId: bestScore > 0 ? bestCategory : 'food',
    type: 'expense',
  };
}

function normalizeOcrNumericNoise(line: string): string {
  // Fix common OCR mistakes inside formatted numbers like "55.00O", "150.O00", or "150 000"
  let out = line;
  for (let pass = 0; pass < 3; pass++) {
    out = out
      .replace(/(\d[.,]?)[oO]/g, '$10')
      .replace(/[oO]([.,]?\d)/g, '0$1');
  }
  return out.replace(/(\d{1,3})\s+(\d{3})(?=\s|$|[^\d])/g, '$1.$2');
}

function parseVietnameseNumberToken(rawToken: string): number {
  let token = rawToken.trim();
  const lower = token.toLowerCase();

  if (lower.endsWith('k')) {
    const num = parseFloat(lower.slice(0, -1).replace(',', '.'));
    return isNaN(num) ? 0 : Math.round(num * 1000);
  }
  if (lower.endsWith('tr') || lower.endsWith('m')) {
    const cleaned = lower.replace(/(tr|m)$/, '').replace(',', '.');
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : Math.round(num * 1_000_000);
  }

  token = token.replace(/(vnd|vnđ|đ|d)$/i, '').trim();

  if (/^\d{1,3}(,\d{3})+\.\d{2}$/.test(token)) {
    token = token.split('.')[0];
  } else if (/^\d{1,3}(\.\d{3})+,\d{2}$/.test(token)) {
    token = token.split(',')[0];
  }

  if (/^\d{1,3}([.,\s]\d{3})+$/.test(token)) {
    const n = parseInt(token.replace(/[.,\s]/g, ''), 10);
    return isNaN(n) ? 0 : n;
  }

  const digits = token.replace(/[^\d]/g, '');
  if (!digits) return 0;
  const n = parseInt(digits, 10);
  return isNaN(n) ? 0 : n;
}

export function extractMoneyCandidatesFromLine(line: string): number[] {
  const cleanedLine = normalizeOcrNumericNoise(line);
  const candidates: number[] = [];
  const regex =
    /(\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{2})?|\d+(?:[.,]\d+)?\s*(?:k|tr)\b|\b\d{4,10}\b)\s*(?:vnd|vnđ|đ|d)?/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(cleanedLine)) !== null) {
    const val = parseVietnameseNumberToken(match[0]);
    const hasSeparatorOrCurrency = /[.,kKmM]|vnd|đ/i.test(match[0]);
    if (val >= 1000 && val <= 5_000_000_000) {
      if (!hasSeparatorOrCurrency && val >= 1990 && val <= 2039) {
        continue;
      }
      if (!hasSeparatorOrCurrency && /^0\d{8,}/.test(match[1])) {
        continue;
      }
      candidates.push(val);
    }
  }
  return candidates;
}

export function extractDateFromReceiptText(text: string): string {
  const dmyMatch = text.match(
    /\b(0?[1-9]|[12]\d|3[01])[\/\-.\s](0?[1-9]|1[0-2])[\/\-.\s](20\d{2})\b/
  );
  if (dmyMatch) {
    const dd = dmyMatch[1].padStart(2, '0');
    const mm = dmyMatch[2].padStart(2, '0');
    const yyyy = dmyMatch[3];
    return `${yyyy}-${mm}-${dd}`;
  }

  const ymdMatch = text.match(
    /\b(20\d{2})[\/\-](0?[1-9]|1[0-2])[\/\-](0?[1-9]|[12]\d|3[01])\b/
  );
  if (ymdMatch) {
    const yyyy = ymdMatch[1];
    const mm = ymdMatch[2].padStart(2, '0');
    const dd = ymdMatch[3].padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  const shortYearMatch = text.match(
    /\b(0?[1-9]|[12]\d|3[01])[\/\-](0?[1-9]|1[0-2])[\/\-](2\d)\b/
  );
  if (shortYearMatch) {
    const dd = shortYearMatch[1].padStart(2, '0');
    const mm = shortYearMatch[2].padStart(2, '0');
    const yyyy = `20${shortYearMatch[3]}`;
    return `${yyyy}-${mm}-${dd}`;
  }

  const viWordsMatch = stripVietnameseDiacritics(text).match(
    /ngay\s*(\d{1,2})\s*thang\s*(\d{1,2})\s*nam\s*(20\d{2})/
  );
  if (viWordsMatch) {
    return `${viWordsMatch[3]}-${viWordsMatch[2].padStart(
      2,
      '0'
    )}-${viWordsMatch[1].padStart(2, '0')}`;
  }

  return getTodayISO();
}

export function extractMerchantName(lines: string[], fullText = ''): string {
  const fullNorm = stripVietnameseDiacritics(fullText || lines.join('\n'));

  // 1. Check known Vietnamese & international chains first
  for (const brand of KNOWN_MERCHANTS) {
    if (brand.pattern.test(fullNorm)) {
      return brand.displayName;
    }
  }

  // 2. Score top lines for store header
  const skipPatterns = [
    /hoa don/i,
    /phieu/i,
    /receipt/i,
    /invoice/i,
    /bien lai/i,
    /mst|ma so thue|tax/i,
    /ngay|date|gio|time/i,
    /tel|sdt|dt:|hotline/i,
    /dia chi|d\/c|dc:|address|phuong |quan |huyen |tp\.|thanh pho|duong /i,
    /thu ngan|cashier|nhan vien|quay|ban:|so ban/i,
    /khach hang|cam on|thank you|hen gap lai|wifi|pass/i,
    /^\d+$/,
  ];

  const storeHints = [
    'cong ty',
    'cua hang',
    'nha hang',
    'quan ',
    'tiem ',
    'coffee',
    'cafe',
    'ca phe',
    'tra sua',
    'tea',
    'mart',
    'shop',
    'store',
    'sieu thi',
    'nha thuoc',
    'pharmacy',
    'salon',
    'bakery',
    'kitchen',
    'bistro',
  ];

  let bestLine = '';
  let bestScore = -1;

  for (let i = 0; i < Math.min(lines.length, 10); i++) {
    const cleaned = lines[i].replace(/^[\s|*_=.\-:]+|[\s|*_=.\-:]+$/g, '').trim();
    if (cleaned.length < 3 || cleaned.length > 55) continue;
    const norm = stripVietnameseDiacritics(cleaned);
    if (skipPatterns.some((p) => p.test(norm))) continue;
    // Skip lines that are mostly numbers/punctuation
    const letterCount = (norm.match(/[a-z]/g) ?? []).length;
    if (letterCount < 3) continue;

    let score = 10 - i; // Earlier lines are much more likely to be store name
    if (storeHints.some((h) => norm.includes(h))) score += 8;
    if (cleaned === cleaned.toUpperCase() && letterCount >= 4) score += 4;

    if (score > bestScore) {
      bestScore = score;
      bestLine = cleaned;
    }
  }

  return bestLine;
}

export function parseVietnameseReceiptText(rawText: string): ParsedReceiptData {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const scoredCandidates = new Map<number, number>();
  const allCandidates: number[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const normLine = stripVietnameseDiacritics(line);

    if (IGNORE_NUMBER_KEYWORDS.some((kw) => normLine.includes(kw))) {
      continue;
    }

    const nums = extractMoneyCandidatesFromLine(line);
    if (nums.length === 0) continue;

    const prev1 = i > 0 ? stripVietnameseDiacritics(lines[i - 1]) : '';
    const prev2 = i > 1 ? stripVietnameseDiacritics(lines[i - 2]) : '';
    const hasStrongTotal = TOTAL_KEYWORDS.some((kw) => normLine.includes(kw));
    const hasPaymentMethod = PAYMENT_KEYWORDS.some((kw) => normLine.includes(kw));
    const prevHasTotal =
      TOTAL_KEYWORDS.some((kw) => prev1.includes(kw)) ||
      TOTAL_KEYWORDS.some((kw) => prev2.includes(kw));

    for (const num of nums) {
      allCandidates.push(num);
      let score = 1;
      if (hasStrongTotal) score += 12;
      else if (prevHasTotal) score += 7;
      else if (hasPaymentMethod) score += 6;

      if (/vnd|vnđ|đ/i.test(line)) score += 3;
      if (i >= Math.floor(lines.length * 0.45)) score += 2;
      if (num >= 10_000) score += 1;

      const prevScore = scoredCandidates.get(num) ?? 0;
      if (score > prevScore) {
        scoredCandidates.set(num, score);
      }
    }
  }

  const sorted = Array.from(scoredCandidates.entries()).sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    return b[0] - a[0];
  });

  const bestAmount = sorted.length > 0 ? sorted[0][0] : 0;
  const uniqueCandidates = Array.from(
    new Set([bestAmount, ...allCandidates].filter((v) => v > 0))
  )
    .sort((a, b) => b - a)
    .slice(0, 8);

  // Always use today's current date for scanned receipts
  const date = getTodayISO();
  const merchant = extractMerchantName(lines, rawText);
  // Give merchant strong weight in category classification
  const classification = classifyVietnameseCategory(
    merchant ? `${merchant} ${merchant}\n${rawText}` : rawText
  );

  const confidence: 'high' | 'medium' | 'low' =
    bestAmount > 0 && sorted[0][1] >= 10
      ? 'high'
      : bestAmount > 0
      ? 'medium'
      : 'low';

  return {
    amount: bestAmount,
    candidateAmounts: uniqueCandidates,
    date,
    merchant: '',
    note: 'Hóa đơn quét camera',
    suggestedCategoryId: classification.categoryId,
    suggestedType: classification.type,
    items: [],
    confidence,
  };
}

export function parseReceiptQR(qrData: string): Partial<ParsedReceiptData> | null {
  if (!qrData) return null;

  if (qrData.startsWith('http://') || qrData.startsWith('https://')) {
    try {
      const url = new URL(qrData);
      const amountParam =
        url.searchParams.get('amount') ||
        url.searchParams.get('total') ||
        url.searchParams.get('tongtien');
      const amount = amountParam ? parseVietnameseNumberToken(amountParam) : 0;
      const host = url.hostname.replace(/^www\./, '');
      return {
        amount,
        merchant: host,
        note: `Hóa đơn điện tử (${host})`,
        confidence: amount > 0 ? 'high' : 'low',
      };
    } catch {
      return null;
    }
  }

  if (qrData.startsWith('000201')) {
    let idx = 0;
    let amount = 0;
    let merchant = '';
    while (idx + 4 <= qrData.length) {
      const tag = qrData.slice(idx, idx + 2);
      const len = parseInt(qrData.slice(idx + 2, idx + 4), 10);
      if (isNaN(len) || idx + 4 + len > qrData.length) break;
      const val = qrData.slice(idx + 4, idx + 4 + len);
      if (tag === '54') {
        const parsed = parseInt(val.replace(/[^\d]/g, ''), 10);
        if (!isNaN(parsed)) amount = parsed;
      } else if (tag === '59') {
        merchant = val.trim();
      }
      idx += 4 + len;
    }
    if (amount > 0 || merchant) {
      const cls = classifyVietnameseCategory(merchant);
      return {
        amount,
        merchant: merchant || 'VietQR',
        note: merchant ? `Thanh toán QR - ${merchant}` : 'Thanh toán VietQR',
        suggestedCategoryId: cls.categoryId,
        suggestedType: cls.type,
        confidence: amount > 0 ? 'high' : 'medium',
      };
    }
  }

  return null;
}
