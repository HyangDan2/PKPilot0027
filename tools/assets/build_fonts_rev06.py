#!/usr/bin/env python3
"""REV06 Phase 1 — expand the bundled font catalog from 60 to 120 OFL families.

Downloads verified SIL OFL 1.1 families straight from google/fonts (`ofl/<slug>/`),
subsets each to Hangul+Latin (Korean-capable) or Latin woff2, records bytes +
SHA-256 + license text + source URL, and regenerates src/fonts/catalog.json and
the lazy @font-face section of src/styles/fonts.css.

Existing REV04 entries are preserved untouched; the `Noto Sans KR` alias is
promoted to a real bundled family (legacy document key stays valid).
"""
import hashlib, json, os, re, sys, urllib.parse, urllib.request
from fontTools import subset
from fontTools.ttLib import TTFont

REPO = '/workspace/work/pkpilot0027/repo'
DL = '/workspace/work/pk27-rev06-evidence/fonts-dl'
OUT = os.path.join(REPO, 'src/assets/fonts')
LIC = os.path.join(REPO, 'docs/licenses')
CATALOG = os.path.join(REPO, 'src/fonts/catalog.json')
os.makedirs(DL, exist_ok=True); os.makedirs(OUT, exist_ok=True); os.makedirs(LIC, exist_ok=True)

# slug -> (language, category)
NEW = [
    # ---- Korean-capable OFL families (12) ----
    ('astasans', 'ko', 'sans'),
    ('cutefont', 'ko', 'display'),
    ('diphylleia', 'ko', 'serif'),
    ('dokdo', 'ko', 'hand'),
    ('gamjaflower', 'ko', 'hand'),
    ('gasoekone', 'ko', 'display'),
    ('grandifloraone', 'ko', 'serif'),
    ('moiraione', 'ko', 'display'),
    ('notosanskr', 'ko', 'sans'),
    ('orbit', 'ko', 'sans'),
    ('singleday', 'ko', 'display'),
    ('stylish', 'ko', 'display'),
    # ---- Latin sans (16) ----
    ('roboto', 'lat', 'sans'),
    ('opensans', 'lat', 'sans'),
    ('lato', 'lat', 'sans'),
    ('nunito', 'lat', 'sans'),
    ('rubik', 'lat', 'sans'),
    ('worksans', 'lat', 'sans'),
    ('barlow', 'lat', 'sans'),
    ('quicksand', 'lat', 'sans'),
    ('figtree', 'lat', 'sans'),
    ('outfit', 'lat', 'sans'),
    ('plusjakartasans', 'lat', 'sans'),
    ('lexend', 'lat', 'sans'),
    ('urbanist', 'lat', 'sans'),
    ('geist', 'lat', 'sans'),
    ('schibstedgrotesk', 'lat', 'sans'),
    ('instrumentsans', 'lat', 'sans'),
    # ---- Latin serif (9) ----
    ('robotoserif', 'lat', 'serif'),
    ('librebodoni', 'lat', 'serif'),
    ('crimsonpro', 'lat', 'serif'),
    ('ebgaramond', 'lat', 'serif'),
    ('spectral', 'lat', 'serif'),
    ('newsreader', 'lat', 'serif'),
    ('sourceserif4', 'lat', 'serif'),
    ('marcellus', 'lat', 'serif'),
    ('notoserifdisplay', 'lat', 'serif'),
    # ---- Latin display (10) ----
    ('barlowcondensed', 'lat', 'display'),
    ('monoton', 'lat', 'display'),
    ('bungee', 'lat', 'display'),
    ('kronaone', 'lat', 'display'),
    ('chonburi', 'lat', 'display'),
    ('italiana', 'lat', 'display'),
    ('gildadisplay', 'lat', 'display'),
    ('bigshouldersdisplay', 'lat', 'display'),
    ('leaguegothic', 'lat', 'display'),
    ('silkscreen', 'lat', 'display'),
    # ---- Latin handwriting (9) ----
    ('tangerine', 'lat', 'hand'),
    ('dancingscript', 'lat', 'hand'),
    ('greatvibes', 'lat', 'hand'),
    ('sacramento', 'lat', 'hand'),
    ('parisienne', 'lat', 'hand'),
    ('amaticsc', 'lat', 'hand'),
    ('caveatbrush', 'lat', 'hand'),
    ('shadowsintolight', 'lat', 'hand'),
    ('indieflower', 'lat', 'hand'),
    # ---- Latin mono (4) ----
    ('dmmono', 'lat', 'mono'),
    ('spacemono', 'lat', 'mono'),
    ('ibmplexmono', 'lat', 'mono'),
    ('courierprime', 'lat', 'mono'),
]

BASE = set(range(0x20, 0x7F)) | set(range(0xA0, 0x100)) | set(range(0x2000, 0x2070)) | set(range(0x2190, 0x2200)) | set(range(0x3000, 0x3040)) | set(range(0xFF00, 0xFFF0)) | set(range(0x3130, 0x3190))
KOSYL = set(range(0xAC00, 0xD7A4))
UNI_KO = BASE | KOSYL
UNI_LAT = BASE

# File names observed in google/fonts (read from the partial clone listing at build time)
LISTING = '/workspace/work/google-fonts-ofl-files.txt'


def fetch(url, dest):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=120) as r:
        data = r.read()
    if dest:
        open(dest, 'wb').write(data)
    return data


def listing_for(slug):
    files = []
    with open(LISTING) as fh:
        for line in fh:
            p = line.strip().split('/')
            if len(p) == 3 and p[0] == 'ofl' and p[1] == slug:
                files.append(p[2])
    return sorted(set(files))


def family_name(ttf_path):
    f = TTFont(ttf_path, lazy=True)
    name = f['name']
    try:
        fam = name.getDebugName(16) or name.getDebugName(1)
    finally:
        f.close()
    return fam


def weight_range(ttf_path):
    f = TTFont(ttf_path, lazy=True)
    try:
        if 'fvar' in f:
            for axis in f['fvar'].axes:
                if axis.axisTag == 'wght':
                    return [int(round(axis.minValue)), int(round(axis.maxValue))]
    finally:
        f.close()
    return None


def subset_font(src, dst, unicodes):
    opts = subset.Options()
    opts.flavor = 'woff2'
    opts.layout_features = ['*']
    opts.name_IDs = ['*']
    opts.notdef_outline = True
    opts.recalc_bounds = True
    opts.drop_tables += ['FFTM']
    font = subset.load_font(src, opts)
    s = subset.Subsetter(options=opts)
    s.populate(unicodes=unicodes)
    s.subset(font)
    font.flavor = 'woff2'
    font.save(dst)
    return os.path.getsize(dst)


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def stack_for(fam, font_face, category, languages):
    ko = 'ko' in languages
    if fam == 'Noto Sans KR':
        return '"Noto Sans KR", "Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'
    if category == 'mono':
        return f'"{font_face}", ui-monospace, SFMono-Regular, "Pretendard Variable", Pretendard, monospace'
    if category == 'serif':
        return f'"{font_face}", "Noto Serif KR", "Gowun Batang", Georgia, "Pretendard Variable", Pretendard, serif'
    if ko:
        return f'"{font_face}", "Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'
    return f'"{font_face}", "Pretendard Variable", Pretendard, "Apple SD Gothic Neo", sans-serif'


def process(slug, lang, category, existing_families):
    files = listing_for(slug)
    if 'OFL.txt' not in files:
        print('SKIP (no OFL.txt)', slug); return None
    ttfs = [f for f in files if f.lower().endswith(('.ttf', '.otf'))]
    if not ttfs:
        print('SKIP (no ttf)', slug, files); return None
    upright = [f for f in ttfs if not re.search(r'italic|oblique', f, re.I)]
    if upright:
        ttfs = upright
    variable = [f for f in ttfs if ('wght' in f.lower() or 'variable' in f.lower())]
    if variable:
        # prefer the single [wght] file over multi-axis ones when both exist
        variable.sort(key=lambda f: (f.count(','), f.lower().count('wght') == 0))
        chosen = [variable[0]]
    else:
        def pick(kw):
            for f in ttfs:
                if kw in f:
                    return f
            return None
        reg = pick('Regular') or ttfs[0]
        bold = pick('Bold')
        chosen = [reg] + ([bold] if bold and bold != reg else [])
    folder = os.path.join(DL, slug); os.makedirs(folder, exist_ok=True)
    records = []
    fam = None
    for fname in chosen:
        url = f'https://raw.githubusercontent.com/google/fonts/main/ofl/{slug}/' + urllib.parse.quote(fname)
        dest = os.path.join(folder, fname)
        if not os.path.exists(dest):
            try:
                fetch(url, dest)
            except Exception as e:
                print('FAIL download', slug, fname, e); return None
        if fam is None:
            fam = family_name(dest)
        is_var = bool(re.search(r'wght|variable', fname, re.I))
        weight = 400
        if not is_var:
            m = re.search(r'(Thin|ExtraLight|Light|Regular|Medium|SemiBold|DemiBold|Bold|ExtraBold|Black)', fname)
            weight = {'Regular': 400, 'Bold': 700, 'Medium': 500, 'Light': 300, 'ExtraBold': 800, 'Black': 900, 'SemiBold': 600, 'DemiBold': 600}.get(m.group(1) if m else 'Regular', 400)
        outname = re.sub(r'[^A-Za-z0-9]+', '', f"{fam}-{'Variable' if is_var else weight}") + '.woff2'
        outpath = os.path.join(OUT, outname)
        unicodes = UNI_KO if lang == 'ko' else UNI_LAT
        if os.path.exists(outpath) and os.path.getsize(outpath) > 5000:
            size = os.path.getsize(outpath)
        else:
            size = subset_font(dest, outpath, unicodes)
        records.append({'file': outname, 'weight': weight, 'variable': is_var, 'bytes': size, 'sha256': sha256(outpath), 'sourceFile': fname})
        print(f'  subset {slug:22} {fname:38} -> {outname:36} {size//1024}KB')
    if fam in existing_families and fam != 'Noto Sans KR':
        print('SKIP duplicate family name', fam, slug); return None
    # license text (must be real SIL OFL 1.1)
    lic_dest = os.path.join(LIC, f'OFL-1.1-{re.sub(r"[^A-Za-z0-9]+", "", fam)}.txt')
    if not os.path.exists(lic_dest) or os.path.getsize(lic_dest) < 500:
        fetch(f'https://raw.githubusercontent.com/google/fonts/main/ofl/{slug}/OFL.txt', lic_dest)
    lic_text = open(lic_dest, encoding='utf-8', errors='ignore').read()
    if 'SIL OPEN FONT LICENSE' not in lic_text.upper() or '1.1' not in lic_text:
        print('FAIL license not OFL 1.1', slug, lic_dest); return None
    var_range = weight_range(os.path.join(folder, chosen[0])) if records and records[0]['variable'] else None
    if records and records[0]['variable']:
        weights = [var_range] if var_range else [400]
    else:
        weights = sorted(set(r['weight'] for r in records))
    return {
        'id': slug,
        'family': fam,
        'fontFace': fam,
        'category': category,
        'languages': ['ko', 'latin'] if lang == 'ko' else ['latin'],
        'weights': weights,
        'variable': bool(records and records[0]['variable']),
        'files': [{'file': r['file'], 'weight': r['weight'] if not r['variable'] else None, 'variable': r['variable'], 'path': f'src/assets/fonts/{r["file"]}', 'bytes': r['bytes'], 'sha256': r['sha256'], 'sourceFile': r['sourceFile']} for r in records],
        'source': f'https://github.com/google/fonts/tree/main/ofl/{slug}',
        'license': 'OFL-1.1',
        'licenseFile': os.path.relpath(lic_dest, REPO),
        'subset': 'hangul+latin' if lang == 'ko' else 'latin',
        'bundled': True,
        'legacy': False,
        'stack': stack_for(fam, fam, category, ['ko', 'latin'] if lang == 'ko' else ['latin']),
    }


def main():
    catalog = json.load(open(CATALOG, encoding='utf-8'))
    existing_families = {e['family'] for e in catalog if e.get('bundled')}
    # drop any previously added REV06 entries so re-runs are idempotent
    new_fams = set()
    to_process = []
    for slug, lang, cat in NEW:
        to_process.append(slug)
    existing_except_alias = {e['family'] for e in catalog if e.get('bundled') and e['family'] != 'Noto Sans KR'}
    by_slug = {e.get('id'): i for i, e in enumerate(catalog)}
    added = []
    for slug, lang, cat in NEW:
        print('==', slug, lang, cat)
        rec = process(slug, lang, cat, existing_except_alias | {a['family'] for a in added if a['family'] != 'Noto Sans KR'})
        if not rec:
            continue
        # replace existing entry with same family/id (Noto Sans KR alias promotion or re-run)
        replaced = False
        for i, e in enumerate(catalog):
            if e['family'] == rec['family'] or e.get('id') == rec['id']:
                catalog[i] = rec
                replaced = True
                break
        if not replaced:
            catalog.append(rec)
        added.append(rec)
        json.dump(catalog, open(CATALOG, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    # sort? preserve base order (legacy + rev04) and append new in defined order
    # reorder: keep original entries that are not in added order? simplest: leave insertion order
    # ensure unique families & ids
    fams = [e['family'] for e in catalog]
    ids = [e['id'] for e in catalog]
    assert len(fams) == len(set(fams)), 'duplicate family'
    assert len(ids) == len(set(ids)), 'duplicate id'
    json.dump(catalog, open(CATALOG, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

    # regenerate @font-face section
    blocks = []
    for e in catalog:
        if not e.get('bundled'):
            continue
        for f in e['files']:
            if f['variable']:
                w = '100 900'
            elif len(e['files']) == 1:
                w = '100 900'
            else:
                w = str(f['weight'])
            blocks.append(f'''@font-face {{
  font-family: "{e['fontFace']}";
  font-style: normal;
  font-weight: {w};
  font-display: swap;
  src: url("../assets/fonts/{f['file']}") format("woff2");
}}''')
    css_path = os.path.join(REPO, 'src/styles/fonts.css')
    css = open(css_path, encoding='utf-8').read()
    marker = '/* ==== REV04 FONT CATALOG (generated by scripts/gen-font-catalog.py) ==== */'
    if marker in css:
        css = css[:css.index(marker)].rstrip() + '\n\n'
    css += marker + '\n' + '\n\n'.join(blocks) + '\n'
    open(css_path, 'w', encoding='utf-8').write(css)
    bundled = [e for e in catalog if e.get('bundled')]
    ko = [e for e in bundled if 'ko' in e['languages']]
    lat = [e for e in bundled if 'ko' not in e['languages']]
    print('TOTAL catalog', len(catalog), 'bundled', len(bundled), 'korean', len(ko), 'latin', len(lat), 'woff2', sum(len(e['files']) for e in bundled), 'bytes', sum(f['bytes'] for e in bundled for f in e['files']))


if __name__ == '__main__':
    main()
