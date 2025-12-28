#!/bin/bash

# Script chạy app iOS

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${GREEN}🚀 Đang chạy Cazy App trên iOS...${NC}"

# Kiểm tra Metro bundler có đang chạy không
if ! lsof -Pi :8081 -sTCP:LISTEN -t >/dev/null ; then
    echo -e "${YELLOW}⚠️  Metro bundler chưa chạy. Đang khởi động...${NC}"
    echo -e "${YELLOW}📝 Mở terminal mới và chạy: npm start${NC}"
    echo -e "${YELLOW}⏳ Đợi 5 giây...${NC}"
    sleep 5
fi

# Chạy app
echo -e "${GREEN}📱 Đang build và chạy app...${NC}"
npm run ios

