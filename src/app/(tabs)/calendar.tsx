import React, { useMemo, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PeriodBar } from '@/components/PeriodBar';
import { useFinance } from '@/context/FinanceContext';
import {
  formatCompactCurrency,
  formatMonthRangeLabel,
  getCurrentMonthKey,
  getMonthDaysMatrix,
  getTodayISO,
  shiftMonthKey,
} from '@/utils/format';

const WEEK_HEADERS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export default function CalendarScreen() {
  const { transactions } = useFinance();

  const [monthKey, setMonthKey] = useState(getCurrentMonthKey());
  const [selectedDate, setSelectedDate] = useState(getTodayISO());

  const daysMatrix = useMemo(() => getMonthDaysMatrix(monthKey), [monthKey]);

  const dailyTotals = useMemo(() => {
    const map = new Map<string, { income: number; expense: number }>();
    for (const tx of transactions) {
      const entry = map.get(tx.date) ?? { income: 0, expense: 0 };
      if (tx.type === 'income') entry.income += tx.amount;
      else entry.expense += tx.amount;
      map.set(tx.date, entry);
    }
    return map;
  }, [transactions]);

  const handleShiftMonth = (delta: number) => {
    const next = shiftMonthKey(monthKey, delta);
    setMonthKey(next);
    setSelectedDate(`${next}-01`);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }} edges={['top']}>
      <View style={{ alignItems: 'center', paddingVertical: 10 }}>
        <Text style={{ fontSize: 18, fontWeight: '700' }}>Lịch</Text>
      </View>

      <ScrollView>
        <PeriodBar
          label={formatMonthRangeLabel(monthKey)}
          onPrev={() => handleShiftMonth(-1)}
          onNext={() => handleShiftMonth(1)}
        />

        <View style={{ flexDirection: 'row', backgroundColor: '#E5E7EB' }}>
          {WEEK_HEADERS.map((wd, idx) => (
            <View key={wd} style={{ width: '14.2857%', alignItems: 'center' }}>
              <Text
                style={{
                  fontSize: 12,
                  color: idx === 5 ? '#2563EB' : idx === 6 ? '#DC2626' : '#111827',
                }}
              >
                {wd}
              </Text>
            </View>
          ))}
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {daysMatrix.map((cell) => {
            const totals = dailyTotals.get(cell.iso);
            const isSelected = cell.iso === selectedDate;
            return (
              <TouchableOpacity
                key={cell.iso}
                style={{
                  width: '14.2857%',
                  height: 52,
                  padding: 3,
                  borderWidth: 0.5,
                  borderColor: '#E5E7EB',
                  backgroundColor: isSelected ? '#FEF3C7' : '#FFFFFF',
                }}
                onPress={() => {
                  setSelectedDate(cell.iso);
                  if (!cell.inCurrentMonth) {
                    setMonthKey(cell.iso.slice(0, 7));
                  }
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    color: !cell.inCurrentMonth
                      ? '#9CA3AF'
                      : cell.weekdayIndex === 5
                      ? '#2563EB'
                      : cell.weekdayIndex === 6
                      ? '#DC2626'
                      : '#111827',
                  }}
                >
                  {cell.day}
                </Text>
                {totals && totals.income > 0 ? (
                  <Text style={{ fontSize: 9, color: '#2563EB' }} numberOfLines={1}>
                    {formatCompactCurrency(totals.income)}
                  </Text>
                ) : null}
                {totals && totals.expense > 0 ? (
                  <Text style={{ fontSize: 9, color: '#EA580C' }} numberOfLines={1}>
                    {formatCompactCurrency(totals.expense)}
                  </Text>
                ) : null}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}