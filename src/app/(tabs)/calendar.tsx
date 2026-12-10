import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CategoryIcon } from '@/components/CategoryIcon';
import { PeriodBar } from '@/components/PeriodBar';
import { ScanHeaderButton } from '@/components/ScanHeaderButton';
import { SearchModal } from '@/components/SearchModal';
import { TransactionModal } from '@/components/TransactionModal';
import { COLORS } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';
import { Transaction } from '@/types/finance';
import {
  formatCompactCurrency,
  formatCurrency,
  formatDateViWithWeekday,
  formatMonthRangeLabel,
  getCurrentMonthKey,
  getMonthDaysMatrix,
  getTodayISO,
  shiftMonthKey,
} from '@/utils/format';

const WEEK_HEADERS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export default function CalendarScreen() {
  const { transactions, getCategoryById } = useFinance();

  const [monthKey, setMonthKey] = useState(getCurrentMonthKey());
  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const [showSearch, setShowSearch] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const daysMatrix = useMemo(() => getMonthDaysMatrix(monthKey), [monthKey]);

  const { dailyTotals, monthIncome, monthExpense, dayTransactions } = useMemo(() => {
    const map = new Map<string, { income: number; expense: number }>();
    let mIncome = 0;
    let mExpense = 0;
    const selectedList: Transaction[] = [];

    for (const tx of transactions) {
      const entry = map.get(tx.date) ?? { income: 0, expense: 0 };
      if (tx.type === 'income') entry.income += tx.amount;
      else entry.expense += tx.amount;
      map.set(tx.date, entry);

      if (tx.date.startsWith(monthKey)) {
        if (tx.type === 'income') mIncome += tx.amount;
        else mExpense += tx.amount;
      }

      if (tx.date === selectedDate) {
        selectedList.push(tx);
      }
    }

    return {
      dailyTotals: map,
      monthIncome: mIncome,
      monthExpense: mExpense,
      dayTransactions: selectedList,
    };
  }, [transactions, monthKey, selectedDate]);

  const monthNet = monthIncome - monthExpense;
  const selectedDaySummary = dailyTotals.get(selectedDate) ?? {
    income: 0,
    expense: 0,
  };
  const selectedDayNet = selectedDaySummary.income - selectedDaySummary.expense;

  const handleShiftMonth = (delta: number) => {
    const next = shiftMonthKey(monthKey, delta);
    setMonthKey(next);
    setSelectedDate(`${next}-01`);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <ScanHeaderButton />
        <Text style={styles.headerTitle}>Lịch</Text>
        <TouchableOpacity
          style={styles.circleBtn}
          onPress={() => setShowSearch(true)}
        >
          <Ionicons name="search" size={20} color={COLORS.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <PeriodBar
          label={formatMonthRangeLabel(monthKey)}
          onPrev={() => handleShiftMonth(-1)}
          onNext={() => handleShiftMonth(1)}
        />

        {/* Weekday header */}
        <View style={styles.weekRow}>
          {WEEK_HEADERS.map((wd, idx) => (
            <View key={wd} style={styles.weekCell}>
              <Text
                style={[
                  styles.weekText,
                  idx === 5 && { color: COLORS.weekendBlue },
                  idx === 6 && { color: COLORS.sundayRed },
                ]}
              >
                {wd}
              </Text>
            </View>
          ))}
        </View>

        {/* Calendar Grid */}
        <View style={styles.calendarGrid}>
          {daysMatrix.map((cell) => {
            const totals = dailyTotals.get(cell.iso);
            const isSelected = cell.iso === selectedDate;
            const dayColor = !cell.inCurrentMonth
              ? COLORS.textMuted
              : cell.weekdayIndex === 5
              ? COLORS.weekendBlue
              : cell.weekdayIndex === 6
              ? COLORS.sundayRed
              : COLORS.textPrimary;

            return (
              <TouchableOpacity
                key={cell.iso}
                style={[
                  styles.dayCell,
                  !cell.inCurrentMonth && styles.dayCellOut,
                  isSelected && styles.dayCellSelected,
                ]}
                onPress={() => {
                  setSelectedDate(cell.iso);
                  if (!cell.inCurrentMonth) {
                    setMonthKey(cell.iso.slice(0, 7));
                  }
                }}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.dayNumber,
                    { color: dayColor },
                    isSelected && { fontWeight: '700' },
                  ]}
                >
                  {cell.day}
                </Text>
                {totals && totals.income > 0 ? (
                  <Text style={styles.cellIncome} numberOfLines={1}>
                    {formatCompactCurrency(totals.income)}
                  </Text>
                ) : null}
                {totals && totals.expense > 0 ? (
                  <Text style={styles.cellExpense} numberOfLines={1}>
                    {formatCompactCurrency(totals.expense)}
                  </Text>
                ) : null}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Monthly 3-column summary */}
        <View style={styles.summaryRow}>
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>Thu nhập</Text>
            <Text style={styles.summaryIncome} numberOfLines={1}>
              {formatCurrency(monthIncome)}
            </Text>
          </View>
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>Chi tiêu</Text>
            <Text style={styles.summaryExpense} numberOfLines={1}>
              {formatCurrency(monthExpense)}
            </Text>
          </View>
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>Tổng</Text>
            <Text
              style={[
                styles.summaryTotal,
                { color: monthNet >= 0 ? COLORS.incomeText : COLORS.expenseRed },
              ]}
              numberOfLines={1}
            >
              {monthNet >= 0 ? `+${formatCurrency(monthNet)}` : formatCurrency(monthNet)}
            </Text>
          </View>
        </View>

        {/* Selected Date Bar */}
        <View style={styles.selectedDateBar}>
          <Text style={styles.selectedDateText}>
            {formatDateViWithWeekday(selectedDate)}
          </Text>
          <Text style={styles.selectedDateNet}>
            {formatCurrency(selectedDayNet)}
          </Text>
        </View>

        {/* Transactions of Selected Date */}
        {dayTransactions.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              Chưa có giao dịch nào trong ngày này
            </Text>
          </View>
        ) : (
          dayTransactions.map((tx) => {
            const cat = getCategoryById(tx.categoryId);
            return (
              <TouchableOpacity
                key={tx.id}
                style={styles.txRow}
                onPress={() => setEditingTx(tx)}
                activeOpacity={0.7}
              >
                <CategoryIcon
                  icon={cat?.icon ?? 'other'}
                  color={cat?.color ?? COLORS.textSecondary}
                  size={24}
                />
                <View style={styles.txInfo}>
                  <View style={styles.txTitleRow}>
                    <Text style={styles.txCatName}>{cat?.name ?? 'Khác'}</Text>
                    {tx.receiptUri ? (
                      <Ionicons
                        name="receipt-outline"
                        size={14}
                        color={COLORS.primary}
                      />
                    ) : null}
                  </View>
                  {tx.note ? (
                    <Text style={styles.txNote} numberOfLines={1}>
                      {tx.note}
                    </Text>
                  ) : null}
                </View>
                <Text
                  style={[
                    styles.txAmount,
                    {
                      color:
                        tx.type === 'income'
                          ? COLORS.incomeText
                          : COLORS.textPrimary,
                    },
                  ]}
                >
                  {tx.type === 'income' ? '+' : ''}
                  {formatCurrency(tx.amount)}
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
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
  weekRow: {
    flexDirection: 'row',
    backgroundColor: '#E5E7EB',
    paddingVertical: 5,
    marginTop: 4,
  },
  weekCell: {
    width: '14.2857%',
    alignItems: 'center',
  },
  weekText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderTopWidth: 0.5,
    borderColor: '#E5E7EB',
  },
  dayCell: {
    width: '14.2857%',
    height: 52,
    borderRightWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: '#E5E7EB',
    paddingHorizontal: 3,
    paddingTop: 3,
    backgroundColor: '#FFFFFF',
  },
  dayCellOut: {
    backgroundColor: '#F3F4F6',
  },
  dayCellSelected: {
    backgroundColor: COLORS.cream,
  },
  dayNumber: {
    fontSize: 12,
    fontWeight: '500',
  },
  cellIncome: {
    fontSize: 9,
    color: COLORS.incomeText,
    fontWeight: '600',
    marginTop: 1,
  },
  cellExpense: {
    fontSize: 9,
    color: COLORS.expenseOrange,
    fontWeight: '600',
  },
  summaryRow: {
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    backgroundColor: '#FFFFFF',
  },
  summaryCol: {
    flex: 1,
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  summaryIncome: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.incomeText,
  },
  summaryExpense: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.expenseOrange,
  },
  summaryTotal: {
    fontSize: 14,
    fontWeight: '700',
  },
  selectedDateBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  selectedDateText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  selectedDateNet: {
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  emptyBox: {
    paddingVertical: 30,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13.5,
    color: COLORS.textMuted,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    gap: 12,
  },
  txInfo: {
    flex: 1,
  },
  txTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  txCatName: {
    fontSize: 15.5,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  txNote: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  txAmount: {
    fontSize: 15.5,
    fontWeight: '600',
    marginRight: 2,
  },
});
