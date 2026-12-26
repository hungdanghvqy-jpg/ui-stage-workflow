# DESIGN LOCK — [Tên Dự Án]

> File này là **luật giao diện cố định** cho cả AntiGem, Codex trên máy tính và ChatGPT MCP. Mọi lượt chỉnh sửa UI sau này phải đọc file này trước và không được tự ý đổi các mục đã khóa.

- **Trạng thái:** `DRAFT` *(đổi thành `LOCKED` sau khi người dùng duyệt Gate 2)*
- **Loại ứng dụng:** Web App nhiều Form nhập liệu & Bảng danh sách
- **Thiết bị ưu tiên:** Desktop (`1440×1000` / `1280×800`) + Mobile (`390×844` / `360×800`)
- **Stack hiện tại:** *(ví dụ: React + Vite + Tailwind CSS v4)*
- **Repo mẫu tham chiếu (nếu có):** *(URL hoặc bỏ trống)*

---

## 1. Hướng Thẩm Mỹ & Điểm Nhấn Duy Nhất
- **Tính cách giao diện:** *(ví dụ: Sạch sẽ, mật độ dữ liệu rõ ràng kiểu công cụ làm việc chuyên nghiệp; nền sáng dịu, đường viền mảnh thay vì bóng đổ nặng)*
- **Điểm nhấn duy nhất:** *(ví dụ: Thanh tiêu đề thao tác nhanh + vùng bảng dữ liệu rõ nét, mọi thành phần phụ giữ trung tính)*
- **Danh sách CẤM dùng (Anti-generic):**
  - Không bọc mọi khối trong card bo góc có `box-shadow` giống nhau.
  - Không dùng gradient làm nền trang trí hoặc gắn chữ in hoa ALL-CAPS thừa trên mọi tiêu đề.
  - Không tự đổi framework/CSS library hoặc cài thêm icon pack mới khi stack đã có sẵn.
  - Không dùng `alert()`, `confirm()`, `prompt()` của trình duyệt.

---

## 2. Bảng Màu Vai Trò (4–5 màu cốt lõi + màu trạng thái)
| Vai trò | Mã Hex | Mục đích sử dụng |
|---|---|---|
| Nền chính (Canvas) | `#F8FAFC` | Nền toàn trang |
| Bề mặt (Surface) | `#FFFFFF` | Nền form, bảng, panel |
| Viền (Border) | `#E2E8F0` | Phân tách nhóm thay cho shadow |
| Chữ chính (Text Primary) | `#0F172A` | Tiêu đề, nội dung chính |
| Chữ phụ (Text Muted) | `#475569` | Nhãn phụ, ghi chú |
| Màu nhấn duy nhất (Accent) | `#0F766E` | Chỉ dùng cho nút hành động chính (CTA) & mục đang chọn |
| Thành công / Cảnh báo / Lỗi | `#15803D` / `#B45309` / `#B91C1C` | Luôn đi kèm icon hoặc chữ, không chỉ dùng màu |

---

## 3. Typography & Tiếng Việt
- **Font chính:** *(ví dụ: `Be Vietnam Pro`, `Inter`, sans-serif — hỗ trợ đầy đủ dấu tiếng Việt)*
- **Font số / mã (nếu cần):** *(ví dụ: `JetBrains Mono` hoặc `tabular-nums` cho cột số/tiền/mã)*
- **Tỷ lệ chữ:**
  - Tiêu đề trang: `24px–28px`, `font-weight: 600–700`
  - Tiêu đề khối: `16px–18px`, `font-weight: 600`
  - Nội dung & ô bảng: `14px–15px`, `line-height: 1.5–1.6`
  - Độ dài đoạn văn: tối đa `75ch`

---

## 4. Quy Chuẩn Riêng Cho Form & Bảng Danh Sách
- **Form:**
  - Mỗi ô nhập bắt buộc có `<label>` rõ ràng phía trên (không thay label bằng placeholder).
  - Báo lỗi hiển thị ngay dưới ô nhập; nút Lưu có trạng thái đang xử lý (`disabled` + text `"Đang lưu..."`).
  - Hộp thoại/modal có nội dung dài phải giữ cụm nút `Hủy / Lưu` luôn nhìn thấy (cuộn phần thân giữa).
- **Bảng danh sách:**
  - Bảng phải nằm trong container `overflow-x-auto` trên desktop hẹp, hoặc chuyển sang card tóm tắt trên mobile (`< 640px`).
  - Cột số liệu căn phải (`tabular-nums`), cột chữ căn trái, tiêu đề ngắn kèm đơn vị.
  - Bắt buộc đủ 3 trạng thái: `Loading` (skeleton/spinner), `Empty` (nêu rõ chưa có dữ liệu + nút tạo mới), `Error` (nêu nguyên nhân + nút thử lại).

---

## 5. Phạm Vi Khóa (Sau khi `LOCKED`)
- Cho phép sửa: lỗi tràn, căn chỉnh, tương phản, nội dung text, bổ sung trạng thái `loading/empty/error`.
- **Cấm** tự ý đổi: bảng màu mục 2, font chữ mục 3, cấu trúc điều hướng chính.
