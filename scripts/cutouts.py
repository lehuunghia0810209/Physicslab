"""Crops the transparent pictures made by cutouts.cjs to the instrument and saves them as 1120 x 630 WebP.
An instrument that runs out of the picture keeps its frame, so it also runs out of the card.
Usage: python scripts/cutouts.py <folder with png>"""
import glob, os, sys
from PIL import Image

W, H, PAD = 1120, 630, 26
def box(path):
    return Image.open(path).convert('RGBA').getchannel('A').point(lambda a: 255 if a > 90 else 0).getbbox()   # soft shadows do not count


for path in sorted(glob.glob(os.path.join(sys.argv[1], '*.png'))):
    picture, first = Image.open(path).convert('RGBA'), path.replace('-then.png', '.png')
    pair = [box(p) for p in (first, first[:-4] + '-then.png') if os.path.exists(p)]   # both states share one frame, so only the change moves
    left, top, right, bottom = min(b[0] for b in pair), min(b[1] for b in pair), max(b[2] for b in pair), max(b[3] for b in pair)
    if left == 0 or right == picture.width or bottom == picture.height:
        out = picture.resize((W, H), Image.LANCZOS)
    else:
        scale = min((W - 2 * PAD) / (right - left), (H - 2 * PAD) / (bottom - top)); w, h = W / scale, H / scale
        sheet = Image.new('RGBA', (picture.width * 2, picture.height * 2)); sheet.paste(picture, (picture.width // 2, picture.height // 2))
        x, y = (left + right) / 2 + picture.width // 2, (top + bottom) / 2 + picture.height // 2
        out = sheet.resize((W, H), Image.LANCZOS, (x - w / 2, y - h / 2, x + w / 2, y + h / 2))
    name = os.path.join('public', 'cutouts', os.path.basename(path)[:-4] + '.webp')
    out.save(name, quality=80, alpha_quality=80, method=6)
    print(os.path.getsize(name) // 1024, 'KB', name)
