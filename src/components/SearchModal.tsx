import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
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
import { Transaction } from '@/types/finance';
import { formatCurrency, formatDateViWithWeekday } from '@/utils/format';

interface SearchModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectTransaction: (tx: Transaction) => void;
}

export function SearchModal({
  visible,
  onClose,
  onSelectTransaction,
}: SearchModalProps) {
  const { transactions, getCategoryById } = useFinance();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return transactions.slice(0, 40);
    return transactions.filter((tx) => {
      const cat = getCategoryById(tx.categoryId);
      const catName = cat?.name.toLowerCase() ?? '';
      return (
        catName.includes(q) ||
        tx.note.toLowerCase().includes(q) ||
        (tx.merchant ?? '').toLowerCase().includes(q) ||
        String(tx.amount).includes(q) ||
        tx.date.includes(q)
      );
    });
  }, [transactions, query, getCategoryById]);

  return (
    <Modal visible={visible} animationType="slide">
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color={COLORS.textMuted} />
            <TextInput
              style={styles.input}
              placeholder="Tìm ghi chú, danh mục, số tiền..."
              placeholderTextColor={COLORS.textMuted}
              value={query}
              onChangeText={setQuery}
              autoFocus
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery('')}>
                <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity onPress={onClose} style={styles.cancelBtn}>
            <Text style={styles.cancelText}>Đóng</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <Text style={styles.empty}>Không tìm thấy giao dịch phù hợp</Text>
          }
          renderItem={({ item }) => {
            const cat = getCategoryById(item.categoryId);
            return (
              <TouchableOpacity
                style={styles.row}
                onPress={() => {
                  onClose();
                  onSelectTransaction(item);
                }}
              >
                <CategoryIcon
                  icon={cat?.icon ?? 'other'}
                  color={cat?.color ?? COLORS.textSecondary}
                  size={24}
                />
                <View style={styles.rowMiddle}>
                  <Text style={styles.catName}>{cat?.name ?? 'Khác'}</Text>
                  <Text style={styles.subText} numberOfLines={1}>
                    {formatDateViWithWeekday(item.date)}
                    {item.note ? ` · ${item.note}` : ''}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.amount,
                    {
                      color:
                        item.type === 'income'
                          ? COLORS.incomeText
                          : COLORS.textPrimary,
                    },
                  ]}
                >
                  {item.type === 'income' ? '+' : '-'}
                  {formatCurrency(item.amount)}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceSoft,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  cancelBtn: {
    paddingHorizontal: 6,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.primary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    gap: 12,
  },
  rowMiddle: {
    flex: 1,
  },
  catName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  subText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  amount: {
    fontSize: 15,
    fontWeight: '700',
  },
  empty: {
    textAlign: 'center',
    marginTop: 48,
    fontSize: 14,
    color: COLORS.textMuted,
  },
});
