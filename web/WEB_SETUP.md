# 🚀 Hướng Dẫn Chạy Web App

## Yêu Cầu

- Node.js >= 18
- npm hoặc yarn

## Cài Đặt và Chạy

### Bước 1: Cài đặt Dependencies

```bash
cd web
npm install
```

### Bước 2: Tạo file .env.local

```bash
cp .env.example .env.local
```

Chỉnh sửa `.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

### Bước 3: Chạy Development Server

```bash
npm run dev
```

Mở browser: [http://localhost:3000](http://localhost:3000)

## Tính Năng

### 1. QR Code Login
- Click tab "QR Code"
- Quét mã QR bằng app mobile Cazy
- Tự động đăng nhập

### 2. Phone Number Login
- Click tab "Phone"
- Chọn mã quốc gia
- Nhập số điện thoại
- Nhận mã xác thực qua SMS
- Nhập mã để đăng nhập

## Build Production

```bash
npm run build
npm start
```

## Cấu Trúc Project

```
web/
├── src/
│   ├── app/              # Next.js pages
│   ├── components/       # React components
│   │   ├── auth/        # Login components
│   │   └── chat/        # Chat UI
│   └── lib/             # Utilities
├── public/              # Static files
└── package.json
```

## Troubleshooting

### Lỗi: Cannot find module
```bash
rm -rf node_modules
npm install
```

### Lỗi: API connection failed
- Kiểm tra `.env.local` có đúng API URL
- Đảm bảo backend server đang chạy

### Port 3000 đã được sử dụng
```bash
npm run dev -- -p 3001
```

