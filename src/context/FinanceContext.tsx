import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  clearAllTransactionsAndBudgets,
  deleteTransactionById,
  fetchAllBudgets,
  fetchAllCategories,
  fetchAllTransactions,
  fetchScanSettings,
  getDatabase,
  insertTransaction,
  persistReceiptImage,
  removeCategory,
  saveBudgetAmount,
  saveScanSettings,
  seedDemoTransactions,
  upsertCategory,
} from '@/db/database';
import {
  Budget,
  Category,
  ScanSettings,
  ScannedReceiptResult,
  Transaction,
} from '@/types/finance';

interface FinanceContextValue {
  isReady: boolean;
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  settings: ScanSettings;
  pendingScan: ScannedReceiptResult | null;
  setPendingScan: (scan: ScannedReceiptResult | null) => void;
  refreshAll: () => Promise<void>;
  addOrUpdateTransaction: (
    tx: Omit<Transaction, 'id' | 'createdAt'> & { id?: string; createdAt?: number },
    persistImage?: boolean
  ) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  saveCategory: (cat: Category) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  setBudget: (categoryId: string, monthKey: string, amount: number) => Promise<void>;
  updateSettings: (next: ScanSettings) => Promise<void>;
  loadDemoData: () => Promise<void>;
  resetAllData: () => Promise<void>;
  getCategoryById: (id: string) => Category | undefined;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [settings, setSettings] = useState<ScanSettings>({
    ocrEngine: 'auto',
    geminiApiKey: '',
    ocrSpaceApiKey: '',
    enableQrScan: true,
  });
  const [pendingScan, setPendingScan] = useState<ScannedReceiptResult | null>(null);

  const refreshAll = useCallback(async () => {
    await getDatabase();
    const [cats, txs, bgs, st] = await Promise.all([
      fetchAllCategories(),
      fetchAllTransactions(),
      fetchAllBudgets(),
      fetchScanSettings(),
    ]);
    setCategories(cats);
    setTransactions(txs);
    setBudgets(bgs);
    setSettings(st);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await getDatabase();
        const [cats, txs, bgs, st] = await Promise.all([
          fetchAllCategories(),
          fetchAllTransactions(),
          fetchAllBudgets(),
          fetchScanSettings(),
        ]);
        if (!active) return;
        setCategories(cats);
        setTransactions(txs);
        setBudgets(bgs);
        setSettings(st);
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setIsReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const addOrUpdateTransaction = useCallback(
    async (
      txInput: Omit<Transaction, 'id' | 'createdAt'> & {
        id?: string;
        createdAt?: number;
      },
      persistImage = false
    ) => {
      let receiptUri = txInput.receiptUri;
      if (persistImage && receiptUri && !receiptUri.includes('/receipts/')) {
        receiptUri = await persistReceiptImage(receiptUri);
      }
      const tx: Transaction = {
        ...txInput,
        receiptUri,
        id:
          txInput.id ??
          `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        createdAt: txInput.createdAt ?? Date.now(),
      };
      await insertTransaction(tx);
      setTransactions(await fetchAllTransactions());
    },
    []
  );

  const deleteTransaction = useCallback(async (id: string) => {
    await deleteTransactionById(id);
    setTransactions(await fetchAllTransactions());
  }, []);

  const saveCategory = useCallback(async (cat: Category) => {
    await upsertCategory(cat);
    setCategories(await fetchAllCategories());
  }, []);

  const deleteCategory = useCallback(async (id: string) => {
    await removeCategory(id);
    setCategories(await fetchAllCategories());
  }, []);

  const setBudget = useCallback(
    async (categoryId: string, monthKey: string, amount: number) => {
      await saveBudgetAmount(categoryId, monthKey, amount);
      setBudgets(await fetchAllBudgets());
    },
    []
  );

  const updateSettings = useCallback(async (next: ScanSettings) => {
    await saveScanSettings(next);
    setSettings(next);
  }, []);

  const loadDemoData = useCallback(async () => {
    await seedDemoTransactions();
    setTransactions(await fetchAllTransactions());
  }, []);

  const resetAllData = useCallback(async () => {
    await clearAllTransactionsAndBudgets();
    setTransactions([]);
    setBudgets([]);
  }, []);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const getCategoryById = useCallback(
    (id: string) => categoryMap.get(id),
    [categoryMap]
  );

  const value = useMemo<FinanceContextValue>(
    () => ({
      isReady,
      categories,
      transactions,
      budgets,
      settings,
      pendingScan,
      setPendingScan,
      refreshAll,
      addOrUpdateTransaction,
      deleteTransaction,
      saveCategory,
      deleteCategory,
      setBudget,
      updateSettings,
      loadDemoData,
      resetAllData,
      getCategoryById,
    }),
    [
      isReady,
      categories,
      transactions,
      budgets,
      settings,
      pendingScan,
      refreshAll,
      addOrUpdateTransaction,
      deleteTransaction,
      saveCategory,
      deleteCategory,
      setBudget,
      updateSettings,
      loadDemoData,
      resetAllData,
      getCategoryById,
    ]
  );

  return (
    <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>
  );
}

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error('useFinance must be used inside FinanceProvider');
  }
  return ctx;
}
