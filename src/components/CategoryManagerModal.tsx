import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CategoryIcon } from '@/components/CategoryIcon';
import {
  CUSTOM_COLOR_OPTIONS,
  CUSTOM_ICON_OPTIONS,
} from '@/constants/defaultCategories';
import { COLORS } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';
import { CategoryIconKey, TransactionType } from '@/types/finance';

interface CategoryManagerModalProps {
  visible: boolean;
  initialType: TransactionType;
  onClose: () => void;
}

export function CategoryManagerModal({
  visible,
  initialType,
  onClose,
}: CategoryManagerModalProps) {
  const { categories, saveCategory, deleteCategory } = useFinance();
  const [type, setType] = useState<TransactionType>(initialType);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<CategoryIconKey>('shopping');
  const [color, setColor] = useState<string>(CUSTOM_COLOR_OPTIONS[0]);

  const list = categories.filter((c) => c.type === type);

  const handleAdd = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert('Thiếu tên', 'Vui lòng nhập tên danh mục mới');
      return;
    }
    await saveCategory({
      id: `custom_${Date.now()}`,
      name: trimmed,
      type,
      icon,
      color,
      sortOrder: list.length + 1,
      isDefault: false,
    });
    setName('');
  };

  return (
    <Modal visible={visible} animationType="slide">
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} hitSlop={10}>
            <Ionicons name="close" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.title}>Chỉnh sửa danh mục</Text>
          <View style={{ width: 24 }} />
        </View>

        <View style={styles.typeToggle}>
          <TouchableOpacity
            style={[styles.typeBtn, type === 'expense' && styles.typeBtnActive]}
            onPress={() => setType('expense')}
          >
            <Text
              style={[
                styles.typeText,
                type === 'expense' && styles.typeTextActive,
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
                styles.typeText,
                type === 'income' && styles.typeTextActive,
              ]}
            >
              Tiền thu
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.addCard}>
            <Text style={styles.cardTitle}>Thêm danh mục mới</Text>
            <TextInput
              style={styles.input}
              placeholder="Tên danh mục (VD: Cà phê, Thú cưng...)"
              placeholderTextColor={COLORS.textMuted}
              value={name}
              onChangeText={setName}
            />

            <Text style={styles.subLabel}>Chọn biểu tượng</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.iconRow}
            >
              {CUSTOM_ICON_OPTIONS.map((key) => (
                <TouchableOpacity
                  key={key}
                  style={[
                    styles.iconChip,
                    icon === key && styles.iconChipActive,
                  ]}
                  onPress={() => setIcon(key)}
                >
                  <CategoryIcon icon={key} color={color} size={22} />
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.subLabel}>Chọn màu sắc</Text>
            <View style={styles.colorRow}>
              {CUSTOM_COLOR_OPTIONS.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[
                    styles.colorDot,
                    { backgroundColor: c },
                    color === c && styles.colorDotActive,
                  ]}
                  onPress={() => setColor(c)}
                />
              ))}
            </View>

            <TouchableOpacity style={styles.addBtn} onPress={handleAdd}>
              <Text style={styles.addBtnText}>+ Thêm danh mục</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.listTitle}>Danh mục hiện có ({list.length})</Text>
          {list.map((cat) => (
            <View key={cat.id} style={styles.catRow}>
              <CategoryIcon icon={cat.icon} color={cat.color} size={24} />
              <Text style={styles.catName}>{cat.name}</Text>
              {!cat.isDefault ? (
                <TouchableOpacity
                  onPress={() =>
                    Alert.alert('Xóa danh mục', `Xóa "${cat.name}"?`, [
                      { text: 'Hủy', style: 'cancel' },
                      {
                        text: 'Xóa',
                        style: 'destructive',
                        onPress: () => deleteCategory(cat.id),
                      },
                    ])
                  }
                >
                  <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
                </TouchableOpacity>
              ) : (
                <Text style={styles.defaultBadge}>Mặc định</Text>
              )}
            </View>
          ))}
        </ScrollView>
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
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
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
    marginVertical: 12,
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
  typeText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  typeTextActive: {
    color: COLORS.primary,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  addCard: {
    backgroundColor: COLORS.surfaceSoft,
    borderRadius: 16,
    padding: 14,
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 10,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  subLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 12,
    marginBottom: 6,
  },
  iconRow: {
    gap: 8,
  },
  iconChip: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  iconChipActive: {
    borderColor: COLORS.primary,
    borderWidth: 2,
  },
  colorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  colorDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  colorDotActive: {
    borderWidth: 3,
    borderColor: COLORS.textPrimary,
  },
  addBtn: {
    marginTop: 14,
    backgroundColor: COLORS.primary,
    borderRadius: 22,
    paddingVertical: 11,
    alignItems: 'center',
  },
  addBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  listTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    gap: 12,
  },
  catName: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  defaultBadge: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
});


