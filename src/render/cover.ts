import * as T from "three";
import { paper, random } from "./paper";

// Original foil blocking for the outside of the front board. Draw at print
// resolution once, then let the book's actual hinge move the illustration.
function blocking() {
  const c = document.createElement("canvas");
  c.width = 1536;
  c.height = 2240;
  const g = c.getContext("2d");
  if (!g) throw Error("Cover canvas unavailable");
  const rng = random(249);
  const gold = g.createLinearGradient(235, 90, 1370, 2090);
  for (const [t, col] of [
    [0, "#ae7227"],
    [0.23, "#ffe5a0"],
    [0.46, "#cf8d3c"],
    [0.75, "#ffeab1"],
    [1, "#d39439"],
  ] as const)
    gold.addColorStop(t, col);
  const cloth = g.createRadialGradient(826, 820, 5, 843, 1064, 1330);
  cloth.addColorStop(0, "#235361");
  cloth.addColorStop(0.63, "#113944");
  cloth.addColorStop(1, "#102633");
  g.fillStyle = cloth;
  g.fillRect(0, 0, c.width, c.height);
  const poly = (paint: string | CanvasGradient, ...coords: number[]) => {
    g.beginPath();
    g.moveTo(coords[0], coords[1]);
    for (let i = 2; i < coords.length; i += 2) g.lineTo(coords[i], coords[i + 1]);
    g.closePath();
    g.fillStyle = paint;
    g.fill();
  };
  const arc = (x: number, y: number, r: number) => {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
  };
  const line = (w: number, ...points: number[]) => {
    g.beginPath();
    g.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
    g.strokeStyle = gold;
    g.lineWidth = w;
    g.stroke();
  };
  const star = (x: number, y: number, r: number) => {
    poly(
      gold,
      x - r,
      y,
      x - 0.19 * r,
      y - 0.17 * r,
      x,
      y - r * 1.35,
      x + 0.19 * r,
      y - 0.17 * r,
      x + r,
      y,
      x + 0.19 * r,
      y + 0.17 * r,
      x,
      y + r * 1.35,
      x - 0.19 * r,
      y + 0.17 * r,
    );
  };
  const maple = (x: number, y: number, r: number, angle: number) => {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(r, r);
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      poly(
        s === 1 ? "#ffbb51" : "#f2782e",
        0,
        -1,
        0.19,
        -0.46,
        0.52,
        -0.7,
        0.45,
        -0.17,
        0.92,
        -0.42,
        0.8,
        -0.01,
        1.03,
        0.01,
        0.46,
        0.39,
        0.57,
        0.53,
        0,
        0.49,
      );
      poly(s === 1 ? "#bd3421" : "#ec5d29", 0, 0.49, 0.52, -0.7, 0.45, -0.17);
      poly("#cb3c19", 0, 0.49, 0.92, -0.42, 0.8, -0.01);
      g.restore();
    }
    poly(gold, -0.034, 0.9, 0, -0.96, 0.034, 0.9);
    g.restore();
  };
  // Two ruled borders with corner fans and narrow red leather at the spine.
  const spine = g.createLinearGradient(0, 0, 140, 0);
  spine.addColorStop(0, "#77261c");
  spine.addColorStop(0.44, "#bc4723");
  spine.addColorStop(0.9, "#762718");
  spine.addColorStop(1, "#241c1c");
  g.fillStyle = spine;
  g.fillRect(0, 0, 140, 2240);
  for (const x of [18, 31, 104, 121, 151]) line(3, x, 0, x, 2240);
  for (let i = 0; i < 31; i++) {
    const y = 45 + i * 72;
    if (i % 3 === 0) star(67, y, 21);
    else line(3, 44, y - 23, 91, y, 44, y + 23);
  }
  g.strokeStyle = gold;
  for (const d of [0, 14, 34]) {
    g.lineWidth = d === 14 ? 7 : 2;
    g.strokeRect(181 + d, 52 + d, 1303 - 2 * d, 2136 - 2 * d);
  }
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) {
      g.save();
      g.translate(sx > 0 ? 218 : 1447, sy > 0 ? 89 : 2151);
      g.scale(sx, sy);
      for (let i = 0; i <= 6; i++) {
        const l = i === 3 ? 191 : i % 2 ? 109 : 77;
        poly(gold, 0, 0, l * 0.53, 12, l, 0, l * 0.53, -12);
        g.rotate(Math.PI / 12);
      }
      g.restore();
    }
  g.save();
  g.translate(831, 0);
  for (let i = 0; i < 270; i++) {
    const x = (rng() - 0.5) * 1180,
      y = 120 + rng() * 1980;
    if (Math.abs(x) < 520 && y < 770) continue;
    g.globalAlpha = 0.22 + 0.65 * rng();
    star(x, y, 1 + rng() ** 4 * 11);
  }
  g.globalAlpha = 1;
  for (const y of [230, 2051]) {
    line(2, -294, y, -80, y);
    line(2, 80, y, 294, y);
    star(-59, y, 15);
    star(59, y, 15);
    star(0, y, 31);
  }
  g.textAlign = "center";
  g.shadowColor = "#040f16";
  g.shadowBlur = 6;
  g.shadowOffsetY = 7;
  g.fillStyle = "#ffedc5";
  g.font = "235px Baskerville, Georgia, serif";
  g.fillText("Borrowed", 0, 497, 1070);
  g.fillStyle = gold;
  g.font = "italic 293px Baskerville, Georgia, serif";
  g.fillText("Wings", -13, 741, 950);
  g.shadowBlur = 0;
  g.shadowOffsetY = 0;
  g.translate(0, 1424);
  for (const r of [498, 511, 534]) {
    arc(0, 0, r);
    g.strokeStyle = gold;
    g.lineWidth = r === 511 ? 8 : 2;
    g.stroke();
  }
  g.save();
  arc(0, 0, 496);
  g.clip();
  const sunset = g.createLinearGradient(0, -510, 0, 170);
  sunset.addColorStop(0, "#133d4c");
  sunset.addColorStop(0.65, "#51868a");
  sunset.addColorStop(1, "#ffda88");
  g.fillStyle = sunset;
  g.fillRect(-500, -500, 1000, 1000);
  for (let j = 0; j < 68; j++) star((rng() - 0.5) * 840, rng() * 328 - 496, 2 + 9 * rng() ** 3);
  arc(108, -177, 176);
  g.fillStyle = "#ffda82";
  g.fill();
  for (let j = 0; j < 33; j++) {
    const x = (rng() - 0.5) * 780,
      y = -20 - rng() * 291;
    g.globalAlpha = rng() * 0.46;
    line(1 + rng() * 4, x - 134, y, x + 129, y);
  }
  g.globalAlpha = 1;
  const ridge = (x: number, y: number, w: number, l: string, d: string) => {
    poly(l, x - w, y + w * 0.89, x, y, x + w, y + w * 0.89);
    poly(d, x - w, y + w * 0.89, x, y, x - 0.34 * w, y + 0.68 * w, x + 0.32 * w, y + 0.89 * w);
    poly(
      "#ffedc5",
      x - 0.34 * w,
      y + 0.31 * w,
      x,
      y,
      x + 0.34 * w,
      y + 0.31 * w,
      x + 0.077 * w,
      y + 0.15 * w,
      x + 0.12 * w,
      y + 0.24 * w,
      x - 0.09 * w,
      y + 0.124 * w,
    );
    line(2, x - w, y + w * 0.89, x, y, x + w, y + w * 0.89);
  };
  ridge(-135, -186, 460, "#73a7a1", "#35606f");
  ridge(239, -135, 350, "#689792", "#255064");
  ridge(-394, -206, 398, "#356d72", "#1c4353");
  ridge(397, -70, 314, "#27606a", "#142d40");
  poly("#122f3d", -550, 49, 550, 49, 550, 580, -550, 580);
  poly(
    "#62a5a4",
    -426,
    49,
    510,
    49,
    211,
    91,
    -33,
    144,
    522,
    272,
    236,
    523,
    -240,
    515,
    214,
    278,
    -210,
    141,
    16,
    84,
  );
  for (let i = 0; i < 29; i++) {
    const x = (rng() - 0.5) * 872,
      y = 54 + rng() ** 1.7 * 329;
    line(1 + rng() * 3, x - 93, y, x + 49, y);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const x = side * (243 + i * 19),
        h = i * 13 + 127 * rng();
      for (let j = 0; j < 3; j++) {
        const a = 92 - h * 0.27 * j;
        poly(j === 2 ? "#132d3d" : "#102534", x, a - h * 0.55, x + h * 0.22, a, x - h * 0.22, a);
      }
    }
  }
  poly("#14202a", -544, 249, -118, 180, 118, 258, 45, 331, 166, 534, -564, 530);
  poly(gold, -544, 249, -118, 180, 118, 258, -191, 238);
  poly("#b24424", -409, 253, -169, 243, 118, 258, -43, 302);
  // A folded fox in profile, facing the pass.
  poly("#e8481c", -75, 195, -254, 203, -342, 129, -374, 16, -246, 72);
  poly("#ffb149", -75, 195, -310, 123, -246, 72);
  poly("#ffe4b1", -374, 16, -246, 72, -303, 81, -311, 125);
  poly("#c63517", -179, 192, -96, 63, 12, 56, -23, 214);
  poly("#ff6b23", -179, 192, -96, 63, -56, 206);
  poly("#ffb952", -96, 63, 12, 56, -23, 214);
  poly("#ffe3a2", -23, 214, -36, 101, 12, 56);
  poly("#e75418", -94, 76, -126, -96, -39, -44, 27, -88, 36, -8, 108, 29, -5, 100);
  poly("#ff9327", -39, -44, 36, -8, 108, 29, -19, 38);
  poly("#fff0cf", 108, 29, -19, 38, -5, 100);
  poly("#6d251b", -109, -68, -51, -25, -93, -4);
  poly("#091d26", 83, 17, 114, 29, 92, 42);
  arc(15, 9, 7);
  g.fillStyle = "#152032";
  g.fill();
  g.restore();
  maple(-380, -365, 76, -0.55);
  maple(434, -265, 58, 0.32);
  maple(370, 372, 89, 1.04);
  g.restore();
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function cover(board: T.Group, base: number) {
  const outside = new T.MeshBasicMaterial({
    map: blocking(),
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  outside.onBeforeCompile = (shader) => {
    shader.uniforms.washi = { value: paper.map };
    shader.fragmentShader =
      "uniform sampler2D washi;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
      float tooth=texture2D(washi,vMapUv*vec2(2.5,3.8)).r;
      diffuseColor.rgb*=.72+.5*tooth;`,
      );
  };
  const panel = new T.Mesh(new T.PlaneGeometry(45.42, 66.31), outside);
  panel.rotation.set(Math.PI / 2, 0, Math.PI);
  panel.position.set(-22.73, base - 3.61, 0);
  board.add(panel);
  const gild = new T.MeshStandardMaterial({ color: 0xe9a944, metalness: 0.31, roughness: 0.48 });
  for (const z of [-29, -26.5, -17, 17, 26.5, 29]) {
    const rib = new T.Mesh(new T.BoxGeometry(3.88, 0.18, 0.44), gild);
    rib.position.set(-1.97, base - 3.65, z);
    board.add(rib);
  }
}
