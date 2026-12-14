#!/usr/bin/env bash
# Build + chạy BẢN CHÍNH (Docker, cổng 3200) từ đúng nhánh main đã commit.
# Không lấy code đang sửa trong thư mục (nhánh test, file chưa commit).
# Chỉ chạy khi đã quyết định đưa thay đổi lên bản chính.
set -euo pipefail
cd "$(dirname "$0")/.."

git fetch -q origin main || echo "!! Không fetch được origin (bỏ qua kiểm tra GitHub)"
if [ "$(git rev-parse main)" != "$(git rev-parse origin/main 2>/dev/null || echo none)" ]; then
  echo "!! Nhánh main ở máy khác origin/main (chưa push hoặc chưa pull). Dừng."
  exit 1
fi

echo ">> Build bản chính từ main @ $(git log -1 --format='%h %s' main)"
git archive --format=tar main | docker build -t lifedrop-web:prod -
docker compose up -d web
echo ">> Xong: https://lifedrop.bvdkbacninhso1.vn (nội bộ http://10.4.9.62:3200) (xem log: docker logs -f lifedrop-web)"
