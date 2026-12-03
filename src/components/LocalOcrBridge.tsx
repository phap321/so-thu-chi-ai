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
</head>
<body>
<script>
  function post(obj) {
    if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
      window.ReactNativeWebView.postMessage(JSON.stringify(obj));
    }
  }

  window.runOcr = async function(reqId, base64) {
    post({ type: 'RESULT', id: reqId, text: '' });
  };

  window.addEventListener('load', () => {
    post({ type: 'READY', ready: true });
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