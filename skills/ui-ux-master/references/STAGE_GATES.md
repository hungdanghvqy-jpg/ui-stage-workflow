# STAGE GATES — Điều Kiện Bắt Buộc Qua Từng Giai Đoạn

Không được chuyển sang giai đoạn tiếp theo khi Gate hiện tại chưa đạt. Nếu `L1 Focused` (chỉ sửa 1 lỗi text/màu nhỏ trên dự án đã có `DESIGN.md`), rút gọn Giai đoạn 2 bằng cách đọc trực tiếp `DESIGN.md` hiện hành.

---

## Gate 1 — Soi Nền & Tương Thích Stack (Intake)
**Phải đọc trước khi sửa 1 dòng code:**
1. `PROJECT.md`, `AGENTS.md`, `DESIGN.md` (nếu có).
2. `package.json` và file CSS gốc (`index.css`, `globals.css`, `tailwind.config.*`).
3. Nếu có repo mẫu tham chiếu: kiểm tra phiên bản Tailwind (`v3` vs `v4`), UI kit (`shadcn/ui`, `MUI`, `AntD`...), và font chữ.

**Tiêu chí qua Gate 1:**
- [ ] Chạy `node scripts/ui-gate.mjs --stage 1 --target <project_dir> [--ref <reference_repo>]` để trích xuất stack, CSS vars và xung đột trước khi sửa code.
- [ ] Xác định rõ cấp tự chủ `L1` / `L2` / `L3` theo `AUTONOMY_LEVELS.md`.
- [ ] Chốt danh sách file được phép sửa (`allowlist`) và thiết bị mục tiêu (Desktop / Mobile / PWA).
- [ ] Nếu stack repo mẫu xung đột với dự án đích, ghi rõ chiến lược tách lớp (chỉ lấy token/CSS biến, không cài đè framework).

---

## Gate 2 — Thẩm Mỹ & Khóa Phong Cách (Visual Direction & Design Lock)
**Mục tiêu:** Tránh giao diện "AI đại trà" và ngăn AI tự đổi phong cách ở các lượt sửa sau.

**Tiêu chí qua Gate 2:**
- [ ] Chạy `node scripts/ui-gate.mjs --stage 2 --target <project_dir>` đạt `PASS` (không còn chữ mẫu `[Tên Dự Án]` / `*(ví dụ:...)*`).
- [ ] Áp dụng `frontend-design` để chọn hướng thẩm mỹ phù hợp chủ đề (không nhồi card lồng card, không gradient trang trí thừa, không ALL-CAPS eyebrow vô nghĩa).
- [ ] Tạo hoặc cập nhật `DESIGN.md` khóa: 4–5 mã màu có vai trò, 1–2 font hỗ trợ đầy đủ dấu tiếng Việt, thang spacing, và **1 điểm nhấn thị giác chính**.
- [ ] Với nâng cấp lớn (`L3`) hoặc đổi bố cục chính: dựng 1 màn đại diện (hoặc HTML mockup) để người dùng duyệt **1 lần** trước khi nhân rộng sang các màn khác.
- [ ] Khi port từ repo mẫu: đã đưa xong Token/Font/Global CSS và `build` thử thành công.

---

## Gate 3 — Triển Khai Vỏ Giao Diện (Targeted Implementation)
**Mục tiêu:** Đưa giao diện mới vào đúng nghiệp vụ đang chạy.

**Tiêu chí qua Gate 3 (đặc biệt cho App Form & Bảng danh sách):**
- [ ] Không sửa logic API, công thức tính, phân quyền (RBAC) hoặc schema dữ liệu ngoài Goal.
- [ ] **Form nhập liệu:** Mọi `input`/`select`/`textarea` có `<label>` rõ ràng, hiển thị đơn vị nếu có, báo lỗi validation ngay cạnh ô nhập, nút submit có trạng thái đang lưu (`disabled`/loading) để chống bấm đúp.
- [ ] **Bảng danh sách:** Tiêu đề ngắn gọn, số căn phải, có wrapper cuộn ngang (`overflow-x-auto`) hoặc chuyển dạng thẻ tóm tắt trên mobile (`< 640px`), không thu nhỏ bảng desktop gây vỡ chữ.
- [ ] Đủ 3 trạng thái `loading`, `empty` (có lời mời hành động rõ), `error` (nói rõ nguyên nhân + nút thử lại).
- [ ] Chạy `build` / `typecheck` không lỗi.

---

## Gate 4 — Tự Kiểm Lỗi Hình Ảnh & DOM (Automated Audit Loop)
**Mục tiêu:** Agent tự phát hiện và tự sửa lỗi hiển thị trước khi gửi cho người dùng.

**Bước chạy tự động:**
1. Chạy `node scripts/static-ui-check.mjs --src <source_dir>` để bắt lỗi tĩnh (tràn width cố định, `alert()`, thiếu label/viewport, xung đột Tailwind).
2. Khi chạy trên **Máy tính (Playwright):** chạy `node scripts/run-ui-audit.mjs --url <dev_url> --viewports desktop,mobile,narrow`.
3. Khi chạy trong **AntiGem (`browser_mcp`):**
   - `browser_open_url` với `mode: "mobile"` rồi `mode: "desktop"`
   - `browser_eval_js` chạy snippet tạo từ `node scripts/print-mcp-eval.mjs`
   - `browser_get_console_logs` (`only_errors: true`) và `browser_read_network`
   - `browser_computer` (`action: "screenshot"`) để đối chiếu hình ảnh trực quan ở cả 2 chế độ.

**Tiêu chí qua Gate 4 (`PASS`):**
- [ ] `0` lỗi **P0** (nút chính bị che, không thao tác được, lỗi JS crash trang).
- [ ] `0` lỗi **P1** (tràn màn hình ngang `scrollWidth > clientWidth`, chữ tiếng Việt bị cắt mất nội dung, ô form thiếu label, bảng tràn vỡ trang).
- [ ] Đã kiểm tra ảnh chụp Desktop & Mobile đối chiếu lại mục tiêu ở Gate 2.
- [ ] Nếu không có browser runtime: ghi rõ `RUNTIME_PENDING` kèm kết quả kiểm tra tĩnh.

---

## Gate 5 — Khóa & Bàn Giao (Handoff & Lock)
**Tiêu chí qua Gate 5:**
- [ ] Cập nhật `DESIGN.md` (đánh dấu `LOCKED`) và ghi chú vào `CURRENT_STATE.md` / `HANDOFF.md` nếu dự án dùng chung giữa AntiGem, PC Codex và ChatGPT.
- [ ] Trả báo cáo ngắn gọn gồm: phần đã sửa, kết quả kiểm tra (`STATIC` + `RUNTIME/SCREENSHOT`), và những điểm `PENDING` (nếu có).
