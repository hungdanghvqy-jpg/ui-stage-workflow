# ROUTING MATRIX — Gắn Skill Chính Xác Theo Giai Đoạn & Loại Màn Hình

Chỉ nạp đúng skill cần thiết cho giai đoạn và mục tiêu hiện tại, không nạp tràn lan toàn bộ skill.

| Yêu cầu của người dùng | Cấp | Giai đoạn 1–2 | Giai đoạn 3 (Chuyên môn) | Giai đoạn 4–5 |
|---|---|---|---|---|
| “Sửa nút Lưu bị che / lệch 1 ô” | L1 | Đọc `DESIGN.md` hiện có | Sửa cục bộ trong allowlist | `ui-quality-audit` + audit vùng sửa |
| “Nâng cấp giao diện trang form & bảng danh sách” | L2 | `frontend-design` + `ui-ux-design-system` | `ui-dashboard-data` | `ui-quality-audit` + `audit-payload.js` (Desktop & Mobile) + `hub-checkpoint` |
| “Lấy giao diện repo mẫu A áp vào dự án B” | L2/L3 | Soi stack 2 repo + port Token/Font/CSS vào `DESIGN.md` | Theo loại màn (`ui-dashboard-data` hoặc `ui-design-studio`) | `ui-quality-audit` + kiểm tra lại ảnh mẫu |
| “Thiết kế lại toàn bộ app” | L3 | `frontend-design` + `ui-design-studio` (chốt 1 màn đại diện) + `ui-ux-design-system` | Nhân rộng theo màn đại diện đã duyệt | `ui-quality-audit` + `hub-shared-handoff` |
| “Kiểm tra UI đang có (không sửa code)” | Review | Đọc `DESIGN.md` + source | **KHÔNG PATCH** | `ui-quality-audit` + `scripts/run-ui-audit.mjs` |
| “Tối ưu cài app trên điện thoại (PWA)” | PWA | `ui-ux-design-system` | `pwa-mobile-experience` | `ui-quality-audit` (Mobile `390px` & `360px`) |
| “Tạo thêm ảnh minh họa / hero / icon” | Asset | `frontend-design` (art direction) | `image-creation-pipeline` | Kiểm tra dung lượng, alt text, tỷ lệ khung |

## Quy tắc giữ khóa
- Sau khi `DESIGN.md` ở trạng thái `LOCKED`, Giai đoạn 3 và 4 **không được** tự ý đổi bảng màu, font chữ hoặc bố cục tổng thể nếu người dùng không yêu cầu redesign.
- Mọi kết luận "đạt chuẩn responsive" bắt buộc có kiểm tra cả viewport Desktop lẫn Mobile (`<= 390px`).
