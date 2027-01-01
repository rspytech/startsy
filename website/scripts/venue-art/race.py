# python scripts/venue-art/race.py (after node scripts/venue-art.mjs race): makes the two pictures of the racing car ready for the game: cut to size, and its red takes the buyer's colour (src/world/art/life.js)
import os
from PIL import Image
def red(l): # how much red tint() in art/life.js gives for this brightness, for the red of PAINTS
    m = min(1, max(0, (l - 0.62) / 0.4)); return 82 * (1 - m) * min(1, l / 0.66) + 207 * m * max(1, l)
BRIGHT = [red(i / 150) for i in range(256)]
for name, k in (('race', 11), ('race-1', 7)):
    path = f'public/world/venue/{name}.webp'
    im = Image.open(path).convert('RGBA'); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a <= 150: px[x, y] = (0, 0, 0, a if a > 34 else 0) # a shadow, or nothing
            elif r > 75 and r > 1.7 * max(g, b): s = max(0, min(g, b) - 6) / 255; want = (r - 246 * s) / (1 - s); px[x, y] = (min(range(256), key=lambda i: abs(BRIGHT[i] - want)), int(s * 255), 255, 254)
            else: px[x, y] = (r, g, b, 255)
    box = im.getbbox(); im.crop(box).save(f'public/world/life/{name}.png', optimize=True); im.close(); os.remove(path)
    print(name, [box[2] - box[0], box[3] - box[1], 30 * k - box[0], 21 * k - box[1], k, 1]) # the second line belongs into src/world/art/life.json
