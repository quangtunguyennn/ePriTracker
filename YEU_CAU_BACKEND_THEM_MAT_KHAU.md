# Yêu cầu backend: thêm mật khẩu cho tài khoản Google

## Mục tiêu

- Người dùng đăng ký bằng email và mật khẩu, đã xác thực email, tiếp tục đăng nhập bằng mật khẩu như hiện tại. Nếu lần đầu dùng Google với cùng email, xác thực OTP để liên kết; sau đó dùng được cả hai cách đăng nhập.
- Người dùng đã đăng nhập bằng Google có thể **tùy chọn** thêm mật khẩu trong phần cài đặt. Sau khi xác thực OTP và tạo mật khẩu thành công, người dùng đăng nhập được bằng email/mật khẩu hoặc Google.
- Một email chỉ thuộc một tài khoản. Nếu email đã được dùng cho tài khoản Google, đăng ký lại bằng email không tạo tài khoản thứ hai; frontend hướng dẫn người dùng thử đăng nhập bằng Google.

Không thay đổi luồng đăng ký, xác thực email, đăng nhập mật khẩu hoặc liên kết Google đang hoạt động. Liên kết Google lần đầu vẫn theo chính sách hiện có; tài khoản Admin không được liên kết Google mới qua OTP nếu chính sách hiện tại không cho phép.

## Phần backend cần bổ sung

### 1. Trạng thái mật khẩu

Cung cấp cho frontend trạng thái `hasPassword` của **tài khoản đang đăng nhập**, ví dụ thêm vào API thông tin tài khoản hiện tại. Không trả mật khẩu hoặc hash. Frontend dùng trạng thái này để hiển thị chức năng thêm mật khẩu, không dùng nó làm quyết định bảo mật.

### 2. Gửi OTP để thêm mật khẩu

- Yêu cầu JWT ứng dụng hợp lệ; xác định user từ JWT ở backend, không nhận email hoặc user ID tùy chọn từ frontend.
- Chỉ áp dụng cho tài khoản đang hoạt động, đã liên kết Google và **chưa có mật khẩu**. Kiểm tra lại các điều kiện này khi hoàn tất, không chỉ khi gửi mã.
- Gửi OTP đến email đã xác thực của tài khoản. Có thể trả email đã che để frontend hiển thị.
- Cho phép gửi lại có giới hạn; mã mới thay thế mã cũ sau khi gửi thành công. Quy định rõ cách xử lý khi SMTP thất bại hoặc request timeout.
- OTP này là luồng riêng, không dùng thay cho OTP đăng ký, xác thực email hoặc liên kết Google.

### 3. Xác thực OTP và thêm mật khẩu

- Yêu cầu JWT, challenge, OTP và mật khẩu mới. Backend xác thực challenge thuộc đúng tài khoản và mục đích thêm mật khẩu.
- Kiểm tra định dạng và chính sách mật khẩu ở backend; hash bằng cơ chế mật khẩu hiện có, không lưu plaintext.
- Xác thực OTP, kiểm tra lại trạng thái tài khoản/mật khẩu, lưu hash và tiêu thụ challenge **atomic**. Không thay đổi user ID, email, roles, dữ liệu hay liên kết Google.
- Không cho chức năng này ghi đè mật khẩu đã có, kể cả khi có request đồng thời. Đổi hoặc đặt lại mật khẩu là luồng riêng.
- Không lưu mật khẩu trước khi OTP hợp lệ; không log mật khẩu, OTP, JWT hoặc challenge.

## Contract đề xuất — backend xác nhận trước khi frontend tích hợp

Tên endpoint và hình dạng dưới đây là đề xuất, **chưa phải API đã tồn tại**. Tất cả request yêu cầu `Authorization: Bearer <application JWT>`.

### Thông tin tài khoản

API thông tin tài khoản hiện tại trả thêm:

```json
{ "hasPassword": false }
```

Giữ các trường hiện có để không ảnh hưởng frontend đang sử dụng.

### Bắt đầu

`POST /api/auth/password/setup`

Backend gửi OTP; nếu thành công, đề xuất trả:

```json
{
  "status": "otp_required",
  "challengeId": "<opaque challenge>",
  "maskedEmail": "u***@example.com"
}
```

Challenge chỉ dùng cho luồng thêm mật khẩu, được lưu tạm trong bộ nhớ frontend, không phải JWT và không được đưa vào URL.

### Gửi lại

`POST /api/auth/password/setup/resend`

```json
{ "challengeId": "<opaque challenge>" }
```

Chỉ trả trạng thái `otp_sent` khi backend xác nhận gửi thành công. Chốt rõ cooldown, số lần gửi tối đa, việc mã cũ còn hiệu lực khi gửi lỗi và cách bắt đầu lại nếu mất hoặc hết hạn challenge.

### Hoàn tất

`POST /api/auth/password/setup/verify`

```json
{
  "challengeId": "<opaque challenge>",
  "code": "012345",
  "password": "<mật khẩu mới>"
}
```

`code` là chuỗi để giữ số `0` đầu. Chỉ báo thành công sau khi mật khẩu đã được lưu. Nếu request timeout, frontend không tự suy ra thành công; kiểm tra lại `hasPassword` trước khi hướng dẫn người dùng thử tiếp.

## Bảo mật và lỗi

- OTP và challenge ngẫu nhiên, có hạn dùng, một lần sử dụng; chỉ lưu hash có bảo vệ. Áp dụng giới hạn số lần nhập sai, số lần gửi và rate limit phía backend.
- Không cho challenge của user khác hoặc OTP thuộc luồng khác hoàn tất việc thêm mật khẩu. Không cho tài khoản bị khóa hoặc không hoạt động sử dụng chức năng.
- Kiểm tra chính sách bảo mật riêng cho Admin/MFA: không dùng luồng này để bỏ qua các yêu cầu xác thực mạnh hơn hiện có.
- Trả mã lỗi ổn định để frontend xử lý: chưa đăng nhập/hết phiên, OTP sai hoặc hết hạn, challenge không hợp lệ hoặc đã dùng, hết lượt thử, gửi quá nhanh, lỗi SMTP, mật khẩu không hợp lệ, tài khoản đã có mật khẩu và tài khoản không đủ điều kiện.
- Quy định rõ thời hạn OTP/challenge, cooldown, giới hạn và hành vi khi verify/resend bị timeout hoặc request lặp lại. Không tiết lộ phương thức đăng nhập của email tùy ý qua API công khai.

## Kiểm thử nghiệm thu

1. Tài khoản email/mật khẩu đã xác thực: đăng nhập mật khẩu; lần đầu dùng Google cùng email xác thực OTP để liên kết; sau đó cả hai cách đều đăng nhập vào cùng user.
2. Tài khoản Google mới: OTP Google thành công, đăng nhập; tùy chọn thêm mật khẩu bằng OTP mới; sau đó đăng nhập được bằng cả hai cách vào cùng user, giữ nguyên roles và dữ liệu.
3. Đăng ký bằng email đã thuộc tài khoản Google: không tạo user thứ hai, không thay đổi tài khoản hoặc mật khẩu.
4. OTP sai, hết hạn, đã dùng, sai user/sai mục đích hoặc vượt giới hạn: không lưu mật khẩu. Gửi lại, lỗi SMTP, timeout và challenge hết hạn được xử lý theo contract đã chốt.
5. Tài khoản đã có mật khẩu, bị khóa hoặc request đồng thời/lặp lại: không ghi đè mật khẩu và không bỏ qua kiểm tra bảo mật.
6. Các luồng đăng ký, OTP email, đăng nhập mật khẩu, Google OTP và chính sách Admin hiện có không bị ảnh hưởng.

## Bàn giao cho frontend

Cung cấp contract chính thức gồm endpoint, request/response, `hasPassword`, mã lỗi, các giới hạn OTP, chính sách tài khoản đủ điều kiện và cách xử lý SMTP/timeout. Thông báo khi backend và migration nếu có đã sẵn sàng để frontend tích hợp và kiểm thử.
