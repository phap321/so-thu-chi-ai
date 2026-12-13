import { Ionicons } from '@expo/vector-icons';
import { File, Paths } from 'expo-file-system';
import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';
import { OcrEngineMode, Transaction } from '@/types/finance';
import { formatCurrency, formatDateViWithWeekday } from '@/utils/format';
import { parseVietnameseReceiptText } from '@/utils/receiptParser';

const ENGINE_OPTIONS: {
  id: OcrEngineMode;
  label: string;
  desc: string;
}[] = [
  {
    id: 'auto',
    label: 'Tự động thông minh (Khuyên dùng)',
    desc: 'Gemini AI (nếu có khóa) → ML Kit → OCR Trên máy (Tiếng Việt) → QR',
  },
  {
    id: 'gemini',
    label: 'Gemini Vision AI',
    desc: 'Đọc chính xác mọi hóa đơn viết tay, bill nhiệt mờ, ảnh chuyển khoản',
  },
  {
    id: 'ocrspace',
    label: 'Cloud OCR Tiếng Việt',
    desc: 'Hoạt động ngay không cần khóa API, phù hợp hóa đơn in rõ nét',
  },
  {
    id: 'offline',
    label: 'Ngoại tuyến (Offline)',
    desc: 'Dùng mã QR / ML Kit nội bộ & nhập nhanh',
  },
];

export default function MoreScreen() {
  const {
    transactions,
    settings,
    updateSettings,
    loadDemoData,
    resetAllData,
    setPendingScan,
    getCategoryById,
  } = useFinance();

  const [showOcrModal, setShowOcrModal] = useState(false);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [showReceiptsModal, setShowReceiptsModal] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);

  const [pasteText, setPasteText] = useState('');
  const [geminiKeyDraft, setGeminiKeyDraft] = useState(settings.geminiApiKey);
  const [ocrSpaceKeyDraft, setOcrSpaceKeyDraft] = useState(
    settings.ocrSpaceApiKey
  );
  const [engineDraft, setEngineDraft] = useState<OcrEngineMode>(
    settings.ocrEngine
  );
  const [qrDraft, setQrDraft] = useState(settings.enableQrScan);
  const [previewReceipt, setPreviewReceipt] = useState<Transaction | null>(null);

  const receiptTransactions = useMemo(
    () => transactions.filter((t) => !!t.receiptUri),
    [transactions]
  );

  const handleSaveOcrSettings = async () => {
    await updateSettings({
      ocrEngine: engineDraft,
      geminiApiKey: geminiKeyDraft.trim(),
      ocrSpaceApiKey: ocrSpaceKeyDraft.trim(),
      enableQrScan: qrDraft,
    });
    setShowOcrModal(false);
    Alert.alert('Đã lưu', 'Cấu hình quét hóa đơn đã được cập nhật.');
  };

  const handleParseText = () => {
    if (!pasteText.trim()) {
      Alert.alert('Trống', 'Hãy dán nội dung hóa đơn hoặc tin nhắn biến động số dư.');
      return;
    }
    const parsed = parseVietnameseReceiptText(pasteText);
    setPendingScan({
      imageUri: '',
      amount: parsed.amount,
      candidateAmounts: parsed.candidateAmounts,
      date: parsed.date,
      merchant: parsed.merchant,
      note: parsed.note,
      suggestedCategoryId: parsed.suggestedCategoryId,
      suggestedType: parsed.suggestedType,
      items: parsed.items,
      rawText: pasteText,
      engineUsed: 'offline',
      confidence: parsed.confidence,
    });
    setShowPasteModal(false);
    setPasteText('');
    router.push('/receipt-review');
  };

  const handleExportCsv = async () => {
    try {
      if (transactions.length === 0) {
        Alert.alert('Chưa có dữ liệu', 'Bạn chưa có giao dịch nào để xuất.');
        return;
      }
      const header = 'Ngay,Loai,DanhMuc,SoTien,GhiChu,CuaHang\n';
      const rows = transactions
        .map((tx) => {
          const cat = getCategoryById(tx.categoryId)?.name ?? tx.categoryId;
          const note = (tx.note || '').replace(/"/g, '""');
          const merchant = (tx.merchant || '').replace(/"/g, '""');
          return `${tx.date},${tx.type === 'income' ? 'Thu' : 'Chi'},"${cat}",${tx.amount},"${note}","${merchant}"`;
        })
        .join('\n');

      const csvFile = new File(Paths.cache, `so-thu-chi-${Date.now()}.csv`);
      csvFile.create({ overwrite: true });
      await csvFile.write('\uFEFF' + header + rows);

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(csvFile.uri, {
          mimeType: 'text/csv',
          dialogTitle: 'Xuất dữ liệu Sổ Thu Chi',
        });
      } else {
        Alert.alert('Đã tạo tệp', `Lưu tại: ${csvFile.uri}`);
      }
    } catch (e) {
      Alert.alert('Lỗi xuất tệp', String(e));
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Khác</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Scanner Card */}
        <TouchableOpacity
          style={styles.scannerHero}
          onPress={() => router.push('/scanner')}
          activeOpacity={0.85}
        >
          <View style={styles.heroIconWrap}>
            <Ionicons name="scan-outline" size={28} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroTitle}>Quét hóa đơn bằng Camera</Text>
            <Text style={styles.heroSub}>
              Chụp bill siêu thị, quán ăn, điện nước, hóa đơn viết tay hoặc QR
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
        </TouchableOpacity>

        {/* Menu Section 1: Scanner & OCR */}
        <Text style={styles.sectionLabel}>Quét hóa đơn thông minh</Text>
        <View style={styles.card}>
          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => {
              setEngineDraft(settings.ocrEngine);
              setGeminiKeyDraft(settings.geminiApiKey);
              setOcrSpaceKeyDraft(settings.ocrSpaceApiKey);
              setQrDraft(settings.enableQrScan);
              setShowOcrModal(true);
            }}
          >
            <Ionicons name="sparkles-outline" size={22} color={COLORS.primary} />
            <View style={styles.menuTextWrap}>
              <Text style={styles.menuTitle}>Cài đặt nhận diện hóa đơn (OCR / AI)</Text>
              <Text style={styles.menuSub}>
                Chế độ: {ENGINE_OPTIONS.find((o) => o.id === settings.ocrEngine)?.label}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => setShowPasteModal(true)}
          >
            <Ionicons name="document-text-outline" size={22} color={COLORS.incomeText} />
            <View style={styles.menuTextWrap}>
              <Text style={styles.menuTitle}>Dán tin nhắn ngân hàng / text hóa đơn</Text>
              <Text style={styles.menuSub}>
                Tự động tách số tiền, ngày và danh mục từ văn bản
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.menuRow, { borderBottomWidth: 0 }]}
            onPress={() => setShowReceiptsModal(true)}
          >
            <Ionicons name="images-outline" size={22} color="#10B981" />
            <View style={styles.menuTextWrap}>
              <Text style={styles.menuTitle}>Kho ảnh hóa đơn đã lưu</Text>
              <Text style={styles.menuSub}>
                {receiptTransactions.length} hóa đơn có ảnh đính kèm
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Menu Section 2: Data & Device */}
        <Text style={styles.sectionLabel}>Dữ liệu & Cài đặt thiết bị</Text>
        <View style={styles.card}>
          <TouchableOpacity style={styles.menuRow} onPress={handleExportCsv}>
            <Ionicons name="download-outline" size={22} color={COLORS.textPrimary} />
            <View style={styles.menuTextWrap}>
              <Text style={styles.menuTitle}>Xuất báo cáo CSV / Excel</Text>
              <Text style={styles.menuSub}>
                Tổng {transactions.length} giao dịch đã ghi nhận
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() =>
              Alert.alert(
                'Nạp dữ liệu mẫu',
                'Thêm giao dịch mẫu (100tr thu, 2.05tr chi) để xem thử lịch & biểu đồ?',
                [
                  { text: 'Hủy', style: 'cancel' },
                  {
                    text: 'Thêm ngay',
                    onPress: async () => {
                      await loadDemoData();
                      Alert.alert('Thành công', 'Đã thêm dữ liệu mẫu.');
                    },
                  },
                ]
              )
            }
          >
            <Ionicons name="flask-outline" size={22} color="#8B5CF6" />
            <View style={styles.menuTextWrap}>
              <Text style={styles.menuTitle}>Tạo dữ liệu mẫu để xem thử</Text>
              <Text style={styles.menuSub}>Hiển thị nhanh biểu đồ và lịch</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => setShowInstallModal(true)}
          >
            <Ionicons name="phone-portrait-outline" size={22} color={COLORS.primary} />
            <View style={styles.menuTextWrap}>
              <Text style={styles.menuTitle}>Cài đặt lên Android & iOS</Text>
              <Text style={styles.menuSub}>Hướng dẫn xuất file APK / IPA</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.menuRow, { borderBottomWidth: 0 }]}
            onPress={() =>
              Alert.alert(
                'Xóa toàn bộ dữ liệu',
                'Toàn bộ giao dịch và ngân sách sẽ bị xóa vĩnh viễn.',
                [
                  { text: 'Hủy', style: 'cancel' },
                  {
                    text: 'Xóa hết',
                    style: 'destructive',
                    onPress: () => resetAllData(),
                  },
                ]
              )
            }
          >
            <Ionicons name="trash-outline" size={22} color={COLORS.danger} />
            <View style={styles.menuTextWrap}>
              <Text style={[styles.menuTitle, { color: COLORS.danger }]}>
                Xóa toàn bộ giao dịch & ngân sách
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* OCR Settings Modal */}
      <Modal visible={showOcrModal} animationType="slide">
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowOcrModal(false)}>
              <Ionicons name="close" size={24} color={COLORS.textPrimary} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Cài đặt quét hóa đơn</Text>
            <TouchableOpacity onPress={handleSaveOcrSettings}>
              <Text style={styles.saveLink}>Lưu</Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={{ padding: 16 }}>
            <Text style={styles.fieldHeader}>Chế độ nhận diện</Text>
            {ENGINE_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={opt.id}
                style={[
                  styles.engineOption,
                  engineDraft === opt.id && styles.engineOptionActive,
                ]}
                onPress={() => setEngineDraft(opt.id)}
              >
                <Ionicons
                  name={
                    engineDraft === opt.id
                      ? 'radio-button-on'
                      : 'radio-button-off'
                  }
                  size={20}
                  color={
                    engineDraft === opt.id ? COLORS.primary : COLORS.textMuted
                  }
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.engineLabel}>{opt.label}</Text>
                  <Text style={styles.engineDesc}>{opt.desc}</Text>
                </View>
              </TouchableOpacity>
            ))}

            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.engineLabel}>Tự động bắt mã QR trên hóa đơn</Text>
                <Text style={styles.engineDesc}>
                  Hỗ trợ VietQR và QR hóa đơn điện tử
                </Text>
              </View>
              <Switch
                value={qrDraft}
                onValueChange={setQrDraft}
                trackColor={{ true: COLORS.primary }}
              />
            </View>

            <Text style={styles.fieldHeader}>
              Gemini API Key (Tùy chọn — Quét siêu chuẩn mọi loại hóa đơn)
            </Text>
            <TextInput
              style={styles.textField}
              placeholder="AIzaSy..."
              placeholderTextColor={COLORS.textMuted}
              value={geminiKeyDraft}
              onChangeText={setGeminiKeyDraft}
              autoCapitalize="none"
            />
            <Text style={styles.helperText}>
              Nếu nhập khóa Gemini (miễn phí tại aistudio.google.com), app sẽ đọc được cả hóa đơn viết tay, bill nhiệt mờ và tự liệt kê từng món hàng.
            </Text>

            <Text style={styles.fieldHeader}>OCR.space API Key (Tùy chọn)</Text>
            <TextInput
              style={styles.textField}
              placeholder="Để trống để dùng khóa mặc định"
              placeholderTextColor={COLORS.textMuted}
              value={ocrSpaceKeyDraft}
              onChangeText={setOcrSpaceKeyDraft}
              autoCapitalize="none"
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Quick Paste Receipt Text Modal */}
      <Modal visible={showPasteModal} animationType="slide">
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowPasteModal(false)}>
              <Ionicons name="close" size={24} color={COLORS.textPrimary} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Dán nội dung hóa đơn / SMS</Text>
            <View style={{ width: 24 }} />
          </View>
          <View style={{ padding: 16, flex: 1 }}>
            <Text style={styles.helperText}>
              Dán tin nhắn ngân hàng, Momo, hoặc nội dung hóa đơn điện tử để app tự bóc tách số tiền & danh mục:
            </Text>
            <TextInput
              style={styles.pasteArea}
              multiline
              placeholder="Ví dụ: WINMART - TONG THANH TOAN 245,000d ngay 29/11/2026..."
              placeholderTextColor={COLORS.textMuted}
              value={pasteText}
              onChangeText={setPasteText}
              textAlignVertical="top"
            />
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={handleParseText}
            >
              <Text style={styles.primaryBtnText}>Phân tích & Nhập</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>

      {/* Saved Receipt Photos Modal */}
      <Modal visible={showReceiptsModal} animationType="slide">
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowReceiptsModal(false)}>
              <Ionicons name="close" size={24} color={COLORS.textPrimary} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Kho hóa đơn đã quét</Text>
            <View style={{ width: 24 }} />
          </View>
          <ScrollView contentContainerStyle={{ padding: 16 }}>
            {receiptTransactions.length === 0 ? (
              <Text style={styles.emptyGallery}>
                Chưa có ảnh hóa đơn nào. Hãy bấm nút quét camera ở góc trên!
              </Text>
            ) : (
              receiptTransactions.map((tx) => (
                <TouchableOpacity
                  key={tx.id}
                  style={styles.receiptCard}
                  onPress={() => setPreviewReceipt(tx)}
                >
                  <Image
                    source={{ uri: tx.receiptUri }}
                    style={styles.receiptCardImg}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.receiptCardTitle}>
                      {getCategoryById(tx.categoryId)?.name ?? 'Chi tiêu'}
                    </Text>
                    <Text style={styles.receiptCardSub}>
                      {formatDateViWithWeekday(tx.date)}
                    </Text>
                    {tx.note ? (
                      <Text style={styles.receiptCardNote} numberOfLines={2}>
                        {tx.note}
                      </Text>
                    ) : null}
                  </View>
                  <Text style={styles.receiptCardAmount}>
                    {formatCurrency(tx.amount)}
                  </Text>
                </TouchableOpacity>
              ))
            )}
          </ScrollView>

          <Modal visible={!!previewReceipt} transparent animationType="fade">
            <View style={styles.fullImgWrap}>
              <TouchableOpacity
                style={styles.closeFullBtn}
                onPress={() => setPreviewReceipt(null)}
              >
                <Ionicons name="close-circle" size={36} color="#FFFFFF" />
              </TouchableOpacity>
              {previewReceipt?.receiptUri ? (
                <Image
                  source={{ uri: previewReceipt.receiptUri }}
                  style={{ width: '94%', height: '80%' }}
                  resizeMode="contain"
                />
              ) : null}
            </View>
          </Modal>
        </SafeAreaView>
      </Modal>

      {/* Android & iOS Install Guide Modal */}
      <Modal visible={showInstallModal} animationType="slide">
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowInstallModal(false)}>
              <Ionicons name="close" size={24} color={COLORS.textPrimary} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Cài đặt lên Android & iOS</Text>
            <View style={{ width: 24 }} />
          </View>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
            <View style={styles.guideBox}>
              <Text style={styles.guideTitle}>1. Chạy thử ngay trên điện thoại</Text>
              <Text style={styles.guideText}>
                • Cài app Expo Go trên Google Play (Android) hoặc App Store (iOS).{'\n'}
                • Trên máy tính chạy: npx expo start{'\n'}
                • Quét mã QR bằng Camera (iOS) hoặc Expo Go (Android).
              </Text>
            </View>
            <View style={styles.guideBox}>
              <Text style={styles.guideTitle}>2. Đóng gói file cài đặt Android (.apk)</Text>
              <Text style={styles.guideText}>
                • Chạy lệnh: npx eas-cli@latest login{'\n'}
                • Chạy lệnh: npx eas-cli@latest build -p android --profile preview{'\n'}
                • Tải file .apk về máy Android và cài đặt trực tiếp.
              </Text>
            </View>
            <View style={styles.guideBox}>
              <Text style={styles.guideTitle}>3. Đóng gói cài đặt iPhone / iOS (.ipa)</Text>
              <Text style={styles.guideText}>
                • Cần tài khoản Apple Developer.{'\n'}
                • Chạy lệnh: npx eas-cli@latest build -p ios --profile preview{'\n'}
                • Quét QR cài trực tiếp hoặc phát hành qua TestFlight / App Store.
              </Text>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8F9FB',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 110,
  },
  scannerHero: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 18,
    padding: 16,
    gap: 12,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  heroIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  heroSub: {
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 2,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 20,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.divider,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    gap: 12,
  },
  menuTextWrap: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  menuSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  saveLink: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },
  fieldHeader: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 16,
    marginBottom: 8,
  },
  engineOption: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  engineOptionActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
  },
  engineLabel: {
    fontSize: 14.5,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  engineDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    gap: 12,
  },
  textField: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.surfaceSoft,
  },
  helperText: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 6,
    lineHeight: 18,
  },
  pasteArea: {
    marginTop: 12,
    height: 180,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 12,
    fontSize: 14.5,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.surfaceSoft,
  },
  primaryBtn: {
    marginTop: 18,
    backgroundColor: COLORS.primary,
    borderRadius: 24,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  emptyGallery: {
    textAlign: 'center',
    color: COLORS.textMuted,
    marginTop: 50,
    fontSize: 14,
  },
  receiptCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
    backgroundColor: '#FFFFFF',
  },
  receiptCardImg: {
    width: 56,
    height: 70,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceSoft,
  },
  receiptCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  receiptCardSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  receiptCardNote: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  receiptCardAmount: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.expenseOrange,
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
  guideBox: {
    backgroundColor: COLORS.surfaceSoft,
    borderRadius: 14,
    padding: 14,
  },
  guideTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  guideText: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    lineHeight: 21,
  },
});
