import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { CategoryIcon } from '@/components/CategoryIcon';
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
  const { categories, addOrUpdateTransaction } = useFinance();

  const [type, setType] = useState<TransactionType>(transaction.type);
  const [amount, setAmount] = useState(transaction.amount);
  const [categoryId, setCategoryId] = useState(transaction.categoryId);
  const [date, setDate] = useState(transaction.date);
  const [note, setNote] = useState(transaction.note);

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

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView
        style={{ flex: 1, justifyContent: 'flex-end' }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={{ backgroundColor: '#FFFFFF', padding: 18, maxHeight: '88%' }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              marginBottom: 14,
            }}
          >
            <TouchableOpacity onPress={onClose}>
              <Text>Đóng</Text>
            </TouchableOpacity>
            <Text>Chi tiết giao dịch</Text>
          </View>

          <ScrollView>
            <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
              <TouchableOpacity
                onPress={() => {
                  setType('expense');
                  const first = categories.find((c) => c.type === 'expense');
                  if (first) setCategoryId(first.id);
                }}
              >
                <Text>{type === 'expense' ? '[Tiền chi]' : 'Tiền chi'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setType('income');
                  const first = categories.find((c) => c.type === 'income');
                  if (first) setCategoryId(first.id);
                }}
              >
                <Text>{type === 'income' ? '[Tiền thu]' : 'Tiền thu'}</Text>
              </TouchableOpacity>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text>Ngày </Text>
              <TouchableOpacity onPress={() => setDate((d) => shiftISODate(d, -1))}>
                <Text>{'<'}</Text>
              </TouchableOpacity>
              <Text> {formatDateViWithWeekday(date)} </Text>
              <TouchableOpacity onPress={() => setDate((d) => shiftISODate(d, 1))}>
                <Text>{'>'}</Text>
              </TouchableOpacity>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text>Số tiền </Text>
              <TextInput
                style={{ flex: 1 }}
                keyboardType="numeric"
                value={amount > 0 ? formatCurrency(amount, false) : ''}
                placeholder="0"
                onChangeText={(txt) => setAmount(sanitizeAmountInput(txt))}
              />
              <Text>₫</Text>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text>Ghi chú </Text>
              <TextInput
                style={{ flex: 1 }}
                value={note}
                placeholder="Nhập ghi chú..."
                onChangeText={setNote}
              />
            </View>

            <Text>Danh mục</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {filteredCats.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  style={{
                    width: '31.5%',
                    alignItems: 'center',
                    borderWidth: cat.id === categoryId ? 2 : 1,
                  }}
                  onPress={() => setCategoryId(cat.id)}
                >
                  <CategoryIcon icon={cat.icon} color={cat.color} size={24} />