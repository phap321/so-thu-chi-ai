import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CategoryIcon } from '@/components/CategoryIcon';
import { DonutChart, DonutSlice } from '@/components/DonutChart';
import { PeriodBar } from '@/components/PeriodBar';
import { ScanHeaderButton } from '@/components/ScanHeaderButton';
import { SearchModal } from '@/components/SearchModal';
import { TransactionModal } from '@/components/TransactionModal';
import { COLORS } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';
import { Transaction, TransactionType } from '@/types/finance';
import {
  formatCurrency,
  formatDateViWithWeekday,
  formatMonthRangeLabel,
  formatSignedCurrency,
  getCurrentMonthKey,
  shiftMonthKey,
} from '@/utils/format';

export default function ReportsScreen() {
  const { transactions, getCategoryById } = useFinance();

  const [periodMode, setPeriodMode] = useState<'monthly' | 'yearly'>('monthly');
  const [monthKey, setMonthKey] = useState(getCurrentMonthKey());
  const [year, setYear] = useState(Number(getCurrentMonthKey().slice(0, 4)));
  const [reportTab, setReportTab] = useState<TransactionType>('expense');
  const [showSearch, setShowSearch] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [drilldownCategoryId, setDrilldownCategoryId] = useState<string | null>(
    null
  );

  const periodPrefix = periodMode === 'monthly' ? monthKey : String(year);

  const {
    totalExpense,
    totalIncome,
    slices,
    filteredTransactions,
  } = useMemo(() => {
    const periodTxs = transactions.filter((t) =>
      t.date.startsWith(periodPrefix)
    );
    let exp = 0;
    let inc = 0;
    const catTotals = new Map<string, number>();

    for (const tx of periodTxs) {
      if (tx.type === 'expense') exp += tx.amount;
      else inc += tx.amount;

      if (tx.type === reportTab) {
        catTotals.set(
          tx.categoryId,
          (catTotals.get(tx.categoryId) ?? 0) + tx.amount
        );
      }
    }

    const activeTotal = reportTab === 'expense' ? exp : inc;
    const list: DonutSlice[] = Array.from(catTotals.entries())
      .map(([catId, value]) => {
        const cat = getCategoryById(catId);
        return {
          id: catId,
          label: cat?.name ?? 'KhÃ¡c',
          value,
          color: cat?.color ?? COLORS.textSecondary,
          percentage: activeTotal > 0 ? (value / activeTotal) * 100 : 0,
        };
      })
      .sort((a, b) => b.value - a.value);

    return {
      totalExpense: exp,
      totalIncome: inc,
      slices: list,
      filteredTransactions: periodTxs,
    };
  }, [transactions, periodPrefix, reportTab, getCategoryById]);

  const net = totalIncome - totalExpense;

  const drilldownItems = useMemo(() => {
    if (!drilldownCategoryId) return [];
    return filteredTransactions.filter(
      (t) => t.categoryId === drilldownCategoryId && t.type === reportTab
    );
  }, [drilldownCategoryId, filteredTransactions, reportTab]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Top Bar matching screenshots 2 & 3 */}
      <View style={styles.topBar}>
        <ScanHeaderButton />

        <View style={styles.modePill}>
          <TouchableOpacity
            style={[
              styles.modeBtn,
              periodMode === 'monthly' && styles.modeBtnActive,
            ]}
            onPress={() => setPeriodMode('monthly')}
          >
            <Text
              style={[
                styles.modeText,
                periodMode === 'monthly' && styles.modeTextActive,
              ]}
            >
              HÃ ng ThÃ¡ng
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.modeBtn,
              periodMode === 'yearly' && styles.modeBtnActive,
            ]}
            onPress={() => setPeriodMode('yearly')}
          >
            <Text
              style={[
                styles.modeText,
                periodMode === 'yearly' && styles.modeTextActive,
              ]}
            >
              HÃ ng NÄƒm
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.circleBtn}
          onPress={() => setShowSearch(true)}
          accessibilityLabel="Tìm kiếm giao dịch"
        >
          <Ionicons name="search" size={20} color={COLORS.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <PeriodBar
          label={
            periodMode === 'monthly'
              ? formatMonthRangeLabel(monthKey)
              : `NÄƒm ${year} (01/01â€“31/12)`
          }
          onPrev={() =>
            periodMode === 'monthly'
              ? setMonthKey((k) => shiftMonthKey(k, -1))
              : setYear((y) => y - 1)
          }
          onNext={() =>
            periodMode === 'monthly'
              ? setMonthKey((k) => shiftMonthKey(k, 1))
              : setYear((y) => y + 1)
          }
        />

        {/* Summary Cards */}
        <View style={styles.summaryGrid}>
          <View style={styles.summaryTopRow}>
            <View style={[styles.summaryBox, { flex: 1 }]}>
              <Text style={styles.boxLabel}>Chi tiÃªu</Text>
              <Text style={styles.boxExpense} numberOfLines={1}>
                {formatSignedCurrency(totalExpense, 'expense')}
              </Text>
            </View>
            <View style={[styles.summaryBox, { flex: 1 }]}>
              <Text style={styles.boxLabel}>Thu nháº­p</Text>
              <Text style={styles.boxIncome} numberOfLines={1}>
                {formatSignedCurrency(totalIncome, 'income')}
              </Text>
            </View>
          </View>

          <View style={styles.summaryBox}>
            <Text style={styles.boxLabel}>Thu chi</Text>
            <Text
              style={[
                styles.boxNet,
                { color: net >= 0 ? COLORS.textPrimary : COLORS.expenseRed },
              ]}
            >
              {formatSignedCurrency(net, 'net')}
            </Text>
          </View>
        </View>

        {/* Sub-tabs: Chi tiÃªu | Thu nháº­p */}
        <View style={styles.subTabs}>
          <TouchableOpacity
            style={[
              styles.subTab,
              reportTab === 'expense' && styles.subTabActive,
            ]}
            onPress={() => setReportTab('expense')}
          >
            <Text
              style={[
                styles.subTabText,
                reportTab === 'expense' && styles.subTabTextActive,
              ]}
            >
              Chi tiÃªu
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.subTab,
              reportTab === 'income' && styles.subTabActive,
            ]}
            onPress={() => setReportTab('income')}
          >
            <Text
              style={[
                styles.subTabText,
                reportTab === 'income' && styles.subTabTextActive,
              ]}
            >
              Thu nháº­p
            </Text>
          </TouchableOpacity>
        </View>

        {/* Donut Chart */}
        <DonutChart
          slices={slices}
          emptyText={
            reportTab === 'expense'
              ? 'ChÆ°a cÃ³ khoáº£n chi'
              : 'ChÆ°a cÃ³ khoáº£n thu'
          }
        />

        {/* Breakdown List */}
        <View style={styles.breakdownList}>
          {slices.map((slice) => {
            const cat = getCategoryById(slice.id);
            return (
              <TouchableOpacity
                key={slice.id}
                style={styles.breakdownRow}
                onPress={() => setDrilldownCategoryId(slice.id)}
                activeOpacity={0.7}
              >
                <CategoryIcon
                  icon={cat?.icon ?? 'other'}
                  color={slice.color}
                  size={24}
                />
                <Text style={styles.breakdownName} numberOfLines={1}>
                  {slice.label}
                </Text>
                <Text style={styles.breakdownAmount}>
                  {formatCurrency(slice.value)}
                </Text>
                <Text style={styles.breakdownPct}>
                  {slice.percentage.toFixed(1)} %
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* Drill-down category modal */}
      <Modal
        visible={!!drilldownCategoryId}
        animationType="slide"
        transparent
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {drilldownCategoryId
                  ? getCategoryById(drilldownCategoryId)?.name ?? 'Chi tiáº¿t'
                  : 'Chi tiáº¿t'}
              </Text>
              <TouchableOpacity onPress={() => setDrilldownCategoryId(null)}>
                <Ionicons name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {drilldownItems.map((tx) => (
                <TouchableOpacity
                  key={tx.id}
                  style={styles.drillRow}
                  onPress={() => {
                    setDrilldownCategoryId(null);
                    setEditingTx(tx);
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.drillDate}>
                      {formatDateViWithWeekday(tx.date)}
                    </Text>
                    {tx.note ? (
                      <Text style={styles.drillNote}>{tx.note}</Text>
                    ) : null}
                  </View>
                  <Text style={styles.drillAmount}>
                    {formatCurrency(tx.amount)}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <SearchModal
        visible={showSearch}
        onClose={() => setShowSearch(false)}
        onSelectTransaction={(tx) => setEditingTx(tx)}
      />
      <TransactionModal
        visible={!!editingTx}
        transaction={editingTx}
        onClose={() => setEditingTx(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  modePill: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 24,
    padding: 3,
  },
  modeBtn: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
  },
  modeBtnActive: {
    backgroundColor: '#E5E7EB',
  },
  modeText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  modeTextActive: {
    color: COLORS.primary,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  scrollContent: {
    paddingBottom: 110,
  },
  summaryGrid: {
    paddingHorizontal: 16,
    gap: 6,
    marginTop: 4,
  },
  summaryTopRow: {
    flexDirection: 'row',
    gap: 6,
  },
  summaryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
  },
  boxLabel: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  boxExpense: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.expenseRed,
  },
  boxIncome: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.incomeText,
  },
  boxNet: {
    fontSize: 16,
    fontWeight: '700',
  },
  subTabs: {
    flexDirection: 'row',
    marginTop: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  subTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  subTabActive: {
    borderBottomColor: COLORS.primary,
  },
  subTabText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  subTabTextActive: {
    color: COLORS.primary,
  },
  breakdownList: {
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
    marginTop: 4,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    gap: 10,
  },
  breakdownName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  breakdownAmount: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  breakdownPct: {
    width: 52,
    textAlign: 'right',
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    maxHeight: '65%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  drillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  drillDate: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  drillNote: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  drillAmount: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
});

