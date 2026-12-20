# usage: python3 -I contact.py <me_dir> <ref_dir> <out_prefix> <t0> <t1>
import sys, os
from PIL import Image, ImageDraw, ImageFont
me, ref, out, t0, t1 = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4]), float(sys.argv[5])
W, H, G = 480, 270, 8
fp = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
font = ImageFont.truetype(fp, 16) if os.path.exists(fp) else ImageFont.load_default()
ts = []
t = t0
while t <= t1 + 1e-6:
    ts.append(round(t, 2)); t += 0.5
rows = (len(ts) + 1) // 2
sheet = Image.new('RGB', (4 * W + 5 * G, rows * (H + 24) + G), (255, 255, 255))
d = ImageDraw.Draw(sheet)
for i, t in enumerate(ts):
    k = int(round(t * 2))
    r, c = divmod(i, 2)
    y = G + r * (H + 24)
    for j, (path, tag) in enumerate([(f'{ref}/r_{k+1:03d}.jpg', 'ref'), (f'{me}/m_{k:03d}.jpg', 'new')]):
        x = G + (c * 2 + j) * (W + G)
        if os.path.exists(path):
            im = Image.open(path).convert('RGB').resize((W, H), Image.LANCZOS)
            sheet.paste(im, (x, y + 20))
        d.text((x, y + 1), f'{t:.1f}s {tag}', fill=(0, 0, 0) if tag == 'ref' else (200, 70, 0), font=font)
sheet.save(out, quality=85)
print(out, sheet.size)
