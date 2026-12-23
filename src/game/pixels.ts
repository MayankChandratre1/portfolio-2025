// Pixel primitives for the intro game: a 3x5 bitmap font and 1-bit sprites.
// Everything is drawn with fillRect on a canvas whose unit is one game pixel.

// Each glyph is 5 rows of 3 cells, top to bottom, written as 15 bits.
const GLYPHS: Record<string, string> = {
  A: "010101111101101",
  B: "110101110101110",
  C: "011100100100011",
  D: "110101101101110",
  E: "111100110100111",
  F: "111100110100100",
  G: "011100101101011",
  H: "101101111101101",
  I: "111010010010111",
  J: "001001001101010",
  K: "101101110101101",
  L: "100100100100111",
  M: "101111111101101",
  N: "111101101101101",
  O: "010101101101010",
  P: "110101110100100",
  Q: "010101101110011",
  R: "110101110101101",
  S: "011100010001110",
  T: "111010010010010",
  U: "101101101101111",
  V: "101101101101010",
  W: "101101111111101",
  X: "101101010101101",
  Y: "101101010010010",
  Z: "111001010100111",
  "0": "111101101101111",
  "1": "010110010010111",
  "2": "110001010100111",
  "3": "110001010001110",
  "4": "101101111001001",
  "5": "111100110001110",
  "6": "011100111101111",
  "7": "111001010010010",
  "8": "111101111101111",
  "9": "111101111001110",
  " ": "000000000000000",
  ".": "000000000000010",
  ",": "000000000010100",
  ":": "000010000010000",
  "!": "010010010000010",
  "?": "110001010000010",
  "-": "000000111000000",
  "+": "000010111010000",
  "/": "001001010100100",
  ">": "100010001010100",
  "<": "001010100010001",
  "'": "010010000000000",
  "&": "010101010101011",
};

export function textWidth(text: string, size = 1) {
  return Math.max(0, text.length * 4 - 1) * size;
}

export function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size = 1
) {
  let cx = Math.round(x);
  const cy = Math.round(y);
  for (const ch of text.toUpperCase()) {
    const glyph = GLYPHS[ch] ?? GLYPHS["?"];
    for (let i = 0; i < 15; i++) {
      if (glyph[i] === "1") {
        ctx.fillRect(cx + (i % 3) * size, cy + Math.floor(i / 3) * size, size, size);
      }
    }
    cx += 4 * size;
  }
}

// Sprites: '#' is ink (foreground), 'o' is paper (background), '.' is clear.
export type Sprite = string[];

export function drawSprite(
  ctx: CanvasRenderingContext2D,
  sprite: Sprite,
  x: number,
  y: number,
  ink: string,
  paper: string,
  flip = false
) {
  const ox = Math.round(x);
  const oy = Math.round(y);
  const w = sprite[0].length;
  for (let row = 0; row < sprite.length; row++) {
    const line = sprite[row];
    for (let col = 0; col < w; col++) {
      const c = line[flip ? w - 1 - col : col];
      if (c === ".") continue;
      ctx.fillStyle = c === "#" ? ink : paper;
      ctx.fillRect(ox + col, oy + row, 1, 1);
    }
  }
}

// The player: a small silhouette, 8 x 13, facing right.
const head = ["..####..", ".######.", ".####o#.", ".######.", "..####.."];
const headFront = ["..####..", ".######.", ".#o##o#.", ".######.", "..####.."];
const headBack = ["..####..", ".######.", ".######.", ".######.", "..####.."];
const body = ["...##...", ".######.", "#.####.#", "#.####.#", "..####.."];
const bodyJump = ["#..##..#", "#######.", "..####..", "..####..", "..####.."];

export const SPRITES = {
  side: {
    stand: [...head, ...body, "..#..#..", "..#..#..", "..##.##."],
    walkA: [...head, ...body, ".#...#..", ".#....#.", "##....##"],
    walkB: [...head, ...body, "...##...", "...##...", "...###.."],
    jump: [...head, ...bodyJump, ".#...#..", "#.....#.", "........"],
  },
  front: {
    stand: [...headFront, ...body, "..#..#..", "..#..#..", ".##..##."],
    walk: [...headFront, ...body, "..#..#..", "..#.....", ".##....."],
    walk2: [...headFront, ...body, "..#..#..", ".....#..", ".....##."],
  },
  back: {
    stand: [...headBack, ...body, "..#..#..", "..#..#..", ".##..##."],
    walk: [...headBack, ...body, "..#..#..", "..#.....", ".##....."],
    walk2: [...headBack, ...body, "..#..#..", ".....#..", ".....##."],
  },
  bugA: [".#...#.", "..###..", ".##o##.", "#######", ".#.#.#."],
  bugB: [".#...#.", "..###..", ".##o##.", "#######", "#.#.#.#"],
  bugFlat: [".#####.", "#######"],
  ghost: ["..###..", ".#####.", "##o#o##", "#######", "#######", "#######", "#.#.#.#"],
  heart: [".#.#.", "#####", "#####", ".###.", "..#.."],
} satisfies Record<string, unknown>;
