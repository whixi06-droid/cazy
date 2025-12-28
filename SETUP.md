# Hướng Dẫn Setup và Chạy App trên macOS

## Yêu Cầu Hệ Thống

- macOS 12.0 trở lên
- Node.js >= 18.x
- Xcode 14+ (với Command Line Tools)
- CocoaPods
- iOS Simulator hoặc thiết bị iOS

## Bước 1: Cài Đặt Dependencies

### 1.1 Cài đặt Node.js (nếu chưa có)
```bash
# Kiểm tra Node.js
node --version

# Nếu chưa có, cài đặt qua Homebrew
brew install node@18
```

### 1.2 Cài đặt CocoaPods (cho iOS)
```bash
sudo gem install cocoapods
```

### 1.3 Cài đặt npm dependencies
```bash
cd "/Users/khanhnee/Desktop/cazy app"
npm install
```

## Bước 2: Setup iOS Project

### 2.1 Cài đặt iOS Pods
```bash
cd ios
pod install
cd ..
```

**Lưu ý**: Nếu gặp lỗi, thử:
```bash
cd ios
pod deintegrate
pod install
cd ..
```

### 2.2 Tạo Xcode Project (nếu chưa có)

Nếu chưa có file `.xcodeproj`, bạn cần tạo project mới:

```bash
# Option 1: Sử dụng React Native CLI
npx react-native init CazyApp --template react-native-template-typescript

# Hoặc Option 2: Tạo thủ công trong Xcode
# Mở Xcode > New Project > iOS > App
# Bundle Identifier: com.cazyapp
# Language: Objective-C
```

## Bước 3: Chạy Metro Bundler

Mở terminal mới và chạy:

```bash
cd "/Users/khanhnee/Desktop/cazy app"
npm start
```

Giữ terminal này mở để Metro bundler chạy.

## Bước 4: Chạy App trên iOS Simulator

### 4.1 Mở iOS Simulator
```bash
# Mở Simulator
open -a Simulator
```

### 4.2 Chạy app
Mở terminal mới và chạy:

```bash
cd "/Users/khanhnee/Desktop/cazy app"
npm run ios
```

Hoặc nếu muốn chọn simulator cụ thể:
```bash
npm run ios -- --simulator="iPhone 14 Pro"
```

## Bước 5: Chạy trên Thiết Bị Thật (Tùy chọn)

### 5.1 Kết nối iPhone qua USB
1. Kết nối iPhone với Mac
2. Mở Xcode
3. Chọn device trong Xcode
4. Trust device nếu được hỏi

### 5.2 Cấu hình Code Signing
1. Mở `ios/CazyApp.xcworkspace` trong Xcode
2. Chọn target "CazyApp"
3. Vào "Signing & Capabilities"
4. Chọn Team của bạn (cần Apple Developer account)

### 5.3 Chạy app
```bash
npm run ios -- --device
```

## Troubleshooting

### Lỗi: "Cannot find module"
```bash
# Xóa node_modules và cài lại
rm -rf node_modules
npm install
```

### Lỗi: Pod install failed
```bash
cd ios
rm -rf Pods Podfile.lock
pod install
cd ..
```

### Lỗi: Metro bundler không chạy
```bash
# Xóa cache
npm start -- --reset-cache
```

### Lỗi: Xcode build failed
1. Mở Xcode
2. Product > Clean Build Folder (Shift + Cmd + K)
3. Product > Build (Cmd + B)

### Lỗi: "No bundle URL present"
```bash
# Đảm bảo Metro bundler đang chạy
npm start

# Trong terminal khác, chạy lại
npm run ios
```

### Lỗi: Missing dependencies
Một số thư viện có thể cần native modules:
```bash
# Cài đặt lại pods
cd ios
pod install
cd ..

# Rebuild
npm run ios
```

## Scripts Hữu Ích

### Chạy với cache cleared
```bash
npm start -- --reset-cache
```

### Chạy trên simulator cụ thể
```bash
npm run ios -- --simulator="iPhone 14"
```

### Build release
```bash
cd ios
xcodebuild -workspace CazyApp.xcworkspace \
  -scheme CazyApp \
  -configuration Release \
  -archivePath build/CazyApp.xcarchive \
  archive
```

## Cấu Trúc Project

```
cazy app/
├── ios/              # iOS native code
│   ├── CazyApp/      # App source files
│   ├── Podfile       # CocoaPods dependencies
│   └── CazyApp.xcworkspace  # Xcode workspace
├── android/          # Android native code
├── src/              # React Native source code
│   ├── core/         # Core modules
│   ├── screens/      # UI screens
│   └── types/        # TypeScript types
├── package.json      # npm dependencies
└── index.js         # Entry point
```

## Lưu Ý Quan Trọng

1. **Luôn chạy Metro bundler trước** khi chạy app
2. **Sử dụng `.xcworkspace`** không phải `.xcodeproj` khi mở trong Xcode
3. **Kiểm tra Node version** phải >= 18
4. **Xcode Command Line Tools** phải được cài đặt:
   ```bash
   xcode-select --install
   ```

## Hỗ Trợ

Nếu gặp vấn đề, kiểm tra:
- Node.js version: `node --version`
- npm version: `npm --version`
- Xcode version: `xcodebuild -version`
- CocoaPods version: `pod --version`

