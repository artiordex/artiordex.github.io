# 파일명: subset-font.py
# 경로: scripts/subset-font.py
# 목적: 사이트가 실제 사용하는 문자만 담은 별도 이름의 가변 웹 글꼴을 생성함
# 작성자: AI전략팀
# 작성일: 2026-12-27
# 수정일: 2026-12-27
# /// script
# requires-python = ">=3.10"
# dependencies = ["fonttools==4.69.1", "brotli==1.2.1"]
# ///

from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[1]
fonts = root / "assets" / "fonts"
source = fonts / "PretendardVariable.woff2"
output = fonts / "ShiwooText.woff2"
points = set(range(0x20, 0x180)) | set(range(0x2000, 0x2070))
for directory in ["src", "projects", "inside", "executive", "curiosity", "assets/images"]:
    for file in (root / directory).rglob("*"):
        if file.suffix in {".ts", ".html", ".scss", ".svg"}:
            points.update(map(ord, file.read_text(encoding="utf-8")))
for file in [*root.glob("*.html"), root / "src/data/gallery.json"]:
    points.update(map(ord, file.read_text(encoding="utf-8")))

# 영상 설명은 지연 로드하므로 첫 화면용 글꼴에는 한국어에 필요한 글자만 추가함
captions = (root / "src/data/expertise-translations.json").read_text(encoding="utf-8")
points.update(ord(char) for char in captions if "가" <= char <= "힣")

font = TTFont(source, recalcTimestamp=False)
options = subset.Options()
options.name_IDs = ["*"]
options.name_languages = ["*"]
options.name_legacy = True
subsetter = subset.Subsetter(options=options)
subsetter.populate(unicodes=points)
subsetter.subset(font)
# 원본의 저작권과 OFL 고지를 남기고 수정본의 제품명과 내부 이름을 분리함
for record in font["name"].names:
    if record.nameID in {0, 13, 14}:
        continue
    value = record.toUnicode()
    for original, replacement in (("PretendardVariable", "ShiwooText"),
                                  ("Pretendard", "Shiwoo Text"), ("프리텐다드", "Shiwoo Text")):
        value = value.replace(original, replacement)
    if record.nameID in {1, 4, 16, 21}:
        value = "Shiwoo Text"
    if record.nameID in {6, 25}:
        value = "ShiwooText"
    record.string = value.encode(record.getEncoding())
font.flavor = "woff2"
font.save(output)
print(f"{output.name} {len(font.getBestCmap())} glyphs, {output.stat().st_size:,} bytes")
