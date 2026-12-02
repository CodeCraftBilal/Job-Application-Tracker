#!/usr/bin/env python3
"""
Generate the JobTrack favicon set (zero dependencies, Python 3.8+ stdlib only).

Design: indigo rounded square (matches the sidebar/landing logo `bg-indigo-600`
+ lucide `BriefcaseBusiness`) with a white briefcase glyph.

Outputs (Next.js App Router metadata file conventions):
  app/favicon.ico     -> multi-size ICO (16, 32, 48, 64) with PNG-encoded frames
  app/icon.svg        -> scalable icon for modern browsers
  app/apple-icon.png  -> 180x180 Apple touch icon

Usage (from the project root):
  python scripts/generate-favicon.py
  python scripts/generate-favicon.py --out-dir app --supersample 6
"""

from __future__ import annotations

import argparse
import struct
import zlib
from pathlib import Path

# --------------------------------------------------------------------------- #
# Brand / geometry (all coordinates live in a 64x64 design grid)
# --------------------------------------------------------------------------- #
GRID = 64.0
BG_START = (0x63, 0x66, 0xF1)  # indigo-500  (#6366f1) - top-left
BG_END = (0x43, 0x38, 0xCA)    # indigo-700  (#4338ca) - bottom-right
WHITE = (0xFF, 0xFF, 0xFF)

BG_RECT = (0, 0, 64, 64, 14)              # x0, y0, x1, y1, radius
HANDLE_OUTER = (23, 12, 41, 26, 4.5)
HANDLE_INNER = (27.5, 16.5, 36.5, 26, 1.5)
BODY = (11, 21, 53, 51, 6)
BAND = (11, 32, 53, 35.5, 0)              # strap across the briefcase (bg colour)
CLASP = (28, 29, 36, 38.5, 2)             # white clasp sitting on the strap

ICO_SIZES = (16, 32, 48, 64)
APPLE_SIZE = 180
DETAIL_MIN_PX = 24  # below this size, drop strap/clasp so the glyph stays crisp


def in_round_rect(x: float, y: float, rect) -> bool:
    x0, y0, x1, y1, r = rect
    if x < x0 or x > x1 or y < y0 or y > y1:
        return False
    if r <= 0:
        return True
    cx = min(max(x, x0 + r), x1 - r)
    cy = min(max(y, y0 + r), y1 - r)
    dx, dy = x - cx, y - cy
    return dx * dx + dy * dy <= r * r


def bg_color(x: float, y: float):
    t = max(0.0, min(1.0, (x + y) / (2 * GRID)))
    return tuple(s + (e - s) * t for s, e in zip(BG_START, BG_END))


def sample(x: float, y: float, detailed: bool):
    """Return (r, g, b, a) for a point in the 64x64 design grid."""
    if not in_round_rect(x, y, BG_RECT):
        return (0.0, 0.0, 0.0, 0.0)

    bg = bg_color(x, y)
    handle = in_round_rect(x, y, HANDLE_OUTER) and not in_round_rect(x, y, HANDLE_INNER)
    body = in_round_rect(x, y, BODY)

    if body:
        if detailed and in_round_rect(x, y, BAND) and not in_round_rect(x, y, CLASP):
            return (*bg, 1.0)
        return (*WHITE, 1.0)
    if handle:
        return (*WHITE, 1.0)
    return (*bg, 1.0)


def render(size: int, ss: int) -> bytes:
    """Render RGBA pixels with ss x ss supersampling anti-aliasing."""
    detailed = size >= DETAIL_MIN_PX
    scale = GRID / size
    n = ss * ss
    out = bytearray()
    for py in range(size):
        for px in range(size):
            r = g = b = a = 0.0
            for sy in range(ss):
                for sx in range(ss):
                    x = (px + (sx + 0.5) / ss) * scale
                    y = (py + (sy + 0.5) / ss) * scale
                    cr, cg, cb, ca = sample(x, y, detailed)
                    r += cr * ca
                    g += cg * ca
                    b += cb * ca
                    a += ca
            if a > 0:
                out += bytes((round(r / a), round(g / a), round(b / a), round(255 * a / n)))
            else:
                out += b"\x00\x00\x00\x00"
    return bytes(out)


def encode_png(size: int, rgba: bytes) -> bytes:
    def chunk(tag: bytes, data: bytes) -> bytes:
        return (
            struct.pack(">I", len(data))
            + tag
            + data
            + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    stride = size * 4
    raw = b"".join(b"\x00" + rgba[y * stride:(y + 1) * stride] for y in range(size))
    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)  # 8-bit RGBA
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(raw, 9))
        + chunk(b"IEND", b"")
    )


def encode_ico(frames: list[tuple[int, bytes]]) -> bytes:
    """Build an ICO container holding PNG-compressed frames (Vista+ format)."""
    header = struct.pack("<HHH", 0, 1, len(frames))
    entries = b""
    data = b""
    offset = 6 + 16 * len(frames)
    for size, png in frames:
        dim = 0 if size >= 256 else size
        entries += struct.pack("<BBBBHHII", dim, dim, 0, 0, 1, 32, len(png), offset)
        data += png
        offset += len(png)
    return header + entries + data


def rr_path(rect) -> str:
    x0, y0, x1, y1, r = rect
    return f'<rect x="{x0}" y="{y0}" width="{x1 - x0}" height="{y1 - y0}" rx="{r}"/>'


def build_svg() -> str:
    hx0, hy0, hx1, hy1, hr = HANDLE_OUTER
    ix0, iy0, ix1, iy1, ir = HANDLE_INNER
    bx0, by0, bx1, by1, _ = BAND
    hex_ = lambda c: "#%02x%02x%02x" % c  # noqa: E731
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="{hex_(BG_START)}"/>
      <stop offset="1" stop-color="{hex_(BG_END)}"/>
    </linearGradient>
    <mask id="handle">
      <rect x="{hx0}" y="{hy0}" width="{hx1 - hx0}" height="{hy1 - hy0}" rx="{hr}" fill="#fff"/>
      <rect x="{ix0}" y="{iy0}" width="{ix1 - ix0}" height="{iy1 - iy0}" rx="{ir}" fill="#000"/>
    </mask>
  </defs>
  <g fill="url(#bg)">{rr_path(BG_RECT)}</g>
  <rect x="{hx0}" y="{hy0}" width="{hx1 - hx0}" height="{hy1 - hy0}" fill="#fff" mask="url(#handle)"/>
  <g fill="#fff">{rr_path(BODY)}</g>
  <rect x="{bx0}" y="{by0}" width="{bx1 - bx0}" height="{by1 - by0}" fill="url(#bg)"/>
  <g fill="#fff">{rr_path(CLASP)}</g>
</svg>
"""


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(description="Generate JobTrack favicons.")
    parser.add_argument("--out-dir", default=str(root / "app"), help="output directory (default: app/)")
    parser.add_argument("--supersample", type=int, default=5, help="anti-aliasing factor (default: 5)")
    args = parser.parse_args()

    out = Path(args.out_dir)
    out.mkdir(parents=True, exist_ok=True)

    frames = [(s, encode_png(s, render(s, args.supersample))) for s in ICO_SIZES]
    (out / "favicon.ico").write_bytes(encode_ico(frames))
    (out / "apple-icon.png").write_bytes(encode_png(APPLE_SIZE, render(APPLE_SIZE, args.supersample)))
    (out / "icon.svg").write_text(build_svg(), encoding="utf-8")

    for name in ("favicon.ico", "apple-icon.png", "icon.svg"):
        print(f"wrote {out / name} ({(out / name).stat().st_size} bytes)")


if __name__ == "__main__":
    main()
