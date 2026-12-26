#!/usr/bin/env python3
"""REV07 — build the reusable library photographs from HD2Lab original image generations.

Input  : /workspace/work/pk27-rev07-evidence/raw-photos/p-*.png  (local `images` tool output,
         HD2Lab original generations; documented in docs/EXAMPLE_ASSETS.md §11)
Output : public/assets/library/ph-<name>.webp        (shortest side 800px, quality 84)
         public/assets/library/thumbs/ph-<name>.webp (320x320 center crop, quality 80)
         src/library/rev07-photos.json               (manifest: metadata, bytes, sha256, CC0-1.0)

Usage: python3 tools/assets/build_rev07_library.py [raw_photos_dir]
"""
import hashlib
import json
import os
import sys
from PIL import Image, ImageOps

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
RAW = sys.argv[1] if len(sys.argv) > 1 else '/workspace/work/pk27-rev07-evidence/raw-photos'
OUT = os.path.join(REPO, 'public/assets/library')
THUMBS = os.path.join(OUT, 'thumbs')
MANIFEST = os.path.join(REPO, 'src/library/rev07-photos.json')

CATALOG = [
    ('ph-food-espresso', 'p-food-espresso', '에스프레소 추출', ['카페', '커피', '에스프레소', '바리스타', '음료', '식음료']),
    ('ph-food-bakery', 'p-food-bakery', '베이커리 크루아상', ['베이커리', '빵', '크루아상', '카페', '브런치', '식음료']),
    ('ph-food-brunch', 'p-food-brunch', '브런치 플레이트', ['브런치', '카페', '토스트', '에그', '식음료', '플레이팅']),
    ('ph-beauty-dropper', 'p-beauty-dropper', '앰버 드롭퍼 세럼', ['뷰티', '스킨케어', '세럼', '드롭퍼', '화장품', '코스메틱']),
    ('ph-beauty-cream', 'p-beauty-cream', '화이트 크림 자', ['뷰티', '스킨케어', '크림', '화장품', '코스메틱', '보태니컬']),
    ('ph-beauty-editorial', 'p-beauty-editorial', '스킨케어 에디토리얼', ['뷰티', '스킨케어', '화장품', '실크', '에디토리얼', '코스메틱']),
    ('ph-fashion-coat', 'p-fashion-coat', '린넨 코트', ['패션', '의류', '코트', '린넨', '룩북', '패션숍']),
    ('ph-fashion-sneaker', 'p-fashion-sneaker', '화이트 스니커즈', ['패션', '신발', '스니커즈', '스트리트', '패션숍', '슈즈']),
    ('ph-fashion-bag', 'p-fashion-bag', '레더 숄더백', ['패션', '가방', '레더백', '액세서리', '패션숍', '잡화']),
    ('ph-fashion-knit', 'p-fashion-knit', '캐시미어 니트', ['패션', '니트', '의류', '캐시미어', '패션숍', '소재']),
    ('ph-tech-laptop', 'p-tech-laptop', '우드 데스크 랩탑', ['테크', '노트북', '데스크', '워크스페이스', '오피스', '인테리어']),
    ('ph-tech-headphones', 'p-tech-headphones', '오버이어 헤드폰', ['테크', '헤드폰', '오디오', '가전', '음향', '스튜디오']),
    ('ph-tech-speaker-sphere', 'p-tech-speaker-sphere', '스피어 블루투스 스피커', ['테크', '스피커', '오디오', '블루투스', '가전', '음향']),
    ('ph-tech-soundbar', 'p-electronics-soundbar', '사운드바 라운지', ['테크', '사운드바', '오디오', '거실', '가전', '음향']),
    ('ph-interior-living', 'p-interior-living', '선라이트 거실', ['인테리어', '거실', '소파', '린넨', '건축', '주거']),
    ('ph-interior-arch', 'p-interior-arch', '아치 복도', ['인테리어', '건축', '아치', '복도', '테라코타', '공간']),
    ('ph-interior-ceramic', 'p-interior-ceramic', '세라믹 화병 콘솔', ['인테리어', '화병', '세라믹', '콘솔', '주거', '스타일링']),
    ('ph-nature-lake', 'p-nature-lake', '안개 호수 일출', ['여행', '자연', '호수', '일출', '산', '풍경']),
    ('ph-nature-coast', 'p-nature-coast', '해안 절벽 산책로', ['여행', '자연', '바다', '해안', '절벽', '풍경']),
    ('ph-nature-forest', 'p-nature-forest', '가을 숲 산책로', ['여행', '자연', '숲', '가을', '단풍', '풍경']),
    ('ph-nature-city-dusk', 'p-nature-city-dusk', '블루아워 도시 전망', ['여행', '도시', '스카이라인', '야경', '블루아워', '풍경']),
    ('ph-wellness-yoga', 'p-wellness-yoga', '요가 매트와 창', ['웰니스', '요가', '운동', '피트니스', '건강', '스튜디오']),
    ('ph-wellness-dumbbells', 'p-wellness-dumbbells', '덤벨과 스틸 보틀', ['웰니스', '헬스', '덤벨', '운동', '피트니스', '건강']),
    ('ph-wellness-run', 'p-wellness-run', '트랙 러닝화', ['웰니스', '러닝', '운동화', '트랙', '마라톤', '피트니스']),
    ('ph-wellness-spa', 'p-wellness-spa', '스파 타월', ['웰니스', '스파', '타월', '마사지', '휴식', '건강']),
    ('ph-books-stack', 'p-books-stack', '책 더미와 안경', ['문구', '책', '독서', '안경', '서점', '북클럽']),
    ('ph-stationery-notebook', 'p-stationery-notebook', '노트와 만년필', ['문구', '노트', '만년필', '플랫레이', '책상', '오피스']),
    ('ph-stationery-desk', 'p-stationery-desk', '문구 데스크 플랫레이', ['문구', '카드', '봉투', '왁스씰', '플랫레이', '오피스']),
    ('ph-flower-vase', 'p-flower-vase', '싱글 스템 화병', ['플라워', '꽃', '화병', '미니멀', '인테리어', '플로리스트']),
    ('ph-flower-studio', 'p-flower-studio', '플로리스트 작업대', ['플라워', '꽃', '플로리스트', '작업실', '꽃다발', '공방']),
]


def main():
    os.makedirs(THUMBS, exist_ok=True)
    entries = []
    missing = []
    for key, raw_name, name, tags in CATALOG:
        src = os.path.join(RAW, f'{raw_name}.png')
        if not os.path.exists(src):
            missing.append(src)
            continue
        im = Image.open(src).convert('RGB')
        w, h = im.size
        # Normalize the SHORTEST side to 800px (keeps the original aspect; both sides >= 800).
        scale = 800.0 / min(w, h)
        nw, nh = round(w * scale), round(h * scale)
        full = im.resize((nw, nh), Image.LANCZOS)
        rel_file = f'assets/library/{key}.webp'
        abs_file = os.path.join(REPO, 'public', rel_file)
        full.save(abs_file, 'WEBP', quality=84, method=6)

        # 320x320 center crop thumbnail (same square framing as the rest of the library).
        side = min(w, h)
        sq = ImageOps.fit(im, (side, side), method=Image.LANCZOS, centering=(0.5, 0.5))
        thumb = sq.resize((320, 320), Image.LANCZOS)
        rel_thumb = f'assets/library/thumbs/{key}.webp'
        abs_thumb = os.path.join(REPO, 'public', rel_thumb)
        thumb.save(abs_thumb, 'WEBP', quality=80, method=6)

        buf = open(abs_file, 'rb').read()
        tbuf = open(abs_thumb, 'rb').read()
        entries.append({
            'key': key,
            'assetId': f'lib_{key.replace("-", "_")}',
            'name': name,
            'category': 'photo',
            'categoryLabel': '사진',
            'tags': tags,
            'family': 'rev07-photo',
            'file': rel_file,
            'thumb': rel_thumb,
            'width': nw,
            'height': nh,
            'bytes': len(buf),
            'thumbBytes': len(tbuf),
            'sha256': hashlib.sha256(buf).hexdigest(),
            'license': 'CC0-1.0',
            'source': 'HD2Lab original — local images tool (tools/assets/build_rev07_library.py; docs/EXAMPLE_ASSETS.md §11)',
            'origin': 'hd2lab-original',
        })
        print(f'{key:26s} {nw}x{nh} {len(buf)//1024:4d}KB thumb {len(tbuf)//1024:3d}KB')
    if missing:
        print('MISSING raw files:', *missing, sep='\n  ')
        sys.exit(1)
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(entries, f, ensure_ascii=False, indent=2)
    print(f'wrote {len(entries)} REV07 photo entries → {MANIFEST}')


if __name__ == '__main__':
    main()
