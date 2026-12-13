import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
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
import { CategoryIcon } from '@/components/CategoryIcon';
import { COLORS } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';
import { Transaction, TransactionType } from '@/types/finance';
import {
  formatCurrency,
  formatDateViWithWeekday,
  sanitizeAmountInput,
  shiftISODate,
} from '@/utils/format';

interface TransactionModalProps {
  visible: boolean;
  transaction: Transaction | null;
  onClose: () => void;
}

export function TransactionModal({
  visible,
  transaction,
  onClose,
}: TransactionModalProps) {
  if (!visible || !transaction) return null;
  return (
    <TransactionModalInner
      key={transaction.id}
      visible={visible}
      transaction={transaction}
      onClose={onClose}
    />
  );
}

function TransactionModalInner({
  visible,
  transaction,
  onClose,
}: {
  visible: boolean;
  transaction: Transaction;
  onClose: () => void;
}) {
  const { categories, addOrUpdateTransaction, deleteTransaction } = useFinance();

  const [type, setType] = useState<TransactionType>(transaction.type);
  const [amount, setAmount] = useState(transaction.amount);
  const [categoryId, setCategoryId] = useState(transaction.categoryId);
  const [date, setDate] = useState(transaction.date);
  const [note, setNote] = useState(transaction.note);
  const [showFullReceipt, setShowFullReceipt] = useState(false);

  const filteredCats = categories.filter((c) => c.type === type);

  const handleSave = async () => {
    if (!categoryId) return;
    await addOrUpdateTransaction({
      ...transaction,
      type,
      amount,
      categoryId,
      date,
      note: note.trim(),
    });
    onClose();
  };

  const handleDelete = () => {
    Alert.alert('Xóa giao dịch', 'Bạn có chắc muốn xóa khoản thu/chi này?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          await deleteTransaction(transaction.id);
          onClose();
        },
      },
    ]);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.sheet}>
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={24} color={COLORS.textPrimary} />
            </TouchableOpacity>
            <Text style={styles.title}>Chi tiết giao dịch</Text>
            <TouchableOpacity onPress={handleDelete} hitSlop={10}>
              <Ionicons name="trash-outline" size={22} color={COLORS.danger} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.typeToggle}>
              <TouchableOpacity
                style={[styles.typeBtn, type === 'expense' && styles.typeBtnActive]}
                onPress={() => {
                  setType('expense');
                  const first = categories.find((c) => c.type === 'expense');
                  if (first) setCategoryId(first.id);
                }}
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
                onPress={() => {
                  setType('income');
                  const first = categories.find((c) => c.type === 'income');
                  if (first) setCategoryId(first.id);
                }}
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

            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Ngày</Text>
              <TouchableOpacity onPress={() => setDate((d) => shiftISODate(d, -1))}>
                <Ionicons name="chevron-back" size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
              <View style={styles.creamBox}>
                <Text style={styles.dateText}>{formatDateViWithWeekday(date)}</Text>
              </View>
              <TouchableOpacity onPress={() => setDate((d) => shiftISODate(d, 1))}>
                <Ionicons name="chevron-forward" size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Số tiền</Text>
              <TextInput
                style={[styles.creamBox, styles.amountInput]}
                keyboardType="numeric"
                value={amount > 0 ? formatCurrency(amount, false) : ''}
                placeholder="0"
                onChangeText={(txt) => setAmount(sanitizeAmountInput(txt))}
              />
              <Text style={styles.currency}>₫</Text>
            </View>

            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Ghi chú</Text>
              <TextInput
                style={styles.noteInput}
                value={note}
                placeholder="Nhập ghi chú..."
                placeholderTextColor={COLORS.textMuted}
                onChangeText={setNote}
              />
            </View>

            {transaction.receiptUri ? (
              <View style={styles.receiptBox}>
                <Text style={styles.sectionTitle}>Ảnh hóa đơn đã quét</Text>
                <TouchableOpacity
                  onPress={() => setShowFullReceipt(true)}
                  activeOpacity={0.85}
                >
                  <Image
                    source={{ uri: transaction.receiptUri }}
                    style={styles.receiptThumb}
                    resizeMode="cover"
                  />
                  <Text style={styles.receiptHint}>Nhấn để xem ảnh hóa đơn rõ nét</Text>
                </TouchableOpacity>
              </View>
            ) : null}

            <Text style={styles.sectionTitle}>Danh mục</Text>
            <View style={styles.catGrid}>
              {filteredCats.map((cat) => {
                const selected = cat.id === categoryId;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[styles.catCard, selected && styles.catCardSelected]}
                    onPress={() => setCategoryId(cat.id)}
                  >
                    <CategoryIcon icon={cat.icon} color={cat.color} size={24} />
                    <Text style={styles.catName} numberOfLines={1}>
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveBtnText}>Lưu thay đổi</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>

      <Modal visible={showFullReceipt} transparent animationType="fade">
        <View style={styles.fullImageBackdrop}>
          <TouchableOpacity
            style={styles.closeFullBtn}
            onPress={() => setShowFullReceipt(false)}
          >
            <Ionicons name="close-circle" size={36} color="#FFFFFF" />
          </TouchableOpacity>
          {transaction.receiptUri ? (
            <Image
              source={{ uri: transaction.receiptUri }}
              style={styles.fullImage}
              resizeMode="contain"
            />
          ) : null}
        </View>
      </Modal>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
    maxHeight: '88%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  typeToggle: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceSoft,
    borderRadius: 22,
    padding: 4,
    alignSelf: 'center',
    marginBottom: 14,
  },
  typeBtn: {
    paddingHorizontal: 22,
    paddingVertical: 7,
    borderRadius: 18,
  },
  typeBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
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
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  fieldLabel: {
    width: 68,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  creamBox: {
    flex: 1,
    backgroundColor: COLORS.cream,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  dateText: {
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  amountInput: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  currency: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  noteInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
    paddingVertical: 6,
  },
  receiptBox: {
    marginTop: 12,
  },
  receiptThumb: {
    width: '100%',
    height: 140,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceSoft,
  },
  receiptHint: {
    marginTop: 4,
    fontSize: 12,
    color: COLORS.primary,
    textAlign: 'center',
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
    width: '31.5%',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 4,
  },
  catCardSelected: {
    borderColor: COLORS.textPrimary,
    borderWidth: 1.6,
    backgroundColor: '#FAFAFA',
  },
  catName: {
    fontSize: 12,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  saveBtn: {
    marginTop: 18,
    marginBottom: 14,
    backgroundColor: COLORS.primary,
    borderRadius: 26,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  fullImageBackdrop: {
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
  fullImage: {
    width: '94%',
    height: '80%',
  },
});
