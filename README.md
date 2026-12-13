# Sổ Thu Chi AI (Android & iOS)

Ứng dụng quản lý thu chi cá nhân hỗ trợ **quét trực tiếp tất cả hóa đơn bằng camera** trên **Android** và **iOS**, xây dựng bằng **Expo (React Native + TypeScript + SQLite)**.

## Tính năng chính

- **Nhập vào (`Nhập vào`)**: Ghi nhanh `Tiền chi` / `Tiền thu` với 11 danh mục chi tiêu, 6 danh mục thu nhập, thêm/sửa danh mục tùy chỉnh, nút cộng nhanh số tiền và nút mở camera quét hóa đơn.
- **Quét hóa đơn trực tiếp bằng Camera (`/scanner` & `/receipt-review`)**:
  - Chụp trực tiếp mọi loại hóa đơn (hóa đơn nhiệt siêu thị, quán ăn, hóa đơn điện/nước/viễn thông, hóa đơn viết tay, ảnh chụp Grab/ShopeeFood/chuyển khoản từ thư viện).
  - Tự động nhận diện **mã QR** (VietQR / hóa đơn điện tử) song song với OCR.
  - Hỗ trợ đa động cơ nhận diện: **Gemini Vision AI** (tùy chọn API Key), **Cloud OCR Tiếng Việt** (OCR.space mặc định không cần cấu hình), **ML Kit Offline** (khi build bản native), và bộ phân tích văn bản tiếng Việt thông minh.
  - Lưu kèm ảnh hóa đơn gốc trên máy.
- **Lịch (`Lịch`)**: Lịch tháng hiển thị tổng thu/chi từng ngày, xem nhanh giao dịch theo ngày.
- **Báo cáo (`Báo cáo`)**: Thống kê theo **Hàng Tháng** / **Hàng Năm**, biểu đồ Donut trực quan cho `Chi tiêu` và `Thu nhập`, xem chi tiết từng danh mục.
- **Ngân sách (`Ngân sách`)**: Theo dõi `Tổng ngân sách` và hạn mức chi tiêu từng danh mục với thanh tiến trình trực quan.
- **Khác (`Khác`)**: Cài đặt động cơ quét OCR/AI, dán tin nhắn ngân hàng/text hóa đơn, kho ảnh hóa đơn, xuất file CSV, tạo dữ liệu mẫu.

## Chạy thử ngay trên điện thoại (Android & iOS)

1. Cài đặt **Expo Go** trên Google Play (Android) hoặc App Store (iOS).
2. Chạy lệnh trên máy tính:
   ```bash
   npx expo start
   ```
3. Dùng Camera (iOS) hoặc Expo Go (Android) quét mã QR để mở ứng dụng trực tiếp.

## Đóng gói file cài đặt lên Android (.apk) & iOS (.ipa)

Cấu hình build đã được thiết lập sẵn trong `eas.json` và `app.json`.

### 1. Đăng nhập Expo (EAS)
```bash
npx eas-cli@latest login
```

### 2. Tạo file cài đặt Android (`.apk`)
```bash
npx eas-cli@latest build -p android --profile preview
```
Sau khi build xong trên cloud, tải file `.apk` về điện thoại Android và cài đặt trực tiếp.

### 3. Tạo bản cài đặt iOS (`.ipa`)
```bash
npx eas-cli@latest build -p ios --profile preview
```
(Yêu cầu tài khoản Apple Developer để cài đặt trực tiếp trên iPhone hoặc phát hành qua TestFlight / App Store).

## Kiểm tra mã nguồn

```bash
npx tsc --noEmit
npx expo lint
```
