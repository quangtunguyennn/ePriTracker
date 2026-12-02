# Yêu cầu tính năng Blog công nghệ và import JSON

## 1. Mục tiêu

Cho phép admin tạo, chỉnh sửa và xuất bản bài viết công nghệ. Admin có thể import một file JSON theo mẫu để tạo bài viết nhanh; nội dung bài được ghép từ các khối có thể sắp xếp tự do, trong đó ảnh minh họa có thể nằm xen kẽ ở bất kỳ vị trí nào.

## 2. Quyết định phạm vi

- Một file JSON hợp lệ tạo một bài viết.
- Chỉ hỗ trợ JSON theo schema được mô tả ở tài liệu này; không tự sinh bài viết từ JSON tùy ý.
- Bài import thành công luôn ở trạng thái **Nháp**. Import không được tự xuất bản, kể cả khi file có trường `status`.
- Admin cần xem trước và xác nhận lưu nháp sau khi import.
- Thứ tự phần thân bài được quyết định duy nhất bởi thứ tự phần tử trong mảng `blocks`.
- Ảnh trong JSON được tham chiếu bằng URL HTTPS hoặc `assetId` của ảnh đã tải lên hệ thống. Không hỗ trợ đường dẫn file cục bộ hoặc ảnh nhúng dạng base64 trong v1.
- Nội dung bài không tự dịch. `language` chỉ khai báo ngôn ngữ của bài viết.

## 3. Vai trò và luồng sử dụng

### Admin

1. Mở mục **Blog** trong trang quản trị.
2. Chọn import JSON và tải lên file `.json`.
3. Hệ thống kiểm tra schema, các trường bắt buộc, URL ảnh và kiểu dữ liệu.
4. Admin xem trước bài viết theo đúng thứ tự các khối; lỗi được hiển thị kèm đường dẫn trường, ví dụ `blocks[2].alt`.
5. Admin có thể sửa tiêu đề, slug, mô tả, danh mục, thẻ và nội dung trước khi lưu.
6. Chọn **Lưu nháp**. Bài được lưu ở trạng thái nháp và chưa xuất hiện công khai.
7. Admin có thể mở bản xem trước, chỉnh sửa, xuất bản hoặc chuyển bài đã xuất bản về nháp.

### Người đọc

- Xem danh sách bài đã xuất bản tại `/blog`.
- Mở bài tại `/blog/:slug`.
- Chỉ bài ở trạng thái đã xuất bản mới được trả về bởi API công khai.
- Nội dung, hình ảnh, chú thích và tiêu đề được hiển thị theo đúng thứ tự block đã lưu.

## 4. Định dạng JSON

Ví dụ file hợp lệ:

```json
{
  "schemaVersion": 1,
  "language": "vi",
  "title": "Cách chọn laptop phù hợp cho lập trình",
  "slug": "cach-chon-laptop-lap-trinh",
  "excerpt": "Các tiêu chí quan trọng khi chọn laptop phục vụ học tập và lập trình.",
  "category": "Laptop",
  "tags": ["laptop", "lập trình", "hướng dẫn"],
  "coverImage": {
    "url": "https://cdn.example.com/blog/laptop-cover.webp",
    "alt": "Laptop đặt trên bàn làm việc"
  },
  "blocks": [
    {
      "type": "heading",
      "level": 2,
      "text": "Bắt đầu từ nhu cầu sử dụng"
    },
    {
      "type": "paragraph",
      "text": "Hãy xác định công việc và phần mềm bạn thường sử dụng trước khi chọn cấu hình."
    },
    {
      "type": "image",
      "url": "https://cdn.example.com/blog/laptop-setup.webp",
      "alt": "Góc làm việc với laptop và màn hình rời",
      "caption": "Một thiết lập làm việc phổ biến cho lập trình viên."
    },
    {
      "type": "list",
      "style": "unordered",
      "items": ["Bộ nhớ RAM", "Dung lượng SSD", "Thời lượng pin"]
    },
    {
      "type": "quote",
      "text": "Chọn cấu hình theo nhu cầu thực tế thay vì chỉ dựa vào thông số cao nhất.",
      "attribution": "Ban biên tập"
    },
    {
      "type": "code",
      "language": "javascript",
      "code": "console.log('Hello, world!');"
    }
  ]
}
```

### Trường dữ liệu

| Trường | Bắt buộc | Quy tắc |
|---|---:|---|
| `schemaVersion` | Có | Số nguyên; v1 nhận giá trị `1`. |
| `language` | Có | Mã ngôn ngữ được hỗ trợ, trước mắt `vi` hoặc `en`. |
| `title` | Có | Chuỗi không rỗng; giới hạn độ dài do backend quy định và dùng thống nhất. |
| `slug` | Không | Nếu bỏ trống, hệ thống tạo từ tiêu đề; phải duy nhất sau chuẩn hóa. |
| `excerpt` | Có | Mô tả ngắn dùng trên danh sách blog và metadata. |
| `category` | Có | Tên hoặc ID danh mục đã tồn tại; không tự tạo danh mục ngoài ý muốn khi import. |
| `tags` | Không | Mảng chuỗi; chuẩn hóa khoảng trắng và loại bỏ tag trùng. |
| `coverImage` | Không | Đối tượng ảnh bìa gồm `url` hoặc `assetId`, và `alt`. |
| `blocks` | Có | Mảng không rỗng; giữ nguyên thứ tự phần tử khi lưu và hiển thị. |

### Loại block v1

- `heading`: `level` chỉ nhận `2` hoặc `3`; có `text`.
- `paragraph`: có `text` thuần.
- `image`: có đúng một trong `url` hoặc `assetId`; `alt` bắt buộc; `caption` tùy chọn.
- `list`: `style` là `ordered` hoặc `unordered`; `items` là mảng chuỗi không rỗng.
- `quote`: có `text`; `attribution` tùy chọn.
- `code`: có `code`; `language` tùy chọn.

Không nhận HTML tùy ý trong block. Nếu cần định dạng văn bản phong phú hơn, bổ sung block/schema có kiểm soát thay vì render HTML trực tiếp.

## 5. Yêu cầu giao diện

### Admin

- Có mục Blog trong menu quản trị, bao gồm danh sách, import và chỉnh sửa bài.
- Hỗ trợ chọn file `.json` và kéo thả file; thông báo rõ loại file, giới hạn dung lượng và lỗi đọc file.
- Sau khi parse, hiển thị preview gần với giao diện bài công khai.
- Preview phải giữ thứ tự block; ảnh có trạng thái đang tải/lỗi và có alt text.
- Báo lỗi cụ thể theo trường, không lưu nếu schema sai.
- Nút lưu thể hiện trạng thái đang xử lý; tránh tạo bài trùng khi người dùng bấm nhiều lần.
- Mặc định trạng thái sau import là Nháp; chỉ xuất bản qua thao tác riêng có xác nhận.
- Có thể sửa nội dung và sắp xếp lại block trước khi lưu. Việc thêm ảnh từ máy cần thông qua chức năng tải ảnh lên media storage, không lưu ảnh nhị phân vào JSON/database.

### Trang công khai

- `/blog`: danh sách bài đã xuất bản, phân trang, hiển thị ảnh bìa, tiêu đề, mô tả, danh mục và ngày xuất bản.
- `/blog/:slug`: hiển thị tiêu đề, thông tin bài, ảnh bìa và từng block theo thứ tự.
- Không để lộ bản nháp qua danh sách, slug trực tiếp, metadata hoặc API công khai.
- Thiết kế responsive, hỗ trợ trạng thái không có bài/ảnh lỗi và có tiêu đề trang, mô tả SEO.

## 6. Yêu cầu backend và lưu trữ

Các endpoint dưới đây là hợp đồng đề xuất; cần điều chỉnh theo quy ước backend hiện có:

### Admin API

- `POST /api/admin/blog/import`: nhận JSON theo schema v1, xác thực và tạo bài ở trạng thái `draft`.
- `GET /api/admin/blog?status=&page=`: liệt kê bài quản trị, có lọc trạng thái và phân trang.
- `GET /api/admin/blog/{id}`: lấy chi tiết bài, gồm toàn bộ block theo thứ tự.
- `PUT /api/admin/blog/{id}`: cập nhật bài nháp hoặc đã xuất bản theo quyền.
- `POST /api/admin/blog/{id}/publish`: xuất bản bài sau xác nhận admin.
- `POST /api/admin/blog/{id}/unpublish`: chuyển bài về nháp.
- `POST /api/admin/blog/media`: tải ảnh lên storage, trả về `assetId`, URL và metadata ảnh.

### Public API

- `GET /api/blog?page=`: chỉ trả bài đã xuất bản.
- `GET /api/blog/{slug}`: chỉ trả bài đã xuất bản theo slug.

### Mô hình dữ liệu

- `BlogPost`: `id`, `title`, `slug`, `excerpt`, `language`, `categoryId`, `tags`, `coverAssetId/coverUrl`, `coverAlt`, `status`, `createdBy`, `createdAt`, `updatedAt`, `publishedAt`.
- Nội dung lưu thành danh sách block có `position` và `type`, hoặc JSON document đã validate. Dù chọn cách nào, backend phải bảo toàn thứ tự.
- Ảnh lưu ở dịch vụ lưu trữ file; database chỉ lưu `assetId`, URL và metadata. Không lưu base64 ảnh trong database.
- Slug duy nhất; backend chịu trách nhiệm kiểm tra tranh chấp khi nhiều admin lưu cùng lúc.

## 7. Bảo mật và độ tin cậy

- Mọi endpoint `/api/admin/blog/*` yêu cầu xác thực và quyền Admin ở backend; không chỉ ẩn giao diện frontend.
- Backend validate schema độc lập với frontend; không tin cậy dữ liệu file do client gửi.
- Giới hạn dung lượng JSON, số block, độ dài văn bản và dung lượng/kích thước ảnh.
- Chỉ nhận định dạng ảnh cho phép; kiểm tra MIME thực tế và nội dung file, không chỉ dựa vào phần mở rộng.
- Chỉ cho phép URL ảnh HTTPS hoặc asset thuộc media storage của hệ thống; từ chối scheme nguy hiểm và URL không hợp lệ.
- Render text bằng component React theo từng block; không dùng `dangerouslySetInnerHTML` cho nội dung import.
- Không ghi toàn bộ nội dung bài hoặc thông tin nhạy cảm vào log khi có lỗi.

## 8. Tiêu chí nghiệm thu

1. Import JSON hợp lệ tạo đúng một bài nháp; không bài nào được xuất bản tự động.
2. JSON sai cú pháp, sai version, thiếu trường hoặc sai block bị từ chối với lỗi có vị trí trường dễ hiểu.
3. Các block hiển thị đúng thứ tự trong preview và trang bài viết.
4. Ảnh xuất hiện tại đúng vị trí của block; alt/caption được hiển thị hoặc cung cấp cho trình đọc màn hình phù hợp.
5. Ảnh lỗi không làm vỡ bố cục; admin biết block nào gặp lỗi.
6. Slug trùng được báo lỗi hoặc yêu cầu admin chỉnh sửa, không âm thầm ghi đè bài khác.
7. Bài nháp không xuất hiện trong trang danh sách, kết quả tìm kiếm công khai hoặc truy cập slug trực tiếp.
8. Chỉ tài khoản Admin mới import, sửa, xuất bản hoặc chuyển bài về nháp.
9. Bài đã xuất bản có thể được chuyển về nháp và ngay lập tức không còn truy cập qua API công khai.
10. Giao diện admin, preview và trang đọc bài hoạt động trên màn hình điện thoại và máy tính.

## 9. Kiểm thử cần có

- Unit tests cho parse/schema validation từng loại block, URL ảnh, slug và version.
- API tests cho quyền Admin, tạo nháp, slug trùng, publish/unpublish và lọc bài công khai.
- UI tests cho upload file hợp lệ/không hợp lệ, preview giữ thứ tự, lỗi validation và lưu nháp.
- Integration/e2e test cho luồng import → preview → lưu nháp → xuất bản → xem trang công khai.

## 10. Phụ thuộc triển khai

Workspace ePriTracker hiện tại có frontend và các API client quản trị hiện hữu, nhưng chưa có Blog API trong frontend. Cần backend triển khai schema, endpoints, lưu trữ ảnh và phân quyền Admin trước hoặc đồng thời với phần giao diện. Không dùng `localStorage` làm nơi lưu bài viết chính thức vì dữ liệu sẽ không đồng bộ giữa admin, người đọc và các thiết bị.
