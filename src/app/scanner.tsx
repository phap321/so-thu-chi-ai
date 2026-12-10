import { Ionicons } from '@expo/vector-icons';
import {
  BarcodeScanningResult,
  CameraView,
  FlashMode,
  useCameraPermissions,
} from 'expo-camera';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  LocalOcrBridge,
  LocalOcrBridgeHandle,
} from '@/components/LocalOcrBridge';
import { COLORS } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';
import { parseReceiptQR } from '@/utils/receiptParser';
import { getTodayISO } from '@/utils/format';
import { scanReceiptImage } from '@/utils/receiptScanner';

export default function ScannerScreen() {
  const [isFocused, setIsFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      return () => setIsFocused(false);
    }, [])
  );
  const [permission, requestPermission] = useCameraPermissions();
  const { settings, setPendingScan } = useFinance();

  const cameraRef = useRef<CameraView | null>(null);
  const ocrBridgeRef = useRef<LocalOcrBridgeHandle | null>(null);
  const [flash, setFlash] = useState<FlashMode>('off');
  const [torch, setTorch] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [ocrReady, setOcrReady] = useState(false);
  const [statusText, setStatusText] = useState(
    'Đưa hóa đơn vào khung để chụp trực tiếp'
  );
  const [detectedQr, setDetectedQr] = useState<string | undefined>(undefined);

  const processUri = async (uri: string, qr?: string) => {
    try {
      setProcessing(true);
      setStatusText('Đang quét thông minh & nhận diện số tiền...');
      const localOcrFn = (base64: string) => {
        if (!ocrBridgeRef.current) {
          return Promise.resolve('');
        }
        return ocrBridgeRef.current.recognizeBase64(base64);
      };
      const result = await scanReceiptImage(uri, settings, qr, localOcrFn);
      setPendingScan(result);
      router.replace('/receipt-review');
    } catch (err) {
      Alert.alert(
        'Không thể xử lý ảnh',
        `Chi tiết: ${String(err)}. Bạn vẫn có thể thử chụp lại rõ hơn.`
      );
    } finally {
      setProcessing(false);
      setStatusText('Đưa hóa đơn vào khung để chụp trực tiếp');
    }
  };

  const handleCapture = async () => {
    if (processing || !cameraRef.current) return;
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.85,
        skipProcessing: false,
      });
      if (photo?.uri) {
        await processUri(photo.uri, detectedQr);
      }
    } catch (err) {
      Alert.alert('Lỗi camera', String(err));
    }
  };

  const handlePickFromGallery = async () => {
    if (processing) return;
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.9,
      });
      if (!res.canceled && res.assets[0]?.uri) {
        await processUri(res.assets[0].uri);
      }
    } catch (err) {
      Alert.alert('Lỗi chọn ảnh', String(err));
    }
  };

  const handleBarcodeScanned = (result: BarcodeScanningResult) => {
    if (!settings.enableQrScan || processing || !result?.data) return;
    if (result.data !== detectedQr) {
      setDetectedQr(result.data);
      const parsed = parseReceiptQR(result.data);
      if (parsed?.amount && parsed.amount > 0) {
        setStatusText(
          `Đã nhận mã QR (${parsed.amount.toLocaleString('vi-VN')}₫) — Bấm chụp để lưu!`
        );
      } else {
        setStatusText('Đã phát hiện mã QR hóa đơn — Bấm chụp để quét đầy đủ');
      }
    }
  };

  const cycleFlash = () => {
    setFlash((prev) =>
      prev === 'off' ? 'on' : prev === 'on' ? 'auto' : 'off'
    );
  };

  if (!permission) {
    return (
      <View style={styles.centerBlack}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.permissionContainer}>
        <LocalOcrBridge ref={ocrBridgeRef} onReadyChange={setOcrReady} />
        <TouchableOpacity
          style={styles.closePermBtn}
          onPress={() => router.back()}
        >
          <Ionicons name="close" size={28} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Ionicons name="camera-outline" size={64} color={COLORS.primary} />
        <Text style={styles.permTitle}>Cần quyền truy cập Camera</Text>
        <Text style={styles.permDesc}>
          Ứng dụng cần sử dụng camera để chụp và quét trực tiếp tất cả các loại hóa đơn (siêu thị, quán ăn, điện nước, hóa đơn điện tử...).
        </Text>
        <TouchableOpacity style={styles.permBtn} onPress={requestPermission}>
          <Text style={styles.permBtnText}>Cho phép mở Camera</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.galleryAltBtn}
          onPress={handlePickFromGallery}
        >
          <Text style={styles.galleryAltText}>
            Hoặc chọn ảnh hóa đơn từ thư viện
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <LocalOcrBridge ref={ocrBridgeRef} onReadyChange={setOcrReady} />

      {isFocused && (
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing="back"
          flash={flash}
          enableTorch={torch}
          barcodeScannerSettings={
            settings.enableQrScan ? { barcodeTypes: ['qr'] } : undefined
          }
          onBarcodeScanned={
            settings.enableQrScan ? handleBarcodeScanned : undefined
          }
        />
      )}

      {/* Overlay */}
      <SafeAreaView style={styles.overlay} edges={['top', 'bottom']}>
        {/* Top Controls */}
        <View style={styles.topControls}>
          <TouchableOpacity
            style={styles.iconCircle}
            onPress={() => router.back()}
          >
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </TouchableOpacity>

          <View style={styles.titleStack}>
            <Text style={styles.headerTitle}>Quét hóa đơn</Text>
            <View style={styles.readyBadge}>
              <View
                style={[
                  styles.readyDot,
                  {
                    backgroundColor:
                      ocrReady || settings.geminiApiKey.trim().length > 10
                        ? '#22C55E'
                        : '#FBBF24',
                  },
                ]}
              />
              <Text style={styles.readyText}>
                {settings.geminiApiKey.trim().length > 10
                  ? 'AI Vision sẵn sàng'
                  : ocrReady
                  ? 'OCR Tiếng Việt sẵn sàng'
                  : 'Đang khởi động OCR...'}
              </Text>
            </View>
          </View>

          <View style={styles.rightBtns}>
            <TouchableOpacity style={styles.iconCircle} onPress={cycleFlash}>
              <Ionicons
                name={
                  flash === 'on'
                    ? 'flash'
                    : flash === 'auto'
                    ? 'flash-outline'
                    : 'flash-off'
                }
                size={20}
                color={flash !== 'off' ? '#FBBF24' : '#FFFFFF'}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.iconCircle}
              onPress={() => setTorch((t) => !t)}
            >
              <Ionicons
                name={torch ? 'flashlight' : 'flashlight-outline'}
                size={20}
                color={torch ? '#FBBF24' : '#FFFFFF'}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Framing Box */}
        <View style={styles.frameArea}>
          <View style={styles.frameBox}>
            <View style={[styles.corner, styles.tl]} />
            <View style={[styles.corner, styles.tr]} />
            <View style={[styles.corner, styles.bl]} />
            <View style={[styles.corner, styles.br]} />
            {processing ? (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.loadingText}>
                  Đang quét thông minh nhận diện số tiền...
                </Text>
              </View>
            ) : null}
          </View>
          <View style={styles.statusPill}>
            <Text style={styles.statusText}>{statusText}</Text>
          </View>
        </View>

        {/* Bottom Controls */}
        <View style={styles.bottomBar}>
          <TouchableOpacity
            style={styles.sideAction}
            onPress={handlePickFromGallery}
            disabled={processing}
          >
            <Ionicons name="images-outline" size={26} color="#FFFFFF" />
            <Text style={styles.sideActionLabel}>Thư viện</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.shutterOuter, processing && { opacity: 0.5 }]}
            onPress={handleCapture}
            disabled={processing}
            activeOpacity={0.75}
          >
            <View style={styles.shutterInner} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.sideAction}
            onPress={() => {
              if (detectedQr) {
                const parsed = parseReceiptQR(detectedQr);
                setPendingScan({
                  imageUri: '',
                  amount: parsed?.amount ?? 0,
                  candidateAmounts: parsed?.amount ? [parsed.amount] : [],
                  date: getTodayISO(),
                  merchant: '',
                  note: parsed?.note ?? 'Hóa đơn QR',
                  suggestedCategoryId: parsed?.suggestedCategoryId ?? 'food',
                  suggestedType: parsed?.suggestedType ?? 'expense',
                  items: [],
                  rawText: `QR: ${detectedQr}`,
                  qrData: detectedQr,
                  engineUsed: 'qr',
                  confidence: parsed?.amount ? 'high' : 'low',
                });
                router.replace('/receipt-review');
              } else {
                router.replace('/(tabs)');
              }
            }}
          >
            <Ionicons
              name={detectedQr ? 'qr-code-outline' : 'create-outline'}
              size={26}
              color={detectedQr ? '#FBBF24' : '#FFFFFF'}
            />
            <Text style={styles.sideActionLabel}>
              {detectedQr ? 'Dùng QR' : 'Nhập tay'}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  centerBlack: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  permissionContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  closePermBtn: {
    position: 'absolute',
    top: 52,
    left: 20,
  },
  permTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 16,
  },
  permDesc: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 21,
  },
  permBtn: {
    marginTop: 22,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 26,
  },
  permBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  galleryAltBtn: {
    marginTop: 16,
    padding: 10,
  },
  galleryAltText: {
    color: COLORS.primary,
    fontWeight: '600',
    fontSize: 14,
  },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleStack: {
    alignItems: 'center',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 4,
  },
  readyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 3,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
  },
  readyDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  readyText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  rightBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  frameArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 26,
  },
  frameBox: {
    width: '100%',
    aspectRatio: 0.72,
    maxHeight: '76%',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  corner: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderColor: COLORS.primary,
  },
  tl: {
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 10,
  },
  tr: {
    top: 0,
    right: 0,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 10,
  },
  bl: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 10,
  },
  br: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 10,
  },
  loadingOverlay: {
    backgroundColor: 'rgba(0,0,0,0.72)',
    paddingHorizontal: 22,
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  statusPill: {
    marginTop: 14,
    backgroundColor: 'rgba(0,0,0,0.58)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '500',
    textAlign: 'center',
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    paddingBottom: 18,
    paddingTop: 10,
    backgroundColor: 'rgba(0,0,0,0.38)',
  },
  sideAction: {
    alignItems: 'center',
    gap: 4,
    width: 70,
  },
  sideActionLabel: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
  },
  shutterOuter: {
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: COLORS.primary,
  },
});
