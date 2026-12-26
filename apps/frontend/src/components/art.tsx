import { useEffect, useRef } from "react";

export function Art({ id, wide = false }: { id: number; wide?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    const w = wide ? 600 : 160,
      h = wide ? 160 : 90;
    let seed = 31 + id;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    function box(x: number, y: number, a: number, b: number, color: string) {
      if (!c) return;
      c.fillStyle = color;
      c.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b));
    }
    const colors = [
      ["#160f50", "#762abe", "#fc4788", "#ffae68"],
      ["#111047", "#302491", "#9953ff", "#33baff"],
      ["#033334", "#04604e", "#3aaf64", "#ddff71"],
      ["#532040", "#d94a35", "#ffa33e", "#ffea92"],
      ["#072452", "#106bb5", "#2ecfe5", "#d7ffed"],
      ["#401452", "#ad247a", "#ff6984", "#ffc979"],
      ["#233475", "#5469ed", "#93d9fe", "#ffffff"],
      ["#38164b", "#8730d3", "#f575fd", "#ffc6ec"],
    ][id];
    const sky = c.createLinearGradient(0, 0, 0, h * 0.73);
    colors.forEach((v, i) => {
      sky.addColorStop(i / 3, v);
    });
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    const ink = "#100e2c";
    function star(x: number, y: number, s: number) {
      box(x - s, y, s * 2 + 1, 1, "#fff9");
      box(x, y - s, 1, 2 * s + 1, "#fff");
    }
    for (let i = 0; i < w * 0.6; i++) star(rand() * w, rand() * h * 0.6, rand() < 0.09 ? 1 : 0);
    function disk(x: number, y: number, r: number, color: string) {
      for (let i = -r; i <= r; i++) {
        const a = Math.sqrt(r * r - i * i);
        box(x - a, y + i, a * 2, 1, color);
      }
    }
    if (id === 0) {
      c.save();
      if (!wide) c.scale(0.4, 0.55);
      c.translate(wide ? 0 : -200, 0);
      const sun = c.createLinearGradient(0, 24, 0, 100);
      sun.addColorStop(0, "#fff89b");
      sun.addColorStop(0.6, "#ff9646");
      sun.addColorStop(1, "#ff336f");
      c.fillStyle = sun;
      for (let i = -39; i <= 39; i++) {
        const a = Math.sqrt(1521 - i * i);
        if (i < 0 || i % 5 > i / 17) c.fillRect(389 - Math.round(a), 62 + i, Math.round(a) * 2, 1);
      }
      for (let i = 0; i < 85; i++) box(rand() * 600, 35 + rand() * 53, rand() * 47, 1, "#ff81ae60");
      for (const col of ["#a53999", "#502081", "#211050"]) {
        for (let x = 0; x < 600; x += 4 + rand() * 12) {
          const y = 95 - (8 + rand() * Math.min(68, Math.abs(x - 389) * 0.47));
          const b = 5 + rand() * 15;
          box(x, y, b, 100 - y, col);
          box(x + 2, y - 3, b - 5, 3, col);
          box(x + 4, y - rand() * 13, 1, 14, col);
          box(x, y, 1, 96 - y, "#ff5ad3");
          for (let j = y + 2; j < 95; j += 3)
            for (let k = x + 2; k < x + b - 1; k += 3)
              if (rand() < 0.42) box(k, j, 2, 1, rand() < 0.5 ? "#ff888a" : "#b06aff");
        }
      }
      for (let y = 96; y < 160; y++) {
        box(0, y, 600, 1, y < 105 ? "#611988" : "#23104b");
        const spread = (y - 96) ** 1.45;
        for (const d of [-1, 1]) {
          box(389 + d * spread, y, 6, 1, "#fa389a");
          box(389 + d * spread * 0.48, y, 3, 1, "#af67ff");
          if (y % 14 < 8) box(389 + d * spread * 0.22, y, 4, 1, "#ffb1d7");
        }
        for (let i = 0; i < 14; i++)
          box(389 + (rand() - 0.5) * spread * 3, y, rand() * 32, 1, "#ff42b433");
      }
      for (const [x, y, s] of [
        [533, 24, 1],
        [498, 54, 0.65],
        [306, 49, 0.7],
        [266, 23, 1],
        [565, 58, 0.6],
      ]) {
        for (let i = 0; i < 105 - y; i++) box(x + i * i * 0.003, y + i, 3 + i * 0.05, 1, ink);
        for (let j = 0; j < 9; j++)
          for (let i = 0; i < 39 * s; i++) {
            const a = x + Math.cos(j * 2.4) * i,
              b = y + Math.sin(j * 2.4) * i * 0.74 + (i * i * 0.021) / s;
            box(a, b, 2, 2 + rand() * Math.sin((i / (39 * s)) * Math.PI) * 10 * s, ink);
          }
      }
      c.translate(410, 0);
      box(-80, 134, 160, 7, ink);
      for (const d of [-1, 1]) {
        c.save();
        c.scale(d, 1);
        box(47, 113, 19, 25, ink);
        for (let i = 0; i < 23; i++) {
          box(0, 83 + i, 37 + i * 1.5, 1, "#ff514b");
          if (i > 2) box(0, 83 + i, 34 + i * 1.33, 1, "#170f39");
          if (i > 2) box(26 + i * 1.33, 83 + i, 6, 1, "#6132a1");
        }
        box(54, 97, 17, 4, "#ff575f");
        box(0, 104, 68, 25, "#b70e51");
        box(0, 104, 68, 3, "#ff7355");
        box(0, 110, 69, 12, ink);
        box(13, 111, 52, 8, "#ff0b46");
        box(15, 112, 48, 4, "#fff092");
        for (let i = 23; i < 64; i += 10) box(i, 111, 2, 8, "#bf1449");
        box(0, 123, 68, 3, "#ff3041");
        box(0, 127, 67, 7, "#430e43");
        box(0, 129, 60, 5, ink);
        box(36, 130, 12, 4, "#b271db");
        box(38, 131, 9, 3, ink);
        box(0, 120, 11, 7, "#f4bdde");
        box(0, 122, 8, 3, ink);
        c.restore();
      }
      c.restore();
      return;
    }
    const x = wide ? 421 : 80;
    if (id === 1 || id === 7) {
      for (let i = 0; i < w; i++) box(rand() * w, rand() * h, 1, rand() * 4, "#fff6");
      disk(x + 44, h * 0.32, 16, colors[2]);
      disk(x + 48, h * 0.29, 14, colors[1]);
    } else {
      disk(x + 24, h * 0.38, 19, colors[3]);
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < w; i++) {
          const y =
            h * (0.52 + j * 0.16) +
            10 * Math.sin(i * 0.06 + j) +
            6 * Math.sin(i * 0.14) +
            rand() * 3;
          box(i, y, 1, h, colors[2 - j]);
          if (id === 2 || id === 6)
            for (let k = 0; k < 11; k++) box(i - k / 2, y - 22 + k * 2, k, 3, colors[2 - j]);
        }
    }
    const sprites = [
      "",
      `......w......
.....wrw.....
.....wrw.....
....wwwww....
....wbbbw....
...rwbkbwr...
..rrwbbbwrr..
.rrwwwwwwwrr.
rrrwwrrrwwrrr
r..kkkykkk..r
....ryyyr....
.....ywy.....
......y......`,
      `.......ggggg..
......glllllg.
......glwklwk.
......gllkllk.
..ggggggllllg.
.glllg.gyyyyy.
.glg.g...g..rr
.ggg.gggggg...
...gllllllg...
ggggggggggg...
.gyyyyyyyg....`,
      `......rrr....
....rrrrrr...
...rryyyyy...
...ryykyyk...
...ryyyyyy...
....rrrrrrr..
..kkkbbk.....
.kkkbbbbkk...
...bb..bb....
..kk....kk...`,
      `...bbbbbbb...
..bccwwcccb..
.bccwwcccwcb.
bwwwwwwwwwwwb
.bccwcccwccb.
..bcwcccwcb..
...bcwcwcb...
....bcwcb....
.....bcb.....
......b......`,
      `..rrr...rrr..
.rwwrr.rrrrr.
rwwrrrrrrrrrr
rwrrrrrrrrrrr
rrrrrrrrrrrrr
.rrrrrrrrrrr.
..rrrrrrrrr..
...rrrrrrr...
....rrrrr....
.....rrr.....
......r......`,
      `....wwwww....
..wwwwwwww...
.wwwkkwwkkw..
wwwkwwkkwwkw.
wwwkwwkkwwkw.
.wwwwwwwwww..
...yyyyyyy...
....yyyyy....
...ww...ww...`,
      `..r.......r..
...r.....r...
..rrrrrrrrr..
.rrrwwrwwrrr.
rrrrkk rkkrrrr
r.rrrrrrrrr.r
r.r.......r.r
...rr...rr...`,
    ];
    const rows = sprites[id].replaceAll(" ", "").split("\n");
    const palette: Record<string, string> = {
      r: "#ff4053",
      w: "#fffbea",
      k: ink,
      b: "#3166ee",
      c: "#45edff",
      y: "#ffcf48",
      g: "#37bb40",
      l: "#adff38",
    };
    const s = wide ? 7 : 4;
    for (const border of [true, false])
      rows.forEach((row, j) => {
        Array.from(row).forEach((p, i) => {
          if (!palette[p]) return;
          const a = x + (i - 6.5) * s,
            b = h * 0.5 + (j - rows.length / 2) * s;
          if (border) box(a - s * 0.7, b - s * 0.7, s * 2.4, s * 2.6, ink);
          else box(a, b, s, s, palette[p]);
        });
      });
    for (let i = 0; i < 9; i++) star(x + (i % 2 ? 1 : -1) * (34 + rand() * 39), rand() * h, 2);
  }, [id, wide]);
  return (
    <canvas
      aria-hidden
      ref={ref}
      width={wide ? 600 : 160}
      height={wide ? 160 : 90}
      className="absolute inset-0 size-full object-cover object-[70%_center]"
    />
  );
}
