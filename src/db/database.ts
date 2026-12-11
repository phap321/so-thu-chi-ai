import { Directory, File, Paths } from 'expo-file-system';
import * as SQLite from 'expo-sqlite';
import { DEFAULT_CATEGORIES } from '@/constants/defaultCategories';
import {
  Budget,
  Category,
  OcrEngineMode,
  ScanSettings,
  Transaction,
  TransactionType,
} from '@/types/finance';
import { getTodayISO } from '@/utils/format';

let dbInstance: SQLite.SQLiteDatabase | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) return dbInstance;
  const db = await SQLite.openDatabaseAsync('sothuchiai.db');
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      icon TEXT NOT NULL,
      color TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_default INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY NOT NULL,
      type TEXT NOT NULL,
      amount INTEGER NOT NULL,
      category_id TEXT NOT NULL,
      date TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      merchant TEXT,
      receipt_uri TEXT,
      ocr_raw_text TEXT,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS budgets (
      id TEXT PRIMARY KEY NOT NULL,
      category_id TEXT NOT NULL,
      month_key TEXT NOT NULL,
      amount INTEGER NOT NULL,
      UNIQUE(category_id, month_key)
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);

  // Seed default categories if empty
  const countRow = await db.getFirstAsync<{ cnt: number }>(
    'SELECT COUNT(*) as cnt FROM categories'
  );
  if (!countRow || countRow.cnt === 0) {
    for (const cat of DEFAULT_CATEGORIES) {
      await db.runAsync(
        `INSERT OR IGNORE INTO categories (id, name, type, icon, color, sort_order, is_default)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        cat.id,
        cat.name,
        cat.type,
        cat.icon,
        cat.color,
        cat.sortOrder,
        cat.isDefault ? 1 : 0
      );
    }
  }

  dbInstance = db;
  return db;
}

export async function persistReceiptImage(tempUri: string): Promise<string> {
  try {
    const receiptsDir = new Directory(Paths.document, 'receipts');
    if (!receiptsDir.exists) {
      receiptsDir.create({ idempotent: true });
    }
    const filename = `receipt_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 7)}.jpg`;
    const sourceFile = new File(tempUri);
    const destFile = new File(receiptsDir, filename);
    await sourceFile.copy(destFile);
    return destFile.uri;
  } catch {
    return tempUri;
  }
}

export async function fetchAllCategories(): Promise<Category[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    id: string;
    name: string;
    type: TransactionType;
    icon: Category['icon'];
    color: string;
    sort_order: number;
    is_default: number;
  }>('SELECT * FROM categories ORDER BY type ASC, sort_order ASC, name ASC');

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    type: r.type,
    icon: r.icon,
    color: r.color,
    sortOrder: r.sort_order,
    isDefault: r.is_default === 1,
  }));
}

export async function upsertCategory(category: Category): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT OR REPLACE INTO categories (id, name, type, icon, color, sort_order, is_default)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    category.id,
    category.name,
    category.type,
    category.icon,
    category.color,
    category.sortOrder,
    category.isDefault ? 1 : 0
  );
}

export async function removeCategory(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM categories WHERE id = ?', id);
}

export async function fetchAllTransactions(): Promise<Transaction[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    id: string;
    type: TransactionType;
    amount: number;
    category_id: string;
    date: string;
    note: string;
    merchant: string | null;
    receipt_uri: string | null;
    ocr_raw_text: string | null;
    created_at: number;
  }>('SELECT * FROM transactions ORDER BY date DESC, created_at DESC');

  return rows.map((r) => ({
    id: r.id,
    type: r.type,
    amount: r.amount,
    categoryId: r.category_id,
    date: r.date,
    note: r.note,
    merchant: r.merchant ?? undefined,
    receiptUri: r.receipt_uri ?? undefined,
    ocrRawText: r.ocr_raw_text ?? undefined,
    createdAt: r.created_at,
  }));
}

export async function insertTransaction(tx: Transaction): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT OR REPLACE INTO transactions (id, type, amount, category_id, date, note, merchant, receipt_uri, ocr_raw_text, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    tx.id,
    tx.type,
    Math.round(tx.amount),
    tx.categoryId,
    tx.date,
    tx.note,
    tx.merchant ?? null,
    tx.receiptUri ?? null,
    tx.ocrRawText ?? null,
    tx.createdAt
  );
}

export async function deleteTransactionById(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM transactions WHERE id = ?', id);
}

export async function fetchAllBudgets(): Promise<Budget[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    id: string;
    category_id: string;
    month_key: string;
    amount: number;
  }>('SELECT * FROM budgets');

  return rows.map((r) => ({
    id: r.id,
    categoryId: r.category_id,
    monthKey: r.month_key,
    amount: r.amount,
  }));
}

export async function saveBudgetAmount(
  categoryId: string,
  monthKey: string,
  amount: number
): Promise<void> {
  const db = await getDatabase();
  if (amount <= 0) {
    await db.runAsync(
      'DELETE FROM budgets WHERE category_id = ? AND month_key = ?',
      categoryId,
      monthKey
    );
    return;
  }
  const id = `${monthKey}_${categoryId}`;
  await db.runAsync(
    `INSERT OR REPLACE INTO budgets (id, category_id, month_key, amount)
     VALUES (?, ?, ?, ?)`,
    id,
    categoryId,
    monthKey,
    Math.round(amount)
  );
}

export async function fetchScanSettings(): Promise<ScanSettings> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ key: string; value: string }>(
    'SELECT key, value FROM settings'
  );
  const map = new Map(rows.map((r) => [r.key, r.value]));
  return {
    ocrEngine: (map.get('ocrEngine') as OcrEngineMode) || 'auto',
    geminiApiKey: map.get('geminiApiKey') || '',
    ocrSpaceApiKey: map.get('ocrSpaceApiKey') || '',
    enableQrScan: map.get('enableQrScan') !== 'false',
  };
}

export async function saveScanSettings(settings: ScanSettings): Promise<void> {
  const db = await getDatabase();
  const pairs: [string, string][] = [
    ['ocrEngine', settings.ocrEngine],
    ['geminiApiKey', settings.geminiApiKey],
    ['ocrSpaceApiKey', settings.ocrSpaceApiKey],
    ['enableQrScan', settings.enableQrScan ? 'true' : 'false'],
  ];
  for (const [k, v] of pairs) {
    await db.runAsync(
      'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
      k,
      v
    );
  }
}

export async function seedDemoTransactions(): Promise<void> {
  const today = getTodayISO();
  const demo: Transaction[] = [
    {
      id: `demo_${Date.now()}_1`,
      type: 'income',
      amount: 100_000_000,
      categoryId: 'salary',
      date: today,
      note: 'Lương tháng',
      createdAt: Date.now() - 4000,
    },
    {
      id: `demo_${Date.now()}_2`,
      type: 'expense',
      amount: 1_000_000,
      categoryId: 'food',
      date: today,
      note: 'Ăn uống cùng gia đình',
      createdAt: Date.now() - 3000,
    },
    {
      id: `demo_${Date.now()}_3`,
      type: 'expense',
      amount: 1_000_000,
      categoryId: 'daily',
      date: today,
      note: 'Siêu thị WinMart',
      createdAt: Date.now() - 2000,
    },
    {
      id: `demo_${Date.now()}_4`,
      type: 'expense',
      amount: 50_000,
      categoryId: 'clothes',
      date: today,
      note: 'Phụ kiện',
      createdAt: Date.now() - 1000,
    },
  ];
  for (const tx of demo) {
    await insertTransaction(tx);
  }
}

export async function clearAllTransactionsAndBudgets(): Promise<void> {
  const db = await getDatabase();
  await db.execAsync('DELETE FROM transactions; DELETE FROM budgets;');
}
