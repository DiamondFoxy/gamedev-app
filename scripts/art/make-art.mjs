// Draws the GameSprout illustrations used for chapter and course covers,
// glossary terms and reward cards. One look for all of them: a dark
// gradient, a soft glow, a faint grid and one motif drawn in the item's
// accent colour. No text in the pictures; each card shows its own title.
// Run: node scripts/art/make-art.mjs  (writes public/learning/art/*.svg)
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  chapterPhotos,
  coursePhotos,
  termPhotos,
} from "../learning-content/engine-photos.mjs";

const OUT = "public/learning/art";
const INK = "#0B1300";
const WHITE = "#F3F6F8";

/* ---------- drawing helpers (a 640×360 canvas; covers use 600×340) ---------- */
const rect = (x, y, w, h, fill, rx = 0, extra = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;
const circle = (cx, cy, r, fill, extra = "") =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${extra}/>`;
const path = (d, fill, extra = "") =>
  `<path d="${d}" fill="${fill}" ${extra}/>`;
const line = (x1, y1, x2, y2, stroke, width = 4, extra = "") =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" ${extra}/>`;
const stroke = (c, w = 4) =>
  `stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const soft = (c, o = 0.18) => `fill="${c}" fill-opacity="${o}"`;

/* ---------- motifs: each draws around the centre (320, 180) ---------- */
const motifs = {
  platformer: (a, b) =>
    rect(110, 250, 420, 26, a, 8) +
    rect(150, 190, 120, 18, b, 6) +
    rect(360, 150, 120, 18, b, 6) +
    rect(300, 206, 36, 44, a, 8) +
    circle(318, 222, 5, INK) +
    [190, 230, 400, 440]
      .map((x, i) => circle(x, i < 2 ? 170 : 130, 10, "#FFD166"))
      .join(""),
  cube3d: (a, b) =>
    path(
      "M320 90 L420 140 L420 250 L320 300 L220 250 L220 140 Z",
      a,
      'fill-opacity="0.25"',
    ) +
    path("M320 90 L420 140 L320 190 L220 140 Z", a) +
    path("M320 190 L420 140 L420 250 L320 300 Z", b) +
    path("M320 190 L320 300 L220 250 L220 140 Z", a, 'fill-opacity="0.6"') +
    `<ellipse cx="320" cy="312" rx="120" ry="16" ${soft(a, 0.2)}/>`,
  blueprint: (a, b) =>
    [
      [150, 110, "Event"],
      [330, 90, "Branch"],
      [330, 210, "Spawn"],
    ]
      .map(
        ([x, y]) =>
          rect(x, y, 150, 70, "#18212A", 10, `stroke="${a}" stroke-width="3"`) +
          rect(x, y, 150, 18, a, 10),
      )
      .join("") +
    path("M300 150 C 315 150 315 125 330 125", "none", stroke(b, 4)) +
    path("M300 150 C 315 150 315 245 330 245", "none", stroke(b, 4)) +
    circle(300, 150, 7, b) +
    circle(330, 125, 7, b) +
    circle(330, 245, 7, b),
  godot: (a, b) =>
    rect(220, 110, 200, 150, a, 40) +
    circle(275, 175, 26, WHITE) +
    circle(365, 175, 26, WHITE) +
    circle(280, 178, 12, INK) +
    circle(360, 178, 12, INK) +
    rect(285, 220, 70, 14, INK, 7) +
    rect(240, 80, 20, 44, a, 8) +
    rect(380, 80, 20, 44, a, 8) +
    rect(200, 255, 240, 22, b, 10),
  design: (a, b) =>
    rect(170, 90, 300, 190, "#18212A", 14, `stroke="${a}" stroke-width="3"`) +
    path("M210 240 L270 170 L320 210 L370 140 L430 240", "none", stroke(a, 5)) +
    [210, 270, 320, 370, 430]
      .map((x, i) => circle(x, [240, 170, 210, 140, 240][i], 9, b))
      .join("") +
    rect(200, 110, 90, 12, b, 6) +
    rect(200, 128, 60, 10, a, 5, 'fill-opacity="0.5"'),
  palette: (a, b) =>
    path(
      "M320 90 C 420 90 470 150 460 210 C 450 260 400 250 380 270 C 360 300 320 300 290 290 C 200 270 170 210 190 160 C 210 110 260 90 320 90 Z",
      "#18212A",
      `stroke="${a}" stroke-width="3"`,
    ) +
    [
      [250, 160, "#FF6FA8"],
      [300, 130, "#FFD166"],
      [360, 135, "#B8F15A"],
      [410, 175, "#5AD1F1"],
      [240, 220, "#C38BFF"],
    ]
      .map(([x, y, c]) => circle(x, y, 20, c))
      .join("") +
    path("M380 300 L460 120", "none", stroke(b, 10)) +
    path("M452 128 L470 100 L478 118 Z", b),
  pixel: (a, b) => {
    const art = [
      "..aaaa..",
      ".abbbba.",
      "abwbbwba",
      "abbbbbba",
      "abaaaaba",
      ".abbbba.",
      "..a..a..",
      ".aa..aa.",
    ];
    const cell = 24;
    let out = "";
    art.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (ch === ".") return;
        const c = ch === "a" ? a : ch === "b" ? b : WHITE;
        out += rect(224 + x * cell, 84 + y * cell, cell - 2, cell - 2, c, 3);
      }),
    );
    return out;
  },
  audio: (a, b) =>
    [...Array(24)]
      .map((_, i) => {
        const h = 30 + Math.abs(Math.sin(i * 0.7)) * 120 + (i % 3) * 10;
        return rect(150 + i * 14, 180 - h / 2, 8, h, i % 4 ? a : b, 4);
      })
      .join("") +
    circle(500, 110, 26, "none", stroke(b, 5)) +
    path("M500 84 L500 40 L530 50", "none", stroke(b, 5)),
  code: (a, b) =>
    rect(160, 80, 320, 200, "#18212A", 14, `stroke="${a}" stroke-width="3"`) +
    [
      circle(185, 100, 6, "#FF6FA8"),
      circle(205, 100, 6, "#FFD166"),
      circle(225, 100, 6, a),
    ].join("") +
    [
      [190, 130, 120, b],
      [210, 155, 180, a],
      [210, 180, 140, a],
      [230, 205, 100, b],
      [190, 230, 90, a],
    ]
      .map(([x, y, w, c]) =>
        rect(x, y, w, 12, c, 6, c === a ? 'fill-opacity="0.7"' : ""),
      )
      .join("") +
    path("M400 150 L430 180 L400 210", "none", stroke(b, 6)),
  rocket: (a, b) =>
    path(
      "M320 70 C 370 110 380 180 360 240 L280 240 C 260 180 270 110 320 70 Z",
      WHITE,
    ) +
    circle(320, 150, 20, a) +
    circle(320, 150, 11, "#18212A") +
    path("M280 210 L245 260 L285 245 Z", b) +
    path("M360 210 L395 260 L355 245 Z", b) +
    path("M295 245 L320 305 L345 245 Z", "#FFB347") +
    path("M305 245 L320 285 L335 245 Z", "#FFD166"),
  map: (a, b) =>
    [...Array(6)]
      .map((_, y) =>
        [...Array(10)]
          .map((_, x) => {
            const water = (x + y * 3) % 7 === 0 || (x > 6 && y > 3);
            const hill = (x * 5 + y) % 9 === 0;
            return rect(
              160 + x * 32,
              85 + y * 32,
              30,
              30,
              water ? "#5AD1F1" : hill ? b : a,
              4,
              water ? 'fill-opacity="0.8"' : 'fill-opacity="0.85"',
            );
          })
          .join(""),
      )
      .join("") +
    circle(272, 165, 9, "#FF6FA8") +
    path("M272 165 L272 135 L292 143 L272 150", "none", stroke(WHITE, 3)),
  dungeon: (a, b) =>
    [...Array(5)]
      .map((_, y) =>
        [...Array(7)]
          .map((_, x) =>
            (x + y) % 2
              ? rect(
                  208 + x * 32,
                  100 + y * 32,
                  30,
                  30,
                  "#18212A",
                  3,
                  `stroke="${a}" stroke-opacity="0.35"`,
                )
              : "",
          )
          .join(""),
      )
      .join("") +
    path("M190 90 L450 90 L450 280 L190 280 Z", "none", stroke(a, 6)) +
    rect(300, 240, 40, 40, b, 4) +
    circle(260, 150, 14, "#FF6FA8") +
    path("M390 140 l14 -22 l14 22 l-14 12 z", "#FFD166") +
    circle(340, 200, 10, a),
  sword: (a, b) =>
    path("M320 60 L340 90 L340 230 L300 230 L300 90 Z", WHITE) +
    line(320, 80, 320, 220, a, 4) +
    rect(260, 228, 120, 20, b, 8) +
    rect(308, 246, 24, 50, "#8C5A3C", 6) +
    circle(320, 304, 12, b),
  chest: (a, b) =>
    rect(210, 170, 220, 110, "#8C5A3C", 12) +
    path("M210 175 C 210 110 430 110 430 175 Z", "#A66B45") +
    rect(210, 168, 220, 16, b, 4) +
    rect(305, 175, 30, 36, b, 6) +
    circle(320, 192, 6, INK) +
    [250, 300, 360]
      .map((x, i) =>
        path(
          `M${x} 120 l10 -18 l10 18 l-10 10 z`,
          [a, "#5AD1F1", "#FF6FA8"][i],
        ),
      )
      .join(""),
  puzzle: (a, b) => {
    const piece = (x, y, c) =>
      path(
        `M${x} ${y} h40 a14 14 0 1 1 28 0 h40 v40 a14 14 0 1 0 0 28 v40 h-108 Z`,
        c,
      );
    return (
      piece(200, 90, a) +
      piece(316, 90, b) +
      piece(200, 206, b) +
      piece(316, 206, a, 0.7)
    );
  },
  phone: (a, b) =>
    rect(255, 55, 130, 250, "#18212A", 22, `stroke="${a}" stroke-width="5"`) +
    rect(270, 85, 100, 180, a, 8, 'fill-opacity="0.25"') +
    rect(285, 215, 70, 14, b, 7) +
    circle(320, 150, 26, b) +
    rect(300, 68, 40, 6, a, 3),
  gauge: (a, b) =>
    path("M190 250 A 130 130 0 0 1 450 250", "none", stroke("#26313C", 26)) +
    path("M190 250 A 130 130 0 0 1 400 155", "none", stroke(a, 26)) +
    line(320, 250, 400, 170, b, 8) +
    circle(320, 250, 16, WHITE) +
    rect(270, 280, 100, 14, b, 7, 'fill-opacity="0.6"'),
  network: (a, b) =>
    [
      [320, 180],
      [200, 110],
      [440, 110],
      [200, 260],
      [440, 260],
    ]
      .slice(1)
      .map(([x, y]) => line(320, 180, x, y, a, 4, 'stroke-opacity="0.7"'))
      .join("") +
    [
      [320, 180, 40],
      [200, 110, 24],
      [440, 110, 24],
      [200, 260, 24],
      [440, 260, 24],
    ]
      .map(([x, y, r], i) => circle(x, y, r, i ? b : a))
      .join("") +
    circle(320, 180, 16, "#18212A"),
  portfolio: (a, b) =>
    rect(190, 110, 260, 170, "#18212A", 14, `stroke="${a}" stroke-width="4"`) +
    rect(280, 85, 80, 30, "none", 8, stroke(a, 4)) +
    [
      [210, 135, a],
      [330, 135, b],
      [210, 205, b],
      [330, 205, a],
    ]
      .map(([x, y, c]) => rect(x, y, 100, 60, c, 8, 'fill-opacity="0.7"'))
      .join(""),
  jam: (a, b) =>
    circle(320, 185, 95, "#18212A", `stroke="${a}" stroke-width="6"`) +
    line(320, 185, 320, 115, b, 7) +
    line(320, 185, 370, 205, a, 7) +
    circle(320, 185, 10, WHITE) +
    [0, 1, 2, 3]
      .map((i) =>
        rect(316, 92, 8, 14, a, 3, `transform="rotate(${i * 90} 320 185)"`),
      )
      .join("") +
    path(
      "M430 90 l8 18 l20 2 l-15 13 l5 20 l-18 -10 l-18 10 l5 -20 l-15 -13 l20 -2 z",
      "#FFD166",
    ),
  ai: (a, b) =>
    rect(290, 70, 60, 36, a, 8) +
    line(320, 106, 320, 140, WHITE, 3) +
    line(220, 140, 420, 140, WHITE, 3) +
    [220, 320, 420]
      .map(
        (x) =>
          line(x, 140, x, 160, WHITE, 3) +
          rect(
            x - 40,
            160,
            80,
            36,
            x === 320 ? b : "#18212A",
            8,
            `stroke="${a}" stroke-width="3"`,
          ),
      )
      .join("") +
    line(420, 196, 420, 220, WHITE, 3) +
    rect(380, 220, 80, 36, a, 8, 'fill-opacity="0.6"') +
    circle(220, 290, 18, "#FF6FA8") +
    circle(214, 286, 4, INK) +
    circle(226, 286, 4, INK),
  ui: (a, b) =>
    rect(170, 80, 300, 200, "#18212A", 14, `stroke="${a}" stroke-width="3"`) +
    rect(190, 100, 120, 14, "#FF6FA8", 7) +
    rect(190, 100, 80, 14, "#FF6FA8", 7) +
    [0, 1, 2]
      .map((i) =>
        path(
          `M${400 + i * 22} 100 l8 -8 a6 6 0 0 1 8 8 l-8 8 l-8 -8 a6 6 0 0 1 8 -8`,
          "#FF6FA8",
        ),
      )
      .join("") +
    rect(250, 160, 140, 40, a, 10) +
    rect(250, 215, 140, 34, "none", 10, stroke(b, 3)),
  shader: (a, b) =>
    `<defs><radialGradient id="sh" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="${WHITE}"/><stop offset="0.35" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs>` +
    circle(320, 180, 100, "url(#sh)") +
    path(
      "M240 230 C 280 260 360 260 400 230",
      "none",
      stroke(WHITE, 3) + ' stroke-opacity="0.5"',
    ) +
    [
      [190, 110],
      [460, 120],
      [180, 260],
      [470, 250],
    ]
      .map(([x, y]) =>
        path(
          `M${x} ${y - 14} l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4 z`,
          b,
        ),
      )
      .join(""),
  boss: (a, b) =>
    path("M200 280 C 200 150 250 90 320 90 C 390 90 440 150 440 280 Z", a) +
    path("M240 110 L220 60 L270 95 Z M400 110 L420 60 L370 95 Z", b) +
    circle(280, 170, 16, WHITE) +
    circle(360, 170, 16, WHITE) +
    circle(284, 174, 7, INK) +
    circle(356, 174, 7, INK) +
    path(
      "M270 225 L290 245 L310 225 L330 245 L350 225 L370 245",
      "none",
      stroke(WHITE, 5),
    ) +
    rect(190, 300, 260, 12, "#26313C", 6) +
    rect(190, 300, 190, 12, "#FF6FA8", 6),
  camera: (a, b) =>
    rect(220, 120, 200, 130, "#18212A", 18, `stroke="${a}" stroke-width="4"`) +
    circle(320, 185, 44, a, 'fill-opacity="0.3"') +
    circle(320, 185, 28, b) +
    circle(310, 175, 8, WHITE) +
    rect(250, 100, 60, 24, a, 6) +
    path(
      "M130 185 h50 M460 185 h50",
      "none",
      stroke(b, 4) + ' stroke-dasharray="8 10"',
    ),
  particles: (a, b) =>
    [...Array(26)]
      .map((_, i) => {
        const ang = (i / 26) * Math.PI * 2;
        const r = 50 + (i % 5) * 22;
        return circle(
          320 + Math.cos(ang) * r,
          180 + Math.sin(ang) * r * 0.75,
          4 + (i % 4) * 3,
          i % 3 ? a : b,
        );
      })
      .join("") + circle(320, 180, 26, WHITE),
  save: (a, b) =>
    rect(230, 90, 180, 190, a, 16) +
    rect(265, 90, 110, 70, "#18212A", 6) +
    rect(345, 102, 18, 46, a, 3) +
    rect(260, 190, 120, 70, WHITE, 8) +
    rect(280, 210, 80, 8, b, 4) +
    rect(280, 230, 60, 8, b, 4),
  badge: (a, b) =>
    path(
      "M270 220 L250 300 L290 285 L310 315 L320 230 Z M370 220 L390 300 L350 285 L330 315 L320 230 Z",
      b,
    ) +
    circle(320, 160, 80, a) +
    circle(320, 160, 60, "#18212A") +
    path(
      "M320 112 l14 30 l32 4 l-24 22 l7 32 l-29 -16 l-29 16 l7 -32 l-24 -22 l32 -4 z",
      "#FFD166",
    ),
  freeze: (a, b) =>
    [0, 60, 120]
      .map((r) =>
        line(320, 70, 320, 290, a, 10, `transform="rotate(${r} 320 180)"`),
      )
      .join("") +
    [0, 60, 120, 180, 240, 300]
      .map((r) =>
        path(
          "M320 105 l-22 -22 M320 105 l22 -22",
          "none",
          stroke(b, 8) + ` transform="rotate(${r} 320 180)"`,
        ),
      )
      .join("") +
    circle(320, 180, 22, WHITE),
  ticket: (a, b) =>
    path(
      "M170 110 h300 v45 a25 25 0 0 0 0 50 v45 h-300 v-45 a25 25 0 0 0 0 -50 Z",
      a,
    ) +
    line(380, 120, 380, 240, INK, 3, 'stroke-dasharray="8 8"') +
    path("M250 150 l18 -18 l18 18 l18 -18 l18 18 v40 h-72 Z", "#FFD166") +
    rect(250, 196, 72, 10, "#FFD166", 3) +
    circle(425, 180, 22, b),
  theme: (a, b) =>
    rect(180, 90, 280, 180, "#18212A", 14) +
    rect(180, 90, 70, 180, a, 14) +
    rect(268, 110, 170, 60, b, 10, 'fill-opacity="0.85"') +
    rect(268, 186, 80, 64, a, 10, 'fill-opacity="0.6"') +
    rect(358, 186, 80, 64, b, 10, 'fill-opacity="0.4"'),
  idea: (a, b) =>
    circle(320, 150, 70, "#FFD166") +
    rect(292, 215, 56, 40, b, 8) +
    line(300, 270, 340, 270, b, 8) +
    path("M300 160 l20 -30 l20 30", "none", stroke(INK, 6)) +
    [0, 1, 2, 3, 4]
      .map((i) =>
        line(
          320,
          50,
          320,
          30,
          a,
          6,
          `transform="rotate(${-60 + i * 30} 320 150)"`,
        ),
      )
      .join(""),
  movement: (a, b) =>
    rect(150, 250, 340, 20, b, 8) +
    rect(380, 190, 44, 60, a, 10) +
    circle(412, 208, 6, INK) +
    [0, 1, 2]
      .map((i) =>
        rect(
          250 - i * 50,
          205 + i * 6,
          90 - i * 20,
          10,
          a,
          5,
          `fill-opacity="${0.7 - i * 0.2}"`,
        ),
      )
      .join("") +
    path(
      "M410 170 C 440 110 480 110 500 160",
      "none",
      stroke("#FFD166", 5) + ' stroke-dasharray="10 10"',
    ),
  collision: (a, b) =>
    rect(160, 250, 320, 30, b, 6, 'fill-opacity="0.85"') +
    rect(
      160,
      250,
      320,
      30,
      "none",
      6,
      stroke(a, 4) + ' stroke-dasharray="10 8"',
    ) +
    rect(290, 180, 60, 70, a, 8) +
    rect(
      284,
      174,
      72,
      82,
      "none",
      8,
      stroke(WHITE, 3) + ' stroke-dasharray="8 6"',
    ) +
    path(
      "M250 230 l-30 -20 M390 230 l30 -20 M320 160 l0 -30",
      "none",
      stroke("#FFD166", 5),
    ),
  coins: (a) =>
    [
      [230, 200],
      [300, 160],
      [370, 200],
      [440, 150],
      [200, 130],
    ]
      .map(
        ([x, y]) =>
          circle(x, y, 26, "#FFD166") +
          circle(x, y, 16, "none", stroke("#FFB347", 4)),
      )
      .join("") +
    rect(240, 260, 160, 36, "#18212A", 10, `stroke="${a}" stroke-width="3"`) +
    rect(256, 274, 80, 8, a, 4),
  enemy: (a, b) =>
    path("M240 260 C 240 160 400 160 400 260 Z", a) +
    circle(290, 215, 14, WHITE) +
    circle(350, 215, 14, WHITE) +
    circle(294, 218, 6, INK) +
    circle(346, 218, 6, INK) +
    path("M270 190 L305 200 M370 190 L335 200", "none", stroke(INK, 5)) +
    [250, 290, 330, 370]
      .map((x) => path(`M${x} 260 l10 18 l10 -18`, a))
      .join("") +
    circle(160, 110, 50, b, 'fill-opacity="0.15"'),
  trophy: (a) =>
    path("M250 90 h140 v60 a70 70 0 0 1 -140 0 Z", "#FFD166") +
    path(
      "M250 105 h-30 a30 30 0 0 0 30 45 M390 105 h30 a30 30 0 0 1 -30 45",
      "none",
      stroke("#FFD166", 8),
    ) +
    rect(305, 215, 30, 40, "#FFB347") +
    rect(265, 255, 110, 26, a, 6) +
    path(
      "M320 110 l8 16 l18 2 l-13 12 l4 18 l-17 -9 l-17 9 l4 -18 l-13 -12 l18 -2 z",
      WHITE,
    ),
  light: (a, b) =>
    path("M260 90 h120 l50 170 h-220 Z", "#FFD166", 'fill-opacity="0.2"') +
    rect(285, 60, 70, 34, a, 8) +
    rect(240, 255, 160, 22, b, 8) +
    rect(298, 200, 44, 55, a, 8),
  share: (a, b) =>
    circle(250, 180, 30, a) +
    circle(400, 110, 26, b) +
    circle(400, 250, 26, b) +
    line(250, 180, 400, 110, WHITE, 5) +
    line(250, 180, 400, 250, WHITE, 5),
  loop: (a, b) =>
    path(
      "M230 180 a90 70 0 1 1 180 0 a90 70 0 1 1 -180 0",
      "none",
      stroke(a, 10),
    ) +
    path("M400 130 l26 4 l-10 24", "none", stroke(b, 8)) +
    ["Read", "Update", "Draw"]
      .map((_, i) => circle([320, 410, 230][i], [110, 180, 180][i], 16, b))
      .join(""),
};

/* ---------- canvas ---------- */
function canvas(width, height, accent, second, motif) {
  const scale = Math.min(width / 640, height / 360);
  const ox = (width - 640 * scale) / 2;
  const oy = (height - 360 * scale) / 2;
  const grid = [...Array(Math.ceil(width / 40))]
    .map((_, i) =>
      line(i * 40, 0, i * 40, height, WHITE, 1, 'stroke-opacity="0.04"'),
    )
    .join("");
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">` +
    `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0E1A24"/><stop offset="1" stop-color="#162430"/></linearGradient>` +
    `<radialGradient id="glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${accent}" stop-opacity="0.35"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient></defs>` +
    rect(0, 0, width, height, "url(#bg)") +
    grid +
    `<ellipse cx="${width / 2}" cy="${height / 2}" rx="${width * 0.42}" ry="${height * 0.5}" fill="url(#glow)"/>` +
    circle(width * 0.08, height * 0.18, 6, second, 'fill-opacity="0.5"') +
    circle(width * 0.92, height * 0.82, 9, accent, 'fill-opacity="0.4"') +
    rect(
      width * 0.86,
      height * 0.1,
      18,
      18,
      second,
      4,
      'fill-opacity="0.35" transform="rotate(20 ' +
        width * 0.87 +
        " " +
        height * 0.13 +
        ')"',
    ) +
    `<g transform="translate(${ox} ${oy}) scale(${scale})">${motifs[motif](accent, second)}</g>` +
    "</svg>"
  );
}

/* ---------- what to draw ---------- */
const C = {
  lime: "#B8F15A",
  cyan: "#5AD1F1",
  pink: "#FF6FA8",
  violet: "#8B7CFF",
  orange: "#FFB347",
  gold: "#FFD166",
  blue: "#6EA8FF",
  godot: "#478CBF",
  mint: "#5EE6B0",
};
const covers = {
  "chapter-2d": ["platformer", C.lime, C.violet],
  "chapter-3d": ["cube3d", C.cyan, C.violet],
  "unity-2d-starter-path": ["platformer", C.lime, C.cyan],
  "unreal-engine-5-blueprints": ["blueprint", C.blue, C.lime],
  "game-design-basics": ["design", C.orange, C.lime],
  "godot-4-fundamentals": ["godot", C.godot, C.cyan],
  "2d-game-art-animation": ["palette", C.pink, C.gold],
  "publishing-monetization": ["rocket", C.gold, C.pink],
  "c-for-game-developers": ["code", C.violet, C.lime],
  "intro-to-pixel-art": ["pixel", C.pink, C.gold],
  "game-audio-basics": ["audio", C.violet, C.cyan],
  "level-design-101": ["map", C.lime, C.orange],
  "your-first-game-jam": ["jam", C.orange, C.lime],
  "unity-3d-third-person-game": ["cube3d", C.lime, C.cyan],
  "shaders-vfx": ["shader", C.cyan, C.violet],
  "enemy-ai-behavior-trees": ["ai", C.blue, C.pink],
  "multiplayer-basics": ["network", C.cyan, C.lime],
  "mobile-game-development": ["phone", C.mint, C.violet],
  "ui-ux-for-games": ["ui", C.orange, C.cyan],
  "optimization-performance": ["gauge", C.lime, C.gold],
  "building-a-game-dev-portfolio": ["portfolio", C.violet, C.gold],
  "puzzle-game-design": ["puzzle", C.mint, C.orange],
  "roguelike-dungeons": ["dungeon", C.violet, C.gold],
  "boss-battle-design": ["boss", C.pink, C.gold],
  "inventory-crafting": ["chest", C.gold, C.lime],
  "tilemaps-world-building": ["map", C.mint, C.gold],
};
const terms = {
  attack: ["audio", C.violet, C.pink],
  authority: ["network", C.cyan, C.gold],
  boolean: ["code", C.lime, C.pink],
  build: ["rocket", C.gold, C.cyan],
  clip: ["audio", C.cyan, C.violet],
  condition: ["ai", C.blue, C.lime],
  contrast: ["palette", C.gold, C.violet],
  "core-loop": ["loop", C.orange, C.lime],
  credits: ["portfolio", C.violet, C.pink],
  "difficulty-curve": ["design", C.pink, C.orange],
  ducking: ["audio", C.mint, C.orange],
  feedback: ["particles", C.gold, C.pink],
  "frame-time": ["gauge", C.cyan, C.pink],
  "game-jam": ["jam", C.orange, C.cyan],
  "game-loop": ["loop", C.lime, C.cyan],
  graybox: ["cube3d", "#9AA7B4", C.lime],
  keyframe: ["movement", C.pink, C.gold],
  landmark: ["map", C.orange, C.gold],
  latency: ["network", C.pink, C.cyan],
  loop: ["loop", C.violet, C.gold],
  mechanic: ["movement", C.lime, C.orange],
  method: ["code", C.cyan, C.violet],
  milestone: ["trophy", C.lime, C.gold],
  mix: ["audio", C.orange, C.violet],
  node: ["blueprint", C.godot, C.lime],
  "object-pool": ["coins", C.cyan, C.gold],
  palette: ["palette", C.pink, C.lime],
  particle: ["particles", C.cyan, C.gold],
  playtest: ["idea", C.lime, C.orange],
  prefab: ["cube3d", C.lime, C.orange],
  prototype: ["design", C.cyan, C.lime],
  raycast: ["camera", C.pink, C.cyan],
  regression: ["gauge", C.pink, C.orange],
  replication: ["network", C.lime, C.violet],
  "safe-area": ["phone", C.orange, C.lime],
  scene: ["platformer", C.cyan, C.gold],
  shader: ["shader", C.violet, C.pink],
  signal: ["network", C.godot, C.gold],
  silhouette: ["enemy", "#9AA7B4", C.violet],
  "texture-atlas": ["pixel", C.mint, C.violet],
  trigger: ["collision", C.gold, C.lime],
  "uv-coordinates": ["map", C.cyan, C.pink],
  variable: ["code", C.orange, C.cyan],
};
const rewards = {
  "badge-pixel": ["badge", C.pink, C.gold],
  "theme-neon": ["theme", "#00E5FF", "#FF3DCB"],
  "theme-retro": ["theme", "#F4A259", "#5B8E7D"],
  "lesson-juice": ["particles", C.gold, C.lime],
  "lesson-camera": ["camera", C.cyan, C.lime],
  "lesson-particles": ["particles", C.pink, C.cyan],
  "lesson-save": ["save", C.violet, C.gold],
  freeze: ["freeze", C.cyan, WHITE],
  trial: ["ticket", C.gold, C.violet],
};
const chapterSections = {
  "2d-1": ["loop", C.lime, C.gold],
  "2d-2": ["pixel", C.lime, C.cyan],
  "2d-3": ["movement", C.lime, C.orange],
  "2d-4": ["collision", C.lime, C.cyan],
  "2d-5": ["coins", C.lime, C.gold],
  "2d-6": ["enemy", C.pink, C.lime],
  "2d-7": ["ui", C.violet, C.lime],
  "2d-8": ["trophy", C.lime, C.gold],
  "3d-1": ["camera", C.cyan, C.violet],
  "3d-2": ["cube3d", C.cyan, C.pink],
  "3d-3": ["movement", C.cyan, C.lime],
  "3d-4": ["collision", C.cyan, C.orange],
  "3d-5": ["coins", C.cyan, C.gold],
  "3d-6": ["enemy", C.violet, C.cyan],
  "3d-7": ["light", C.cyan, C.gold],
  "3d-8": ["share", C.cyan, C.lime],
};

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
let count = 0;
const write = (name, width, height, [motif, a, b]) => {
  writeFileSync(
    join(OUT, name + ".svg"),
    canvas(width, height, a, b, motif) + "\n",
  );
  count++;
};
// Courses, terms and sections with a real Unity or Unreal photo
// (scripts/learning-content/engine-photos.mjs) need no drawing.
const photographed = new Set([
  ...Object.keys(coursePhotos),
  ...Object.keys(chapterPhotos.cover).map((id) => "chapter-" + id),
]);
for (const [id, spec] of Object.entries(covers))
  if (!photographed.has(id)) write(id, 600, 340, spec);
for (const [id, spec] of Object.entries(terms))
  if (!termPhotos[id]) write("term-" + id, 640, 360, spec);
for (const [id, spec] of Object.entries(rewards))
  write("reward-" + id, 640, 360, spec);
for (const [id, spec] of Object.entries(chapterSections))
  if (!chapterPhotos[id] && id !== "2d-4")
    write("section-" + id, 640, 360, spec);
console.log(`Wrote ${count} illustrations to ${OUT}`);

export { covers, terms, rewards, chapterSections };
