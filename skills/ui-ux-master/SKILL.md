---
name: ui-ux-master
description: "Điều phối nâng cấp UI/UX tự chủ theo quy trình 5 giai đoạn bắt buộc (có Gate khóa pha và tự động kiểm lỗi). Chọn L1/L2/L3, gắn đúng skill chuyên môn theo từng giai đoạn, port repo mẫu an toàn và giữ Design Lock. Trigger: nâng cấp giao diện, làm đẹp app, thiết kế mới, tối ưu UX, dashboard, form, bảng danh sách, mobile, audit UI."
---

> Bản nâng cấp V2.1 (Stage-Gated UI Workflow): giữ nguyên quyền ưu tiên trong [PROJECT_CONTRACT.md](references/PROJECT_CONTRACT.md), [AUTONOMY_LEVELS.md](references/AUTONOMY_LEVELS.md) và `DESIGN.md` của dự án đích.

# UI/UX Master — Quy Trình 5 Giai Đoạn Bắt Buộc

Mục tiêu: **không sửa giao diện tự phát**, không nhảy cóc, không để người dùng phải tự chụp ảnh chỉ từng lỗi. Mọi tác vụ nâng cấp UI phải đi tuần tự qua **5 giai đoạn có cổng kiểm (Gate)**.

---

## Bảng điều phối nhanh (Skill gắn theo Giai đoạn)

| Giai đoạn | Bắt buộc? | Skill được nạp ở giai đoạn này | Đầu ra bắt buộc (Gate) |
|---|---|---|---|
| **1. Soi nền & Đề bài** | Luôn chạy | `ui-ux-master` + `ui-ux-design-system` (Pre-design gate) | Tóm tắt Goal, cấp `L1/L2/L3`, stack dự án, file allowlist, kiểm xung đột repo mẫu (nếu có) |
| **2. Thẩm mỹ & Design Lock** | Khi chưa có `DESIGN.md` hoặc đổi layout lớn (`L2/L3`) | `frontend-design` + `ui-ux-design-system` + `ui-design-studio` (mockup nếu cần) + `image-creation-pipeline` (nếu cần ảnh) | File `DESIGN.md` đã khóa (4–5 màu, 1–2 font tiếng Việt, thang spacing, layout mẫu, danh sách thứ cấm dùng) |
| **3. Triển khai vỏ UI** | Luôn chạy | Chọn 1 theo `references/ROUTING.md`: `ui-dashboard-data` (form/bảng/dashboard), `ui-design-studio` (tương tác/motion), `pwa-mobile-experience` (PWA/mobile) | Code sạch trong allowlist, giữ nguyên nghiệp vụ/API, đủ trạng thái `loading/empty/error`, `build/typecheck` xanh |
| **4. Tự kiểm lỗi & Sửa vòng lặp** | Luôn chạy | `ui-quality-audit` + `webapp-testing` (hoặc `scripts/run-ui-audit.mjs` / `scripts/static-ui-check.mjs` / Browser MCP) | Báo cáo `PASS` ở cả Desktop & Mobile (không tràn ngang, không cắt chữ, đủ tương phản, không `console.error`). Thiếu browser ghi `RUNTIME_PENDING` |
| **5. Chốt khóa & Bàn giao** | Luôn chạy | `hub-checkpoint` / `hub-shared-handoff` (nếu dùng chung PC/ChatGPT) | Cập nhật `DESIGN.md` / `CURRENT_STATE.md`, giao tóm tắt 1 màn hình + ảnh chụp đã `PASS` |

Chi tiết điều kiện qua từng cổng xem tại [references/STAGE_GATES.md](references/STAGE_GATES.md).

---

## Luật cứng khi lấy giao diện từ Repo mẫu đẹp
1. **Không copy mù quáng toàn bộ component/page:** Phải chạy Giai đoạn 1 để so sánh `package.json`, phiên bản Tailwind (`v3` vs `v4`), và CSS global trước.
2. **Port theo lớp:** Lấy **Font + Biến màu + Spacing/Radius + CSS nền** vào dự án đích trước, kiểm build xanh rồi mới dựng component.
3. **Giữ nguyên dữ liệu và API thật:** Chỉ thay lớp hiển thị (presentation), không kéo dữ liệu giả của repo mẫu đè lên state/API thật của dự án.

---

## Quy định khi dừng & báo cáo (STOP)
- **Tối đa 2–3 vòng tự sửa** ở Giai đoạn 4 cho lỗi P0/P1. Đạt `PASS` → `STOP`, không tự polish vô hạn ngoài Goal.
- **Không có runtime browser:** Chạy kiểm tra tĩnh (`scripts/static-ui-check.mjs`), ghi rõ `RUNTIME_PENDING`, **cấm** tự nhận giao diện đã đẹp hoặc đã test responsive.
- **Format bàn giao Giai đoạn 5:**
  `Goal & Cấp (L1/L2/L3) | Design Lock | Vấn đề đã xử lý | Kết quả Audit (Desktop/Mobile/Static) | Ảnh/Evidence | Việc tiếp theo (nếu có)`.
