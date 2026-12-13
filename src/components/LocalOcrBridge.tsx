import React, {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';

export interface LocalOcrBridgeHandle {
  recognizeBase64: (base64Jpeg: string) => Promise<string>;
  isReady: () => boolean;
}

interface LocalOcrBridgeProps {
  onReadyChange?: (ready: boolean) => void;
}

const OCR_HTML = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <script src="https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js"></script>
</head>
<body>
<script>
  let worker = null;
  let workerPromise = null;

  function post(obj) {
    if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
      window.ReactNativeWebView.postMessage(JSON.stringify(obj));
    }
  }

  async function ensureWorker() {
    if (worker) return worker;
    if (workerPromise) return workerPromise;
    workerPromise = (async () => {
      if (typeof Tesseract === 'undefined') {
        throw new Error('Tesseract script not loaded');
      }
      const w = await Tesseract.createWorker('vie+eng', 1, {
        langPath: 'https://tessdata.projectnaptha.com/4.0.0',
      });
      await w.setParameters({
        tessedit_pageseg_mode: '6',
      });
      worker = w;
      post({ type: 'READY', ready: true });
      return worker;
    })();
    return workerPromise;
  }

  function enhanceReceiptImage(base64) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const maxW = 1100;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);

        // Grayscale + contrast stretch for thermal/paper receipts
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;
        const contrast = 1.38;
        const intercept = 128 * (1 - contrast);
        for (let i = 0; i < data.length; i += 4) {
          const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          let v = gray * contrast + intercept;
          if (v < 0) v = 0;
          if (v > 255) v = 255;
          data[i] = data[i + 1] = data[i + 2] = v;
        }
        ctx.putImageData(imgData, 0, 0);
        resolve(canvas);
      };
      img.onerror = (e) => reject(e);
      img.src = 'data:image/jpeg;base64,' + base64;
    });
  }

  window.runOcr = async function(reqId, base64) {
    try {
      const w = await ensureWorker();
      const canvas = await enhanceReceiptImage(base64);
      const res = await w.recognize(canvas);
      const text = (res && res.data && res.data.text) ? res.data.text : '';
      post({ type: 'RESULT', id: reqId, text: text });
    } catch (err) {
      post({ type: 'ERROR', id: reqId, error: String(err) });
    }
  };

  window.addEventListener('load', () => {
    ensureWorker().catch((err) => {
      post({ type: 'READY', ready: false, error: String(err) });
    });
  });
</script>
</body>
</html>`;

export const LocalOcrBridge = forwardRef<
  LocalOcrBridgeHandle,
  LocalOcrBridgeProps
>(function LocalOcrBridge({ onReadyChange }, ref) {
  const webViewRef = useRef<WebView<object> | null>(null);
  const [ready, setReady] = useState(false);
  const pendingMap = useRef<
    Map<
      string,
      {
        resolve: (text: string) => void;
        reject: (err: Error) => void;
        timer: ReturnType<typeof setTimeout>;
      }
    >
  >(new Map());

  useImperativeHandle(
    ref,
    () => ({
      isReady: () => ready,
      recognizeBase64: (base64Jpeg: string) => {
        return new Promise<string>((resolve, reject) => {
          if (!webViewRef.current) {
            reject(new Error('OCR WebView chưa sẵn sàng'));
            return;
          }
          const reqId = `ocr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
          const timer = setTimeout(() => {
            pendingMap.current.delete(reqId);
            reject(new Error('Hết thời gian xử lý OCR trên máy'));
          }, 28000);

          pendingMap.current.set(reqId, { resolve, reject, timer });
          const safeB64 = JSON.stringify(base64Jpeg);
          webViewRef.current.injectJavaScript(
            `window.runOcr(${JSON.stringify(reqId)}, ${safeB64}); true;`
          );
        });
      },
    }),
    [ready]
  );

  const handleMessage = useCallback(
    (event: WebViewMessageEvent) => {
      try {
        const msg = JSON.parse(event.nativeEvent.data);
        if (msg.type === 'READY') {
          const ok = Boolean(msg.ready);
          setReady(ok);
          onReadyChange?.(ok);
          return;
        }
        const entry = pendingMap.current.get(msg.id);
        if (!entry) return;
        clearTimeout(entry.timer);
        pendingMap.current.delete(msg.id);

        if (msg.type === 'RESULT') {
          entry.resolve(String(msg.text || ''));
        } else {
          entry.reject(new Error(String(msg.error || 'OCR error')));
        }
      } catch {
        // Ignore malformed bridge messages
      }
    },
    [onReadyChange]
  );

  return (
    <View style={styles.hiddenContainer} pointerEvents="none">
      <WebView<object>
        ref={webViewRef}
        source={{ html: OCR_HTML, baseUrl: 'https://localhost' }}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        onMessage={handleMessage}
        mixedContentMode="always"
      />
    </View>
  );
});

const styles = StyleSheet.create({
  hiddenContainer: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    left: -10,
    top: -10,
  },
});
