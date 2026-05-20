# Thread App Backend

Backend NestJS cho app Thread chạy bằng Expo React Native.

## Yêu cầu

- Node.js
- npm
- Docker Desktop
- PostgreSQL chạy qua `docker-compose.yml`

## Cài đặt lần đầu

1. Cài dependency:

```bash
npm install
```

2. Tạo file môi trường:

```bash
cp .env.example .env
```

Trên Windows PowerShell có thể dùng:

```powershell
Copy-Item .env.example .env
```

3. Kiểm tra file `.env`:

```env
PORT=3000
DATABASE_URL=postgresql://thread_app:thread_app_password@localhost:5432/thread_app?schema=public
MEDIA_PUBLIC_BASE_URL=http://<LAN_IP>:3000/uploads
MEDIA_UPLOAD_BASE_URL=http://<LAN_IP>:3000/mock-upload
```

Nếu chạy app mobile từ điện thoại hoặc Expo trên thiết bị khác cùng Wi-Fi, thay `<LAN_IP>` bằng IP LAN của máy đang chạy backend. Ví dụ:

```env
MEDIA_PUBLIC_BASE_URL=http://10.4.18.8:3000/uploads
MEDIA_UPLOAD_BASE_URL=http://10.4.18.8:3000/mock-upload
```

Lấy IP LAN trên Windows:

```powershell
ipconfig
```

Chọn IPv4 của adapter Wi-Fi hoặc Ethernet.

## Chạy database

Khởi động PostgreSQL:

```bash
docker compose up -d postgres
```

Chạy migration và seed dữ liệu mẫu:

```bash
npm run db:migrate
npm run db:seed
```

Nếu chỉ cần generate Prisma client:

```bash
npm run db:generate
```

## Chạy backend

Chạy chế độ dev:

```bash
npm run start:dev
```

Backend sẽ listen tại:

```text
http://localhost:3000
```

Nếu truy cập từ thiết bị khác trong cùng mạng LAN:

```text
http://<LAN_IP>:3000
```

Ví dụ:

```text
http://10.4.18.8:3000
```

Swagger API docs:

```text
http://localhost:3000/docs
```

Hoặc qua LAN:

```text
http://<LAN_IP>:3000/docs
```

## Test nhanh bằng Swagger

1. Mở Swagger tại `http://localhost:3000/docs`.
2. Gọi `POST /auth/register` để tạo user:

```json
{
  "username": "mobile_user",
  "password": "password123",
  "displayName": "Mobile User",
  "deviceId": "expo-ios-simulator"
}
```

3. Copy `accessToken` từ response.
4. Bấm `Authorize` trong Swagger và dán token theo dạng:

```text
Bearer <accessToken>
```

5. Test các API cần đăng nhập như:

- `GET /users/me`
- `POST /posts`
- `POST /media/upload-url`
- `GET /activities`

Nếu user đã tồn tại, dùng `POST /auth/login`:

```json
{
  "username": "mobile_user",
  "password": "password123",
  "deviceId": "expo-ios-simulator"
}
```

## Upload media local

API tạo URL upload:

```text
POST /media/upload-url
```

Response sẽ trả về:

- `uploadUrl`: URL dùng để upload file bằng method `PUT`
- `publicUrl`: URL public để lưu vào `mediaUrls`
- `method`: luôn là `PUT`
- `headers`: header cần gửi khi upload

Ví dụ response:

```json
{
  "uploadUrl": "http://10.4.18.8:3000/mock-upload/file-name.jpg",
  "publicUrl": "http://10.4.18.8:3000/uploads/file-name.jpg",
  "method": "PUT",
  "headers": {
    "Content-Type": "image/jpeg"
  },
  "expiresIn": 900
}
```

File upload sẽ được lưu local trong thư mục:

```text
mock-uploads/
```

## Scripts thường dùng

```bash
npm run start:dev
npm run build
npm run start:prod
npm run db:generate
npm run db:migrate
npm run db:seed
npm run db:deploy
npm run lint
npm run format
```

## API chính

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `GET /posts`
- `GET /posts/:id`
- `POST /posts`
- `POST /posts/:id/like`
- `GET /posts/:id/replies`
- `POST /posts/:id/replies`
- `POST /media/upload-url`
- `POST /notifications/register-token`
- `GET /activities`
- `PATCH /activities/read`
- `GET /users/me`
- `PATCH /users/me`
- `GET /users/:username`
- `POST /users/:username/follow`
- `DELETE /users/:username/follow`
- `POST /users/:username/follow/toggle`
- `GET /users/:username/followers`
- `GET /users/:username/following`

## Lưu ý

- Mỗi lần đổi `.env` cần restart backend để NestJS đọc lại biến môi trường.
- Nếu app mobile không gọi được API, kiểm tra máy và điện thoại có cùng Wi-Fi không, backend có listen port `3000` không, và firewall Windows có chặn port `3000` không.
- Nếu upload ảnh trả URL sai IP, kiểm tra lại `MEDIA_PUBLIC_BASE_URL` và `MEDIA_UPLOAD_BASE_URL` trong `.env`.
