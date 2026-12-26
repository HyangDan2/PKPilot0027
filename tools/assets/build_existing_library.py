#!/usr/bin/env python3
"""REV06 — fold the 74 existing ART plates into the reusable library catalog:
generate 320px thumbnails, hash each original, attach category + Korean tags."""
import hashlib, json, os, re
from PIL import Image

REPO = '/workspace/work/pkpilot0027/repo'
ART = open(os.path.join(REPO, 'src/templates/art.ts'), encoding='utf-8').read()
THUMBS = os.path.join(REPO, 'public/assets/library/thumbs')
os.makedirs(THUMBS, exist_ok=True)

rows = re.findall(r"^\s*'([a-z0-9-]+)': \{ id: '([^']+)', name: '([^']+)', file: '([^']+)', width: (\d+), height: (\d+), bytes: (\d+) \}", ART, re.M)
print('parsed ART entries', len(rows))

META = {
  # 21 R1.0 photo/artistic plates
  'brew': ('photo', ['커피', '카페', '라떼', '음료']),
  'bloom': ('photo', ['꽃', '플라워', '꽃다발', '봄']),
  'run': ('photo', ['러닝', '운동', '스포츠', '마라톤']),
  'layer-bw': ('photo', ['전시', '건축', '흑백', '조각']),
  'aurora': ('photo', ['향수', '퍼퓸', '럭셔리', '화장품']),
  'jazz': ('photo', ['재즈', '공연', '색소폰', '음악']),
  'books': ('photo', ['책', '독서', '북클럽', '문학']),
  'vintage': ('photo', ['빈티지', '마켓', '플리마켓', '레트로']),
  'serum': ('photo', ['세럼', '스킨케어', '화장품', '뷰티']),
  'cacao': ('photo', ['초콜릿', '카카오', '디저트', '달콤']),
  'candle': ('photo', ['캔들', '홈프래그런스', '인테리어', '겨울']),
  'sneaker': ('photo', ['스니커즈', '운동화', '패션', '신발']),
  'buds': ('photo', ['이어폰', '테크', '가전', '무선']),
  'summer': ('photo', ['여름', '세일', '음료', '휴양']),
  'desk': ('photo', ['작업실', '데스크', '드로잉', '미술']),
  'pasta': ('photo', ['파스타', '음식', '레스토랑', '요리']),
  'outlook': ('photo', ['도시', '전망', '커버', '빌딩']),
  'arch': ('photo', ['건축', '빌딩', '현대', '파사드']),
  'wedding': ('photo', ['웨딩', '청첩장', '결혼', '축하']),
  'studio': ('photo', ['오픈하우스', '스튜디오', '전시', '공방']),
  'sculpture': ('photo', ['조각', '전시', '미술관', '갤러리']),
  # 12 R1.1 editorial graphics
  'mesh-warm': ('background', ['메시', '그라디언트', '웜톤', '배경']),
  'mesh-ocean': ('background', ['메시', '그라디언트', '바다', '배경']),
  'mesh-iris': ('background', ['메시', '그라디언트', '보라', '배경']),
  'mesh-sage': ('background', ['메시', '그라디언트', '세이지', '배경']),
  'bauhaus': ('illustration', ['바우하우스', '기하', '일러스트']),
  'sunrise': ('background', ['일출', '그라디언트', '노을', '배경']),
  'halftone': ('texture', ['하프톤', '도트', '레트로', '텍스처']),
  'riso': ('illustration', ['리스그래프', '추상', '프린트', '일러스트']),
  'grid-paper': ('pattern', ['모눈', '그리드', '종이', '패턴']),
  'aurora-ribbon': ('background', ['오로라', '리본', '그라디언트', '배경']),
  'ink-brush': ('illustration', ['붓결', '잉크', '추상', '일러스트']),
  'checker-pop': ('pattern', ['체커', '팝', '컬러', '패턴']),
  # 40 REV04 plates
  'arch-rose': ('illustration', ['아치', '기하', '일러스트']),
  'arcs-forest': ('illustration', ['아치', '숲', '그린', '일러스트']),
  'aurora-soft': ('background', ['오로라', '그라디언트', '배경']),
  'badge-sun': ('badge', ['배지', '해', '스탬프']),
  'bamboo-ink': ('illustration', ['대나무', '먹', '동양', '일러스트']),
  'blob-pastel': ('background', ['블롭', '파스텔', '배경']),
  'botanical-line': ('illustration', ['보태니컬', '식물', '라인', '일러스트']),
  'cafe-tile': ('pattern', ['카페', '타일', '패턴']),
  'citrus-pop': ('illustration', ['시트러스', '주스', '팝', '일러스트']),
  'coin-gold': ('background', ['골드', '보케', '럭셔리', '배경']),
  'diagonal-ink': ('pattern', ['대각선', '스트라이프', '잉크', '패턴']),
  'dots-navy': ('pattern', ['도트', '네이비', '패턴']),
  'dunes-warm': ('background', ['모래', '듄', '웜톤', '배경']),
  'emerald-leaf': ('illustration', ['잎', '에메랄드', '보태니컬', '일러스트']),
  'fold-cream': ('background', ['폴드', '크림', '배경']),
  'frame-brass': ('frame', ['프레임', '브라스', '테두리']),
  'grid-mono': ('pattern', ['그리드', '모노', '패턴']),
  'halftone-rose': ('texture', ['하프톤', '로즈', '텍스처']),
  'ink-ribbon': ('illustration', ['리본', '잉크', '곡선', '일러스트']),
  'kraft-menu': ('texture', ['크래프트', '종이', '텍스처']),
  'linen-ivory': ('texture', ['리넨', '아이보리', '직물', '텍스처']),
  'marble-ivory': ('texture', ['대리석', '아이보리', '텍스처']),
  'noir-glass': ('background', ['유리', '다크', '배경']),
  'orbit-tech': ('background', ['테크', '오비트', '네이비', '배경']),
  'paper-cool': ('texture', ['종이', '쿨톤', '텍스처']),
  'paper-warm': ('texture', ['종이', '웜톤', '텍스처']),
  'pastel-grad': ('background', ['파스텔', '그라디언트', '배경']),
  'petals-blush': ('illustration', ['꽃잎', '블러시', '보태니컬', '일러스트']),
  'postmark-ink': ('decor', ['소인', '우표', '빈티지', '요소']),
  'riso-circles': ('illustration', ['리스그래프', '원', '추상', '일러스트']),
  'rust-bauhaus': ('illustration', ['바우하우스', '러스트', '기하', '일러스트']),
  'stars-night': ('background', ['별', '밤', '그라디언트', '배경']),
  'stripe-retro': ('pattern', ['스트라이프', '레트로', '패턴']),
  'sunburst-sand': ('background', ['선버스트', '샌드', '배경']),
  'tartan-forest': ('pattern', ['타탄', '체크', '포레스트', '패턴']),
  'terrazzo-cream': ('texture', ['테라조', '크림', '텍스처']),
  'tide-deep': ('background', ['바다', '딥블루', '배경']),
  'velvet-plum': ('background', ['벨벳', '플럼', '배경']),
  'waves-cobalt': ('pattern', ['물결', '코발트', '패턴']),
  'window-light': ('background', ['창문', '빛', '배경']),
  'arch-blueprint': ('illustration', ['블루프린트', '건축', '도면', '일러스트']),
}
CAT_LABEL = {'photo': '사진', 'background': '배경', 'texture': '텍스처', 'pattern': '패턴', 'illustration': '일러스트', 'icon': '아이콘', 'frame': '프레임', 'badge': '배지', 'decor': '편집 요소'}

out = []
for key, aid, name, file, w, h, b in rows:
    if key not in META:
        raise SystemExit(f'missing META for {key}')
    cat, tags = META[key]
    absf = os.path.join(REPO, 'public', file)
    data = open(absf, 'rb').read()
    sha = hashlib.sha256(data).hexdigest()
    # thumbnail
    tpath = os.path.join(THUMBS, f'art-{key}.webp')
    im = Image.open(absf).convert('RGB')
    im.thumbnail((320, 320), Image.LANCZOS)
    im.save(tpath, 'WEBP', quality=80)
    out.append({
        'key': f'art-{key}',
        'assetId': aid,
        'name': ' '.join(tags[:2]),
        'category': cat,
        'categoryLabel': CAT_LABEL[cat],
        'tags': tags,
        'family': 'r10-art',
        'file': file,
        'thumb': f'assets/library/thumbs/art-{key}.webp',
        'width': int(w), 'height': int(h),
        'bytes': len(data),
        'thumbBytes': os.path.getsize(tpath),
        'sha256': sha,
        'license': 'CC0-1.0',
        'source': 'HD2Lab original (R1.0–REV05 art plate; docs/EXAMPLE_ASSETS.md)',
        'origin': 'hd2lab-original',
    })
json.dump(out, open(os.path.join(REPO, 'src/library/existing.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print('existing library entries', len(out), 'thumb bytes total', sum(o['thumbBytes'] for o in out)//1024, 'KB')
