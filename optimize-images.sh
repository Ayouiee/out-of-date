#!/bin/bash
# =====================================================================
#  상한 것들; Out of Date — 사진 용량 줄이기 (Mac 전용, 추가 설치 필요 없음)
#
#  - images 폴더 안의 jpg / jpeg / png 사진 중 긴 변이 MAX 보다 큰 것만
#    MAX 픽셀로 줄이고, jpg 는 화질 QUALITY 로 다시 저장합니다.
#  - 파일 이름과 확장자는 그대로라서 data.js 는 고칠 필요가 없어요.
#  - 원본은 images_원본백업 폴더에 먼저 복사해 둡니다.
#
#  사용법: 터미널에서
#     cd ~/Downloads/out-of-date
#     bash optimize-images.sh
# =====================================================================

MAX=1600      # 긴 변 최대 픽셀 (작품 사진이 너무 흐리면 2000 으로)
QUALITY=78    # jpg 화질 (0~100)

cd "$(dirname "$0")" || exit 1

if [ ! -d images_원본백업 ]; then
  echo "원본을 images_원본백업 폴더에 복사하는 중..."
  cp -R images images_원본백업
fi

echo "줄이기 전 용량: $(du -sh images | cut -f1)"

find images -type f \( -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.png' \) | while read -r f; do
  w=$(sips -g pixelWidth "$f" 2>/dev/null | awk '/pixelWidth/{print $2}')
  h=$(sips -g pixelHeight "$f" 2>/dev/null | awk '/pixelHeight/{print $2}')
  [ -z "$w" ] && continue
  long=$(( w > h ? w : h ))
  case "$f" in
    *.png|*.PNG)
      if [ "$long" -gt "$MAX" ]; then
        sips -Z "$MAX" "$f" >/dev/null && echo "줄임: $f (${w}x${h})"
      fi ;;
    *)
      if [ "$long" -gt "$MAX" ]; then
        sips -Z "$MAX" -s format jpeg -s formatOptions "$QUALITY" "$f" >/dev/null && echo "줄임: $f (${w}x${h})"
      else
        sips -s format jpeg -s formatOptions "$QUALITY" "$f" >/dev/null
      fi ;;
  esac
done

echo "줄인 뒤 용량: $(du -sh images | cut -f1)"
echo "완료! GitHub Desktop 에서 Commit to main → Push origin 하세요."
echo "(images_원본백업 폴더는 깃허브에 올리지 않아도 돼요 — .gitignore 에 들어 있어요)"
