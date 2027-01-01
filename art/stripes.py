"""Paint the watercolor stripes for the back of the card and the matching border for the front (5.25 x 7.25 in with bleed, 600 dpi)."""
import sys
import cv2
import numpy as np

W, H = 3150, 4350
rng = np.random.default_rng(22)


def noise(w, h, fx, fy, octaves=4):
    """Smooth value noise in 0..1; fx/fy are cells across the image at the lowest octave."""
    out, amp, total = np.zeros((h, w), np.float32), 1.0, 0.0
    for _ in range(octaves):
        grid = rng.random((int(fy) + 3, int(fx) + 3)).astype(np.float32)
        out += amp * cv2.resize(grid, (w, h), interpolation=cv2.INTER_CUBIC)
        total += amp
        amp *= 0.5
        fx, fy = min(fx * 2.1, w / 3), min(fy * 2.1, h / 3)
    return np.clip(out / total, 0, 1)


def stripe_layer(w, h, count, first, pitch, thick, scale):
    y = np.arange(h, dtype=np.float32)[:, None]
    alpha = np.zeros((h, w), np.float32)
    pool = np.zeros((h, w), np.float32)
    for i in range(count):
        def edge(slow, fast, f):
            return ((noise(w, 1, 3, 1, 3) - .5) * slow + (noise(w, 1, f, 1, 4) - .5) * fast) * scale
        top = first + i * pitch + edge(52, 16, 40)
        bot = first + i * pitch + thick + edge(80, 14, 30)
        # crisp loaded-brush top edge; the bottom edge breaks up into horizontal bristle marks
        bristle = noise(w, h, 14, h / (15 * scale), 2) - .5
        a = np.clip((y - top) / (4 * scale) + .5, 0, 1) * np.clip((bot - y + bristle * 58 * scale) / (16 * scale) + .5, 0, 1)
        alpha = np.maximum(alpha, a)
        # pigment settles in a thin dark line at both edges and pools low in the stroke
        t = np.clip((y - top) / (bot - top), 0, 1)
        rim = np.exp(-np.abs(y - top) / (9 * scale)) * .35 + np.exp(-np.abs(bot - y) / (14 * scale)) * .5
        pool += a * (rim + .55 * t ** 1.6)
    return alpha, pool


def paint(w, h, count, first, pitch, thick, scale=None):
    alpha, pool = stripe_layer(w, h, count, first, pitch, thick, scale or w / 3150)
    blotch = noise(w, h, 4, 12, 5)
    streak = noise(w, h, 5, h / 26, 3)       # long horizontal bristle marks
    grain = noise(w, h, w / 5, h / 5, 1)
    depth = np.clip(.12 + .62 * pool * (.45 + 1.1 * blotch) + .55 * (blotch - .42) + .34 * (streak - .5) + .10 * (grain - .5), 0, 1)
    pale = np.array([250, 208, 205], np.float32)
    deep = np.array([238, 142, 138], np.float32)
    rgb = pale + (deep - pale) * depth[..., None]
    # dry-brush skips let the paper through near the bottom edges
    dry = np.clip((noise(w, h, 40, h / 9, 2) - .70) * 6, 0, 1) * np.clip(pool - .5, 0, 1)
    a = np.clip(alpha - dry * .7, 0, 1)
    return rgb, a


def border(visible=150, bleed=75, overlap=.45):
    """One stroke along each edge of the card, running off the paper, darker where two strokes cross."""
    edge, hidden = bleed + visible, 165
    across = paint(W, H, 2, -hidden, H - edge + hidden, edge + hidden, 1)
    down = [np.rot90(layer) for layer in paint(H, W, 2, -hidden, W - edge + hidden, edge + hidden, 1)]
    (rgb1, a1), (rgb2, a2) = across, down
    a1, a2 = a1[..., None], a2[..., None]
    crossed = rgb2 * (1 - overlap + overlap * rgb1 / 255)
    return (255 * (1 - a1) + rgb1 * a1) * (1 - a2) + (rgb2 * (1 - a1) + crossed * a1) * a2


if __name__ == "__main__":
    pitch = 800
    rgb, a = paint(W, H, 6, -75, pitch, 430)
    paper = np.array([255, 255, 255], np.float32)
    out = rgb * a[..., None] + paper * (1 - a[..., None])
    cv2.imwrite("card/back-art.png", out[..., ::-1].round().astype(np.uint8))

    # one wide band for the website, transparent outside the paint
    w, h = 2400, 330
    rgb, a = paint(w, h, 1, 45, h, 230)
    rgba = np.dstack([rgb[..., ::-1], a * 255]).round().astype(np.uint8)
    cv2.imwrite("docs/img/stripe.webp", rgba, [cv2.IMWRITE_WEBP_QUALITY, 82])

    rng = np.random.default_rng(6)
    cv2.imwrite("card/border-art.png", border()[..., ::-1].round().astype(np.uint8))
    print("stripes ok", file=sys.stderr)
