import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Image,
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
import { COLORS } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';
import { TransactionType } from '@/types/finance';
import {
  formatCurrency,
  formatDateViWithWeekday,
  getTodayISO,
  sanitizeAmountInput,
} from '@/utils/format';

const ENGINE_LABELS = {
  gemini: 'Gemini Vision AI',
  ocrspace: 'Cloud OCR Tiếng Việt',
  mlkit: 'ML Kit Offline',
  tesseract: 'OCR Trên máy (Tiếng Việt)',
  qr: 'Mã QR Hóa đơn',
  offline: 'Chưa đọc được chữ từ ảnh',
};

export default function ReceiptReviewScreen() {
  const { pendingScan, setPendingScan, categories, addOrUpdateTransaction } =
    useFinance();

  const [type, setType] = useState<TransactionType>(
    pendingScan?.suggestedType ?? 'expense'
  );
  const [amount, setAmount] = useState<number>(pendingScan?.amount ?? 0);
  const todayDate = getTodayISO();
  const [note, setNote] = useState<string>(pendingScan?.note ?? '');
  const [saving, setSaving] = useState(false);

  const effectiveCategoryId = useMemo(() => {
    const visible = categories.filter((c) => c.type === type);
    const suggested = pendingScan?.suggestedCategoryId ?? 'food';
    if (visible.some((c) => c.id === suggested)) return suggested;
    return visible[0]?.id ?? '';
  }, [categories, type, pendingScan?.suggestedCategoryId]);

  const handleSave = async () => {
    if (amount <= 0) {
      Alert.alert(
        'Kiểm tra số tiền',
        'Vui lòng nhập hoặc chọn tổng tiền trên hóa đơn trước khi lưu.'
      );
      return;
    }
    try {
      setSaving(true);
      await addOrUpdateTransaction(
        {
          type,
          amount,
          categoryId: effectiveCategoryId,
          date: getTodayISO(),
          note: note.trim(),
          receiptUri: pendingScan?.imageUri || undefined,
          ocrRawText: pendingScan?.rawText || undefined,
        },
        true
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
      setPendingScan(null);
      router.replace('/(tabs)');
    } catch (e) {
      Alert.alert('Lỗi lưu giao dịch', String(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => {
              setPendingScan(null);
              router.back();
            }}
          >
            <Ionicons name="close" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Kiểm tra hóa đơn</Text>
          <TouchableOpacity onPress={() => router.replace('/scanner')}>
            <Text style={styles.rescanText}>Chụp lại</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          {/* Image Preview & OCR Badge */}
          <View style={styles.previewRow}>
            {pendingScan?.imageUri ? (
              <Image
                source={{ uri: pendingScan.imageUri }}
                style={styles.receiptImg}
              />
            ) : null}

            <View style={{ flex: 1, gap: 6 }}>
              <View style={styles.engineBadge}>
                <Ionicons name="sparkles" size={14} color={COLORS.primary} />
                <Text style={styles.engineBadgeText}>
                  {ENGINE_LABELS[pendingScan?.engineUsed ?? 'offline']}
                </Text>
              </View>

              {amount > 0 ? (
                <Text style={styles.detectedTitle}>
                  Đã tự động nhận diện số tiền
                </Text>
              ) : (
                <Text style={styles.helperSub}>
                  Hãy chụp gần phần Tổng cộng và đủ sáng hơn.
                </Text>
              )}
            </View>
          </View>

          {/* Amount Input & Candidate Chips */}
          <View style={styles.amountCard}>
            <Text style={styles.label}>Tổng tiền hóa đơn</Text>
            <View style={styles.amountInputRow}>
              <TextInput
                style={styles.amountInput}
                keyboardType="numeric"
                value={amount > 0 ? formatCurrency(amount, false) : ''}
                placeholder="0"
                onChangeText={(txt) => setAmount(sanitizeAmountInput(txt))}
              />
              <Text style={styles.currency}>₫</Text>
            </View>

            {pendingScan?.candidateAmounts &&
            pendingScan.candidateAmounts.length > 1 ? (
              <View style={styles.candidatesWrap}>
                <Text style={styles.candidatesHint}>
                  Các mức tiền tìm thấy trên hóa đơn (chạm để chọn):
                </Text>
                <View style={styles.chipsRow}>
                  {pendingScan.candidateAmounts.map((val) => (
                    <TouchableOpacity
                      key={val}
                      style={[
                        styles.candidateChip,
                        amount === val && styles.candidateChipActive,
                      ]}
                      onPress={() => setAmount(val)}
                    >
                      <Text
                        style={[
                          styles.candidateChipText,
                          amount === val && styles.candidateChipTextActive,
                        ]}
                      >
                        {formatCurrency(val)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : null}
          </View>

          {/* Type Switch */}
          <View style={styles.typeToggle}>
            <TouchableOpacity
              style={[styles.typeBtn, type === 'expense' && styles.typeBtnActive]}
              onPress={() => setType('expense')}
            >
              <Text
                style={[
                  styles.typeBtnText,
                  type === 'expense' && styles.typeBtnTextActive,
                ]}
              >
                Tiền chi
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.typeBtn, type === 'income' && styles.typeBtnActive]}
              onPress={() => setType('income')}
            >
              <Text
                style={[
                  styles.typeBtnText,
                  type === 'income' && styles.typeBtnTextActive,
                ]}
              >
                Tiền thu
              </Text>
            </TouchableOpacity>
          </View>

          {/* Date & Note */}
          <View style={styles.formRow}>
            <Text style={styles.rowLabel}>Ngày</Text>
            <View style={styles.creamDate}>
              <Text style={styles.dateText}>
                {formatDateViWithWeekday(todayDate)} · Hôm nay
              </Text>
            </View>
          </View>

          <View style={styles.formRow}>
            <Text style={styles.rowLabel}>Ghi chú</Text>
            <TextInput
              style={styles.textInput}
              value={note}
              placeholder="Ghi chú giao dịch..."
              placeholderTextColor={COLORS.textMuted}
              onChangeText={setNote}
            />
          </View>
        </ScrollView>

        {/* Bottom Action Button */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.primaryBtn, saving && { opacity: 0.6 }]}
            onPress={handleSave}
            disabled={saving}
          >
            <Text style={styles.primaryBtnText}>
              {saving ? 'Đang lưu...' : 'Lưu giao dịch'}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: COLORS.textPrimary },
  rescanText: { fontSize: 14, fontWeight: '600', color: COLORS.primary },
  scroll: { padding: 16, paddingBottom: 24 },
  previewRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    marginBottom: 14,
  },
  receiptImg: {
    width: 78,
    height: 100,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceSoft,
  },
  engineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  engineBadgeText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  detectedTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  helperSub: { fontSize: 13, color: COLORS.textSecondary },
  amountCard: {
    backgroundColor: COLORS.cream,
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
  },
  label: { fontSize: 12.5, fontWeight: '600', color: COLORS.textSecondary },
  amountInputRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  amountInput: {
    flex: 1,
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  currency: { fontSize: 20, fontWeight: '700', color: COLORS.textSecondary },
  candidatesWrap: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.creamBorder,
  },
  candidatesHint: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  candidateChip: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  candidateChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
  },
  candidateChipText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  candidateChipTextActive: { color: COLORS.primary },
  typeToggle: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceSoft,
    borderRadius: 22,
    padding: 3,
    alignSelf: 'center',
    marginBottom: 10,
  },
  typeBtn: { paddingHorizontal: 22, paddingVertical: 7, borderRadius: 18 },
  typeBtnActive: { backgroundColor: '#FFFFFF', elevation: 2 },
  typeBtnText: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary },
  typeBtnTextActive: { color: COLORS.primary },
  formRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  rowLabel: {
    width: 72,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  creamDate: {
    flex: 1,
    backgroundColor: COLORS.cream,
    borderRadius: 8,
    paddingVertical: 7,
  },
  dateText: {
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  textInput: {
    flex: 1,
    fontSize: 14.5,
    color: COLORS.textPrimary,
    paddingVertical: 4,
  },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
    backgroundColor: '#FFFFFF',
  },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 24,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
});