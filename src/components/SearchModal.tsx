import React, { useState } from 'react';
import {
  Modal,
  SafeAreaView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Transaction } from '@/types/finance';

interface SearchModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectTransaction: (tx: Transaction) => void;
}

export function SearchModal({ visible, onClose }: SearchModalProps) {
  const [query, setQuery] = useState('');

  return (
    <Modal visible={visible} animationType="slide">
      <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            padding: 12,
          }}
        >
          <TextInput
            style={{ flex: 1 }}
            placeholder="Tìm ghi chú, danh mục, số tiền..."
            value={query}
            onChangeText={setQuery}
            autoFocus
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Text>X</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={onClose}>