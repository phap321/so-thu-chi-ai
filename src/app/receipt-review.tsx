import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Image,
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
  const [categoryId, setCategoryId] = useState<string>(
    pendingScan?.suggestedCategoryId ?? 'food'
  );
  const [note, setNote] = useState<string>(pendingScan?.note ?? '');
  const [showRawText, setShowRawText] = useState(false);
  const [showFullPhoto, setShowFullPhoto] = useState(false);
  const [saving, setSaving] = useState(false);

  const visibleCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  const effectiveCategoryId = useMemo(() => {
    if (visibleCategories.some((c) => c.id === categoryId)) {
      return categoryId;
    }
    return visibleCategories[0]?.id ?? '';
  }, [visibleCategories, categoryId]);

  const handleSave = async (scanAnother: boolean) => {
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
      if (scanAnother) {
        router.replace('/scanner');
      } else {
        router.replace('/(tabs)');
      }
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
              <TouchableOpacity onPress={() => setShowFullPhoto(true)}>
                <Image
                  source={{ uri: pendingScan.imageUri }}
                  style={styles.receiptImg}
                />
                <View style={styles.zoomBadge}>
                  <Ionicons name="expand-outline" size={14} color="#FFFFFF" />
                </View>
              </TouchableOpacity>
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

              {pendingScan?.items && pendingScan.items.length > 0 ? (
                <Text style={styles.itemsCount}>
                  Đã nhận diện {pendingScan.items.length} món trên hóa đơn
                </Text>
              ) : null}
            </View>
          </View>

          {amount === 0 ? (
            <View style={styles.warnBanner}>
              <Ionicons name="alert-circle-outline" size={18} color="#B45309" />
              <Text style={styles.warnText}>
                Chưa đọc được tổng tiền rõ nét. Hãy đưa camera gần phần Tổng cộng và đủ sáng hơn, hoặc bấm Chụp lại.
              </Text>
            </View>
          ) : null}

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

          {/* Category Grid */}
          <Text style={styles.sectionTitle}>Danh mục (Tự động gợi ý)</Text>
          <View style={styles.catGrid}>
            {visibleCategories.map((cat) => {
              const selected = cat.id === effectiveCategoryId;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.catCard, selected && styles.catCardSelected]}
                  onPress={() => setCategoryId(cat.id)}
                >
                  <CategoryIcon icon={cat.icon} color={cat.color} size={23} />
                  <Text style={styles.catName} numberOfLines={1}>
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Raw OCR text toggle */}
          {pendingScan?.rawText ? (
            <View style={styles.rawWrap}>
              <TouchableOpacity
                style={styles.rawToggle}
                onPress={() => setShowRawText((v) => !v)}
              >
                <Text style={styles.rawToggleText}>
                  {showRawText
                    ? 'Ẩn văn bản quét được (OCR)'
                    : 'Xem văn bản quét được (OCR)'}
                </Text>
                <Ionicons
                  name={showRawText ? 'chevron-up' : 'chevron-down'}
                  size={16}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>
              {showRawText ? (
                <Text style={styles.rawText}>{pendingScan.rawText}</Text>
              ) : null}
            </View>
          ) : null}
        </ScrollView>

        {/* Bottom Action Buttons */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() => handleSave(true)}
            disabled={saving}
          >
            <Ionicons name="camera-outline" size={18} color={COLORS.primary} />
            <Text style={styles.secondaryBtnText}>Lưu & Quét tiếp</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.primaryBtn, saving && { opacity: 0.6 }]}
            onPress={() => handleSave(false)}
            disabled={saving}
          >
            <Text style={styles.primaryBtnText}>
              {saving ? 'Đang lưu...' : 'Lưu giao dịch'}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      <Modal visible={showFullPhoto} transparent animationType="fade">
        <View style={styles.fullImgWrap}>
          <TouchableOpacity
            style={styles.closeFullBtn}
            onPress={() => setShowFullPhoto(false)}
          >
            <Ionicons name="close-circle" size={36} color="#FFFFFF" />
          </TouchableOpacity>
          {pendingScan?.imageUri ? (
            <Image
              source={{ uri: pendingScan.imageUri }}
              style={{ width: '94%', height: '80%' }}
              resizeMode="contain"
            />
          ) : null}
        </View>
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
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  rescanText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  scroll: {
    padding: 16,
    paddingBottom: 24,
  },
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
  zoomBadge: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 10,
    padding: 4,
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
  engineBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  detectedTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  warnBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  warnText: {
    flex: 1,
    fontSize: 12.5,
    color: '#92400E',
    lineHeight: 18,
  },
  helperSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  itemsCount: {
    fontSize: 12,
    color: COLORS.success,
    fontWeight: '600',
  },
  amountCard: {
    backgroundColor: COLORS.cream,
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
  },
  label: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  amountInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  amountInput: {
    flex: 1,
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  currency: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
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
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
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
  candidateChipTextActive: {
    color: COLORS.primary,
  },
  typeToggle: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceSoft,
    borderRadius: 22,
    padding: 3,
    alignSelf: 'center',
    marginBottom: 10,
  },
  typeBtn: {
    paddingHorizontal: 22,
    paddingVertical: 7,
    borderRadius: 18,
  },
  typeBtnActive: {
    backgroundColor: '#FFFFFF',
    elevation: 2,
  },
  typeBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  typeBtnTextActive: {
    color: COLORS.primary,
  },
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
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 14,
    marginBottom: 8,
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  catCard: {
    width: '31.6%',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 4,
  },
  catCardSelected: {
    borderColor: COLORS.primary,
    borderWidth: 1.8,
    backgroundColor: COLORS.primarySoft,
  },
  catName: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  rawWrap: {
    marginTop: 16,
    backgroundColor: COLORS.surfaceSoft,
    borderRadius: 12,
    padding: 12,
  },
  rawToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rawToggleText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  rawText: {
    marginTop: 8,
    fontSize: 12,
    color: COLORS.textPrimary,
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
    backgroundColor: '#FFFFFF',
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderRadius: 24,
    paddingVertical: 13,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
  primaryBtn: {
    flex: 1.2,
    backgroundColor: COLORS.primary,
    borderRadius: 24,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  fullImgWrap: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeFullBtn: {
    position: 'absolute',
    top: 48,
    right: 20,
    zIndex: 10,
  },
});
