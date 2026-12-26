# Adapter cho skill cài dùng chung

Các đường dẫn trong file này phân giải theo **project đích đang làm**, không theo thư mục cài skill, thư mục nghiên cứu hay tên app trong ví dụ.

1. Xác định project root/cwd và Goal thật. Đọc AGENTS.md áp dụng, PROJECT.md hoặc tài liệu contract tương đương, design/data/source đã được duyệt của chính project đó. Không tự lấy workspace “nâng cấp skill giao diện” làm app đích.
2. Nếu project có FOCUSED_WORK_PROTOCOL.md hoặc AGENTS dẫn tới protocol hiện hành khác, đọc và tuân thủ đúng nguồn đó. Nó sở hữu allowlist, test scope, quyền và STOP; không copy/ghi đè nó bằng bản đi kèm skill.
3. Nếu không có protocol dự án, dùng [protocol dự phòng](FOCUSED_WORK_PROTOCOL_FALLBACK.md) cho nguyên tắc Goal/reuse/verification/STOP. Đây là snapshot dự phòng cho bản cài, không được ghi vào project hay đổi tên thành contract chính thức một cách tự động. Chỉ dẫn người dùng và contract project luôn ưu tiên.
4. Khi project có skill UI/PWA/ảnh riêng đã chốt, ưu tiên skill và canonical design của project. Chỉ dùng bộ cài chung để bổ sung phần còn thiếu; không tự nâng cấp hoặc nhân bản owner trong source app.
5. References cùng bộ skill phân giải từ file SKILL.md hoặc file reference đang đọc. Đường dẫn source, dữ liệu, output và file allowlist phân giải từ project đích đã xác minh. Ví dụ CME/Uông Bí/M16 là ví dụ, không cấp quyền đọc dự án đó.

Bộ cài này là candidate V2 được người dùng yêu cầu bố trí để sử dụng. Các nâng cấp V3 trong kế hoạch nghiên cứu chưa được triển khai; chưa chứng minh runtime/UAT/A-B. Cài skill không cấp quyền cài upstream package, hook, binary, đổi DB/auth/RBAC, deploy hay mở Goal mới.
