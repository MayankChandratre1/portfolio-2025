// The intro game: a side-scrolling street (part 1) that ends at a door into a
// top-down room (part 2). It only draws and simulates; dialogs are React's job.
// One unit is one game pixel. The canvas is scaled up by a whole number of
// device pixels so the art stays crisp, and it uses the site's two colours.
import { SPRITES, drawSprite, drawText, textWidth, type Sprite } from "./pixels";
import { billboard, firstName, roomThings, shopTitles, streetStops } from "./script";

export type Scene = "street" | "room";

type Options = {
  /** Touch screens: the player walks on their own and a tap jumps. */
  touch: boolean;
  reducedMotion: boolean;
  /** Something was hit or looked at. The game stays frozen until unfreeze(). */
  onInteract: (id: string) => void;
  onScene: (scene: Scene) => void;
};

type Block = { id: string; x: number; hit: boolean; bump: number };
type Bug = { x: number; min: number; max: number; dir: 1 | -1; dead: number };
type Floater = { text: string; x: number; y: number; t: number };
type Rect = [x: number, y: number, w: number, h: number];
type Thing = { id: string; box: Rect; spot: [number, number]; mark: [number, number] };

// Feel
const GRAVITY = 900;
const JUMP = 270;
const WALK = 72;
const AUTO_WALK = 52;
const ROOM_SPEED = 64;
// Player hitbox; the 8 px sprite is drawn one pixel to its left.
const PW = 6;
const PH = 13;
const BLOCK = 11;
// Rows of game pixels kept below the ground for the HUD.
const FLOOR = 26;

// Street layout, in game pixels from the left edge of the level.
const L = {
  start: 34,
  sign: 58,
  college: 130,
  tower: 320,
  school: 500,
  hospital: 740,
  shops: [930, 1004, 1078],
  house: 1200,
};
const END = L.house + 84;
const DOOR: [number, number] = [L.house + 26, L.house + 38];

const BLOCK_X: Record<string, number> = {
  college: L.college + 14,
  tower: L.tower + 24,
  school: L.school + 12,
  hospital: L.hospital + 36,
  ...Object.fromEntries(L.shops.map((x, i) => [`shop-${i}`, x + 25])),
};

const BUG_PATROLS: [number, number][] = [
  [236, 300],
  [420, 476],
  [626, 700],
  [664, 724],
  [850, 912],
  [1150, 1190],
];

// The room, in its own coordinates. The player stays inside WALK_AREA.
const RW = 224;
const RH = 136;
const WALK_AREA = { minX: 30, maxX: 180, minY: 44, maxY: 119 };
const THINGS: Thing[] = [
  { id: "shelf", box: [8, 6, 40, 34], spot: [30, 44], mark: [25, 1] },
  { id: "laptop", box: [56, 22, 48, 24], spot: [76, 46], mark: [78, 15] },
  { id: "trophy", box: [150, 4, 58, 36], spot: [176, 44], mark: [188, 2] },
  { id: "ghost", box: [188, 56, 30, 34], spot: [180, 68], mark: [200, 50] },
  { id: "phone", box: [4, 60, 26, 26], spot: [30, 70], mark: [14, 56] },
  { id: "door", box: [96, 118, 32, 18], spot: [108, 119], mark: [0, 0] },
];

const TROPHY: Sprite = [
  "#.#####.#",
  "#.#####.#",
  ".#######.",
  "..#####..",
  "...###...",
  "....#....",
  "...###...",
  "..#####..",
];
const ARROW: Sprite = ["#####", ".###.", "..#.."];

// Small seeded random so the skyline is the same on every visit.
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const inside = (x: number, y: number, [bx, by, bw, bh]: Rect, pad = 0) =>
  x >= bx - pad && x < bx + bw + pad && y >= by - pad && y < by + bh + pad;

export class Game {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private opts: Options;
  private themeObserver: MutationObserver;

  // Size: p device pixels per game pixel, vw x vh game pixels on screen.
  private dpr = 1;
  private p = 4;
  private vw = 320;
  private vh = 180;

  private ink = "#fff";
  private paper = "#000";
  private dim = "rgba(255,255,255,.2)";
  private faint = "rgba(255,255,255,.08)";

  private raf = 0;
  private last = 0;
  private visible = true;
  private playing = false;
  private frozen = false;
  private time = 0;
  private keys = new Set<string>();
  private autoWalk: boolean;

  /** Whether play() has run before, so the intro shows once. */
  started = false;
  scene: Scene = "street";

  // Player
  private px = 0;
  private py = 0;
  private vx = 0;
  private vy = 0;
  private onGround = true;
  private facing: 1 | -1 = 1;
  private look: "up" | "down" | "side" = "up";
  private steps = 0;
  private moving = false;
  private hurt = 0;
  private invulnerable = 0;
  private jumpBuffer = 0;
  private coyote = 0;
  private cam = 0;

  // Street
  private blocks: Block[] = [];
  private bugs: Bug[] = [];
  private floaters: Floater[] = [];
  private fixed = 0;
  private busX = 0;
  private skyline: Rect[] = [];
  private clouds: { x: number; y: number; w: number }[] = [];
  private books: Rect[] = [];

  // Room
  private seen = new Set<string>();
  private target: [number, number] | null = null;
  private pending: string | null = null;
  private roomIntroShown = false;

  // Fade between scenes
  private fade = 0;
  private fadeDir: -1 | 0 | 1 = 0;

  constructor(canvas: HTMLCanvasElement, opts: Options) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is not available");
    this.canvas = canvas;
    this.ctx = ctx;
    this.opts = opts;
    this.autoWalk = opts.touch;

    const rand = random(7);
    for (let x = -40; x < END + 400; ) {
      const w = 12 + Math.floor(rand() * 22);
      this.skyline.push([x, 0, w, 18 + Math.floor(rand() * 44)]);
      x += w + Math.floor(rand() * 10);
    }
    for (let i = 0; i < 5; i++) {
      this.clouds.push({ x: i * 90 + rand() * 40, y: 0.1 + rand() * 0.35, w: 14 + Math.floor(rand() * 16) });
    }
    // Book spines on three shelves.
    for (let shelf = 0; shelf < 3; shelf++) {
      const floor = 16 + shelf * 11;
      for (let x = 10; x < 45; ) {
        const w = 1 + Math.floor(rand() * 3);
        const h = 5 + Math.floor(rand() * 4);
        if (rand() > 0.15) this.books.push([x, floor - h, w, h]);
        x += w + 1;
      }
    }

    this.readColors();
    this.themeObserver = new MutationObserver(() => {
      this.readColors();
      this.requestRender();
    });
    this.themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("blur", this.releaseKeys);

    this.reset();
  }

  // ─── Public controls ────────────────────────────────────────────────────

  resize(cssWidth: number, cssHeight: number) {
    this.dpr = window.devicePixelRatio || 1;
    const w = cssWidth * this.dpr;
    const h = cssHeight * this.dpr;
    // About 190 game pixels tall, but at least 230 across so the room fits.
    this.p = Math.max(1, Math.min(Math.round(h / 190), Math.floor(w / 230)));
    this.vw = Math.ceil(w / this.p);
    this.vh = Math.ceil(h / this.p);
    this.canvas.width = this.vw * this.p;
    this.canvas.height = this.vh * this.p;
    this.canvas.style.width = `${(this.vw * this.p) / this.dpr}px`;
    this.canvas.style.height = `${(this.vh * this.p) / this.dpr}px`;
    // The ground follows the bottom of the screen.
    if (this.scene === "street" && this.onGround) this.py = this.ground() - PH;
    this.cam = this.camTarget();
    this.requestRender();
  }

  /** Stop drawing while the game is off screen. */
  setVisible(visible: boolean) {
    this.visible = visible;
    this.loop();
  }

  play() {
    this.playing = true;
    if (!this.started) {
      this.started = true;
      this.interact("intro");
    }
    this.loop();
  }

  stop() {
    this.playing = false;
    this.releaseKeys();
    this.loop();
  }

  /** Call when a dialog closes. */
  unfreeze() {
    this.frozen = false;
    this.last = performance.now();
  }

  reset() {
    this.scene = "street";
    this.px = L.start;
    this.py = this.ground() - PH;
    this.vx = this.vy = 0;
    this.onGround = true;
    this.facing = 1;
    this.hurt = this.invulnerable = 0;
    this.cam = 0;
    this.fixed = 0;
    this.blocks = streetStops.map((id) => ({ id, x: BLOCK_X[id], hit: false, bump: 0 }));
    this.bugs = BUG_PATROLS.map(([min, max], i) => ({ x: min + i * 7, min, max, dir: 1, dead: 0 }));
    this.floaters = [];
    this.seen.clear();
    this.target = null;
    this.pending = null;
    this.roomIntroShown = false;
    this.fade = 0;
    this.fadeDir = 0;
    this.autoWalk = this.opts.touch;
    this.opts.onScene("street");
    this.requestRender();
  }

  keyDown(code: string) {
    if (!this.playing || this.frozen) return;
    if (/^(Arrow|Key[WASD])/.test(code)) {
      this.autoWalk = false;
      this.target = null;
      this.pending = null;
    }
    this.keys.add(code);
    if (this.scene === "street" && (code === "Space" || code === "ArrowUp" || code === "KeyW")) {
      this.jumpBuffer = 0.12;
    }
    if (this.scene === "room" && (code === "Space" || code === "Enter" || code === "KeyE")) {
      this.lookAtNearest();
    }
  }

  keyUp(code: string) {
    this.keys.delete(code);
  }

  /** A click or tap on the canvas, in CSS pixels from its top-left corner. */
  pointer(cssX: number, cssY: number) {
    if (!this.playing || this.frozen || this.fadeDir) return;
    if (this.scene === "street") {
      this.jumpBuffer = 0.12;
      return;
    }
    const [ox, oy] = this.roomOrigin();
    const x = (cssX * this.dpr) / this.p - ox;
    const y = (cssY * this.dpr) / this.p - oy;
    const thing = THINGS.find((t) => inside(x, y, t.box, 3));
    if (thing) {
      this.target = thing.spot;
      this.pending = thing.id;
    } else {
      this.target = [
        clamp(Math.round(x - 4), WALK_AREA.minX, WALK_AREA.maxX),
        clamp(Math.round(y - 12), WALK_AREA.minY, WALK_AREA.maxY),
      ];
      this.pending = null;
    }
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.themeObserver.disconnect();
    window.removeEventListener("blur", this.releaseKeys);
  }

  // ─── Loop ───────────────────────────────────────────────────────────────

  private releaseKeys = () => this.keys.clear();

  private animating() {
    return this.visible && (this.playing || !this.opts.reducedMotion);
  }

  private loop() {
    if (this.animating()) {
      if (!this.raf) {
        this.last = performance.now();
        this.raf = requestAnimationFrame(this.frame);
      }
    } else {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.render();
    }
  }

  private requestRender() {
    if (!this.raf) this.render();
  }

  private frame = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    this.update(dt);
    this.render();
    this.raf = this.animating() ? requestAnimationFrame(this.frame) : 0;
  };

  private interact(id: string) {
    this.frozen = true;
    this.keys.clear();
    this.vx = 0;
    this.target = null;
    this.pending = null;
    if (roomThings.includes(id)) this.seen.add(id);
    this.opts.onInteract(id);
  }

  private readColors() {
    const css = getComputedStyle(document.documentElement);
    const fg = css.getPropertyValue("--foreground").trim() || "0 0% 96%";
    const bg = css.getPropertyValue("--background").trim() || "0 0% 3.5%";
    this.ink = `hsl(${fg})`;
    this.paper = `hsl(${bg})`;
    this.dim = `hsl(${fg} / 0.3)`;
    this.faint = `hsl(${fg} / 0.09)`;
  }

  // ─── Update ─────────────────────────────────────────────────────────────

  private update(dt: number) {
    this.time += dt;
    this.busX = (this.busX + 26 * dt) % 300;
    for (const c of this.clouds) c.x += 3 * dt;
    for (const b of this.blocks) b.bump = Math.max(0, b.bump - dt * 7);
    for (const f of this.floaters) f.t += dt;
    this.floaters = this.floaters.filter((f) => f.t < 0.9);

    if (this.fadeDir) {
      this.fade += this.fadeDir * dt * 2.5;
      if (this.fadeDir === 1 && this.fade >= 1) {
        this.fade = 1;
        this.fadeDir = -1;
        this.enterRoom();
      } else if (this.fadeDir === -1 && this.fade <= 0) {
        this.fade = 0;
        this.fadeDir = 0;
        if (this.scene === "room" && !this.roomIntroShown) {
          this.roomIntroShown = true;
          this.interact("room-intro");
        }
      }
      return;
    }

    if (this.frozen) return;
    if (this.scene === "street") this.updateBugs(dt);
    if (!this.playing) return;
    if (this.scene === "street") this.updateStreet(dt);
    else this.updateRoom(dt);
  }

  private held(...codes: string[]) {
    return codes.some((c) => this.keys.has(c));
  }

  private ground() {
    return this.vh - FLOOR;
  }

  private camTarget() {
    return clamp(this.px - this.vw * 0.4, 0, Math.max(0, END - this.vw));
  }

  private updateBugs(dt: number) {
    for (const bug of this.bugs) {
      if (bug.dead) {
        bug.dead += dt;
        continue;
      }
      bug.x += bug.dir * 14 * dt;
      if (bug.x < bug.min) bug.dir = 1;
      if (bug.x > bug.max) bug.dir = -1;
    }
  }

  private updateStreet(dt: number) {
    const g = this.ground();
    this.hurt = Math.max(0, this.hurt - dt);
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    this.jumpBuffer -= dt;
    this.coyote = this.onGround ? 0.08 : this.coyote - dt;

    if (!this.hurt) {
      let move = 0;
      if (this.held("ArrowLeft", "KeyA")) move -= 1;
      if (this.held("ArrowRight", "KeyD")) move += 1;
      if (this.autoWalk) {
        // Walk right, but wait under each unread block for a tap.
        const centre = this.px + PW / 2;
        const waiting = this.blocks.some((b) => !b.hit && Math.abs(centre - (b.x + BLOCK / 2)) < 1.5);
        move = waiting ? 0 : 1;
      }
      this.vx = move * (this.autoWalk ? AUTO_WALK : WALK);
      if (move) this.facing = move > 0 ? 1 : -1;
    }

    if (this.jumpBuffer > 0 && this.coyote > 0) {
      this.vy = -JUMP;
      this.onGround = false;
      this.jumpBuffer = 0;
      this.coyote = 0;
    }
    this.vy = Math.min(500, this.vy + GRAVITY * dt);

    // Horizontal
    const before = this.px;
    this.px = clamp(this.px + this.vx * dt, 4, END - PW - 4);
    for (const b of this.blocks) {
      if (this.overlaps(b.x, g - 44, BLOCK, BLOCK)) {
        this.px = this.vx > 0 ? b.x - PW : b.x + BLOCK;
      }
    }
    this.steps += Math.abs(this.px - before);

    // Vertical
    this.py += this.vy * dt;
    this.onGround = false;
    if (this.py + PH >= g) {
      this.py = g - PH;
      this.vy = 0;
      this.onGround = true;
    }
    for (const b of this.blocks) {
      const by = g - 44;
      if (!this.overlaps(b.x, by, BLOCK, BLOCK)) continue;
      if (this.vy < 0) {
        this.py = by + BLOCK;
        this.vy = 0;
        b.bump = 1;
        b.hit = true;
        this.interact(b.id);
        return;
      }
      this.py = by - PH;
      this.vy = 0;
      this.onGround = true;
    }

    // Bugs: land on one to fix it, walk into one and get knocked back.
    for (const bug of this.bugs) {
      if (bug.dead || !this.overlaps(bug.x, g - 5, 7, 5)) continue;
      if (this.vy > 0 && this.py + PH - (g - 5) < 5) {
        bug.dead = 0.01;
        this.vy = -200;
        this.fixed += 1;
        this.floaters.push({ text: "FIXED!", x: bug.x + 3, y: g - 12, t: 0 });
      } else if (!this.invulnerable) {
        const away = this.px + PW / 2 < bug.x + 3.5 ? -1 : 1;
        this.hurt = 0.35;
        this.invulnerable = 1.2;
        this.vx = away * 110;
        this.vy = -140;
        this.onGround = false;
        this.floaters.push({ text: "OOPS", x: this.px + 3, y: this.py - 4, t: 0 });
      }
    }

    // The door at the end of the street leads to the room.
    const centre = this.px + PW / 2;
    if (this.onGround && centre > DOOR[0] + 2 && centre < DOOR[1] - 2) {
      this.fadeDir = 1;
      this.vx = 0;
    }

    this.cam += (this.camTarget() - this.cam) * Math.min(1, dt * 6);
  }

  private overlaps(x: number, y: number, w: number, h: number) {
    return this.px < x + w && this.px + PW > x && this.py < y + h && this.py + PH > y;
  }

  private enterRoom() {
    this.scene = "room";
    this.px = THINGS[5].spot[0];
    this.py = WALK_AREA.maxY - 12;
    this.look = "up";
    this.moving = false;
    this.opts.onScene("room");
  }

  private updateRoom(dt: number) {
    let dx = 0;
    let dy = 0;
    if (this.held("ArrowLeft", "KeyA")) dx -= 1;
    if (this.held("ArrowRight", "KeyD")) dx += 1;
    if (this.held("ArrowUp", "KeyW")) dy -= 1;
    if (this.held("ArrowDown", "KeyS")) dy += 1;

    let step = ROOM_SPEED * dt;
    if (!dx && !dy && this.target) {
      const tx = this.target[0] - this.px;
      const ty = this.target[1] - this.py;
      const dist = Math.hypot(tx, ty);
      if (dist < 0.5) {
        this.px = this.target[0];
        this.py = this.target[1];
        this.target = null;
        const id = this.pending;
        this.pending = null;
        this.moving = false;
        if (id) this.interact(id);
        return;
      }
      dx = tx / dist;
      dy = ty / dist;
      step = Math.min(step, dist);
    } else {
      const len = Math.hypot(dx, dy);
      if (len) {
        dx /= len;
        dy /= len;
      }
    }

    const bx = this.px;
    const by = this.py;
    this.px = clamp(this.px + dx * step, WALK_AREA.minX, WALK_AREA.maxX);
    this.py = clamp(this.py + dy * step, WALK_AREA.minY, WALK_AREA.maxY);
    const moved = Math.hypot(this.px - bx, this.py - by);
    this.moving = moved > 0;
    this.steps += moved;
    if (dx || dy) {
      if (Math.abs(dx) > Math.abs(dy)) {
        this.look = "side";
        this.facing = dx > 0 ? 1 : -1;
      } else {
        this.look = dy < 0 ? "up" : "down";
      }
    }

    // Walking down into the doorway counts as using the door.
    const door = THINGS[5];
    if (dy > 0 && !this.target && this.py >= WALK_AREA.maxY && Math.abs(this.px - door.spot[0]) < 9) {
      this.interact("door");
    }
  }

  private nearestThing() {
    let best: Thing | null = null;
    let bestDist = Infinity;
    for (const t of THINGS) {
      const d = Math.hypot(t.spot[0] - this.px, t.spot[1] - this.py);
      // The door needs you right next to it, so you don't leave by accident.
      if (d < (t.id === "door" ? 8 : 16) && d < bestDist) {
        best = t;
        bestDist = d;
      }
    }
    return best;
  }

  private lookAtNearest() {
    const t = this.nearestThing();
    if (t) this.interact(t.id);
  }

  // ─── Drawing helpers ────────────────────────────────────────────────────

  private fill(style: string) {
    this.ctx.fillStyle = style;
  }

  private r(x: number, y: number, w: number, h: number) {
    this.ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  private outline(x: number, y: number, w: number, h: number) {
    this.r(x, y, w, 1);
    this.r(x, y + h - 1, w, 1);
    this.r(x, y, 1, h);
    this.r(x + w - 1, y, 1, h);
  }

  /** Paper filled, ink outlined. */
  private box(x: number, y: number, w: number, h: number) {
    this.fill(this.paper);
    this.r(x, y, w, h);
    this.fill(this.ink);
    this.outline(x, y, w, h);
  }

  private line(x0: number, y0: number, x1: number, y1: number) {
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.ctx.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
  }

  private circle(cx: number, cy: number, radius: number, filled = false) {
    for (let y = -radius; y <= radius; y++) {
      const half = Math.round(Math.sqrt(radius * radius - y * y));
      if (filled) {
        this.r(cx - half, cy + y, half * 2 + 1, 1);
      } else {
        this.r(cx - half, cy + y, 1, 1);
        this.r(cx + half, cy + y, 1, 1);
        this.r(cx + y, cy - half, 1, 1);
        this.r(cx + y, cy + half, 1, 1);
      }
    }
  }

  /** A filled triangle roof with its apex at (cx, top). */
  private roof(cx: number, top: number, half: number, height: number) {
    this.fill(this.paper);
    for (let i = 0; i <= height; i++) {
      const w = Math.round((i * half) / height);
      this.r(cx - w, top + i, w * 2 + 1, 1);
    }
    this.fill(this.ink);
    this.line(cx, top, cx - half, top + height);
    this.line(cx, top, cx + half, top + height);
  }

  private text(t: string, x: number, y: number, size = 1) {
    drawText(this.ctx, t, x, y, size);
  }

  private centredText(t: string, cx: number, y: number, size = 1) {
    drawText(this.ctx, t, Math.round(cx - textWidth(t, size) / 2), y, size);
  }

  /** Text in a small box, so it reads over anything behind it. */
  private label(t: string, cx: number, y: number) {
    const w = textWidth(t) + 4;
    this.box(Math.round(cx - w / 2), y - 2, w, 9);
    this.fill(this.ink);
    this.centredText(t, cx, y);
  }

  private sprite(s: Sprite, x: number, y: number, flip = false) {
    drawSprite(this.ctx, s, x, y, this.ink, this.paper, flip);
  }

  private bob(speed = 4) {
    return Math.sin(this.time * speed) > 0 ? 0 : 1;
  }

  // ─── Render ─────────────────────────────────────────────────────────────

  private render() {
    const c = this.ctx;
    c.setTransform(this.p, 0, 0, this.p, 0, 0);
    this.fill(this.paper);
    c.fillRect(0, 0, this.vw, this.vh);
    if (this.scene === "street") this.renderStreet();
    else this.renderRoom();
    if (this.fade > 0) {
      c.globalAlpha = clamp(this.fade, 0, 1);
      this.fill(this.paper);
      c.fillRect(0, 0, this.vw, this.vh);
      c.globalAlpha = 1;
    }
  }

  private renderStreet() {
    const c = this.ctx;
    const g = this.ground();
    const cam = Math.round(this.cam);

    // Dot-grid sky, like the rest of the site, drifting slower than the street.
    this.fill(this.faint);
    const off = -Math.round(cam * 0.25) % 12;
    for (let y = 6; y < g - 4; y += 12) {
      for (let x = off; x < this.vw; x += 12) c.fillRect(x, y, 1, 1);
    }

    // Clouds and a far skyline for depth.
    this.fill(this.dim);
    const span = this.vw + 80;
    for (const cl of this.clouds) {
      const x = ((((cl.x - cam * 0.15) % span) + span) % span) - 40;
      const y = Math.round(10 + cl.y * Math.max(0, g - 120));
      this.r(x, y, cl.w, 1);
      this.r(x + 3, y - 1, cl.w - 7, 1);
      this.r(x + 6, y - 2, Math.max(2, cl.w - 14), 1);
    }
    this.fill(this.faint);
    for (const [x, , w, h] of this.skyline) {
      const sx = x - Math.round(cam * 0.5);
      if (sx + w < 0 || sx > this.vw) continue;
      c.fillRect(sx, g - h, w, h);
    }

    c.save();
    c.translate(-cam, 0);
    const seen = (x: number, w: number) => x + w > cam - 10 && x < cam + this.vw + 10;

    if (seen(L.sign, 50)) this.drawSign(L.sign, g);
    if (seen(L.college, 96)) this.drawCollege(L.college, g);
    if (seen(L.tower, 94)) this.drawTower(L.tower, g);
    if (seen(L.school, 100)) this.drawSchool(L.school, g);
    const bus = L.school - 90 + this.busX;
    if (seen(bus, 44)) this.drawBus(bus, g);
    if (seen(L.hospital, 84)) this.drawHospital(L.hospital, g);
    L.shops.forEach((x, i) => {
      if (seen(x, 62)) this.drawShop(x, g, i);
    });
    if (seen(L.house - 6, 76)) this.drawHouse(L.house, g);

    for (const b of this.blocks) this.drawBlock(b, g);

    this.fill(this.ink);
    for (const bug of this.bugs) {
      if (bug.dead > 0.6) continue;
      if (bug.dead) this.sprite(SPRITES.bugFlat, bug.x, g - 2);
      else this.sprite(Math.floor(this.time * 6) % 2 ? SPRITES.bugA : SPRITES.bugB, bug.x, g - 5, bug.dir < 0);
    }

    this.drawStreetPlayer();

    this.fill(this.ink);
    for (const f of this.floaters) this.centredText(f.text, f.x, f.y - f.t * 16);

    if (this.playing && !this.frozen) this.drawStreetHints(g);
    c.restore();

    // Ground and road markings.
    this.fill(this.ink);
    c.fillRect(0, g, this.vw, 1);
    this.fill(this.dim);
    const dash = -cam % 16;
    for (let x = dash; x < this.vw; x += 16) c.fillRect(x, g + 3, 6, 1);

    if (this.playing) {
      const read = this.blocks.filter((b) => b.hit).length;
      this.fill(this.ink);
      const a = `READ ${read}/${this.blocks.length}`;
      this.text(a, 6, g + 10);
      this.text(`BUGS FIXED ${this.fixed}`, 6 + textWidth(a) + 12, g + 10);
      this.fill(this.dim);
      this.text(this.opts.touch && this.autoWalk ? "TAP TO JUMP" : "< > MOVE   SPACE JUMP   ESC EXIT", 6, g + 18);
    }
  }

  private drawStreetPlayer() {
    if (this.invulnerable && Math.floor(this.time * 12) % 2) return;
    const s = SPRITES.side;
    let sprite = s.stand;
    if (!this.onGround) sprite = s.jump;
    else if (Math.abs(this.vx) > 1) sprite = Math.floor(this.steps / 5) % 2 ? s.walkA : s.walkB;
    this.sprite(sprite, this.px - 1, this.py, this.facing < 0);
  }

  private drawStreetHints(g: number) {
    const centre = this.px + PW / 2;
    this.fill(this.ink);
    for (const b of this.blocks) {
      if (b.hit || Math.abs(centre - (b.x + BLOCK / 2)) > 46) continue;
      this.label(this.opts.touch && this.autoWalk ? "TAP" : "JUMP", b.x + BLOCK / 2, g - 54 - this.bob());
    }
    if (centre > L.house - 70 && centre < DOOR[0]) {
      this.sprite(ARROW, DOOR[0] + 4, g - 26 - this.bob(), false);
    }
  }

  private drawBlock(b: Block, g: number) {
    const y = g - 44 - Math.round(Math.sin(b.bump * Math.PI) * 3);
    if (b.hit) {
      this.fill(this.ink);
      this.r(b.x, y, BLOCK, BLOCK);
      this.fill(this.paper);
      for (const [dx, dy] of [[2, 2], [8, 2], [2, 8], [8, 8]]) this.r(b.x + dx, y + dy, 1, 1);
    } else {
      this.box(b.x, y, BLOCK, BLOCK);
      this.fill(this.ink);
      this.text("?", b.x + 4, y + 3);
    }
  }

  private drawSign(x: number, g: number) {
    const l1 = "HI, I'M";
    const l2 = firstName.toUpperCase();
    const w = Math.max(textWidth(l1), textWidth(l2)) + 8;
    this.fill(this.ink);
    this.r(x + Math.floor(w / 2) - 1, g - 20, 2, 20);
    this.box(x, g - 36, w, 17);
    this.fill(this.ink);
    this.centredText(l1, x + w / 2, g - 33);
    this.centredText(l2, x + w / 2, g - 26);
    this.box(x + Math.floor(w / 2) + 1, g - 15, 11, 7);
    this.fill(this.ink);
    this.text("->", x + Math.floor(w / 2) + 3, g - 14);
  }

  private drawCollege(x: number, g: number) {
    const top = g - 40;
    this.roof(x + 48, top - 13, 46, 13);
    this.box(x + 4, top, 88, 41);
    this.fill(this.ink);
    this.centredText("COLLEGE", x + 48, top + 2);
    this.r(x + 4, top + 8, 88, 1);
    for (let i = 0; i < 6; i++) {
      const cx = x + 12 + i * 15;
      this.r(cx, top + 11, 3, 26);
      this.r(cx - 1, top + 10, 5, 1);
      this.r(cx - 1, top + 37, 5, 1);
    }
    this.box(x + 47, top + 24, 9, 17);
    this.fill(this.ink);
    this.r(x, g - 1, 96, 1);
  }

  private drawTower(x: number, g: number) {
    const H = 84;
    const cx = x + 10;
    const top = g - H;
    this.fill(this.ink);
    const half = (y: number) => Math.round(2 + ((y - top) / H) * 8);
    for (let y = top; y < g; y++) {
      this.r(cx - half(y), y, 1, 1);
      this.r(cx + half(y), y, 1, 1);
    }
    for (let y = top + 10; y < g - 4; y += 12) {
      const y2 = Math.min(g - 1, y + 12);
      this.r(cx - half(y), y, half(y) * 2 + 1, 1);
      this.line(cx - half(y), y, cx + half(y2), y2);
      this.line(cx + half(y), y, cx - half(y2), y2);
    }
    this.r(cx, top - 10, 1, 10);
    if (Math.floor(this.time * 2) % 2) this.r(cx - 1, top - 12, 3, 3);
    else this.r(cx, top - 11, 1, 1);

    // Signal waves out of the mast.
    const phase = (this.time * 8) % 6;
    for (let k = 0; k < 3; k++) {
      const rad = 4 + k * 6 + phase;
      this.fill(k === 2 ? this.dim : this.ink);
      for (let a = -0.6; a <= 0.6; a += 0.12) {
        this.r(cx + Math.cos(a) * rad, top - 10 + Math.sin(a) * rad, 1, 1);
        this.r(cx - Math.cos(a) * rad, top - 10 + Math.sin(a) * rad, 1, 1);
      }
    }

    // Billboard with the user count.
    this.fill(this.ink);
    this.r(x + 48, g - 38, 1, 38);
    this.r(x + 82, g - 38, 1, 38);
    this.box(x + 40, g - 62, 52, 25);
    this.fill(this.ink);
    this.centredText(billboard, x + 66, g - 58, 2);
    this.centredText("USERS", x + 66, g - 45);
  }

  private drawSchool(x: number, g: number) {
    const top = g - 46;
    this.box(x + 38, top - 16, 24, 17);
    this.fill(this.ink);
    this.circle(x + 50, top - 8, 5);
    const a = this.time * 0.8;
    this.line(x + 50, top - 8, x + 50 + Math.round(Math.cos(a) * 3), top - 8 + Math.round(Math.sin(a) * 3));
    this.r(x + 50, top - 11, 1, 3);
    this.box(x, top, 100, 47);
    this.fill(this.ink);
    this.r(x - 2, top, 104, 2);
    this.centredText("SCHOOL", x + 50, top + 4);
    this.r(x, top + 11, 100, 1);
    for (const wy of [top + 15, top + 29]) {
      for (const wx of [x + 8, x + 22, x + 68, x + 82]) {
        this.box(wx, wy, 10, 8);
        this.fill(this.ink);
        this.r(wx + 5, wy, 1, 8);
      }
    }
    this.box(x + 43, top + 26, 14, 21);
    this.fill(this.ink);
    this.r(x + 50, top + 26, 1, 21);
  }

  private drawBus(x: number, g: number) {
    const y = g - 20;
    this.fill(this.ink);
    this.r(x, y, 44, 14);
    this.fill(this.paper);
    this.r(x, y, 1, 1);
    this.r(x + 43, y, 1, 1);
    for (let i = 0; i < 5; i++) this.r(x + 3 + i * 7, y + 2, 5, 5);
    this.r(x + 39, y + 2, 4, 6);
    this.text("ERP", x + 4, y + 8);
    for (const wx of [x + 9, x + 35]) {
      this.fill(this.ink);
      this.circle(wx, g - 4, 3, true);
      this.fill(this.paper);
      this.r(wx, g - 4, 1, 1);
    }
  }

  private drawHospital(x: number, g: number) {
    const top = g - 64;
    this.box(x + 33, top - 18, 18, 19);
    this.fill(this.ink);
    this.r(x + 40, top - 15, 4, 12);
    this.r(x + 36, top - 11, 12, 4);
    this.box(x, top, 84, 65);
    this.fill(this.ink);
    this.centredText("HMS", x + 42, top + 4, 2);
    this.r(x, top + 16, 84, 1);
    for (const wy of [top + 21, top + 33, top + 45]) {
      for (const wx of [x + 8, x + 22, x + 53, x + 67]) {
        this.box(wx, wy, 9, 7);
      }
    }
    this.fill(this.ink);
    this.r(x + 32, top + 44, 20, 2);
    this.box(x + 34, top + 47, 16, 18);
    this.fill(this.ink);
    this.r(x + 42, top + 47, 1, 18);
  }

  private drawShop(x: number, g: number, i: number) {
    // Tall enough that the sign and awning sit above the "?" block.
    const top = g - 52;
    const o = top + 8; // top of the lower storey
    const title = (shopTitles[i] ?? "").toUpperCase().slice(0, 13);
    this.box(x + 3, top - 11, 56, 11);
    this.fill(this.ink);
    this.centredText(title, x + 31, top - 8);
    this.box(x, top, 62, 53);
    // Striped awning
    for (let k = 0; k < 62; k += 4) {
      this.fill((k / 4) % 2 ? this.paper : this.ink);
      this.r(x + k, top, 4, 6);
      if (!((k / 4) % 2)) this.r(x + k + 1, top + 6, 2, 1);
    }
    this.fill(this.ink);
    this.outline(x, top, 62, 7);
    this.box(x + 5, o + 12, 30, 20);
    this.fill(this.ink);
    // A little picture of each project in the window.
    if (i === 0) {
      this.box(x + 12, o + 15, 16, 14);
      this.fill(this.ink);
      for (let k = 0; k < 4; k++) this.r(x + 14, o + 18 + k * 3, k === 3 ? 7 : 12, 1);
    } else if (i === 1) {
      this.box(x + 8, o + 15, 14, 7);
      this.fill(this.ink);
      this.r(x + 10, o + 22, 2, 2);
      this.r(x + 18, o + 23, 14, 7);
      this.r(x + 29, o + 30, 2, 1);
      this.fill(this.paper);
      this.r(x + 20, o + 26, 10, 1);
    } else if (i === 2) {
      this.box(x + 13, o + 16, 14, 12);
      this.fill(this.ink);
      this.r(x + 16, o + 20, 2, 2);
      this.r(x + 22, o + 20, 2, 2);
      this.r(x + 17, o + 25, 6, 1);
      this.r(x + 19, o + 13, 1, 3);
    }
    this.box(x + 40, o + 14, 15, g - o - 13);
    this.fill(this.ink);
    this.r(x + 52, o + 27, 1, 1);
  }

  private drawHouse(x: number, g: number) {
    const top = g - 40;
    this.box(x + 46, top - 18, 8, 12);
    this.roof(x + 32, top - 18, 38, 18);
    this.box(x, top, 64, 41);
    this.box(x + 14, top + 3, 36, 9);
    this.fill(this.ink);
    this.centredText("MY DESK", x + 32, top + 5);
    this.r(DOOR[0], g - 20, DOOR[1] - DOOR[0], 20);
    this.fill(this.paper);
    this.r(DOOR[1] - 3, g - 11, 1, 1);
    for (const wx of [x + 5, x + 47]) {
      this.box(wx, top + 18, 12, 10);
      this.fill(this.ink);
      this.r(wx + 6, top + 18, 1, 10);
      this.r(wx, top + 23, 12, 1);
    }
  }

  // ─── Room ───────────────────────────────────────────────────────────────

  private roomOrigin(): [number, number] {
    return [Math.floor((this.vw - RW) / 2), Math.max(2, Math.floor((this.vh - RH - 18) / 2))];
  }

  private renderRoom() {
    const c = this.ctx;
    const [ox, oy] = this.roomOrigin();
    c.save();
    c.translate(ox, oy);
    this.drawRoom();

    const near = this.playing && !this.frozen && !this.target ? this.nearestThing() : null;
    for (const t of THINGS) {
      if (t.id === "door") continue;
      if (near === t && !this.opts.touch) {
        const [mx, my] = t.mark;
        const w = textWidth("SPACE") + 4;
        this.box(mx + 2 - w / 2, my - 1, w, 9);
        this.fill(this.ink);
        this.centredText("SPACE", mx + 2, my + 1);
      } else if (!this.seen.has(t.id)) {
        const [mx, my] = t.mark;
        const y = my + this.bob();
        this.fill(this.ink);
        this.r(mx, y, 5, 8);
        this.fill(this.paper);
        this.text("!", mx + 1, y + 1);
      }
    }

    this.drawRoomPlayer();
    c.restore();

    if (this.playing) {
      const y = oy + RH + 5;
      const seen = `SEEN ${this.seen.size}/${roomThings.length}`;
      this.fill(this.ink);
      this.text(seen, ox, y);
      this.fill(this.dim);
      const hint = this.opts.touch ? "TAP THINGS TO LOOK" : "ARROWS MOVE   SPACE LOOK   ESC EXIT";
      if (textWidth(seen) + 12 + textWidth(hint) <= RW) this.text(hint, ox + RW - textWidth(hint), y);
      else this.text(hint, ox, y + 8);
    }
  }

  private drawRoomPlayer() {
    const walking = this.moving && Math.floor(this.steps / 5) % 2;
    let sprite: Sprite;
    if (this.look === "side") {
      sprite = this.moving ? (walking ? SPRITES.side.walkA : SPRITES.side.walkB) : SPRITES.side.stand;
    } else {
      const set = this.look === "up" ? SPRITES.back : SPRITES.front;
      sprite = this.moving ? (walking ? set.walk : set.walk2) : set.stand;
    }
    this.sprite(sprite, this.px, this.py, this.look === "side" && this.facing < 0);
  }

  private drawRoom() {
    const W = RW;
    const H = RH;
    // Floor dots and the wall above the skirting line.
    this.fill(this.faint);
    for (let y = 28; y < H - 4; y += 8) {
      for (let x = 6 + ((y / 8) % 2) * 4; x < W - 4; x += 8) this.r(x, y, 1, 1);
    }
    for (let x = 5; x < W - 4; x += 6) this.r(x, 3, 1, 19);
    this.fill(this.ink);
    this.r(2, 22, W - 4, 1);
    this.outline(0, 0, W, H);
    this.outline(2, 2, W - 4, H - 4);

    // Doorway in the bottom wall.
    this.fill(this.paper);
    this.r(100, H - 4, 24, 4);
    this.fill(this.ink);
    this.r(99, H - 4, 1, 4);
    this.r(124, H - 4, 1, 4);
    this.fill(this.dim);
    this.outline(101, H - 11, 22, 7);
    this.centredText("EXIT", 112, H - 9);

    // Rug
    this.fill(this.faint);
    this.r(70, 62, 84, 46);
    this.fill(this.dim);
    this.outline(72, 64, 80, 42);
    for (let y = 64; y < 106; y += 3) {
      this.r(68, y, 2, 1);
      this.r(154, y, 2, 1);
    }

    // Window with a moon.
    this.box(64, 4, 32, 15);
    this.fill(this.dim);
    for (const [sx, sy] of [[68, 7], [74, 14], [70, 11], [90, 15]]) this.r(sx, sy, 1, 1);
    this.fill(this.ink);
    this.circle(88, 9, 2, true);
    this.fill(this.paper);
    this.r(89, 8, 1, 2);
    this.fill(this.ink);
    this.r(80, 4, 1, 15);
    this.r(64, 11, 32, 1);

    // Bookshelf
    this.box(8, 6, 40, 34);
    this.fill(this.ink);
    this.r(8, 17, 40, 1);
    this.r(8, 28, 40, 1);
    for (const [x, y, w, h] of this.books) this.r(x, y, w, h);

    // Desk, laptop, mug and chair
    this.box(56, 24, 48, 14);
    this.box(72, 26, 16, 9);
    this.fill(this.ink);
    this.r(74, 28, 6, 1);
    this.r(74, 30, 9, 1);
    this.r(76, 32, 5, 1);
    if (Math.floor(this.time * 2) % 2) this.r(82, 32, 1, 1);
    this.r(70, 34, 20, 1);
    this.box(94, 29, 5, 5);
    this.fill(this.dim);
    this.r(96, 26 - this.bob(2), 1, 2);
    this.box(74, 38, 12, 7);

    // Frame on the wall and the trophy cabinet.
    this.box(150, 5, 22, 15);
    this.fill(this.dim);
    this.outline(152, 7, 18, 11);
    this.r(155, 10, 12, 1);
    this.r(155, 13, 8, 1);
    this.box(176, 24, 30, 16);
    this.fill(this.ink);
    this.r(190, 30, 2, 1);
    this.sprite(TROPHY, 182, 16);

    // Beanbag with the ghost
    this.box(190, 68, 26, 20);
    this.fill(this.paper);
    for (const [cx, cy] of [[190, 68], [215, 68], [190, 87], [215, 87]]) this.r(cx, cy, 1, 1);
    this.fill(this.ink);
    this.r(193, 76, 20, 1);
    this.sprite(SPRITES.ghost, 199, 62 + this.bob(2));

    // Side table with the phone
    this.box(6, 66, 22, 18);
    this.fill(this.ink);
    this.r(12, 69, 8, 12);
    this.fill(this.paper);
    this.r(13, 70, 6, 8);
    this.fill(this.ink);
    if (Math.floor(this.time * 1.5) % 2) this.sprite(SPRITES.heart, 14, 72);

    // Plant
    this.fill(this.ink);
    this.line(14, 112, 9, 103);
    this.line(14, 112, 19, 102);
    this.line(14, 112, 14, 100);
    this.r(8, 102, 2, 2);
    this.r(18, 101, 2, 2);
    this.r(13, 99, 2, 2);
    this.box(8, 112, 12, 10);
  }
}
