# Deploy frontend ePriTracker

Hướng dẫn đầy đủ (server, database, backend, HTTPS, kiểm tra sau deploy) nằm ở `DEPLOY.md` của repo backend `ePriTrackerBackend`. Phần dưới chỉ là các bước riêng của frontend.

## 1. Cấu hình

```powershell
copy .env.production.example .env.production
```

Sửa `.env.production`:

- `VITE_API_BASE_URL` – địa chỉ backend thật, HTTPS, không có `/` ở cuối (ví dụ `https://api.your-domain.com`).
- `VITE_CONTACT_EMAIL` – email liên hệ hiển thị công khai.

Vite ghi các giá trị này vào file build → đổi giá trị thì phải build lại. **Không đặt bí mật** vào đây: mọi thứ đều đọc được trên trình duyệt. Google Client ID không cần đặt ở frontend (lấy từ backend qua `/api/auth/google-config`).

Địa chỉ frontend (ví dụ `https://your-domain.com`) phải được khai báo ở backend (`Cors__AllowedOrigins__0`) và trong Google OAuth (*Authorized JavaScript origins*), nếu không trình duyệt sẽ chặn request.

## 2. Build

```powershell
npm ci
npm run build
```

Kết quả nằm trong `dist/` – copy toàn bộ lên web server.

## 3. Phục vụ file tĩnh (SPA)

Mọi đường dẫn không phải file phải trả về `index.html` (React Router xử lý phía trình duyệt).

**Nginx**

```nginx
server {
    server_name your-domain.com;
    root /var/www/epritracker;
    index index.html;
    location / { try_files $uri /index.html; }
    location /assets/ { expires 1y; add_header Cache-Control "public, immutable"; }
}
```

**IIS** – cài URL Rewrite, đặt `web.config` này cạnh `index.html` trong thư mục site:

```xml
<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <system.webServer>
    <rewrite>
      <rules>
        <rule name="SPA fallback" stopProcessing="true">
          <match url=".*" />
          <conditions logicalGrouping="MatchAll">
            <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
            <add input="{REQUEST_FILENAME}" matchType="IsDirectory" negate="true" />
          </conditions>
          <action type="Rewrite" url="/index.html" />
        </rule>
      </rules>
    </rewrite>
  </system.webServer>
</configuration>
```

## 4. Kiểm tra

Mở trang chủ, tải lại (F5) ở một trang con như `/products` – phải hiện đúng trang, không lỗi 404. Mở DevTools → Console: không có lỗi CORS.
