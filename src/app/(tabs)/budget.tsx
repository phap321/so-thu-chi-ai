import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CategoryIcon } from '@/components/CategoryIcon';
import { PeriodBar } from '@/components/PeriodBar';
import { ScanHeaderButton } from '@/components/ScanHeaderButton';
import { TOTAL_BUDGET_ID } from '@/constants/defaultCategories';
import { COLORS } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';
import {
  formatCurrency,
  formatMonthRangeLabel,
  getCurrentMonthKey,
  sanitizeAmountInput,
  shiftMonthKey,
} from '@/utils/format';

export default function BudgetScreen() {
  const { categories, transactions, budgets, setBudget } = useFinance();

  const [monthKey, setMonthKey] = useState(getCurrentMonthKey());
  const [editingTarget, setEditingTarget] = useState<{
    categoryId: string;
    title: string;
    currentAmount: number;
  } | null>(null);
  const [budgetInput, setBudgetInput] = useState(0);

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'expense'),
    [categories]
  );

  const { spentByCat, totalSpent, budgetByCat } = useMemo(() => {
    const spentMap = new Map<string, number>();
    let total = 0;

    for (const tx of transactions) {
      if (tx.type === 'expense' && tx.date.startsWith(monthKey)) {
        total += tx.amount;
        spentMap.set(tx.categoryId, (spentMap.get(tx.categoryId) ?? 0) + tx.amount);
      }
    }

    const bMap = new Map<string, number>();
    for (const b of budgets) {
      if (b.monthKey === monthKey) {
        bMap.set(b.categoryId, b.amount);
      }
    }

    return {
      spentByCat: spentMap,
      totalSpent: total,
      budgetByCat: bMap,
    };
  }, [transactions, budgets, monthKey]);

  const totalBudget = budgetByCat.get(TOTAL_BUDGET_ID) ?? 0;

  const openEditor = (categoryId: string, title: string) => {
    const current = budgetByCat.get(categoryId) ?? 0;
    setBudgetInput(current);
    setEditingTarget({ categoryId, title, currentAmount: current });
  };

  const handleSaveBudget = async () => {
    if (!editingTarget) return;
    await setBudget(editingTarget.categoryId, monthKey, budgetInput);
    setEditingTarget(null);
  };

  const renderBudgetRow = (
    id: string,
    title: string,
    spent: number,
    budgetAmount: number,
    color: string,
    icon?: string
  ) => {
    const hasBudget = budgetAmount > 0;
    const remaining = budgetAmount - spent;
    const pct = hasBudget
      ? Math.min(100, Math.round((spent / budgetAmount) * 100))
      : spent > 0
      ? 100
      : 0;
    const showProgress = hasBudget || spent > 0;

    return (
      <TouchableOpacity
        key={id}
        style={styles.row}
        onPress={() => openEditor(id, title)}
        activeOpacity={0.7}
      >
        <View style={styles.rowTop}>
          <View style={styles.rowLeft}>
            {icon ? <CategoryIcon icon={icon} color={color} size={23} /> : null}
            <Text style={styles.rowTitle}>{title}</Text>
          </View>

          {showProgress ? (
            <View style={styles.remainingWrap}>
              <Text style={styles.remainingLabel}>CÃ²n láº¡i: </Text>
              <Text
                style={[
                  styles.remainingValue,
                  {
                    color:
                      remaining < 0 ? COLORS.expenseRed : COLORS.success,
                  },
                ]}
              >
                {formatCurrency(remaining)}
              </Text>
            </View>
          ) : (
            <Text style={styles.unsetTop}>ChÆ°a Ä‘áº·t</Text>
          )}
        </View>

        <View style={styles.barRow}>
          <View style={styles.barTrack}>
            {showProgress ? (
              <View
                style={[
                  styles.barFill,
                  {
                    width: `${pct}%`,
                    backgroundColor: color,
                  },
                ]}
              />
            ) : null}
          </View>
          <Text style={styles.pctText}>{showProgress ? `${pct} %` : '-'}</Text>
          <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
        </View>

        {showProgress ? (
          <View style={styles.rowBottom}>
            <Text style={styles.bottomSub}>
              NgÃ¢n sÃ¡ch{' '}
              <Text style={styles.bottomSubValue}>
                {hasBudget ? formatCurrency(budgetAmount) : 'ChÆ°a Ä‘áº·t'}
              </Text>
            </Text>
            <Text style={styles.bottomSub}>
              Chi tiÃªu{' '}
              <Text style={styles.bottomSubValue}>
                {formatCurrency(spent)}
              </Text>
            </Text>
          </View>
        ) : null}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Header matching screenshot 5 */}
      <View style={styles.header}>
        <ScanHeaderButton />
        <Text style={styles.headerTitle}>NgÃ¢n sÃ¡ch</Text>
        <TouchableOpacity
          style={styles.circleBtn}
          onPress={() => openEditor(TOTAL_BUDGET_ID, 'Tá»•ng ngÃ¢n sÃ¡ch')}
        >
          <Ionicons name="options-outline" size={20} color={COLORS.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <PeriodBar
          label={formatMonthRangeLabel(monthKey)}
          onPrev={() => setMonthKey((k) => shiftMonthKey(k, -1))}
          onNext={() => setMonthKey((k) => shiftMonthKey(k, 1))}
        />

        {renderBudgetRow(
          TOTAL_BUDGET_ID,
          'Tá»•ng ngÃ¢n sÃ¡ch',
          totalSpent,
          totalBudget,
          COLORS.primary
        )}

        {expenseCategories.map((cat) =>
          renderBudgetRow(
            cat.id,
            cat.name,
            spentByCat.get(cat.id) ?? 0,
            budgetByCat.get(cat.id) ?? 0,
            cat.color,
            cat.icon
          )
        )}
      </ScrollView>

      <Modal visible={!!editingTarget} transparent animationType="fade">
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              Äáº·t ngÃ¢n sÃ¡ch: {editingTarget?.title}
            </Text>
            <Text style={styles.modalMonth}>
              ThÃ¡ng {monthKey.split('-').reverse().join('/')}
            </Text>
            <View style={styles.inputWrap}>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={budgetInput > 0 ? formatCurrency(budgetInput, false) : ''}
                placeholder="Nháº­p háº¡n má»©c (VD: 5,000,000)"
                onChangeText={(txt) => setBudgetInput(sanitizeAmountInput(txt))}
                autoFocus
              />
              <Text style={styles.currency}>â‚«</Text>
            </View>

            <View style={styles.quickPresets}>
              {[1_000_000, 3_000_000, 5_000_000, 10_000_000].map((v) => (
                <TouchableOpacity
                  key={v}
                  style={styles.presetChip}
                  onPress={() => setBudgetInput(v)}
                >
                  <Text style={styles.presetText}>{v / 1_000_000}tr</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setEditingTarget(null)}
              >
                <Text style={styles.cancelText}>Há»§y</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.clearBtn}
                onPress={async () => {
                  if (!editingTarget) return;
                  await setBudget(editingTarget.categoryId, monthKey, 0);
                  setEditingTarget(null);
                }}
              >
                <Text style={styles.clearText}>XÃ³a má»©c</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSaveBudget}
              >
                <Text style={styles.saveText}>LÆ°u</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
  row: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  remainingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  remainingLabel: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  remainingValue: {
    fontSize: 15,
    fontWeight: '700',
  },
  unsetTop: {
    fontSize: 13.5,
    color: COLORS.textMuted,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  barTrack: {
    flex: 1,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#E5E7EB',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 5,
  },
  pctText: {
    width: 46,
    textAlign: 'right',
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  rowBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingRight: 24,
  },
  bottomSub: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  bottomSubValue: {
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  modalMonth: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
    marginBottom: 14,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.cream,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  input: {
    flex: 1,
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  currency: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  quickPresets: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  presetChip: {
    flex: 1,
    backgroundColor: COLORS.surfaceSoft,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
  },
  presetText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 18,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  cancelText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  clearBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  clearText: {
    fontSize: 14,
    color: COLORS.danger,
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 20,
  },
  saveText: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '700',
  },
});

