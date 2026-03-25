
## 🌟 Tính Năng

- **Hội tụ đa kênh**: Hiển thị tất cả tin nhắn từ Zalo, Telegram... trong một danh sách thống nhất.
- **Phân tách Analytics**: Có mục Thống kê riêng biệt (Analytics) trên menu chính để theo dõi hiệu suất.
- **Gom nhóm Bot tự động**: Tin nhắn từ nhiều Bot trong cùng một nhóm (Group/Supergroup) sẽ được tự động gom về một cuộc hội thoại duy nhất.
- **Thông báo thời gian thực**: Cập nhật tin nhắn mới và số lượng tin chưa đọc ngay lập tức qua WebSocket.
- **Tùy biến cao**: Dễ dàng bật/tắt chế độ trả lời tự động (Agent Mode) cho từng hội thoại.

---

## 🛠️ Hướng Dẫn Cấu Hình (Trong Strapi Content Manager)

Vì giao diện Chat đã được tối giản để tập trung vào việc phản hồi, các thiết lập kỹ thuật sẽ được thực hiện trực tiếp trong mục **Content Manager** của Strapi:

### 1. Quản lý Nền tảng (Platforms)
- Truy cập: `Content Manager` -> `Platform`.
- Tạo mới các nền tảng như: `Zalo`, `Telegram`, `Facebook`.

### 2. Quản lý Tài khoản & Bot (Accounts)
- Truy cập: `Content Manager` -> `Account`.
- Nhập thông tin Bot:
  - **Name**: Tên hiển thị của Bot.
  - **Account_id**: ID định danh của Bot trên nền tảng.
  - **Token**: Mã bảo mật/API Token của Bot.
  - **Platform**: Chọn nền tảng tương ứng.

### 3. Theo dõi Hội thoại (Conversations)
- Hệ thống sẽ tự động tạo Hội thoại khi có tin nhắn đến.
- Bạn có thể vào mục `Conversation` để:
  - Xem `Platform_conv_id` (ID nhóm hoặc ID người dùng).
  - Bật/Tắt `Use_agent`: Nếu bật (true), hệ thống sẽ cho phép Bot tự động trả lời (yêu cầu cấu hình thêm Agent).
  - Cấu hình `Time_to_use_agent`: Thời gian chờ trước khi cho phép Bot can thiệp.
  
  - **Bot_sent_to**: Trường dữ liệu JSON lưu trữ danh sách các Bot ID đã tham gia hoặc được phép tham gia vào cuộc hội thoại này (đặc biệt hữu ích cho các nhóm có nhiều Bot).
    - **Ví dụ cấu hình**: `["zalo_bot_abc", "tele_bot_xyz"]` (Lưu ý: Đây là định dạng mảng JSON).
  - **Group_admin**: Nếu bật (true), cuộc hội thoại này sẽ được ưu tiên xử lý như một nhóm quản trị.
---

## 📖 Hướng Dẫn Sử Dụng

1. **Truy cập Chat**: Nhấn vào biểu tượng tin nhắn (**Chat Box**) ở menu bên trái Strapi để bắt đầu trò chuyện.
2. **Xem Thống kê**: Nhấn vào biểu tượng biểu đồ (**Analytics**) ở menu bên trái để xem báo cáo dữ liệu.
3. **Trả lời tin nhắn**: Chọn một hội thoại ở danh sách bên trái và nhập nội dung trả lời ở khung bên phải.

---

## 💻 Lệnh Vận Hành

### Chế độ Phát triển (Development)
```bash
npm run dev
```

### Build Giao diện (Production)
Sau khi chỉnh sửa code hoặc cài đặt mới, bạn cần build lại giao diện:
```bash
# Tại thư mục gốc của dự án
npm run build
```

---

## 📝 Lưu Ý Kỹ Thuật
- Hệ thống sử dụng **WebSocket** để đẩy tin nhắn thời gian thực. Hãy đảm bảo Server của bạn hỗ trợ giao thức này (cổng mặc định phụ thuộc vào cấu hình Strapi).
- Để nhận tin nhắn từ Zalo/Telegram, bạn cần cấu hình Webhook URL trỏ về API của hệ thống này.

---
*Phát triển bởi đội ngũ hỗ trợ Agent Chat Box.*
