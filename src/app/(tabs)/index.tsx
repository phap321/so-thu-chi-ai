import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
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
import { CategoryManagerModal } from '@/components/CategoryManagerModal';
import { ScanHeaderButton } from '@/components/ScanHeaderButton';
import { COLORS } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';
import { TransactionType } from '@/types/finance';
import {
  formatCurrency,
  formatDateViWithWeekday,
  getTodayISO,
  sanitizeAmountInput,
  shiftISODate,
} from '@/utils/format';

const QUICK_AMOUNTS = [10_000, 50_000, 100_000, 500_000];

export default function InputScreen() {
  const { categories, addOrUpdateTransaction } = useFinance();

  const [type, setType] = useState<TransactionType>('expense');
  const [date, setDate] = useState<string>(getTodayISO());
  const [note, setNote] = useState('');
  const [amount, setAmount] = useState<number>(0);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('food');
  const [showCatManager, setShowCatManager] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const visibleCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  const effectiveCategoryId = useMemo(() => {
    if (visibleCategories.some((c) => c.id === selectedCategoryId)) {
      return selectedCategoryId;
    }
    return visibleCategories[0]?.id ?? '';
  }, [visibleCategories, selectedCategoryId]);

  const handleSubmit = async () => {
    if (amount <= 0) {
      Alert.alert('Chưa nhập số tiền', 'Vui lòng nhập số tiền lớn hơn 0₫ hoặc dùng camera quét hóa đơn.');
      return;
    }
    if (!effectiveCategoryId) {
      Alert.alert('Chưa chọn danh mục', 'Vui lòng chọn một danh mục.');
      return;
    }

    await addOrUpdateTransaction({
      type,
      amount,
      categoryId: effectiveCategoryId,
      date,
      note: note.trim(),
    });

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setAmount(0);
    setNote('');
    setToastMsg(type === 'expense' ? 'Đã lưu khoản chi!' : 'Đã lưu khoản thu!');
    setTimeout(() => setToastMsg(null), 2000);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Top Bar matching screenshots 1 & 6 + direct receipt scanner button */}
        <View style={styles.topBar}>
          <ScanHeaderButton />

          <View style={styles.segmentedPill}>
            <TouchableOpacity
              style={[styles.segBtn, type === 'expense' && styles.segBtnActive]}
              onPress={() => setType('expense')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.segText,
                  type === 'expense' && styles.segTextActive,
                ]}
              >
                Tiền chi
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.segBtn, type === 'income' && styles.segBtnActive]}
              onPress={() => setType('income')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.segText,
                  type === 'income' && styles.segTextActive,
                ]}
              >
                Tiền thu
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.circleBtn}
            onPress={() => setShowCatManager(true)}
            activeOpacity={0.75}
            accessibilityLabel="Chỉnh sửa danh mục"
          >
            <Ionicons name="pencil" size={18} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Date Row */}
          <View style={styles.formRow}>
            <Text style={styles.rowLabel}>Ngày</Text>
            <TouchableOpacity
              onPress={() => setDate((d) => shiftISODate(d, -1))}
              hitSlop={10}
              style={styles.chevronBtn}
            >
              <Ionicons name="chevron-back" size={18} color={COLORS.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.creamInputBox}
              onPress={() => setDate(getTodayISO())}
              activeOpacity={0.8}
            >
              <Text style={styles.dateValue}>{formatDateViWithWeekday(date)}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setDate((d) => shiftISODate(d, 1))}
              hitSlop={10}
              style={styles.chevronBtn}
            >
              <Ionicons name="chevron-forward" size={18} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Note Row */}
          <View style={styles.formRow}>
            <Text style={styles.rowLabel}>Ghi chú</Text>
            <TextInput
              style={styles.noteInput}
              placeholder="Chưa nhập vào"
              placeholderTextColor={COLORS.textMuted}
              value={note}
              onChangeText={setNote}
            />
          </View>

          {/* Amount Row */}
          <View style={styles.formRow}>
            <Text style={styles.rowLabel}>
              {type === 'expense' ? 'Tiền chi' : 'Tiền thu'}
            </Text>
            <View style={styles.amountBox}>
              <TextInput
                style={styles.amountInput}
                keyboardType="numeric"
                value={amount > 0 ? formatCurrency(amount, false) : ''}
                placeholder="0"
                placeholderTextColor={COLORS.textPrimary}
                onChangeText={(txt) => setAmount(sanitizeAmountInput(txt))}
              />
            </View>
            <Text style={styles.currencySymbol}>₫</Text>
          </View>

          {/* Quick Amount + Direct Camera Scan Banner */}
          <View style={styles.quickRow}>
            {QUICK_AMOUNTS.map((val) => (
              <TouchableOpacity
                key={val}
                style={styles.quickChip}
                onPress={() => setAmount((prev) => prev + val)}
              >
                <Text style={styles.quickChipText}>
                  +{val >= 1000 ? `${val / 1000}k` : val}
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={styles.quickScanChip}
              onPress={() => router.push('/scanner')}
            >
              <Ionicons name="camera" size={14} color="#FFFFFF" />
              <Text style={styles.quickScanText}>Quét bill</Text>
            </TouchableOpacity>
          </View>

          {/* Category Section */}
          <Text style={styles.sectionTitle}>Danh mục</Text>

          <View style={styles.grid}>
            {visibleCategories.map((cat) => {
              const selected = cat.id === effectiveCategoryId;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.catCard, selected && styles.catCardSelected]}
                  onPress={() => {
                    setSelectedCategoryId(cat.id);
                    Haptics.selectionAsync().catch(() => {});
                  }}
                  activeOpacity={0.75}
                >
                  <CategoryIcon icon={cat.icon} color={cat.color} size={27} />
                  <Text style={styles.catLabel} numberOfLines={1}>
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity
              style={styles.editTile}
              onPress={() => setShowCatManager(true)}
              activeOpacity={0.75}
            >
              <Ionicons name="add" size={26} color={COLORS.textMuted} />
              <View style={styles.editLabelRow}>
                <Text style={styles.editLabel}>Chỉnh sửa</Text>
                <Ionicons
                  name="chevron-forward"
                  size={14}
                  color={COLORS.textSecondary}
                />
              </View>
            </TouchableOpacity>
          </View>

          {toastMsg ? (
            <View style={styles.toast}>
              <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
              <Text style={styles.toastText}>{toastMsg}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={styles.submitBtn}
            onPress={handleSubmit}
            activeOpacity={0.85}
          >
            <Text style={styles.submitBtnText}>
              {type === 'expense' ? 'Nhập khoản chi' : 'Nhập khoản thu'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <CategoryManagerModal
        visible={showCatManager}
        initialType={type}
        onClose={() => setShowCatManager(false)}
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
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  segmentedPill: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 24,
    padding: 3,
  },
  segBtn: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
  },
  segBtnActive: {
    backgroundColor: '#E5E7EB',
  },
  segText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  segTextActive: {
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
  formRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  rowLabel: {
    width: 74,
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  chevronBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  creamInputBox: {
    flex: 1,
    backgroundColor: COLORS.cream,
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 12,
    marginHorizontal: 6,
  },
  dateValue: {
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  noteInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
    paddingVertical: 4,
  },
  amountBox: {
    flex: 1,
    backgroundColor: COLORS.cream,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginRight: 10,
  },
  amountInput: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
    paddingVertical: 2,
  },
  currencySymbol: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  quickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 6,
    flexWrap: 'wrap',
  },
  quickChip: {
    backgroundColor: COLORS.surfaceSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  quickScanChip: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  quickScanText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    paddingHorizontal: 16,
    marginTop: 14,
    marginBottom: 10,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 14,
    gap: 8,
  },
  catCard: {
    width: '31.7%',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    paddingVertical: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  catCardSelected: {
    borderColor: '#4B5563',
    borderWidth: 1.6,
    backgroundColor: '#FAFAFA',
  },
  catLabel: {
    fontSize: 12.5,
    color: COLORS.textPrimary,
    fontWeight: '500',
    textAlign: 'center',
  },
  editTile: {
    width: '31.7%',
    borderRadius: 8,
    paddingVertical: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  editLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  editLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    backgroundColor: COLORS.success,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 14,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  submitBtn: {
    marginHorizontal: 20,
    marginTop: 22,
    backgroundColor: COLORS.primary,
    borderRadius: 28,
    paddingVertical: 15,
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
});


