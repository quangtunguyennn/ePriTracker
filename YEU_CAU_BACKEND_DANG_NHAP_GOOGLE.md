# Yêu cầu backend: đăng nhập Google và OTP

## Mục tiêu

- Lần đầu sử dụng Google với một tài khoản ePriTracker: xác thực OTP qua email trước khi đăng nhập.
- Những lần sau: xác thực Google và đăng nhập ngay, không yêu cầu OTP lại.
- Nếu email Google đã có tài khoản ePriTracker đăng ký bằng mật khẩu, cho phép liên kết sau khi xác thực OTP, thay vì luôn trả lỗi email đã tồn tại. Không tạo tài khoản trùng, không đổi mật khẩu hoặc quyền của tài khoản cũ.
- Trạng thái đã xác thực phải được lưu ở backend, áp dụng trên mọi thiết bị; không dựa vào localStorage của frontend.

## Hiện trạng

`POST /api/auth/google` kiểm tra Google ID token, tìm user theo `GoogleSubject`; nếu chưa thấy mà email đã tồn tại thì trả `409`. Nếu email chưa tồn tại, backend tạo user với `EmailVerified = true` và cấp JWT ngay, không có OTP. Cùng `GoogleSubject` đã lưu thì đăng nhập được.

OTP hiện tại phục vụ đăng ký bằng mật khẩu: `verify-email` và `resend-verification` chỉ xử lý user có `EmailVerified = false`. Vì vậy không thể dùng nguyên trạng cho việc liên kết Google với tài khoản email đã xác thực.

## Luồng đề xuất

1. Frontend gửi Google credential tới `POST /api/auth/google`. Backend xác thực chữ ký, issuer, audience, thời hạn, `sub`, email và `email_verified`; không tin dữ liệu email hoặc `sub` do frontend tự gửi.
2. Nếu `sub` đã liên kết và đã hoàn tất bước OTP Google, kiểm tra trạng thái tài khoản rồi cấp JWT ứng dụng và roles như hiện tại.
3. Nếu `sub` chưa liên kết:
   - Email chưa tồn tại: bắt đầu xác thực OTP cho tài khoản Google mới.
   - Email đã tồn tại và chưa liên kết Google: bắt đầu OTP để xác nhận liên kết với chính tài khoản đó.
   - Email đã liên kết với `sub` Google khác: từ chối, không tự ghi đè hay chuyển liên kết.
4. Chỉ sau khi OTP hợp lệ, backend tạo hoặc liên kết tài khoản một cách atomic, lưu trạng thái hoàn tất OTP Google và cấp JWT. OTP sai, hết hạn hoặc gửi email thất bại không được cấp JWT hay hoàn tất liên kết.
5. Đăng nhập lại bằng cùng Google sau khi hoàn tất: cấp JWT ngay. Việc kiểm tra Google credential vẫn bắt buộc ở mỗi lần đăng nhập mới.

Việc cho phép OTP email liên kết tài khoản mật khẩu là một chính sách xác thực: cần kiểm tra chính sách bảo mật hiện tại, đặc biệt với tài khoản có quyền cao hoặc có MFA. Nếu không cho phép phương thức này với một nhóm tài khoản, yêu cầu xác thực bổ sung trước khi liên kết; không âm thầm bỏ qua bảo vệ sẵn có.

## Hợp đồng API đề xuất

Có thể thống nhất tên và mã trạng thái khác với frontend, nhưng cần trả kết quả phân biệt rõ:

### `POST /api/auth/google`

Request giữ nguyên:

```json
{ "credential": "<Google ID token>" }
```

Đã hoàn tất OTP Google: trả `200` và giữ response hiện tại:

```json
{ "token": "<application JWT>", "userRoles": ["User"] }
```

Cần OTP: trả `200` với trạng thái riêng, không có JWT:

```json
{ "status": "otp_required", "challengeId": "<opaque challenge>", "maskedEmail": "u***@example.com" }
```

`challengeId` phải là giá trị ngẫu nhiên khó đoán, ngắn hạn, gắn phía server với Google `sub`, email, mục đích và tài khoản dự kiến. Nó không phải access token và không được dùng để truy cập API yêu cầu đăng nhập. Không đưa Google credential, OTP hoặc JWT vào URL hay log.

### `POST /api/auth/google/verify`

```json
{ "challengeId": "<opaque challenge>", "code": "123456" }
```

Thành công: trả `{ "token": "...", "userRoles": ["User"] }`. OTP không hợp lệ, hết hạn, đã dùng, challenge hết hạn hoặc vượt số lần thử: trả lỗi rõ ràng, không cấp token. Việc tiêu thụ OTP/challenge và tạo hoặc liên kết user phải an toàn khi gửi đồng thời.

### `POST /api/auth/google/resend`

```json
{ "challengeId": "<opaque challenge>" }
```

Gửi lại OTP cho challenge hợp lệ, áp dụng cooldown và giới hạn tần suất. Nếu SMTP lỗi, trả lỗi có thể xử lý và cho phép thử lại an toàn; không báo gửi thành công khi gửi thất bại. Thống nhất với frontend cách khôi phục khi challenge hết hạn, ví dụ bắt đầu lại bằng Google.

API hiện có cho đăng ký, xác thực email và đăng nhập mật khẩu phải tiếp tục hoạt động. Nếu thay đổi contract nào, cập nhật tài liệu API và thông báo frontend trước khi triển khai.

## An toàn dữ liệu và tương thích

- OTP tạo bằng nguồn ngẫu nhiên mật mã, chỉ lưu hash có bảo vệ; có hạn dùng, giới hạn số lần nhập, cooldown gửi lại và rate limit. Không log mã OTP, Google credential, challenge hoặc JWT.
- Gắn OTP với challenge và mục đích Google; OTP đăng ký thông thường không được dùng thay cho OTP liên kết và ngược lại. Không cho phép frontend chọn lại email/user sau khi challenge được tạo.
- Chuẩn hóa email nhất quán với hệ thống hiện tại; đảm bảo duy nhất cho email và Google `sub`, xử lý tranh chấp đồng thời mà không tạo user trùng hoặc liên kết sai.
- Tài khoản không hoạt động/bị khóa không được nhận token hoặc liên kết để vượt qua trạng thái khóa.
- Giữ nguyên user ID, dữ liệu, roles và mật khẩu của tài khoản hiện có. Không tự gộp hai tài khoản đã tồn tại.
- Tài khoản Google đã liên kết từ trước: đề xuất coi là đã hoàn tất để người dùng đã đăng nhập trước đây tiếp tục đăng nhập không cần OTP. Cần xác nhận chính sách này trước khi viết migration; nếu yêu cầu OTP cả với tài khoản cũ thì phải có bước chuyển đổi rõ ràng.
- Chuẩn bị migration và xử lý an toàn các đăng nhập dở dang, OTP hết hạn, lỗi gửi email và request được gửi lặp lại.

## Kiểm thử nghiệm thu

1. Google mới → nhận OTP → nhập đúng → tạo đúng một user và nhận JWT; đăng nhập lần sau không cần OTP, kể cả trên thiết bị khác.
2. Email đã đăng ký bằng mật khẩu → OTP đúng → liên kết vào user cũ, giữ dữ liệu, mật khẩu và roles; lần sau Google đăng nhập ngay.
3. Google đã liên kết từ trước → đăng nhập thành công theo chính sách tương thích đã chọn.
4. OTP sai, hết hạn, đã dùng, vượt số lần thử; gửi lại quá sớm; challenge hết hạn; SMTP lỗi: không cấp JWT hay liên kết sai.
5. Credential Google sai, hết hạn, sai audience hoặc email chưa được Google xác thực: từ chối.
6. Email đã liên kết Google `sub` khác, tài khoản bị khóa và các request đồng thời/lặp lại: không chiếm tài khoản, không tạo bản ghi trùng.
7. Đăng ký bằng mật khẩu, OTP đăng ký và đăng nhập mật khẩu vẫn hoạt động như cũ.

## Bàn giao cho frontend

Cung cấp contract chính thức gồm endpoint, request/response, mã lỗi, thời hạn OTP/challenge, cooldown, số lần thử, cách xử lý lỗi SMTP và chính sách tài khoản Google cũ. Frontend sẽ cập nhật luồng Google và màn hình OTP sau khi contract được thống nhất.
