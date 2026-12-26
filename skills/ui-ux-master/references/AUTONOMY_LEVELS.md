# AUTONOMY LEVELS & STOP CONDITIONS

## L1 / Focused
Trigger: “sửa lỗi nút”, “đổi label”, “căn cột”.
Được: kiểm và sửa phần rõ ràng liên quan delta, reuse component/token.
Không: redesign cả màn, thêm icon pack, chạy full audit.

## L2 / Smart Design — mặc định khi giao nâng cấp một màn
Trigger: “nâng cấp UI/UX trang ...”, “làm đẹp dashboard ...”, “tối ưu mobile màn ...”.
Được trong **màn/luồng chính thuộc Goal**:
- tự rà nhóm vấn đề UI trước khi code;
- cân lại hierarchy/layout/density/spacing/typography/contrast;
- chỉnh table/form/filter/CTA/empty/loading/error trong phạm vi đã giao;
- kiểm mobile (nếu app dành cho mobile) và tự sửa overflow;
- tự chọn component/token có sẵn; sửa tối thiểu để đạt mục tiêu.
Không: đổi design đã khóa, navigation toàn app, thêm chức năng mới hoặc thay DB/auth/API. Nếu cần sửa logic hoặc mở phạm vi, nêu blocker/decision thay vì tự làm.

## L3 / Full UI Upgrade
Trigger: “thiết kế lại toàn bộ app/module”, “redesign tổng thể”.
Được: đọc các màn representative, tạo design direction/mockup nếu thay đổi lớn; sau khi chốt sẽ làm từng checkpoint theo Goal, đảm bảo consistency xuyên màn. Có thể tự áp phương án đã được duyệt vào màn tương đồng; không bắt user duyệt lại từng card.
Nếu chưa có canonical design và thay đổi mạnh nhận diện/điều hướng: cần checkpoint duyệt concept. Nếu người dùng ủy quyền tự chọn rõ ràng, AI có thể lựa chọn trong quy chuẩn, vẫn không được phá protected contracts.

## Chuyển cấp
Từ L1 lên L2/L3 chỉ khi **ý định người dùng cho phép**, không phải vì AI muốn polish.
Từ L2 lên L3 nếu phát hiện nhiều màn có lỗi chung: báo vấn đề và đề xuất Goal, không tự sửa ngoài scope.
Khi rủi ro a11y cao nhưng nằm ngoài Goal: ghi P0/P1 có evidence để quyết định, không tự mở Goal.

## STOP
- Design đạt acceptance + đủ evidence trong test budget -> STOP.
- Thiếu runtime -> `UAT_PENDING`, không đánh dấu hoàn thiện 100%.
- User yêu cầu **chỉ lập kế hoạch** -> không tự patch.
- Có xung đột design/permission/source -> HOLD/BLOCKED chờ quyết định có thẩm quyền.
