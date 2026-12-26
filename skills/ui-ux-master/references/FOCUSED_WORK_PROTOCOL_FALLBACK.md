# FOCUSED WORK PROTOCOL · GLOBAL CANDIDATE v1.0
> **Nguồn chính thức cho QUY TRÌNH CHUNG** trong phôi hiện tại. Chưa phát hành STABLE/đồng bộ hai máy. Không nhân bản định nghĩa này trong AGENTS hoặc SKILL.

## Phạm vi phát triển mã nguồn

Áp dụng FOCUSED_WORK_PROTOCOL.md của dự án hoặc SHARED. Skill hướng dẫn thực hiện, không yêu cầu xác nhận lại công việc đã được cấp quyền. Được sửa logic mật khẩu, xác thực, phân quyền và xử lý khóa trong phạm vi được giao. Giữ bí mật thật, dữ liệu, quyền truy cập và kiểm soát nền tảng. Kiểm tra bảo toàn toàn bộ source khi thao tác có nguy cơ mất bản chuẩn, không áp dụng cho bản vá thông thường. Dừng và xác minh phần bị công cụ chặn vì an toàn, không lách chặn.

Chỉ dẫn trực tiếp của chủ dự án trong phạm vi được cấp quyền có ưu tiên hơn mặc định nội bộ. Agent không được tự đặt, khôi phục hoặc mở rộng bất kỳ khóa nào, kể cả theo tên tệp, thư mục, phần mở rộng hay từ khóa. Không tự thu hẹp mục tiêu và không hỏi lại quyền đã có. Khi có trở ngại, nêu thao tác, căn cứ cụ thể và bằng chứng đã lọc, phân biệt lỗi kỹ thuật với từ chối quyền. Không suy đoán nguyên nhân. Tiếp tục phần độc lập. Không thay đổi cơ chế bảo mật hoặc quyền truy cập thực tế chỉ để hoàn thành tác vụ.

## 1. Chu trình bắt buộc
1. **READ** — xác định project, Goal, canonical source/template, state/decision và tham chiếu có liên quan; không đọc cả repo khi không cần.
2. **FIND** — Current → Expected → exact delta hoặc root cause có bằng chứng. Source đã đúng → không sửa.
3. **REUSE GATE trước PATCH** — xác định canonical source và workflow, skill, helper, API, test, component, config, command hoặc bằng chứng PASS đã có; kiểm sự phù hợp với Goal, source, dependency, bảo mật và contract. Ưu tiên một phương án đã kiểm chứng còn phù hợp: dùng lại hoặc patch tối thiểu; nếu FAIL, truy và sửa nguyên nhân đúng phạm vi. Chỉ đổi cách khi có bằng chứng phương án cũ không phù hợp, lỗi thời hoặc không an toàn; ghi một dòng lý do kèm evidence. Không áp dụng số lần thử cứng; BLOCKED khi thiếu quyền, dữ liệu hoặc quyết định bắt buộc. Đã đạt acceptance thì STOP.
4. **PATCH** — sửa tối thiểu trong Goal allowlist và impact radius; không tự refactor, polish hay thêm tính năng.
5. **VERIFY** — kiểm đúng phần thay đổi và phụ thuộc trực tiếp theo mục 3.
6. **STOP** — PASS đủ acceptance thì dừng; FAIL thì xử lý nguyên nhân trong phạm vi; BLOCKED khi cần quyết định/quyền/dữ liệu mà AI không thể tự xác định.

## 2. Phạm vi, điều phối và trách nhiệm
- **Phạm vi là kết quả được giao**, gồm công việc kỹ thuật cần thiết để đạt kết quả đó. Chia Goal lớn thành checkpoint có kết quả rõ, tuần tự theo phụ thuộc; không tự triển khai Goal tiếp theo.
- **Một đường thực thi**: đọc nguồn tối thiểu đủ để quyết định; không dựng hệ thống, workflow, file song song. Chủ động tạo tệp cần thiết cho mục tiêu đã giao, ưu tiên dùng lại phần phù hợp.
- Đã có phôi, design, data contract hoặc source được duyệt thì phải dùng đúng nguồn; không tự tái thiết kế hoặc đổi nghiệp vụ.
- AI có tool và quyền phải tự đọc/search/sửa/kiểm để đạt PASS; không bắt người dùng làm phần AI tự làm được. Thiếu shell thì chuẩn bị một lệnh targeted tối thiểu khi cần bằng chứng runtime.
- Bảo toàn những vùng được dự án đánh dấu protected. Không ghi đè thay đổi chưa rõ nguồn; không deploy/migrate production nếu chưa được yêu cầu và đủ điều kiện.
- Phân tầng: `AGENTS.md` điều hướng/phạm vi; tài liệu quyết định và contract của dự án giữ nghiệp vụ; `FOCUSED_WORK_PROTOCOL.md` sở hữu quy trình chung; `skills/*/SKILL.md` sở hữu hướng dẫn chuyên môn; `CODEX_SELF_REPAIR_GUIDE.md` sở hữu cách chẩn đoán tự sửa của Codex; `DELETE_POLICY.md` sở hữu thao tác xóa đúng allowlist trong ranh giới cho phép.
- Nếu hai tài liệu đưa ra kết luận khác nhau về cùng nghiệp vụ/protected area: xác minh phiên bản, quyết định đã chốt và source hiện hành; chưa rõ thì **HOLD/BLOCKED**, không tự chọn bản dễ thực hiện. Không dùng quy trình chung để vô hiệu hóa bảo vệ dữ liệu hoặc tài liệu lịch sử.

## 3. TEST SCOPE LOCK — chủ sở hữu duy nhất của quy tắc kiểm thử chung
- **VERIFY BUDGET mức 2 (mặc định):** lập impact map ngắn và chọn tối đa **hai kịch bản có mục đích** cho candidate cuối: một kịch bản kiểm trực tiếp thay đổi; một kịch bản thứ hai chỉ khi test tự động hoặc đường phụ thuộc trực tiếp có giá trị và chưa có PASS hợp lệ. Một kịch bản là một luồng/contract đầu-cuối, có thể gồm nhiều bước; một lệnh gom hàng trăm test không được tính giả thành một kịch bản.
- Nếu lỗi xuất hiện trong app, ưu tiên thử đúng thao tác và kết quả trong app thật; với lỗi lưu, kiểm nhập → lưu → tải lại → dữ liệu còn đúng khi phù hợp. Không có môi trường thì ghi **RUNTIME/UAT PENDING**, không suy PASS thực tế từ static hoặc test code.
- Dùng test/command/filter targeted hiện có; không chạy suite rộng chỉ vì một lệnh bao gồm nhiều test. Chỉ chạy lại kịch bản bị ảnh hưởng sau patch mới hoặc khi FAIL; kế thừa PASS còn hợp lệ và STOP khi đủ acceptance.
- Nếu Goal, contract phát hành hoặc rủi ro thực tế về dữ liệu, security/RBAC, schema, storage/history hoặc hạ tầng dùng chung bắt buộc thêm kiểm tra, nêu lý do và phạm vi **trước khi chạy**, rồi chỉ chạy phần bắt buộc. Không bỏ kiểm tra bảo vệ và không báo PASS chỉ vì đã hết hai lượt.
- **Targeted-first**: chạy đúng test xác minh delta. Chỉ kiểm neighbor khi có quan hệ dependency; không kéo Web Push/Cron/D1, full regression hoặc các module vô can theo thói quen.
- **PASS-FIRST (bắt buộc)**: kế thừa PASS nếu source, dependency, fixture, assertion và baseline đại diện vẫn không đổi; ghi ngắn evidence được kế thừa. Không chạy lại vì “cho chắc”, vì sang checkpoint, vì đóng gói hoặc vì thêm tài liệu không ảnh hưởng. Mọi lần mở lại PASS phải nêu được delta làm bằng chứng cũ mất hiệu lực; nếu không có delta, STOP.
- Assertion/fixture cũ mâu thuẫn quyết định nghiệp vụ hiện hành: sửa đúng test đã lỗi thời, **không xóa assertion bảo vệ dữ liệu** hoặc phục hồi logic cũ chỉ để PASS; chạy lại test FAIL và dependency thực sự bị ảnh hưởng.
- **Full verify / full regression / Agent Sync / package / release gate** KHÔNG mặc định. Chỉ kích hoạt nếu Goal/release contract yêu cầu rõ hoặc impact map chứng minh thay đổi rộng có rủi ro thực tế đối với security/RBAC, schema, storage/history hay hạ tầng dùng chung. Thay đổi thuộc nhóm nhạy cảm nhưng giới hạn hẹp vẫn kiểm theo đường rủi ro cụ thể trước; không suy diễn cứ chạm file nhạy cảm là chạy toàn bộ. Không coi mọi patch là release, không chạy lặp cùng candidate không đổi. Đóng gói source đã PASS và không đổi: kế thừa evidence, chỉ kiểm cấu trúc/manifest/hash gói liên quan, trừ khi hợp đồng phát hành bắt buộc test khác.
- Sửa **chỉ tài liệu/quy tắc**: verify cấu trúc, cross-reference, phạm vi và không mất nội dung; không mặc định chạy test ứng dụng. Các Skill chuyên môn có acceptance/gate riêng khi chính năng lực đó được sửa.
- Tách chứng cứ: `STATIC_CHECK`, `TARGETED_PASS/NOT_RUN`, `NEIGHBOR_PASS/NOT_REQUIRED`, `UAT_PASS/PENDING`, `RELEASE_PASS/PENDING/NOT_REQUIRED`, `DEPLOY_PASS/NOT_RUN`. **Chưa chạy runtime thật thì không báo runtime PASS.**

- **TEST LIFECYCLE / LEGACY PRUNE:** ưu tiên reuse/merge test chuẩn; test tạm được phân loại tại Goal PASS. Khi được giao cleanup, đọc `skills/project-cleanup-governance/SKILL.md` để kiểm kê, xóa đúng quyền và đồng bộ tham chiếu/manifest. Không tự mở Goal cleanup ngoài scope, không tự mở rộng VERIFY BUDGET.

## 4. Handoff và điểm dừng
- Báo ngắn: Goal/scope → chính xác đã thay gì → kiểm thử đã chạy và chưa chạy → PASS/BLOCKED → việc tiếp theo duy nhất (nếu có).
- Khi đã đạt tiêu chuẩn Goal, **STOP**. Không tự kéo audit, setup, migration, cleanup hoặc Goal khác vào.
- Quy trình UI/Figma/asset, Windows/Cloudflare/D1, observability/privacy, nghiên cứu, Codex diagnostics và xóa file do các Skill/runbook chuyên trách định nghĩa; ở đây không định nghĩa lại chi tiết đó.
