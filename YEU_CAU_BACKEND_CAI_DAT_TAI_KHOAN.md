# Yêu cầu backend: cập nhật tài khoản và đổi mật khẩu

## Mục tiêu

- Cho người dùng đã đăng nhập cập nhật `firstName`, `lastName` của chính tài khoản.
- Cho tài khoản **đã có mật khẩu** đổi mật khẩu: phải kiểm tra mật khẩu hiện tại và xác thực OTP gửi đến email tài khoản. Chỉ báo thành công sau khi OTP hợp lệ và mật khẩu mới đã được lưu.
- Sau khi đổi thành công, **đăng xuất tất cả thiết bị**, kể cả phiên thực hiện thao tác; người dùng đăng nhập lại.
- Giữ nguyên luồng thêm mật khẩu lần đầu cho tài khoản Google chưa có mật khẩu. Không thay đổi email, quên/đặt lại mật khẩu, liên kết Google hay giao diện admin trong phạm vi này.

Các endpoint, mã trạng thái và JSON dưới đây là **hợp đồng đề xuất**, chưa phải API đã tồn tại. Backend xác nhận hợp đồng và chính sách trước khi frontend tích hợp.

## Hiện trạng đã kiểm tra

- Frontend `/settings` hiện chỉ cho tài khoản Google đủ điều kiện **thêm mật khẩu lần đầu** bằng OTP. Với `hasPassword: true`, trang chỉ thông báo đã có mật khẩu; chưa có form đổi mật khẩu hoặc sửa tên.
- `GET /api/auth/me` hiện trả `userName`, `userEmail`, `roles`, `hasPassword`. Tên hiển thị `userName` được ghép từ `FirstName` và `LastName`; frontend dùng trường này ở menu và avatar. API hiện chưa trả hai trường tên riêng.
- Entity user và DTO đăng ký đang giới hạn mỗi phần tên tối đa 50 ký tự. Chưa thấy API để user tự cập nhật hai trường này.
- Backend đã có `/api/auth/password/setup`, `/resend`, `/verify` cho việc thêm mật khẩu lần đầu. Luồng này không ghi đè mật khẩu đã có, yêu cầu email đã xác thực, tài khoản đang hoạt động và Google liên kết; hiện không cho Admin sử dụng.
- Luồng thêm mật khẩu hiện dùng OTP sáu chữ số, hạn mã 10 phút, challenge 20 phút, tối đa 5 lần gửi và 5 lần nhập sai, cooldown gửi 1 phút. Đây là hiện trạng của luồng **setup**; các giá trị cho luồng đổi mật khẩu bên dưới là đề xuất cần backend xác nhận.
- JWT hiện được kiểm tra chữ ký, thời hạn và trạng thái hoạt động của user; chưa có kiểm tra phiên bản mật khẩu/phiên để thu hồi JWT khi đổi mật khẩu. Hub thông báo có registry ngắt kết nối theo user trong một tiến trình.

## Yêu cầu chung

- Mọi API mới yêu cầu `Authorization: Bearer <JWT ứng dụng>` hợp lệ. Backend lấy user ID từ claim của JWT, không nhận user ID hoặc email đích do client chọn; chỉ xử lý tài khoản còn hoạt động.
- Áp dụng cho người dùng thông thường; không mở rộng hoặc làm suy yếu chính sách bảo mật riêng của Admin. Backend cần xác nhận rõ quyền cho tài khoản có đồng thời role `User` và `Admin`.
- Không trả mật khẩu, hash, OTP hoặc dữ liệu nhạy cảm trong response; không log request body, mật khẩu, OTP, JWT hoặc challenge. Chỉ dùng HTTPS.
- Trả `code` ổn định để frontend xử lý, `message` có thể bản địa hóa theo `Accept-Language`. Không dựa vào nội dung `message` để xác định kết quả.

## 1. Đọc và cập nhật họ tên

### Đọc thông tin

Mở rộng `GET /api/auth/me` bằng hai trường, **không xóa hoặc đổi nghĩa các trường hiện có**:

```json
{
  "userName": "An Nguyen",
  "userEmail": "an@example.com",
  "roles": ["User"],
  "hasPassword": true,
  "firstName": "An",
  "lastName": "Nguyen"
}
```

`firstName` và `lastName` phải là hai giá trị thực tế được lưu, không yêu cầu frontend tách `userName`. `userName` tiếp tục phản ánh hai giá trị đã lưu theo quy tắc hiện tại.

### Cập nhật

```http
PATCH /api/auth/me
Authorization: Bearer <JWT>
Content-Type: application/json
```

```json
{ "firstName": "An", "lastName": "Nguyen" }
```

- Cả hai trường bắt buộc là chuỗi không rỗng sau khi bỏ khoảng trắng đầu/cuối, tối đa 50 ký tự mỗi trường, tương thích với ràng buộc backend hiện tại. Hỗ trợ Unicode, dấu tiếng Việt và tên nhiều từ; không tự chuyển hoa/thường hoặc ép chỉ nhận chữ ASCII.
- Chỉ cập nhật hai trường tên, không cho cập nhật `userId`, email, mật khẩu, roles, trạng thái hoặc liên kết Google qua endpoint này. Dữ liệu không hợp lệ trả `400` và không cập nhật một phần.
- Lưu thành công trả `200` cùng **đầy đủ shape của `/api/auth/me`** như trên, gồm tên đã chuẩn hóa và `userName` mới. Lần `GET /api/auth/me` kế tiếp cũng phải phản ánh dữ liệu đã lưu.
- Không tạo user mới, không thay đổi sản phẩm, thông báo hoặc phương thức đăng nhập. Tên do người dùng sửa không bị ghi đè khi đăng nhập Google sau đó.
- Frontend sẽ đồng bộ lại tên hiển thị trong navbar/menu sau khi nhận response; không cần đổi JWT chỉ để sửa tên.

## 2. Đổi mật khẩu bằng mật khẩu hiện tại và OTP

### Luồng và điều kiện

1. Người dùng có mật khẩu nhập **mật khẩu hiện tại** và yêu cầu gửi OTP.
2. Backend kiểm tra mật khẩu hiện tại, điều kiện tài khoản và giới hạn gửi; chỉ gửi OTP tới email đã xác thực đang gắn với tài khoản. Không lưu mật khẩu mới ở bước này.
3. Người dùng nhập OTP và mật khẩu mới. Backend kiểm tra lại tài khoản, challenge, OTP và trạng thái mật khẩu, rồi lưu mật khẩu mới và thu hồi mọi phiên trong cùng kết quả giao dịch.
4. Chỉ response hoàn tất thành công mới cho phép frontend hiển thị đã đổi mật khẩu; sau đó frontend xóa thông tin đăng nhập và chuyển sang đăng nhập lại.

Tài khoản Google chưa có mật khẩu tiếp tục dùng `/password/setup` hiện có; không cho luồng đổi mật khẩu bỏ qua mật khẩu hiện tại. Tài khoản có cả Google và mật khẩu có thể đổi mật khẩu, không mất liên kết Google.

### Bắt đầu và gửi OTP

```http
POST /api/auth/password/change
Authorization: Bearer <JWT>
Content-Type: application/json
```

```json
{ "currentPassword": "<mật khẩu hiện tại>" }
```

Sau khi xác thực đúng và gửi mã thành công:

```json
{
  "status": "otp_required",
  "challengeId": "<opaque challenge>",
  "maskedEmail": "a***@example.com"
}
```

- Mật khẩu hiện tại sai: `400` với `code: "invalid_current_password"`; không tạo challenge có thể sử dụng, không gửi OTP. Giới hạn thử mật khẩu sai theo tài khoản và IP.
- Challenge gắn với user, email đã xác thực, mục đích **password change** và phiên bản thông tin xác thực tại thời điểm kiểm tra mật khẩu. Nếu thông tin này thay đổi trước verify, challenge không còn hiệu lực; không cần giữ mật khẩu hiện tại trong frontend sau bước này.
- Đề xuất `challengeId` 43 ký tự base64url như luồng setup hiện tại; đủ ngẫu nhiên, chỉ dùng tạm trong bộ nhớ frontend, không đưa vào URL.

### Gửi lại OTP

```http
POST /api/auth/password/change/resend
Authorization: Bearer <JWT>
Content-Type: application/json
```

```json
{ "challengeId": "<opaque challenge>" }
```

Thành công: `200 { "status": "otp_sent" }`. Không yêu cầu nhập lại mật khẩu hiện tại trong cùng challenge. OTP mới thay thế OTP cũ; sau khi gửi lại thành công, OTP trước đó không được sử dụng.

### Xác thực và hoàn tất

```http
POST /api/auth/password/change/verify
Authorization: Bearer <JWT>
Content-Type: application/json
```

```json
{
  "challengeId": "<opaque challenge>",
  "code": "012345",
  "newPassword": "<mật khẩu mới>"
}
```

- `code` là chuỗi sáu chữ số, giữ số `0` đầu. Mật khẩu mới hợp lệ khi dài 8–256 ký tự và không toàn khoảng trắng, giống chính sách setup hiện tại; không tự `trim` mật khẩu.
- Trong một giao dịch, backend kiểm tra challenge đúng user/mục đích/email, chưa dùng, chưa hết hạn, còn lượt thử; kiểm tra OTP và phiên bản thông tin xác thực chưa thay đổi; hash bằng cơ chế mật khẩu hiện có; lưu mật khẩu mới, tiêu thụ challenge và thu hồi toàn bộ phiên. Không lưu plaintext.
- OTP sai/hết hạn, mật khẩu không hợp lệ, challenge không hợp lệ/đã dùng, tài khoản không đủ điều kiện hay lỗi giao dịch: **không đổi mật khẩu và không thu hồi phiên**. OTP sai hợp lệ về định dạng phải bị tính vào giới hạn số lần thử.
- Kiểm tra và cập nhật phải an toàn khi hai request verify, resend hoặc đổi mật khẩu chạy đồng thời: tối đa một verify thành công; OTP cũ không được dùng sau resend thành công; challenge bắt đầu trước một lần đổi mật khẩu thành công không được ghi đè mật khẩu sau đó.
- Khi transaction đã commit thành công, trả `200 { "status": "password_changed" }`, không trả JWT mới. Request đang hoàn tất được phép nhận response này; tất cả request dùng JWT cũ sau đó phải bị từ chối.
- Sau thành công, mật khẩu mới đăng nhập được; mật khẩu cũ không còn đăng nhập được. Giữ nguyên user ID, email, roles, dữ liệu và liên kết Google.

## 3. Thu hồi phiên và realtime

- Vô hiệu hóa **mọi JWT đã cấp trước lần đổi mật khẩu**, không chỉ xóa token trong trình duyệt. Mỗi API có bảo vệ phải từ chối JWT cũ sau khi transaction hoàn tất; tài khoản đăng nhập lại được cấp JWT mới hợp lệ.
- Có thể dùng phiên bản xác thực trên user và claim tương ứng, kiểm tra trong `OnTokenValidated`. Nếu dùng cách này, tăng phiên bản cùng transaction đổi mật khẩu; không tăng chỉ vì đăng nhập rehash mật khẩu cũ. Thiết kế migration và chính sách JWT không có claim để tránh làm hỏng client hiện tại hoặc cho token cũ vượt qua thu hồi sau lần đổi mật khẩu.
- Ngắt các kết nối SignalR đang mở của user sau commit; JWT cũ không được kết nối lại. Nếu chạy nhiều instance, cơ chế thu hồi/ngắt kết nối phải có hiệu lực trên mọi instance, không chỉ registry trong bộ nhớ của một instance.
- Backend cần xác nhận hành vi với phiên được cấp trong lúc đổi mật khẩu, request đang chạy đồng thời và lỗi ngắt kết nối realtime; không báo đã thu hồi toàn bộ phiên khi chưa bảo đảm được điều đó.

## 4. OTP, giới hạn và lỗi

Đề xuất tương tự luồng setup hiện tại: OTP 6 chữ số hết hạn sau tối đa 10 phút; challenge tối đa 20 phút; tối đa 5 lần gửi **kể cả lần đầu**, 5 lần nhập sai và ít nhất 1 phút giữa các lần gửi. OTP không có hiệu lực quá hạn challenge. Backend xác nhận các con số và cách trả thời gian còn lại để frontend hiển thị chính xác.

- OTP sinh bằng bộ sinh ngẫu nhiên an toàn, dùng một lần, được lưu dạng hash có khóa/bảo vệ; challenge và OTP của đăng ký, Google, setup và change không dùng thay cho nhau. Không để gửi lại reset số lần nhập sai hoặc né giới hạn bằng cách bắt đầu lại liên tục.
- Giới hạn theo tài khoản và IP cho cả start, resend, verify và thử mật khẩu hiện tại; đảm bảo restart hoặc nhiều instance không làm mất giới hạn.
- Email OTP ghi rõ mục đích **đổi mật khẩu**, thời hạn và hướng dẫn bỏ qua/liên hệ hỗ trợ nếu không yêu cầu; theo thông lệ email song ngữ Anh–Việt hiện tại. Không bao gồm mật khẩu, JWT hoặc challenge.
- `503 email_unavailable` chỉ báo lỗi gửi, không được trả `otp_sent` giả. Backend phải phân biệt thất bại gửi chắc chắn với kết quả không xác định do timeout/mất kết nối; quy định rõ OTP/challenge nào còn hiệu lực cho từng trường hợp, bảo đảm không có hai OTP cùng hợp lệ. Frontend không tự khẳng định mã cũ hay mã mới còn hiệu lực khi trạng thái chưa rõ.
- Timeout hoặc mất response tại `verify` là **chưa rõ kết quả**. Vì đổi thành công làm JWT cũ mất hiệu lực và `hasPassword` vốn đã là `true`, frontend không được dùng `hasPassword` hoặc riêng lỗi `401` để kết luận đã đổi. Hướng dẫn đăng nhập lại bằng mật khẩu mới; nếu không đăng nhập được, người dùng có thể thử mật khẩu cũ và bắt đầu lại sau khi đăng nhập. Không tự gửi lại verify hoặc lưu mật khẩu.

Đề xuất response lỗi `{ "code": "...", "message": "..." }`:

| HTTP | `code` | Cách frontend xử lý |
|---|---|---|
| 400 | `invalid_input` | Hiển thị lỗi trường; với sửa tên có thể kèm `errors` theo tên trường. |
| 400 | `invalid_current_password` | Báo mật khẩu hiện tại không đúng. |
| 400 | `invalid_password` | Yêu cầu sửa mật khẩu mới; challenge vẫn sử dụng được nếu chưa hết hạn. |
| 400 | `invalid_otp` | Báo OTP không đúng hoặc OTP hết hạn; cho thử lại nếu còn lượt. |
| 400 | `challenge_expired` | Challenge sai, hết hạn, đã dùng hoặc không còn hợp lệ; bắt đầu lại. |
| 400 | `attempts_exceeded` | Ngừng thử cho đến khi được phép bắt đầu lại. |
| 401 | `invalid_session` | Đăng nhập lại; kể cả khi JWT đã bị thu hồi. |
| 403 | `account_unavailable` / `not_eligible` | Tài khoản không hoạt động, email chưa xác thực hoặc không đủ điều kiện. |
| 409 | `password_not_set` / `credentials_changed` / `concurrent_request` | Mật khẩu chưa có hoặc trạng thái đã thay đổi; làm mới trạng thái, không kết luận đổi thành công. |
| 429 | `rate_limited` | Chờ trước khi thử; trả `Retry-After` khi biết được. |
| 503 | `email_unavailable` / `delivery_uncertain` | Báo không gửi được hoặc chưa xác định gửi; làm theo quy định trạng thái OTP mà backend công bố. |

Middleware xác thực/rate limit có thể trả response khác trước khi vào controller; backend cần thống nhất hoặc thông báo rõ shape thực tế để frontend không nhầm lỗi với thành công.

## 5. Kiểm thử nghiệm thu

1. User sửa tên Unicode/hai từ, đọc lại `/me`, navbar dùng `userName` mới; không đổi email, roles hoặc user khác. Rỗng, quá 50 ký tự, thiếu trường và payload thừa không làm cập nhật ngoài phạm vi.
2. Mật khẩu hiện tại sai không gửi OTP, không đổi mật khẩu; rate limit có hiệu lực. User chưa có mật khẩu không dùng luồng đổi; luồng setup Google hiện có vẫn hoạt động.
3. Sai OTP, OTP quá hạn, challenge hết hạn/đã dùng, sai user/sai mục đích, tài khoản bị vô hiệu hóa hoặc email thay đổi: không đổi mật khẩu. OTP bắt đầu bằng `0` hợp lệ được xử lý đúng.
4. Gửi lại thành công vô hiệu OTP cũ; hết lượt, cooldown, lỗi SMTP và trạng thái gửi không xác định tuân thủ contract. Chạy đồng thời verify/resend, hai verify và hai lần đổi: không có ghi đè ngoài ý muốn hoặc thành công hai lần.
5. Đổi thành công: mật khẩu cũ thất bại, mật khẩu mới thành công; Google liên kết vẫn đăng nhập được. Hai JWT và kết nối realtime trước khi đổi đều bị vô hiệu, JWT sau khi đăng nhập lại dùng được.
6. Timeout/mất response sau commit không làm frontend báo thành công hoặc tự verify lại; người dùng có đường đăng nhập lại rõ ràng. Kiểm tra cả trường hợp lỗi trước commit.
7. Kiểm tra migration và JWT cũ, request đồng thời, nhiều instance nếu triển khai nhiều instance; không làm hỏng đăng ký, đăng nhập, xác thực email, Google OTP và password setup.

## Bàn giao cho frontend

Backend cung cấp contract chính thức, quy tắc validate tên/mật khẩu, giới hạn OTP, trạng thái gửi khi SMTP/timeout, chính sách Admin, chính sách JWT cũ và các bước migration/deploy. Thông báo khi API sẵn sàng để frontend tích hợp; tài liệu này không có nghĩa chức năng đã được triển khai.
