# ePriTracker frontend

## Chạy local

Chạy `npm install` rồi `npm run dev`. Frontend mặc định ở `http://localhost:5173`.
Sao chép `.env.example` thành `.env.development.local` và đặt `VITE_API_BASE_URL`
thành địa chỉ **backend** (ví dụ `http://localhost:5130` với profile `http`).
Cổng thực tế phụ thuộc profile backend; backend cần cho phép CORS từ frontend.
Sau khi thay đổi biến môi trường, khởi động lại Vite.
Email liên hệ mặc định là `contact@epritracker.com`, có thể ghi đè bằng
`VITE_CONTACT_EMAIL` trong cấu hình môi trường khi build.

## Tìm kiếm và phân trang

Price Tracker, danh sách sự kiện và sản phẩm trong sự kiện dùng các API phân
trang mới của backend, mỗi trang 20 mục. Tìm kiếm, lọc và sắp xếp được backend
thực hiện trên toàn bộ danh sách; tìm kiếm tên hỗ trợ tiếng Việt không dấu.
Backend cần triển khai các route `/api/product/all/paged`,
`/api/Event/getPublishedEvents/paged`, `/api/Event/{eventId}` và
`/api/Event/getLiveEventProducts/{eventId}/paged` trước khi sử dụng các màn hình
này. Các route mảng cũ vẫn được giữ nguyên. Với lỗi 503 khi sản phẩm sự kiện
đang tải, frontend tự thử lại mỗi 15 giây tối đa 8 lần, sau đó cho phép thử lại.

## Đăng nhập và xác thực email

Trước khi thử, áp dụng migration backend và cấu hình Google Client ID và SMTP
theo tài liệu `SECRETS.md` của backend. Thêm origin frontend vào Authorized
JavaScript origins trong Google Cloud; nếu consent screen ở chế độ Testing,
thêm tài khoản Google vào test users. Frontend lấy Client ID công khai từ
`/api/auth/google-config` và dùng Google Identity Services; không cấu hình
client secret hoặc mật khẩu SMTP trong frontend. Khi triển khai, dùng HTTPS
cho cả frontend và backend.

Tài khoản đăng ký bằng mật khẩu cần xác thực OTP trước khi đăng nhập. Trang
xác thực cho phép nhập lại email và gửi lại mã; phản hồi gửi lại không xác
nhận tài khoản tồn tại hay email đã được gửi. Google trả về JWT ứng dụng để
dùng với API, không dùng Google ID token làm bearer token.
Với backend hỗ trợ Google OTP, lần đầu liên kết cần nhập mã gửi qua email;
lần sau đăng nhập trực tiếp. Challenge chỉ giữ trong bộ nhớ: nếu tải lại trang,
hãy bắt đầu lại bằng Google. Backend cũ vẫn trả JWT trực tiếp hoặc lỗi xung đột
email; frontend không tự liên kết tài khoản. Phối hợp triển khai backend và
migration `AddGoogleOtpChallenges` trước khi sử dụng luồng OTP Google.
Nếu email đã thuộc tài khoản mật khẩu, OTP Google sẽ liên kết với tài khoản
đó khi được backend cho phép. Email đã dùng cho Google không thể đăng ký
thành tài khoản thứ hai; đăng nhập bằng Google để tiếp tục. Tính năng thêm
mật khẩu cho tài khoản chỉ dùng Google nằm trong Cài đặt tài khoản, sử dụng
OTP riêng và yêu cầu backend đã triển khai API password setup, migration
`AddPasswordSetupChallenge` cùng cấu hình SMTP. Tài khoản Admin không dùng
được luồng này. Sau khi xác thực, frontend kiểm tra lại trạng thái tài khoản;
nếu tải lại trang hoặc mất challenge, bắt đầu lại sau thời gian chờ.
Trang Cài đặt cũng cho phép cập nhật họ tên và đổi mật khẩu đã có qua mật khẩu
hiện tại cùng OTP email. Cần backend hỗ trợ `PATCH /api/auth/me`, các API
`/api/auth/password/change`, `/resend`, `/verify` và migration
`AddPasswordChangeFlow`. Khi đổi mật khẩu thành công, mọi phiên bị thu hồi và
người dùng phải đăng nhập lại. Nếu kết quả xác thực không rõ do mất kết nối,
frontend yêu cầu đăng nhập lại với mật khẩu mới hoặc thử mật khẩu cũ. Mã và
challenge chỉ được giữ trong bộ nhớ; tải lại trang sẽ phải bắt đầu lại.
Nút Google xuất hiện trên trang đăng nhập và đăng ký; nút bị vô hiệu hóa khi
frontend không kết nối được backend, backend chưa cấu hình Client ID hoặc
không tải được Google Identity Services. Có thể thử lại sau khi khắc phục.
Kết nối thông báo SignalR dùng Long Polling để gửi JWT trong header thay vì
URL; backend phải bật transport Long Polling.

Kiểm thử thủ công với backend đã cấu hình: đăng ký, nhập OTP, đăng nhập; thử
OTP sai/hết hạn/đã dùng và gửi lại sau một phút; kiểm tra tài khoản cũ, Google
lần đầu/lần sau, liên kết email đã tồn tại và xung đột; thử SMTP hoặc Google
chưa cấu hình, giới hạn 429 và mất kết nối backend.
