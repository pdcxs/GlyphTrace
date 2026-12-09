from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

SIZE = 1024
OUT = Path(__file__).resolve().parent.parent / "assets" / "glyphtrace-icon.png"
OUT.parent.mkdir(parents=True, exist_ok=True)

# Warm paper background with a soft radial glow.
y, x = np.mgrid[0:SIZE, 0:SIZE].astype(np.float32)
cx, cy = SIZE * 0.5, SIZE * 0.42
distance = np.sqrt((x - cx) ** 2 + (y - cy) ** 2) / (SIZE * 0.75)
glow = np.clip(1 - distance, 0, 1) ** 2
base = np.zeros((SIZE, SIZE, 3), dtype=np.float32)
base[:, :] = np.array([243, 238, 227], dtype=np.float32)
warm = np.array([252, 246, 232], dtype=np.float32)
base = base * (1 - glow[..., None] * 0.5) + warm * (glow[..., None] * 0.5)

# Very subtle paper grain.
rng = np.random.default_rng(1818)
noise = rng.normal(0, 1.8, (SIZE, SIZE, 1)).repeat(3, axis=2)
base = np.clip(base + noise, 0, 255).astype(np.uint8)
image = Image.fromarray(base, "RGB").convert("RGBA")

# Soft shadow behind the seal.
shadow = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
shadow_draw = ImageDraw.Draw(shadow)
shadow_draw.rounded_rectangle(
    (154, 172, 886, 904),
    radius=190,
    fill=(80, 45, 31, 54),
)
shadow = shadow.filter(ImageFilter.GaussianBlur(36))
image = Image.alpha_composite(image, shadow)

draw = ImageDraw.Draw(image)
# Cinnabar seal.
seal_box = (148, 144, 876, 872)
draw.rounded_rectangle(seal_box, radius=184, fill=(168, 75, 53, 255))
# Slightly lighter top edge for depth.
draw.rounded_rectangle(
    (170, 162, 854, 840),
    radius=166,
    outline=(199, 117, 91, 80),
    width=7,
)
# Inner cream keyline, like a carved seal.
draw.rounded_rectangle(
    (207, 203, 817, 813),
    radius=132,
    outline=(255, 244, 222, 130),
    width=8,
)

font = ImageFont.truetype(r"C:\Windows\Fonts\simkai.ttf", 505)
text = "拾"
bbox = draw.textbbox((0, 0), text, font=font)
text_width = bbox[2] - bbox[0]
text_height = bbox[3] - bbox[1]
text_x = (SIZE - text_width) / 2 - bbox[0]
text_y = (SIZE - text_height) / 2 - bbox[1] - 8
# A hair of shadow to keep the brush stroke legible at small sizes.
draw.text(
    (text_x + 7, text_y + 10),
    text,
    font=font,
    fill=(116, 45, 31, 90),
)
draw.text((text_x, text_y), text, font=font, fill=(255, 247, 232, 255))

# Tiny corner registration marks, kept away from the seal edges.
mark = (126, 112, 82, 95)
length = 34
for x0, y0, dx, dy in (
    (104, 104, 1, 1),
    (920, 104, -1, 1),
    (104, 920, 1, -1),
    (920, 920, -1, -1),
):
    draw.line((x0, y0, x0 + dx * length, y0), fill=mark, width=5)
    draw.line((x0, y0, x0, y0 + dy * length), fill=mark, width=5)

image.convert("RGB").save(OUT, "PNG")
print(OUT)
