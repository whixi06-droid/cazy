# 🎯 Hướng Dẫn Chạy App trong VSCode trên macOS

## 📋 Yêu Cầu Trước Khi Bắt Đầu

1. ✅ Node.js >= 18 (đã có: v25.2.1)
2. ✅ CocoaPods (đã có)
3. ✅ Xcode Command Line Tools (đã có)
4. ⚠️ Cần cài đặt dependencies

## 🚀 Các Bước Chạy App

### Bước 1: Mở Project trong VSCode

1. Mở VSCode
2. File > Open Folder
3. Chọn folder: `/Users/khanhnee/Desktop/cazy app`

### Bước 2: Mở Terminal trong VSCode

Có 3 cách:
- **Cách 1**: `Ctrl + `` (backtick) hoặc `Cmd + `` trên Mac
- **Cách 2**: Menu `Terminal` > `New Terminal`
- **Cách 3**: `View` > `Terminal`

### Bước 3: Cài Đặt Dependencies

Trong terminal VSCode, chạy lệnh:

```bash
# Di chuyển vào thư mục project (nếu chưa ở đó)
cd "/Users/khanhnee/Desktop/cazy app"

# Cài đặt npm packages
npm install
```

**Lưu ý**: Quá trình này có thể mất 2-5 phút.

### Bước 4: Cài Đặt iOS Pods

```bash
cd ios
pod install
cd ..
```

### Bước 5: Chạy Metro Bundler

Trong terminal VSCode, chạy:

```bash
npm start
```

**Giữ terminal này mở!** Bạn sẽ thấy:
```
Metro waiting on exp://...
```

### Bước 6: Chạy App iOS (Terminal Mới)

VSCode cho phép mở nhiều terminal. Tạo terminal mới:

1. Click icon `+` bên cạnh terminal hiện tại
2. Hoặc `Terminal` > `New Terminal`

Trong terminal mới, chạy:

```bash
npm run ios
```

## 🎨 Sử Dụng VSCode Terminal Tách Biệt

### Cách 1: Split Terminal

1. Click icon **Split Terminal** (hoặc `Cmd + \`)
2. Terminal 1: Chạy `npm start`
3. Terminal 2: Chạy `npm run ios`

### Cách 2: Tạo Task trong VSCode

Tạo file `.vscode/tasks.json`:

```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "Start Metro",
      "type": "shell",
      "command": "npm start",
      "isBackground": true,
      "problemMatcher": []
    },
    {
      "label": "Run iOS",
      "type": "shell",
      "command": "npm run ios",
      "problemMatcher": []
    },
    {
      "label": "Start App (iOS)",
      "dependsOn": ["Start Metro", "Run iOS"],
      "dependsOrder": "sequence"
    }
  ]
}
```

Sau đó chạy task: `Cmd + Shift + P` > `Tasks: Run Task` > `Start App (iOS)`

## 📱 Chạy trên Simulator Cụ Thể

```bash
npm run ios -- --simulator="iPhone 14 Pro"
```

## 🔧 Các Lệnh Hữu Ích

### Xóa Cache và Chạy Lại

```bash
npm run reset-cache
```

### Clean Tất Cả và Cài Lại

```bash
npm run clean
```

### Kiểm Tra Lỗi

```bash
npm run lint
```

## 🐛 Troubleshooting trong VSCode

### Lỗi: "Cannot find module"

**Giải pháp**:
1. Đóng tất cả terminal
2. Mở terminal mới
3. Chạy: `npm install`

### Lỗi: "Metro bundler not running"

**Giải pháp**:
1. Kiểm tra terminal có đang chạy `npm start` không
2. Nếu không, mở terminal mới và chạy `npm start`
3. Đợi đến khi thấy "Metro waiting..."

### Lỗi: "Pod install failed"

**Giải pháp**:
```bash
cd ios
rm -rf Pods Podfile.lock
pod install
cd ..
```

### Lỗi: Xcode Build Failed

**Giải pháp**:
1. Mở Xcode: `open ios/CazyApp.xcworkspace`
2. Product > Clean Build Folder (`Shift + Cmd + K`)
3. Quay lại VSCode và chạy lại `npm run ios`

## 🎯 Workflow Khuyến Nghị

### Lần Đầu Chạy:
1. ✅ `npm install`
2. ✅ `cd ios && pod install && cd ..`
3. ✅ `npm start` (terminal 1)
4. ✅ `npm run ios` (terminal 2)

### Lần Sau:
1. ✅ `npm start` (terminal 1)
2. ✅ `npm run ios` (terminal 2)

## 📝 Debug trong VSCode

### Debug React Native

1. Cài extension: **React Native Tools**
2. Tạo file `.vscode/launch.json`:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug iOS",
      "type": "reactnative",
      "request": "launch",
      "platform": "ios"
    }
  ]
}
```

3. Nhấn `F5` để debug

## 🎨 VSCode Extensions Khuyến Nghị

Cài đặt các extension sau:

1. **ES7+ React/Redux/React-Native snippets**
2. **React Native Tools**
3. **TypeScript and JavaScript Language Features** (built-in)
4. **Prettier - Code formatter**
5. **ESLint**

## ⚡ Shortcuts Hữu Ích

- `Cmd + `` : Toggle terminal
- `Cmd + \` : Split terminal
- `Cmd + Shift + P` : Command Palette
- `Cmd + B` : Toggle sidebar
- `Cmd + J` : Toggle panel

## 📞 Cần Giúp Đỡ?

1. Kiểm tra `QUICKSTART.md` cho hướng dẫn nhanh
2. Kiểm tra `SETUP.md` cho hướng dẫn chi tiết
3. Xem logs trong terminal để tìm lỗi cụ thể

## ✅ Checklist Chạy App

- [ ] Node.js >= 18 ✅
- [ ] CocoaPods installed ✅
- [ ] Xcode Command Line Tools ✅
- [ ] `npm install` đã chạy
- [ ] `pod install` đã chạy
- [ ] Metro bundler đang chạy (`npm start`)
- [ ] App đã build và chạy (`npm run ios`)
- [ ] Simulator đã mở

