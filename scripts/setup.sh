#!/bin/bash

# Script tự động setup và chạy app

set -e

echo "🚀 Bắt đầu setup Cazy App..."

# Màu sắc cho output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Kiểm tra Node.js
echo -e "${YELLOW}📦 Kiểm tra Node.js...${NC}"
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js chưa được cài đặt. Vui lòng cài đặt Node.js >= 18${NC}"
    exit 1
fi

NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo -e "${RED}❌ Node.js version phải >= 18. Hiện tại: $(node --version)${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Node.js: $(node --version)${NC}"

# Kiểm tra npm
echo -e "${YELLOW}📦 Kiểm tra npm...${NC}"
if ! command -v npm &> /dev/null; then
    echo -e "${RED}❌ npm chưa được cài đặt${NC}"
    exit 1
fi
echo -e "${GREEN}✅ npm: $(npm --version)${NC}"

# Kiểm tra CocoaPods (cho iOS)
echo -e "${YELLOW}📦 Kiểm tra CocoaPods...${NC}"
if ! command -v pod &> /dev/null; then
    echo -e "${YELLOW}⚠️  CocoaPods chưa được cài đặt. Đang cài đặt...${NC}"
    sudo gem install cocoapods
fi
echo -e "${GREEN}✅ CocoaPods: $(pod --version)${NC}"

# Kiểm tra Xcode Command Line Tools
echo -e "${YELLOW}📦 Kiểm tra Xcode Command Line Tools...${NC}"
if ! xcode-select -p &> /dev/null; then
    echo -e "${YELLOW}⚠️  Xcode Command Line Tools chưa được cài đặt. Đang cài đặt...${NC}"
    xcode-select --install
    echo -e "${YELLOW}⚠️  Vui lòng hoàn tất cài đặt Xcode Command Line Tools và chạy lại script${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Xcode Command Line Tools đã được cài đặt${NC}"

# Cài đặt npm dependencies
echo -e "${YELLOW}📦 Cài đặt npm dependencies...${NC}"
if [ ! -d "node_modules" ]; then
    npm install
else
    echo -e "${GREEN}✅ node_modules đã tồn tại, bỏ qua...${NC}"
fi

# Cài đặt iOS Pods
echo -e "${YELLOW}📦 Cài đặt iOS Pods...${NC}"
cd ios
if [ ! -d "Pods" ]; then
    pod install
else
    echo -e "${GREEN}✅ Pods đã tồn tại, cập nhật...${NC}"
    pod install
fi
cd ..

echo -e "${GREEN}✅ Setup hoàn tất!${NC}"
echo ""
echo -e "${GREEN}Để chạy app:${NC}"
echo -e "  1. Terminal 1: ${YELLOW}npm start${NC}"
echo -e "  2. Terminal 2: ${YELLOW}npm run ios${NC}"

