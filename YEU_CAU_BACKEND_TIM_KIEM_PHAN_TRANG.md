# Yêu cầu backend: tìm kiếm sự kiện và phân trang

> Cập nhật: frontend đã chuyển sang hợp đồng API phân trang mới do backend cung cấp. Các mục dưới đây lưu lại hiện trạng và đề xuất trước khi tích hợp; hợp đồng backend mới là nguồn chính xác cho các route, tham số và hành vi hiện tại.

## Hiện trạng frontend trước khi tích hợp

Kiểm tra mã frontend, không khẳng định trạng thái triển khai bên backend:

| Danh sách | Hiện tại |
|---|---|
| Sản phẩm theo dõi tại Price Tracker | Chưa có phân trang. `GET /api/product/all` trả mảng; frontend gửi `search`, sau đó tự lọc cửa hàng, trạng thái giá, tình trạng hàng và sắp xếp toàn bộ kết quả. |
| Sự kiện đã xuất bản | Chưa có phân trang. `GET /api/Event/getPublishedEvents` trả mảng; frontend tìm theo tên trên mảng đã tải, có hỗ trợ không dấu. |
| Sản phẩm trong một sự kiện | Chưa có phân trang. `GET /api/Event/getLiveEventProducts/{eventId}` trả mảng; frontend tự tìm theo tên sản phẩm trên mảng đã tải. |

Chi tiết sự kiện còn tải toàn bộ danh sách sự kiện để tìm thông tin một sự kiện. Do đó không thể chỉ thay mảng bằng một trang mà không cập nhật frontend và API lấy thông tin sự kiện.

## Hợp đồng phân trang đề xuất

Áp dụng cho cả ba danh sách, với tên endpoint có thể thống nhất lại trước khi triển khai:

- Nhận `page` (số nguyên, bắt đầu từ 1, mặc định 1), `pageSize` (mặc định 20, tối đa 100) và các tham số tìm kiếm/lọc tương ứng. Giá trị không hợp lệ trả `400` kèm `{ "message": "..." }`, không tự báo thành công.
- Chỉ lọc dữ liệu được phép xem, sau đó tìm kiếm, lọc, sắp xếp ổn định, tính `total`, rồi mới lấy trang. Không tìm/lọc/sắp xếp chỉ trong một trang.
- Trả `200` với cấu trúc:

```json
{
  "items": [],
  "page": 1,
  "pageSize": 20,
  "total": 0
}
```

`total` là tổng kết quả sau tìm kiếm và lọc nhưng trước phân trang. Trang vượt quá cuối trả `items: []` và `total` thực tế; trang rỗng vẫn trả `200`. Thứ tự phải ổn định, có khóa ID duy nhất làm tiêu chí phụ để hạn chế trùng hoặc thiếu giữa các trang. Dữ liệu thay đổi giữa các request vẫn có thể làm lệch phân trang offset.

**Tương thích:** frontend hiện tại và có thể cả client khác đang mong đợi mảng. Đề xuất endpoint phân trang mới hoặc phiên bản API mới; giữ endpoint cũ và cấu trúc mảng cho đến khi các client đã chuyển. Không âm thầm đổi response hiện tại. Các DTO trong `items` giữ những trường đang được frontend sử dụng.

## 1. Sản phẩm theo dõi

Đề xuất endpoint phân trang cho `GET /api/product/all`:

| Tham số | Giá trị |
|---|---|
| `search` | Tên sản phẩm, không bắt buộc; giữ hành vi tìm kiếm hiện tại của backend. |
| `store` | `all`, `Tiki`, `CellphoneS`, `HACOM`, `GearVN`. |
| `priceStatus` | `all`, `target-reached`, `below-initial`, `above-initial`, `target-set`, `target-unset`. |
| `availability` | `all`, `in-stock`, `out-of-stock`, `delisted`. |
| `sort` | `default`, `price-asc`, `price-desc`, `updated`, `biggest-drop`. |

Giá hợp lệ là số hữu hạn lớn hơn 0. `target-reached`: giá gần nhất và giá mục tiêu hợp lệ, giá gần nhất không lớn hơn mục tiêu; `below-initial`/`above-initial`: cả giá gần nhất và ban đầu hợp lệ và so sánh nghiêm ngặt; `target-set`/`target-unset`: dựa trên tính hợp lệ của giá mục tiêu. `delisted` ưu tiên hơn trạng thái kho; `in-stock` và `out-of-stock` chỉ khớp giá trị kho tương ứng khi chưa bị gỡ bán, không gộp trạng thái kho không xác định.

Lọc cửa hàng phải tương đương nhận diện hostname URL sản phẩm hiện tại, không khớp chuỗi tùy ý trong đường dẫn hay query. Sắp xếp giá theo giá gần nhất; `updated` theo `lastUpdatedAt` giảm dần; `biggest-drop` theo mức giảm tuyệt đối `initialPrice - latestPrice` giảm dần, chỉ tính sản phẩm có giá hợp lệ và thực sự giảm. Giá/ngày không hợp lệ và sản phẩm không giảm khi sắp xếp `biggest-drop` nằm cuối. Thứ tự mặc định cần ổn định.

API phải yêu cầu xác thực và chỉ trả sản phẩm của người dùng hiện tại. Ngoài `total` sau lọc, trả thêm `hasTrackedProducts` (boolean: người dùng có bất kỳ sản phẩm theo dõi nào **trước** tìm kiếm/lọc) để phân biệt danh sách thực sự rỗng với không có kết quả. Sau khi thêm/xóa, frontend sẽ tải lại trang và nếu trang hiện tại vượt cuối thì chuyển về trang cuối hợp lệ. Không trả dữ liệu của người dùng khác.

## 2. Danh sách sự kiện

- Đề xuất API danh sách phân trang tương ứng `GET /api/Event/getPublishedEvents`, công khai và chỉ trả sự kiện đã xuất bản theo quy tắc hiện hành.
- Nhận `search` tùy chọn để tìm chuỗi con theo `title`, không phân biệt chữ hoa/thường và dấu tiếng Việt, gồm cả `đ`/`Đ` ↔ `d`/`D`. Chuẩn hóa Unicode tổ hợp và dựng sẵn nhất quán; bỏ khoảng trắng đầu/cuối từ khóa. Ví dụ `dai tiec dien may` phải tìm được `Đại tiệc điện máy`; tìm có dấu cũng phải tìm được tiêu đề không dấu.
- Không có `search` hoặc `search` rỗng: trả toàn bộ sự kiện đủ điều kiện theo từng trang. `total` phải phản ánh kết quả tìm kiếm trên toàn bộ danh sách.
- Cần API công khai lấy **một** sự kiện theo `eventId`, ví dụ `GET /api/Event/{eventId}`; trả các trường hiện dùng cho tiêu đề, sàn, ảnh và thời gian kết thúc. Không trả sự kiện chưa xuất bản; trả `404` khi không tồn tại hoặc không được công khai. Frontend sẽ dùng API này thay vì tải toàn bộ danh sách để tìm sự kiện.

## 3. Sản phẩm trong sự kiện

- Đề xuất API phân trang tương ứng `GET /api/Event/getLiveEventProducts/{eventId}`, công khai và tuân theo cùng quy tắc hiển thị sự kiện hiện hành.
- Nhận `search` tùy chọn để tìm theo `productName` trên toàn bộ sản phẩm của sự kiện trước khi phân trang; giữ tối thiểu hành vi tìm chuỗi con không phân biệt hoa/thường hiện tại. Nếu bổ sung tìm không dấu, áp dụng cùng quy tắc chuẩn hóa như tìm sự kiện.
- Giữ nguyên thông tin sản phẩm frontend đang dùng (`productId`, `productName`, `imageURL`, `productLink`, `initialPrice`, `latestPrice`, `desc`).
- Phân biệt danh sách rỗng thành công với dữ liệu chưa sẵn sàng: giữ HTTP `503` và thông báo khi sản phẩm còn đang tải từ sàn để frontend tiếp tục cơ chế thử lại hiện tại. Không biến lỗi thành mảng rỗng thành công.

## Kiểm thử và phối hợp triển khai dự kiến

- Kiểm tra trang đầu, trang cuối, trang vượt cuối, `page`/`pageSize` sai, không có kết quả và tổng số chính xác; dữ liệu trùng tiêu chí sắp xếp vẫn có thứ tự ổn định.
- Kiểm tra tìm kiếm không dấu/có dấu, chữ hoa/thường, `đ`, Unicode tổ hợp, khoảng trắng và kết quả nằm ngoài trang đầu; kiểm tra kết hợp tìm kiếm, lọc và sắp xếp trên toàn bộ tập dữ liệu.
- Kiểm tra giới hạn theo tài khoản, sự kiện chưa công khai, API chi tiết `404`, lỗi `503` đang tải, và thêm/xóa sản phẩm ở trang cuối.
- Sau khi thống nhất và triển khai backend, frontend cần chuyển sang API phân trang, gửi toàn bộ điều kiện liên quan, đặt lại trang khi tìm/lọc thay đổi, bỏ lọc/sắp xếp cục bộ trên từng trang và thêm điều khiển phân trang. Tìm kiếm sự kiện hiện tại vẫn thực hiện ở frontend cho đến khi tích hợp API mới.
