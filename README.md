# UI Stage Workflow — Quy Trình Nâng Cấp Giao Diện 5 Giai Đoạn Bắt Buộc

Kho lưu trữ này nâng cấp hệ skill UI sẵn có (`ui-ux-master` và các skill chuyên môn) thành **một quy trình 5 giai đoạn có cổng kiểm (Stage-Gate)** và **script tự động soi lỗi giao diện**, giúp:
- Không còn sửa UI tự phát hay nhảy cóc.
- Lấy được phong cách từ repo mẫu đẹp vào dự án thật mà **không đụng độ CSS / mất dữ liệu**.
- Agent tự kiểm tra lỗi hiển thị (tràn ngang, chữ bị cắt, mất tương phản, ô form thiếu nhãn, bảng vỡ trên mobile) trước khi giao cho bạn.

> **Mục tiêu thử nghiệm:** Xây dựng và kiểm chứng quy trình chạy ổn định trên các **Web App nhiều form nhập liệu & bảng danh sách** trước, sau đó mới tích hợp vào `AI-PROJECT-HUB`.

---

## 1. Bảng 5 Giai Đoạn Bắt Buộc (Dành cho người mới)

Bạn không cần nhớ nhiều skill rời rạc. Mọi tác vụ chỉnh sửa giao diện đều đi đúng 5 bước sau:

| Giai đoạn | Việc diễn ra | Skill được gọi | Điều kiện để qua bước tiếp theo (Gate) |
| :--- | :--- | :--- | :--- |
| **1. Soi nền** | Đọc `package.json`, CSS gốc, kiểm tra tương thích với repo mẫu (nếu có) | `ui-ux-master` + `ui-ux-design-system` | Chốt cấp tự chủ (`L1/L2/L3`) và danh sách file được sửa |
| **2. Khóa thẩm mỹ** | Chọn gu thiết kế, port trước lớp Font/Màu/Token, tạo file `DESIGN.md` | `frontend-design` + `ui-ux-design-system` + `ui-design-studio` | Có `DESIGN.md` (Design Lock) đã duyệt 1 lần |
| **3. Lắp vỏ UI** | Thay giao diện màn hình theo `DESIGN.md`, giữ nguyên API/logic thật | `ui-dashboard-data` (form/bảng) / `ui-design-studio` / `pwa-mobile-experience` | Đủ `loading / empty / error`, build xanh không lỗi |
| **4. Tự soi lỗi** | Chạy script kiểm tĩnh + đo DOM/chụp ảnh trên Desktop & Mobile (tự sửa tối đa 2–3 vòng) | `ui-quality-audit` + `webapp-testing` + `scripts/` | Hết lỗi `P0/P1` (`PASS`) hoặc ghi rõ `RUNTIME_PENDING` nếu thiếu browser |
| **5. Chốt & Bàn giao** | Khóa lại `DESIGN.md`, ghi tóm tắt trạng thái để dùng tiếp ở mọi nơi | `hub-checkpoint` / `hub-shared-handoff` | Báo cáo gọn + ảnh chụp trước/sau đã `PASS` |

---

## 2. Cấu trúc thư mục

- `skills/ui-ux-master/` — Bản nâng cấp skill điều phối 5 giai đoạn (`SKILL.md`, `references/STAGE_GATES.md`, `references/ROUTING.md`, giữ nguyên `PROJECT_CONTRACT.md`, `AUTONOMY_LEVELS.md`, `DESIGN_PROFILES.md`).
- `templates/DESIGN.md` — File mẫu **Design Lock** tối ưu sẵn cho app nhiều Form & Bảng danh sách.
- `workflows/ui_stage_pipeline.py` — Script điều phối tự động 5 pha cho `run_workflow` trong AntiGem.
- `scripts/ui-gate.mjs` — **1 lệnh duy nhất** điều phối Gate 1→4 (`--stage 1|2|3|4`).
- `scripts/inspect-stack.mjs` — Soi stack (`React`/`Next`/`Vite`, Tailwind `v3`/`v4`, CSS vars, font) và kiểm xung đột với repo mẫu ở Giai đoạn 1.
- `scripts/check-design-lock.mjs` — Kiểm tra `DESIGN.md` đã điền đủ màu, font, điểm nhấn và thứ cấm dùng ở Giai đoạn 2.
- `scripts/static-ui-check.mjs` — Script kiểm lỗi tĩnh (chạy bằng Node thuần, **0 cần cài thêm thư viện**, chạy ngay được cả trên Termux lẫn PC).
- `scripts/audit-payload.js` — Script đo lỗi DOM/CSS trực tiếp trong trình duyệt (tràn ngang, chữ bị cắt, ảnh lỗi, dòng tiếng Việt chật, nút bị che, tương phản WCAG, form thiếu label, bảng tràn mobile).
- `scripts/run-ui-audit.mjs` — Runner chạy Playwright đa viewport (`desktop`, `mobile`, `narrow`), chụp ảnh `.png` và xuất `report.json` + `report.md`.
- `scripts/sync-skill.mjs` — Đồng bộ gói skill `ui-ux-master` đã nâng cấp vào `~/.gemini/config/skills/ui-ux-master/`.
- `tests/ui-workflow.test.mjs` — Bộ test tự động kiểm chứng các script và cấu trúc repo.

---

## 3. Cách sử dụng nhanh trên 3 môi trường

### A. Chạy kiểm lỗi tĩnh ngay (trên cả Termux Android & Máy tính)
```bash
node scripts/static-ui-check.mjs --src /duong/dan/toi/du-an-web
```

### B. Chạy kiểm lỗi DOM + chụp ảnh thật (trên Máy tính có Playwright/Chromium)
```bash
node scripts/run-ui-audit.mjs --url http://localhost:5173 --out ./ui-audit-report --viewports desktop,mobile,narrow
```
*Lưu ý: Nếu chạy trên máy chưa có Playwright/Chromium (như Termux), script sẽ báo `RUNTIME_PENDING` (exit code `2`) thay vì báo đỗ giả.*

### C. Dùng trong AntiGem (trên điện thoại) hoặc ChatGPT MCP (trên máy tính)
1. **Trong AntiGem:** Bạn đã có sẵn **Browser Automation MCP (`browser_mcp`)** — agent chạy `node scripts/print-mcp-eval.mjs` để lấy đoạn JS đưa vào `browser_eval_js` sau khi mở app bằng `browser_open_url` (`mode: "mobile"` & `mode: "desktop"`), kết hợp `browser_get_console_logs` và `browser_computer` (`action: "screenshot"`). Hoặc chạy workflow `workflows/ui_stage_pipeline.py` qua `run_workflow`.
2. **Trong ChatGPT / Codex trên Windows (`AI-PROJECT-HUB`):** Sau khi kiểm thử ổn định ở repo này, gộp gói `skills/ui-ux-master/` và `scripts/audit-payload.js` vào hệ `MCP_HUB` / `ui-toolkit` để ChatGPT nhận được cả báo cáo JSON lẫn ảnh chụp thật mà bạn không phải chụp ảnh gửi tay.

---

## 4. Kiểm thử nội bộ repo này
```bash
pnpm test
```
