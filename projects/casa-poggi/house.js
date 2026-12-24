// Casa Poggi (Milano, primo piano): generator of projects/casa-poggi/scene.json. The base version: finishing details on by default and
// the viewer's photo-like look (`look: 'real'`). All measures in cm (x right = east, y up = north toward the courtyard, z up); output in inches.
// Usage: node projects/casa-poggi/house.js [output_file]
// Source: floor plan PDF "Planimetria_Casa_Poggi_Milano_modificata" (stato di fatto). "measured" = printed on the drawing, "estimate" = guessed.
// Basic shell only: walls, openings, floor, balconies. No furniture, no materials yet (neutral colours).
const path = require('path');
const kit = require('../../scripts/scene-kit').createScene({ defaultOn: ['porte', 'armadio', 'porta-bagno', 'pittura', 'condizionatore', 'split-camera', 'lampada-terra', 'gatto', 'libreria', 'consolle-50', 'divano-soderhamn', 'credenza-zoom', 'porta-camera', 'pavimento-terrazzo', 'battiscopa', 'infissi'] });
const { box, wall, slab, tube, rbox, group, defGroup, light, mesh } = kit;

// ---------- dimensions (cm) ----------
const H = 330;                     // ceiling height                                   measured
const TE = 35;                     // bearing walls: cortile and via Poggi facades, east wall   measured on the drawing (scale 3.53 cm/pt)
const TW = 20;                     // camera west wall, cucina outer walls                    measured on the drawing
const TS = 15;                     // wall towards the common stair (soggiorno, ingresso)     measured on the drawing
const TI = 10;                     // partitions                                       user
const TB = 10;                     // partition soggiorno / bagno                     user
const ROOMS = {                    // clear interior sizes
  soggiorno: { w: 360, d: 440 },   // measured
  bagno:     { w: 129, d: 440 },   // measured
  cucina:    { w: 99,  d: 185 },   // measured (cucinotto separato; the oblique corner of the drawing is simplified to a rectangle)
  ingresso:  { w: 500, d: 160 },   // measured
  camera:    { w: 350, d: 485 },   // measured
};
const PARQUET = { tile: 59.4, bandOff: 25, bandW: 5, band: [92, 52, 28, 255] };   // tile = texture repeat (6 * sqrt(2) * 7 cm); border band 25 cm from the walls, 5 cm wide   estimate
const BALC_D = 120;                // balcony depth                                    estimate (2 balconies ~ 7 m2 as on the drawing)
const PF = { w: 120, h: 280 };     // porte-finestre (soggiorno, camera)               measured
const WB = { w: 40, h: 150, sill: 110 };   // bathroom window; sill                    measured w/h, sill estimate
const DOOR_H = 210, DOOR_W = 80;   // interior doors                                   estimate
const ENTRY_W = 90;                // front door                                       estimate
const K_SLANT = { west: 134, south: 63 };   // cucina oblique corner: straight west side 134 of 185, straight south side from the slant to the partition 99 - 63 = 36   estimate (read off the drawing)
const TK = TW;                     // cucina outer walls

// ---------- layout (derived) ----------
const XR = ROOMS.ingresso.w;                       // inner face of the east wall (500)
const YC1 = ROOMS.camera.d;                        // camera north face (485)
const YI0 = YC1 + TI, YI1 = YI0 + ROOMS.ingresso.d;   // ingresso 495..655
const YS0 = YI1 + TI, YS1 = YS0 + ROOMS.soggiorno.d;  // soggiorno / bagno 665..1105
const XC0 = XR - ROOMS.camera.w;                   // camera west face (150)
const XB0 = ROOMS.soggiorno.w + TB;                // bagno west face (371)
const KP = { w: 50, d: 35 };                       // pier left of the old cucina doorway, against the cortile wall (kept: can't be removed)   measured on the drawing
const XK1 = -KP.w, XK0 = XK1 - ROOMS.cucina.w;     // cucina -149..-50 (the 99 cm run ends at the pier)
const YK0 = YS1 - ROOMS.cucina.d;                  // cucina south face (920)

const WHITE = [250, 250, 248, 255];   // interior wall paint   user
const C = { wall: [236, 233, 228, 255], floor: [196, 186, 172, 255], balcony: [170, 168, 164, 255],
            rail: [70, 72, 76, 255], glass: [170, 205, 225, 80] };
const pf = (cx) => ({ from: cx - PF.w / 2, to: cx + PF.w / 2, head: PF.h });

// ---------- floor ----------
box('/Casa/Pavimento_Ingresso', C.floor, -TS, YI0 - TI, -4, XR + TE, YS0, 0);
box('/Casa/Pavimento_Bagno', C.floor, ROOMS.soggiorno.w, YS0, -4, XR + TE, YS1 + TE, 0);
box('/Casa/Pavimento_Soggiorno', C.floor, 0, YS0, -4, ROOMS.soggiorno.w, YS1 + TE, 0);
// terrazzo floor (Hus Milano "Rainbow Gleam", from the user's photo): 40 x 40 cm tiles, straight lay, no joints, every tile different (handmade),
// soggiorno + ingresso only, flush with the wall faces (not under the door thresholds). Thin skin over the base floor,
// in its own switchable group   tile size user
{ const TZ = { tile: 40, n: 5, z: 0.3 };   // the texture holds n x n different tiles (scripts/terrazzo-texture.py)
  defGroup('pavimento-terrazzo', 'Pavimento terrazzo Rainbow Gleam (40 x 40)', 'Finiture', 'pavimento', { fixed: true });
  group('pavimento-terrazzo', () => {
    // one piece for soggiorno + ingresso, also across the opening between them (user: no strip there)
    for (const [n, poly] of [['Soggiorno', [[0, YI0], [XR, YI0], [XR, YI1], [ROOMS.soggiorno.w, YI1], [ROOMS.soggiorno.w, YS1], [0, YS1]]]]) {
      slab(`/Pavimento_Terrazzo/Terrazzo_${n}`, [120, 112, 104, 255], poly, 0, TZ.z);
      kit.items[kit.items.length - 1].tex = { url: 'textures/terrazzo-rainbow-gleam.webp', tile: kit.inch(TZ.tile * TZ.n) };
    }
  }); }

// alternative floor (off by default, the user picks it): Marazzi Frammento Macro Verde Naturale, rectified porcelain
// stoneware 60 x 120 cm, 9 mm (product sheet). Same area as the terrazzo; same variant, so only one floor is on at a time.
// Texture = 120 x 120 cm: 2 rows of one tile, long side along x, straight lay, 2 mm rectified joints; image from the shop
// page (one photo square = 60 x 60 cm, mirrored copies)   lay direction and image scale estimate
{ const MZ = { tile: 120, z: 0.3 };
  defGroup('pavimento-marazzi', 'Piastrella Marazzi Frammento Macro Verde Naturale (60 x 120)', 'Finiture', 'pavimento', { fixed: true });
  group('pavimento-marazzi', () => {
    slab('/Pavimento_Marazzi/Marazzi_Soggiorno', [228, 230, 224, 255], [[0, YI0], [XR, YI0], [XR, YI1], [ROOMS.soggiorno.w, YI1], [ROOMS.soggiorno.w, YS1], [0, YS1]], 0, MZ.z);
    kit.items[kit.items.length - 1].tex = { url: 'textures/marazzi-frammento-macro-verde.webp', tile: kit.inch(MZ.tile) };
  }); }

// alternative floor (off by default, the user picks it): Marazzi Crogiolo D_Segni Colore Tappeto 8, cement-look tiles
// 20 x 20 cm, 10 mm, matt, R9 (product sheet). Same area and same variant as the other floors (one on at a time).
// Texture = one tile from the shop photo (white quarter diamonds in the corners make the pattern of the room photo),
// straight lay, thin joints   joint width estimate
{ const CG = { tile: 20, z: 0.3 };
  defGroup('pavimento-crogiolo', 'Marazzi Crogiolo Disegni (20 x 20)', 'Finiture', 'pavimento', { fixed: true });
  group('pavimento-crogiolo', () => {
    slab('/Pavimento_Crogiolo/Crogiolo_Soggiorno', [214, 196, 176, 255], [[0, YI0], [XR, YI0], [XR, YI1], [ROOMS.soggiorno.w, YI1], [ROOMS.soggiorno.w, YS1], [0, YS1]], 0, CG.z);
    kit.items[kit.items.length - 1].tex = { url: 'textures/marazzi-crogiolo-d-segni-tappeto8.webp', tile: kit.inch(CG.tile) };
  }); }

// camera: herringbone parquet (honey oak, 7 x 42 cm boards at 45 degrees, from the user's photo) + darker border band   pattern measured on photo, sizes estimate
slab('/Casa/Camera/Parquet', [150, 95, 50, 255], [[XC0 - TW, -TE], [XR + TE, -TE], [XR + TE, YI0 - TI], [XC0 - TW, YI0 - TI]], -4, 0);
kit.items[kit.items.length - 1].tex = { url: 'textures/parquet-spina.webp', tile: kit.inch(PARQUET.tile) };
{ const o = PARQUET.bandOff, w = PARQUET.bandW, x0 = XC0, x1 = XR, y0 = 0, y1 = YC1, z = 0.3;
  box('/Casa/Camera/Fascia_Sud', PARQUET.band, x0 + o, y0 + o, 0, x1 - o, y0 + o + w, z);
  box('/Casa/Camera/Fascia_Nord', PARQUET.band, x0 + o, y1 - o - w, 0, x1 - o, y1 - o, z);
  box('/Casa/Camera/Fascia_Ovest', PARQUET.band, x0 + o, y0 + o + w, 0, x0 + o + w, y1 - o - w, z);
  box('/Casa/Camera/Fascia_Est', PARQUET.band, x1 - o - w, y0 + o + w, 0, x1 - o, y1 - o - w, z); }

// ---------- exterior walls ----------
const ENTRY = { from: YI0 + 35, to: YI0 + 35 + ENTRY_W, head: DOOR_H };
const SOG_PF = pf(140), CAM_PF = pf(XC0 + 145), BAGNO_WIN = { from: XB0 + 30, to: XB0 + 30 + WB.w, sill: WB.sill, head: WB.sill + WB.h };
wall('/Casa/Muro_Nord', C.wall, [XK0 - TK, YS1, XR + TE, YS1 + TE], H, [SOG_PF, BAGNO_WIN]);
wall('/Casa/Muro_Est', C.wall, [XR, -TE, XR + TE, YS1], H);
wall('/Casa/Muro_Sud', C.wall, [XC0 - TW, -TE, XR, 0], H, [CAM_PF]);
wall('/Casa/Muro_Ovest_Camera', C.wall, [XC0 - TW, 0, XC0, YC1], H);
wall('/Casa/Muro_Ovest_Ingresso', C.wall, [-TS, YC1, 0, YK0 - TK], H, [ENTRY]);   // front door from the common stair
wall('/Casa/Muro_Ingresso_Camera_Ovest', C.wall, [-TS, YC1, XC0, YI0], H);

// ---------- cucina: west wall, oblique wall, south wall in one polygon (inner path, then the outer path offset by TK) ----------
const KA = [XK0, YS1 - K_SLANT.west], KB = [XK0 + K_SLANT.south, YK0];       // ends of the slant (inner face)
const meet = (p1, d1, p2, d2) => { const t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / (d1[0] * d2[1] - d1[1] * d2[0]); return [p1[0] + t * d1[0], p1[1] + t * d1[1]]; };
const dS = [KB[0] - KA[0], KB[1] - KA[1]], lS = Math.hypot(...dS), nS = [dS[1] / lS, -dS[0] / lS];   // outward normal of the slant (down-left)
const oS = [KA[0] + nS[0] * TK, KA[1] + nS[1] * TK];
const KA_out = meet(oS, dS, [XK0 - TK, 0], [0, 1]), KB_out = meet(oS, dS, [0, YK0 - TK], [1, 0]);
const ccw = (poly) => poly.reduce((a, p, i) => { const q = poly[(i + 1) % poly.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? poly : poly.slice().reverse();
const kWall = ccw([[XK0, YS1], KA, KB, [0, YK0], [0, YK0 - TK], KB_out, KA_out, [XK0 - TK, YS1]]);   // south wall runs to the soggiorno face: closed corner with the stair wall
slab('/Casa/Muro_Cucina_Obliquo', C.wall, kWall, 0, H);
slab('/Casa/Pavimento_Cucina', C.floor, ccw([[XK0 - TK, YS1 + TE], KA_out, KB_out, [-TS, YK0 - TK], [0, YK0 - TK], [0, YS1 + TE]]), -4, 0);

// ---------- partitions ----------
const CAM_DOOR = { from: 220, to: 320, head: DOOR_H };   // double door 2 x 50 cm   user
wall('/Casa/Tramezzo_Ingresso_Camera', C.wall, [XC0, YC1, XR, YI0], H, [CAM_DOOR]);
// the cucina / soggiorno partition is removed on request: open plan (no wall, no door); only the pier at the cortile wall stays
box('/Casa/Pilastro_Cucina', WHITE, XK1, YS1 - KP.d, 0, 0, YS1, H);
wall('/Casa/Tramezzo_Soggiorno_Bagno', C.wall, [ROOMS.soggiorno.w, YS0, XB0, YS1], H);
wall('/Casa/Tramezzo_Bagno_Ingresso', C.wall, [ROOMS.soggiorno.w, YI1, XR, YS0], H,   // starts under the soggiorno/bagno partition: closed corner
   [{ from: XB0 + 30, to: XB0 + 30 + 70, head: DOOR_H }]);

// ---------- front door: brown leaf, closed (user), flush with the outer face of the wall, hinged on the north jamb ----------
const DOOR_C = [112, 72, 44, 255], DOOR_T = 5;
defGroup('porte', 'Porta di ingresso', 'Porte', null, { fixed: true });
group('porte', () => {
  const XO = -TS;                                                       // outer face of the wall
  box('/Casa/Porta_Ingresso/Anta', DOOR_C, XO, ENTRY.from + 1, 0, XO + DOOR_T, ENTRY.to - 1, DOOR_H - 2);
  const hy = ENTRY.from + 8;                                            // lever on both faces, near the free (south) edge
  tube('/Casa/Porta_Ingresso/Maniglia', [200, 200, 200, 255], [[XO + DOOR_T, hy, 105], [XO + DOOR_T + 6, hy, 105], [XO + DOOR_T + 6, hy + 12, 105]], [1.2, 1.2, 1.2]);
  tube('/Casa/Porta_Ingresso/Maniglia_Fuori', [200, 200, 200, 255], [[XO, hy, 105], [XO - 6, hy, 105], [XO - 6, hy + 12, 105]], [1.2, 1.2, 1.2]);
});

// ---------- cream paint on the walls of camera and soggiorno (bagno, cucina, ingresso stay white) ----------
// thin skins on the room faces, in a default-on group so the Plan sheet keeps measuring the bare walls   colour estimate from photos
{ const P = WHITE, s = 0.3;   // inner faces white (user); outer faces keep the raw wall colour
  defGroup('pittura', 'Pareti bianche (interni)', 'Finiture', null, { fixed: true });
  group('pittura', () => {
    wall('/Pittura/Camera_Sud', P, [XC0, 0, XR, s], H, [CAM_PF]);
    wall('/Pittura/Camera_Nord', P, [XC0, YC1 - s, XR, YC1], H, [CAM_DOOR]);
    wall('/Pittura/Camera_Ovest', P, [XC0, 0, XC0 + s, YC1], H);
    wall('/Pittura/Camera_Est', P, [XR - s, 0, XR, YC1], H);
    wall('/Pittura/Ingresso_Sud', P, [0, YI0, XR, YI0 + s], H, [CAM_DOOR]);
    wall('/Pittura/Ingresso_Nord', P, [XB0, YI1 - s, XR, YI1], H, [{ from: XB0 + 30, to: XB0 + 100, head: DOOR_H }]);
    wall('/Pittura/Ingresso_Ovest', P, [0, YI0, s, YI1], H, [ENTRY]);
    wall('/Pittura/Ingresso_Est', P, [XR - s, YI0, XR, YI1], H);
    wall('/Pittura/Facciata_Camera', [224, 186, 124, 255], [XC0 - TW, -TE - s, XR + TE, -TE], H, [CAM_PF]);   // outside face of the camera wall, yellow like the balcony
    wall('/Pittura/Soggiorno_Nord', P, [0, YS1 - s, ROOMS.soggiorno.w, YS1], H, [SOG_PF]);
    wall('/Pittura/Soggiorno_Ovest', P, [0, YS0, s, YK0 - TK], H);
    wall('/Pittura/Soggiorno_Est', P, [ROOMS.soggiorno.w - s, YS0, ROOMS.soggiorno.w, YS1], H);
    wall('/Pittura/Bagno_Ovest', P, [XB0, YS0, XB0 + s, YS1], H);
    wall('/Pittura/Bagno_Est', P, [XR - s, YS0, XR, YS1], H);
    wall('/Pittura/Bagno_Nord', P, [XB0, YS1 - s, XR, YS1], H, [BAGNO_WIN]);
    wall('/Pittura/Bagno_Sud', P, [XB0, YS0, XR, YS0 + s], H, [{ from: XB0 + 30, to: XB0 + 100, head: DOOR_H }]);
    wall('/Pittura/Cucina_Ovest', P, [XK0, KA[1], XK0 + s, YS1], H);
    wall('/Pittura/Cucina_Nord', P, [XK0, YS1 - s, XK1, YS1], H);
    wall('/Pittura/Cucina_Sud', P, [KB[0], YK0, -TS, YK0 + s], H);
    { const n = [KB[1] - KA[1], -(KB[0] - KA[0])], l = Math.hypot(...n), o = [n[0] / l * s, n[1] / l * s];   // oblique wall: a thin slab on its inner face
      slab('/Pittura/Cucina_Obliqua', P, ccw([KA, KB, [KB[0] - o[0], KB[1] - o[1]], [KA[0] - o[0], KA[1] - o[1]]]), 0, H); }
  });
}

// ---------- glass ----------
box('/Casa/Vetro_Finestra_Bagno', C.glass, BAGNO_WIN.from, YS1 + 14, BAGNO_WIN.sill, BAGNO_WIN.to, YS1 + 16, BAGNO_WIN.head);

// ---------- bathroom door (from the user's photo): cream leaf with 5 raised panels, hinged on the east jamb, closed (user) ----------
// the viewer can't rotate boxes, so the leaf and its panels are slab polygons in a local frame (u along the leaf, v across it)   open angle, panel sizes estimate
{ const BD = { x0: XB0 + 30, x1: XB0 + 100, ang: 0, t: 4, c: [242, 234, 214, 255], p: [238, 229, 208, 255] };
  const a = BD.ang * Math.PI / 180, w = BD.x1 - BD.x0 - 2, hx = BD.x1 - 1, hy = YS0;
  const u = [-Math.cos(a), Math.sin(a)], v = [Math.sin(a), Math.cos(a)];
  const P = (pu, pv) => [hx + u[0] * pu + v[0] * pv, hy + u[1] * pu + v[1] * pv];
  const quad = (u0, u1, v0, v1) => ccw([P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)]);
  defGroup('porta-bagno', 'Porta del bagno', 'Porte', null, { fixed: true });
  group('porta-bagno', () => {
    slab('/Casa/Porta_Bagno/Anta', BD.c, quad(0, w, 0, BD.t), 0, DOOR_H - 1);
    const m = 9, zs = [15, 50, 85, 120, 155, DOOR_H - 11];   // bottom rail 15, 7 cm rails, top rail 11
    for (let i = 0; i < 5; i++)
      slab(`/Casa/Porta_Bagno/Riquadro_${i + 1}`, BD.p, quad(m, w - m, -0.6, 0), zs[i] + (i ? 3.5 : 0), zs[i + 1] - 3.5);
    const g = [205, 170, 80, 255], hu = w - 6, pa = P(hu, -0.6), pb = P(hu, -6), pc = P(hu - 11, -6);
    slab('/Casa/Porta_Bagno/Placca', g, quad(hu - 2, hu + 2, -1, -0.6), 90, 120);
    tube('/Casa/Porta_Bagno/Maniglia', g, [[...pa, 105], [...pb, 105], [...pc, 105]], [1, 1, 1]);
  });
}

// ---------- double door ingresso / camera (from the user's photo): 2 white leaves of 50 x 210 (rails and panel scaled from the photo), glass above, a recessed
// panel below, brass handle on the right leaf; hinged on the jambs, opening into the camera, drawn closed (user; ang = open angle).
// One movable piece (every leaf name starts with "Porta", no digits)   sizes user, open angle estimate
{ const CD = { w: 50, h: DOOR_H, t: 4, ang: 0, st: 8, top: 9, bot: 60, pTop: 9, pBot: 15, c: [246, 245, 240, 255], glass: [225, 222, 212, 150] };
  defGroup('porta-camera', 'Porta doppia camera (vetro, 100 x 210)', 'Porte');
  group('porta-camera', () => {
    const a = CD.ang * Math.PI / 180;
    const leaf = (n, hx, sgn) => {                     // sgn +1: hinge on the west jamb, -1: on the east jamb
      const u = [sgn * Math.cos(a), -Math.sin(a)], v = [Math.sin(a), sgn * Math.cos(a)];
      const hy = YC1 - 0.5 + (sgn < 0 && CD.ang === 0 ? CD.t : 0);   // closed: both leaves in the same plane
      const P = (pu, pv) => [hx + u[0] * pu + v[0] * pv, hy + u[1] * pu + v[1] * pv];
      const q = (u0, u1, v0, v1) => ccw([P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)]);
      const part = (m, c, u0, u1, v0, v1, z0, z1) => slab(`/Porta_Camera/Porta_${n}_${m}`, c, q(u0, u1, v0, v1), z0, z1);
      const { w, h, t, st } = CD, pz0 = CD.pBot, pz1 = CD.bot - CD.pTop;
      part('Montante_Cerniera', CD.c, 0, st, 0, t, 0, h);
      part('Montante_Battuta', CD.c, w - st, w, 0, t, 0, h);
      part('Traverso_Alto', CD.c, st, w - st, 0, t, h - CD.top, h);
      part('Traverso_Basso', CD.c, st, w - st, 0, t, 0, pz0);
      part('Traverso_Medio', CD.c, st, w - st, 0, t, pz1, CD.bot);
      part('Pannello', [236, 235, 229, 255], st, w - st, 1, t - 1, pz0, pz1);   // recessed 1 cm on both faces
      part('Vetro', CD.glass, st, w - st, t / 2 - 0.4, t / 2 + 0.4, CD.bot, h - CD.top);
      kit.items[kit.items.length - 1].ne = 1;
      return P;
    };
    leaf('Sx', 220, 1);
    const P = leaf('Dx', 320, -1);
    const g = [176, 128, 52, 255], hu = CD.w - 5;    // brass lever on both faces of the right leaf
    for (const [m, s] of [['Camera', -1], ['Ingresso', 1]]) {
      const v0 = s < 0 ? 0 : CD.t, v1 = v0 + s * 0.8, v2 = v0 + s * 6;
      slab(`/Porta_Camera/Porta_Placca_${m}`, g, ccw([P(hu - 2, v0), P(hu + 2, v0), P(hu + 2, v1), P(hu - 2, v1)]), 92, 118);
      tube(`/Porta_Camera/Porta_Maniglia_${m}`, g, [[...P(hu, v1), 108], [...P(hu, v2), 108], [...P(hu - 12, v2), 108]], [1, 1, 1]);
      kit.items[kit.items.length - 1].mt = [1, 0.3];
    }
  });
}

// ---------- balconies ----------
const balcony = (n, x0, x1, y0, y1, side) => {
  box(`/Casa/${n}/Soletta`, C.balcony, x0, y0, -16, x1, y1, -2);
  const yr = side > 0 ? y1 - 4 : y0;
  box(`/Casa/${n}/Parapetto_Fronte`, C.rail, x0, yr, -2, x1, yr + 4, 100);
  box(`/Casa/${n}/Parapetto_Ovest`, C.rail, x0, Math.min(y0, y1), -2, x0 + 4, Math.max(y0, y1), 100);
  box(`/Casa/${n}/Parapetto_Est`, C.rail, x1 - 4, Math.min(y0, y1), -2, x1, Math.max(y0, y1), 100);
};
// soggiorno balcony, from the user's photos: beige 30 x 30 cm tiles, stone curb, grey railing with vertical bars on the three open sides   tile size, curb, rail sizes estimate
{ const x0 = 0, x1 = 330, y0 = YS1 + TE, y1 = y0 + BALC_D, G = [150, 154, 158, 255], CURB = [226, 214, 190, 255];
  box('/Casa/Balcone_Cortile/Soletta', C.balcony, x0, y0, -16, x1, y1, -3);
  slab('/Casa/Balcone_Cortile/Piastrelle', [214, 198, 172, 255], [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], -3, -2);
  kit.items[kit.items.length - 1].tex = { url: 'textures/piastrelle-balcone.webp', tile: kit.inch(60) };
  const cb = 10, ch = 8;   // curb width / height
  box('/Casa/Balcone_Cortile/Cordolo_Fronte', CURB, x0, y1 - cb, -2, x1, y1, ch);
  box('/Casa/Balcone_Cortile/Cordolo_Ovest', CURB, x0, y0, -2, x0 + cb, y1 - cb, ch);
  box('/Casa/Balcone_Cortile/Cordolo_Est', CURB, x1 - cb, y0, -2, x1, y1 - cb, ch);
  const c = cb / 2, xa = x0 + c, xb = x1 - c, yb = y1 - c, R = 'Casa/Balcone_Cortile/Ringhiera';
  // rails: bottom flat bar on the curb, a second rail and the handrail on top
  for (const [k, z, h, w] of [['Base', ch, 3, 4], ['Traverso', 88, 2, 3], ['Corrimano', 100, 4, 6]]) {
    box(`/${R}/${k}_Fronte`, G, xa - w / 2, yb - w / 2, z, xb + w / 2, yb + w / 2, z + h);
    box(`/${R}/${k}_Ovest`, G, xa - w / 2, y0, z, xa + w / 2, yb - w / 2, z + h);
    box(`/${R}/${k}_Est`, G, xb - w / 2, y0, z, xb + w / 2, yb - w / 2, z + h);
  }
  const bar = (n, x, y) => box(`/${R}/${n}`, G, x - 1, y - 1, ch + 3, x + 1, y + 1, 100);
  const STEP = 12;
  for (let i = 0, nx = Math.round((xb - xa) / STEP); i <= nx; i++) bar(`Barra_Fronte_${i}`, xa + i * (xb - xa) / nx, yb);
  for (let i = 0, ny = Math.round((yb - y0) / STEP); i < ny; i++) {
    const y = y0 + 4 + i * (yb - y0 - 4) / ny;
    bar(`Barra_Ovest_${i}`, xa, y); bar(`Barra_Est_${i}`, xb, y);
  }
}
// camera balcony, from the user's photos: medium-grey concrete floor, solid yellow parapet on the three open sides,
// granite coping 10 cm wide that overhangs the yellow wall by 2 cm on both faces   heights estimate
{ const x0 = CAM_PF.from + PF.w / 2 - 120, x1 = x0 + 240, y0 = -TE - BALC_D, y1 = -TE, B = 'Casa/Balcone_Via_Poggi';
  const YEL = [224, 186, 124, 255], GRAN = [168, 166, 160, 255], cap = 10, ov = 2, wt = cap - 2 * ov, hp = 95, hc = 5;
  box(`/${B}/Soletta`, [128, 128, 126, 255], x0, y0, -16, x1, y1, -2);
  box(`/${B}/Parapetto_Fronte`, YEL, x0 + ov, y0 + ov, -2, x1 - ov, y0 + ov + wt, hp);
  box(`/${B}/Parapetto_Ovest`, YEL, x0 + ov, y0 + ov + wt, -2, x0 + ov + wt, y1, hp);
  box(`/${B}/Parapetto_Est`, YEL, x1 - ov - wt, y0 + ov + wt, -2, x1 - ov, y1, hp);
  box(`/${B}/Copertina_Fronte`, GRAN, x0, y0, hp, x1, y0 + cap, hp + hc);
  box(`/${B}/Copertina_Ovest`, GRAN, x0, y0 + cap, hp, x0 + cap, y1, hp + hc);
  box(`/${B}/Copertina_Est`, GRAN, x1 - cap, y0 + cap, hp, x1, y1, hp + hc);
}

// air-conditioner outdoor unit on the camera balcony, from the user's photo: beside the door,
// touching nothing   sizes estimate
{ const xp = CAM_PF.from + PF.w / 2 + 120 - 8, l = 50, w = 25, h = 27, x1 = xp - 6, x0 = x1 - l, y1 = -TE - 6, y0 = y1 - w;   // east of the door (left seen from inside), long side along the facade
  defGroup('condizionatore', 'Motore condizionatore', 'Impianti');
  group('condizionatore', () => {
    const WH = [244, 244, 240, 255], BK = [30, 30, 30, 255], cx = x0 + 20, cz = 3 + h / 2;
    box('/Condizionatore/Motore_Corpo', WH, x0, y0, 3, x1, y1, 3 + h);
    box('/Condizionatore/Motore_Piede_Ovest', [90, 90, 90, 255], x0 + 4, y0 + 2, 0, x0 + 8, y1 - 2, 3);
    box('/Condizionatore/Motore_Piede_Est', [90, 90, 90, 255], x1 - 8, y0 + 2, 0, x1 - 4, y1 - 2, 3);
    tube('/Condizionatore/Motore_Ventola', [60, 62, 64, 255], [[cx, y0 + 0.2, cz], [cx, y0 - 0.5, cz]], [11, 11], 24);   // fan grille on the front
    tube('/Condizionatore/Motore_Mozzo', WH, [[cx, y0 - 0.5, cz], [cx, y0 - 1, cz]], [3, 3], 16);
    tube('/Condizionatore/Motore_Tubo', BK, [[x1 - 8, y1, cz], [x1 - 8, -TE + 1, cz], [x1 - 8, -TE + 1, cz + 25]], [1.5, 1.5, 1.5], 12);   // black pipe behind, into the facade
    kit.items[kit.items.length - 1].iw = 1;                     // built into the wall on purpose: no wall collision for this part
  });
}

// air-conditioner indoor unit (split) in the camera: high on the south wall, east of the porte-finestre (left seen from
// inside), 20 cm from the opening. One movable piece (leaf names start with "Split", no digits)   size: typical 9000 BTU unit, estimate
{ const SP = { l: 80, h: 29, d: 22, gap: 20, top: 315 }, x0 = CAM_PF.to + SP.gap, x1 = x0 + SP.l, y0 = 0.3, y1 = y0 + SP.d, z0 = SP.top - SP.h;
  defGroup('split-camera', 'Split aria condizionata camera (80 x 29)', 'Impianti');
  group('split-camera', () => {
    const WH = [246, 246, 243, 255];
    rbox('/Split_Camera/Split_Corpo', WH, [x0, y0, z0 + 4, x1, y1, SP.top], 2, 3);
    rbox('/Split_Camera/Split_Fondo', WH, [x0 + 0.5, y0, z0, x1 - 0.5, y1 - 4, z0 + 4], 2, 0, 2);
    box('/Split_Camera/Split_Bocchetta', [70, 72, 76, 255], x0 + 4, y1 - 9, z0 - 0.2, x1 - 4, y1 - 4, z0 + 0.5);   // air outlet underneath
    box('/Split_Camera/Split_Aletta', [232, 232, 228, 255], x0 + 4, y1 - 4, z0 - 0.6, x1 - 4, y1 - 0.5, z0 + 0.4);   // flap
    box('/Split_Camera/Split_Display', [40, 40, 44, 255], x1 - 14, y1 - 0.1, z0 + 6, x1 - 6, y1 + 0.1, z0 + 8);
  });
}

// Mogg Zoom sideboard (credenza), 212 x 50 x 79 cm, from the maker's 3D file (.3ds, mm) and the user's photo: a black
// steel-bar glass box (90 cm, two glass shelves) at one end, a walnut 3-door cabinet on legs running through it.
// In the soggiorno against the wall towards the bagno, perpendicular to the bookcase, glass box towards the north end
// (on the left seen from the room, as in the photo). One movable piece (every leaf name starts with "Credenza", no digits)
// sizes from the 3D file; position along the wall estimate (10 cm past the bookcase)
{ const XW = ROOMS.soggiorno.w, Y1 = 715 + 212;      // wall face, north end of the piece
  // file frame (mm): X along the length -150..1962 (glass box at -150), Y depth 0 = front .. 500 = back, Z up
  const P = (X, Y) => [XW - (500 - Y) / 10, Y1 - (X + 150) / 10];
  const B = (n, c, X0, X1, Ya, Yb, Z0, Z1) => { const a = P(X0, Ya), b = P(X1, Yb);
    box(`/Credenza_Zoom/Credenza_${n}`, c, Math.min(a[0], b[0]), Math.min(a[1], b[1]), Z0 / 10, Math.max(a[0], b[0]), Math.max(a[1], b[1]), Z1 / 10); };
  const BK = [28, 28, 30, 255], WD = [118, 70, 40, 255], WD2 = [104, 60, 34, 255], GL = [210, 225, 225, 70], t = 18;
  defGroup('credenza-zoom', 'Credenza Zoom (Mogg) 212 x 50 x 79', 'Arredi');
  group('credenza-zoom', () => {
    // glass box: 12 steel bars of 18 mm, x -150..750, depth 0..500, height 0..790
    for (const [Xa, Xb] of [[-150, -150 + t], [750 - t, 750]]) for (const [Ya, Yb] of [[0, t], [500 - t, 500]]) B('Teca_Montante', BK, Xa, Xb, Ya, Yb, 0, 790);
    for (const [Za, Zb] of [[0, t], [790 - t, 790]]) {
      for (const [Ya, Yb] of [[0, t], [500 - t, 500]]) B('Teca_Traverso', BK, -150, 750, Ya, Yb, Za, Zb);
      for (const [Xa, Xb] of [[-150, -150 + t], [750 - t, 750]]) B('Teca_Traverso', BK, Xa, Xb, 0, 500, Za, Zb);
    }
    for (const [Za, Zb] of [[212, 218], [784, 790]]) B('Teca_Vetro', GL, -130.5, 730.5, 19.5, 480.5, Za, Zb);
    // walnut cabinet 366..1962 on legs, body z 235..755, doors on the front face
    B('Mobile_Corpo', WD, 366, 1962, 52, 465, 254, 736);
    B('Mobile_Top', WD, 364, 1964, 37, 463, 736, 755);
    B('Mobile_Fondo', WD, 364, 1964, 37, 463, 235, 254);
    B('Mobile_Anta_Sinistra', WD2, 366, 714, 33, 52, 237, 753);
    B('Mobile_Montante', WD, 716, 766, 33, 52, 237, 753);
    B('Mobile_Anta_Centrale', WD2, 768, 1364, 33, 52, 237, 753);
    B('Mobile_Anta_Destra', WD2, 1366, 1962, 33, 52, 237, 753);
    for (const [Ya, Yb] of [[58 + 51, 58 + 69], [322 + 51, 322 + 69]]) B('Gamba', BK, 1796, 1814, Ya, Yb, 0, 235);   // two thin black legs (the glass box carries the other end)
  });
  kit.items.filter(i => i.n.includes('Credenza_Teca_Vetro')).forEach(i => { i.ne = 1; });
  // walnut grain (procedural, scripts/walnut-texture.py: the 3D file has none): vertical on the fronts, along the length on the top
  const WT = { url: 'textures/noce-venato.webp', tile: kit.inch(60) };
  kit.items.filter(i => /Credenza_Mobile_(Anta|Montante|Corpo)/.test(i.n)).forEach(i => { i.tex = { ...WT, face: '-x' }; });
  kit.items.filter(i => /Credenza_Mobile_Top/.test(i.n)).forEach(i => { i.tex = { ...WT, face: '+z' }; });
}

// ---------- sofas on the soggiorno west wall (back against the wall, centred on the solid stretch of wall) ----------
// local frame: u along the wall (world y = Y0 + u), v from the wall face (world x = v); variant 'divano' = one sofa at a time
{ const WALL0 = YS0, WALL1 = YK0 - TK, YC = (WALL0 + WALL1) / 2;
  const sofa = (Y0) => ({
    B: (n, c, u0, u1, v0, v1, z0, z1) => box(n, c, v0, Y0 + u0, z0, v1, Y0 + u1, z1),
    R: (n, c, u0, u1, v0, v1, z0, z1, r, top, bot = 0) => rbox(n, c, [v0, Y0 + u0, z0, v1, Y0 + u1, z1], r, top, bot),
    T: (n, c, pts, rr) => tube(n, c, pts.map(([u, v, z]) => [v, Y0 + u, z]), rr, 12) });

  // IKEA Söderhamn 3-seat, Alhamn orange-red velvet: 198 x 99 x 83 cm, seat 40, armrest 69, legs 14 (product drawing)
  // thin armrest panels, 2 seat cushions, 2 back + 2 lumbar cushions, chrome legs   cushion sizes estimate (from the photo)
  // Colours: Alhamn deep orange-red, and Alhamn dark yellow-brown (ikea.com, art. s59621644): the yellow is the IKEA white-background
  // photo's lit fabric (upper quartile 122,80,45) brightened like the orange one was (x1.3), hue 28 as in the photos.
  // Same item paths in both groups, so they share the saved position; same variant 'divano' = one sofa at a time.
  for (const [gid, label, C, C2] of [
    ['divano-soderhamn', 'Divano IKEA Söderhamn 3 posti (Alhamn arancione-rosso)', [170, 60, 34, 255], [152, 50, 28, 255]],
    ['divano-soderhamn-giallo', 'Divano IKEA Söderhamn 3 posti (Alhamn giallo scuro-marrone)', [158, 104, 56, 255], [140, 92, 48, 255]],
  ]) { const W = 198, { B, R, T } = sofa(YC - W / 2), CH = [205, 208, 212, 255];
    defGroup(gid, label, 'Arredi', 'divano');
    group(gid, () => {
      for (const [u, v, s] of [[12, 10, 'Sx'], [W - 12, 10, 'Dx'], [12, 89, 'Sx'], [W - 12, 89, 'Dx']])
        T(`/Divano_Soderhamn/Divano_Gamba_${s}_${v < 50 ? 'Retro' : 'Fronte'}`, CH, [[u, v, 0], [u, v, 14]], [1.1, 1.1]);
      R('/Divano_Soderhamn/Divano_Base', C2, 6, W - 6, 2, 97, 14, 30, 2, 2);
      R('/Divano_Soderhamn/Divano_Bracciolo_Sx', C, 0, 7, 0, 99, 16, 69, 3, 3, 2);
      R('/Divano_Soderhamn/Divano_Bracciolo_Dx', C, W - 7, W, 0, 99, 16, 69, 3, 3, 2);
      R('/Divano_Soderhamn/Divano_Schienale', C2, 7, W - 7, 0, 12, 30, 62, 2, 3);
      R('/Divano_Soderhamn/Divano_Seduta_Sx', C, 7, W / 2, 14, 99, 30, 40, 4, 4);
      R('/Divano_Soderhamn/Divano_Seduta_Dx', C, W / 2, W - 7, 14, 99, 30, 40, 4, 4);
      R('/Divano_Soderhamn/Divano_Cuscino_Sx', C, 12, W / 2 - 2, 10, 28, 40, 83, 6, 7);
      R('/Divano_Soderhamn/Divano_Cuscino_Dx', C, W / 2 + 2, W - 12, 10, 28, 40, 83, 6, 7);
      R('/Divano_Soderhamn/Divano_Lombare_Sx', C2, 27, 75, 28, 39, 42, 64, 4, 5);
      R('/Divano_Soderhamn/Divano_Lombare_Dx', C2, W - 75, W - 27, 28, 39, 42, 64, 4, 5);
    });
  }

  // La Redoute sofa bed, rust-red corduroy (colour sampled from the user's fabric photo), 168 x 100 x 82 cm,
  // seat 49 (product drawing). Open (shop photo): arms and back stay, a white mattress on a grey steel frame folds out, 168 x 200 in all.
  // Two groups, closed and open, with "alt" pointing at each other: select the sofa and press L to switch. Both use the
  // same path and first word ("Divano"), so they share the moved offset   mattress thickness and frame estimate
  // Model YDE 2 posti. Colours: rust (Mogano, user's fabric photo) and Cannella, the ochre yellow (laredoute.it prod-351277814,
  // colour swatch photo, fabric median 210,150,66). Same item paths in every colour = one shared saved position.
  for (const [gid, name, C, C2, tex] of [
    ['divano-redoute', 'ruggine', [120, 54, 38, 255], [104, 46, 32, 255], 'velluto-coste-ruggine'],
    ['divano-redoute-cannella', 'giallo cannella', [210, 150, 66, 255], [185, 132, 58, 255], 'velluto-coste-cannella'],
  ]) { const W = 168, { B, R, T } = sofa(YC - W / 2), FT = [26, 25, 24, 255];
    const MT = [238, 238, 234, 255], GR = [90, 92, 96, 255], WH = [246, 246, 244, 255];
    const feet = (n) => { for (const [u, v] of [[10, 10], [W - 10, 10], [10, 90], [W - 10, 90]])   // round black feet under the arms, slightly tapered (photo)
      T(`/Divano_Redoute/Divano_${n}_Piede_${u < W / 2 ? 'Sx' : 'Dx'}${v < 50 ? 'Retro' : 'Fronte'}`, FT, [[u, v, 0], [u, v, 5.5]], [2.1, 2.5]); };
    defGroup(gid, `Divano letto La Redoute 168 (velluto a coste ${name}) – chiuso`, 'Arredi', 'divano', { alt: `${gid}-aperto` });
    defGroup(`${gid}-aperto`, `Divano letto La Redoute 168 (velluto a coste ${name}) – aperto`, 'Arredi', 'divano', { alt: gid });
    const first = kit.items.length;
    group(gid, () => {                 // proportions from the La Redoute front photo: low base, thick seat cushions overhanging the front, armrests ~58 cm
      feet('Chiuso');
      R('/Divano_Redoute/Divano_Base', C2, 18, W - 18, 0, 95, 5, 27, 6, 5, 3);
      R('/Divano_Redoute/Divano_Bracciolo_Sx', C, 0, 19, 0, 100, 5, 58, 9.2, 9.2, 6);
      R('/Divano_Redoute/Divano_Bracciolo_Dx', C, W - 19, W, 0, 100, 5, 58, 9.2, 9.2, 6);
      R('/Divano_Redoute/Divano_Schienale', C2, 18, W - 18, 0, 16, 5, 56, 4, 6);
      R('/Divano_Redoute/Divano_Seduta_Sx', C, 19, W / 2, 14, 100, 27, 49, 10, 10, 7);
      R('/Divano_Redoute/Divano_Seduta_Dx', C, W / 2, W - 19, 14, 100, 27, 49, 10, 10, 7);
      R('/Divano_Redoute/Divano_Cuscino_Sx', C, 20, W / 2 - 1, 4, 30, 44, 80, 10, 12, 4);
      R('/Divano_Redoute/Divano_Cuscino_Dx', C, W / 2 + 1, W - 20, 4, 30, 44, 80, 10, 12, 4);
    });
    group(`${gid}-aperto`, () => {
      feet('Aperto');
      R('/Divano_Redoute/Divano_Aperto_Bracciolo_Sx', C, 0, 19, 0, 100, 5, 58, 9.2, 9.2, 6);
      R('/Divano_Redoute/Divano_Aperto_Bracciolo_Dx', C, W - 19, W, 0, 100, 5, 58, 9.2, 9.2, 6);
      R('/Divano_Redoute/Divano_Aperto_Schienale', C2, 19, W - 19, 0, 16, 5, 56, 4, 6);
      R('/Divano_Redoute/Divano_Aperto_Cuscini', C2, 19, W - 19, 16, 100, 5, 16, 4, 3);     // the folded seat cushions under the frame
      B('/Divano_Redoute/Divano_Telaio_Sx', GR, 20, 22, 16, 200, 26, 30);                  // grey steel frame
      B('/Divano_Redoute/Divano_Telaio_Dx', GR, W - 22, W - 20, 16, 200, 26, 30);
      T('/Divano_Redoute/Divano_Telaio_Gambe', GR, [[24, 196, 30], [24, 196, 1], [W - 24, 196, 1], [W - 24, 196, 30]], [1, 1, 1, 1]);
      T('/Divano_Redoute/Divano_Telaio_Gambe_Medie', GR, [[24, 140, 26], [24, 140, 1], [W - 24, 140, 1], [W - 24, 140, 26]], [1, 1, 1, 1]);
      R('/Divano_Redoute/Divano_Materasso', MT, 20, W - 20, 16, 200, 30, 42, 3, 3);
      R('/Divano_Redoute/Divano_Guanciale_Sx', WH, 26, W / 2 - 3, 18, 56, 42, 54, 8, 6);
      R('/Divano_Redoute/Divano_Guanciale_Dx', WH, W / 2 + 3, W - 26, 18, 56, 42, 54, 8, 6);
    });
    // corduroy velvet (user: ribbed, not plain; no black lines): the fabric pieces get the ribbed texture
    // (scripts/corduroy-texture.py, colour of the user's fabric photo, 5 mm ribs), no outlines on any piece
    kit.items.slice(first).filter(i => i.n.startsWith('/Divano_Redoute/')).forEach(i => {
      i.ne = 1;
      if (i.rbox && (i.c === C || i.c === C2)) i.tex = { url: `textures/${tex}.webp`, tile: kit.inch(14) };   // 28 ribs per tile = 5 mm
    });
  }
}

// Diotti "Marshall" extending console, from the maker's page and photos: closed 90 x 50 x 75 cm, laminate top 2 cm in the
// textured wood finish, bronze legs and apron, fluted wood on the outside of the legs that pull out. It extends to
// 100 / 150 / 200 / 250 / 300 cm with leaves of 50 cm: one group per length, chained with "alt" (select it and press L
// to go to the next length, after 300 it closes). All lengths share path and first word, so they move together.
// In the camera against the west wall (on the right entering from the ingresso), near the north corner, extending east.
// leg and apron sizes estimate (from the photos)
{ const X0 = XC0, Y0 = YC1 - 5 - 90, W = 90, BR = [96, 80, 58, 255], WD = [96, 62, 40, 255], TOP = [120, 80, 52, 255];
  const B = (n, c, u0, u1, v0, v1, z0, z1) => box(`/Consolle_Marshall/Consolle_${n}`, c, X0 + v0, Y0 + u0, z0, X0 + v1, Y0 + u1, z1);
  const LENS = [50, 100, 150, 200, 250, 300], id = L => `consolle-${L}`;
  LENS.forEach((L, i) => defGroup(id(L), L === 50 ? 'Consolle Marshall – chiusa (90 x 50)' : `Consolle Marshall – allungata a ${L} cm`, 'Arredi', 'consolle', { alt: id(LENS[(i + 1) % LENS.length]) }));
  for (const L of LENS) group(id(L), () => {
    for (let k = 0; k * 50 < L; k++) {                       // top: one 50 cm panel per leaf, the seams show as lines
      B(`Piano_${'abcdef'[k]}`, TOP, 0, W, k * 50, Math.min(L, k * 50 + 50), 73, 75);
      kit.items[kit.items.length - 1].tex = { url: 'textures/legno-marshall.webp', tile: kit.inch(60), face: '+z' };
    }
    B('Fascia_Muro', BR, 2, W - 2, 0, 3, 65, 73);            // bronze apron
    B('Fascia_Fronte', BR, 2, W - 2, L - 3, L, 65, 73);
    B('Fascia_Sx', BR, 0, 3, 0, L, 65, 73);
    B('Fascia_Dx', BR, W - 3, W, 0, L, 65, 73);
    for (const [s, u0, u1] of [['Sx', 0, 4], ['Dx', W - 4, W]]) {
      B(`Gamba_Muro_${s}`, BR, u0, u1, 0, 10, 0, 73);        // fixed legs at the wall end
      B(`Gamba_Fronte_${s}`, BR, u0, u1, L - 10, L, 0, 73);  // legs that pull out with the top
      const uo = s === 'Sx' ? u0 - 0.8 : u1;                 // fluted wood on their outer face
      for (let f = 0; f < 6; f++) B(`Gamba_Fronte_${s}_Doga_${'abcdef'[f]}`, WD, uo, uo + 0.8, L - 9.5 + f * 1.6, L - 8.4 + f * 1.6, 0, 73);
    }
  });
}

// Nimara "Lewis" round extending dining table, oak veneer, varnished (maker's page and photos): Ø120 x 75 cm, two 40 cm leaves
// make it 160 / 200 cm long. Base (photos): a cone of vertical oak slats, Ø64 at the floor, narrower at the top, with a dark
// core; it is split in two halves that slide apart with the top, each half closed on its cut side by a flat trapezoid oak panel.
// One group per length chained with "alt" (L = next length). User: in the soggiorno, in the corner right of the balcony door
// (north-east), facing the cucina; centre 84 cm off the north and east walls (user: towards the corner; with the chairs on the diagonals the set just fits, clear of the sideboard), leaves extend west.
// Colour sampled from the maker's photos (honey oak); top 3 cm, cone top Ø40, slat size estimate. Grain texture procedural.
{ const R = 60, XE = ROOMS.soggiorno.w - 84 + R, CY = YS1 - 84, OAK = [188, 154, 118, 255], SLAT = [166, 122, 84, 255], CORE = [52, 40, 32, 255];
  const RB = 32, RT = 20, ZT = 72, NS = 14, LENS = [120, 160, 200], id = L => `tavolo-lewis-${L}`;
  LENS.forEach((L, i) => defGroup(id(L), `Tavolo Lewis rovere – ${L === 120 ? 'tondo Ø120' : `allungato a ${L} cm`}`, 'Arredi', 'tavolo-lewis', { alt: id(LENS[(i + 1) % LENS.length]) }));
  for (const L of LENS) group(id(L), () => {
    const S = L - 2 * R, xr = XE - R, xl = xr - S, top = [];
    for (let k = 0; k <= 16; k++) { const a = -Math.PI / 2 + Math.PI * k / 16; top.push([xr + R * Math.cos(a), CY + R * Math.sin(a)]); }
    for (let k = 0; k <= 16; k++) { const a = Math.PI / 2 + Math.PI * k / 16; top.push([xl + R * Math.cos(a), CY + R * Math.sin(a)]); }
    slab('/Tavolo_Lewis/Tavolo_Piano', OAK, top, ZT, ZT + 3);
    kit.items[kit.items.length - 1].tex = { url: 'textures/rovere-lewis.webp', tile: kit.inch(40) };
    for (const [h, cx, dir] of [['Est', xr, 1], ['Ovest', xl, -1]]) {   // half cone: slats on the outer half circle, panel on the cut
      const P = (r, a, z) => [cx + dir * r * Math.cos(a), CY + r * Math.sin(a), z];
      for (let f = 0; f < NS; f++) { const a = -Math.PI / 2 + Math.PI * (f + 0.5) / NS;
        tube(`/Tavolo_Lewis/Tavolo_Doga_${h}_${'abcdefghijklmn'[f]}`, SLAT, [P(RB - 1.3, a, 0), P(RT - 1.3, a, ZT)], [1.3, 1.3], 6); }
      const core = []; for (let k = 0; k < 8; k++) { const a0 = -Math.PI / 2 + Math.PI * k / 8, a1 = a0 + Math.PI / 8;
        core.push([P(RB - 3, a0, 0), P(RB - 3, a1, 0), P(RT - 3, a1, ZT), P(RT - 3, a0, ZT)]); }
      mesh(`/Tavolo_Lewis/Tavolo_Anima_${h}`, CORE, core);
      const q = (o) => [[cx + dir * o, CY - RB, 0], [cx + dir * o, CY + RB, 0], [cx + dir * o, CY + RT, ZT], [cx + dir * o, CY - RT, ZT]];
      mesh(`/Tavolo_Lewis/Tavolo_Pannello_${h}`, OAK, [q(0), q(2), [q(0)[0], q(0)[1], q(2)[1], q(2)[0]], [q(0)[2], q(0)[3], q(2)[3], q(2)[2]],
        [q(0)[3], q(0)[0], q(2)[0], q(2)[3]], [q(0)[1], q(0)[2], q(2)[2], q(2)[1]]]);
    }
  });
}

// The Masie "Ilan" dining armchair x 4 (maker's page: 71 x 56.5 x 60 cm, seat 46 high, 51 x 48, cushion ~4.5, armrests 66,
// back 13.5 high; steel frame, velvet back, fabric seat; colour "Giallo Curry": sage green frame, rust seat, curry back,
// sampled from the maker's photo). Around the Lewis table, on the diagonals (user: so the set fits closer to the corner:
// the reach towards each wall is 83 cm from the table centre instead of 90 with one chair per side), seat front under the
// top (closer, neighbouring chairs collide). Each chair is its own movable piece and follows the table ("follow": dragged
// or turned with it). Tube radius, bends estimate.
{ const TX = ROOMS.soggiorno.w - 84, TY = YS1 - 84, D = 59, FR = [150, 165, 120, 255], SEAT = [196, 120, 60, 255], BACK = [190, 138, 38, 255];
  defGroup('sedie-ilan', 'Sedie Ilan x 4 (velluto giallo curry)', 'Arredi', null, { follow: 'tavolo-lewis' });
  group('sedie-ilan', () => {
    const r2 = Math.SQRT1_2;
    for (const [n, f] of [['NordEst', [-r2, -r2]], ['NordOvest', [r2, -r2]], ['SudEst', [-r2, r2]], ['SudOvest', [r2, r2]]]) {
      const cx = TX - f[0] * D, cy = TY - f[1] * D, l = [f[1], -f[0]];
      const W = (u, v, z) => [cx + u * l[0] + v * f[0], cy + u * l[1] + v * f[1], z];
      const P = `/Sedia_Ilan_${n}/Sedia_`, T = (k, pts) => tube(P + k, FR, pts.map(q => W(...q)), pts.map(() => 1), 8);
      for (const [k, s] of [['Sx', -1], ['Dx', 1]]) {
        T(`Gamba_Bracciolo_${k}`, [[s * 26.5, 25, 0], [s * 26.5, 24, 66], [s * 26.5, -14, 66], [s * 24, -24, 63]]);   // front leg rising into the armrest
        T(`Gamba_Dietro_${k}`, [[s * 25.5, -27, 0], [s * 24, -27.5, 60]]);                                       // back leg up to the backrest
      }
      T('Telaio_Seduta', [[-25.5, -26, 43], [-25.5, 23, 43], [25.5, 23, 43], [25.5, -26, 43], [-25.5, -26, 43]]);
      const lp = (u, v) => W(u, v, 0).slice(0, 2), seat = [];             // seat cushion: rounded rectangle in the chair's frame (it is turned 45 degrees)
      for (const [u0, v0, a0] of [[17, 15, 0], [-17, 15, 90], [-17, -14, 180], [17, -14, 270]])
        for (let k = 0; k <= 4; k++) { const a = (a0 + 22.5 * k) * Math.PI / 180; seat.push(lp(u0 + 8.5 * Math.cos(a), v0 + 9 * Math.sin(a))); }
      slab(P + 'Cuscino_Seduta', SEAT, ccw(seat), 43.5, 48.5);
      const arc = (dv) => Array.from({ length: 13 }, (_, i) => { const u = -25 + 50 * i / 12; return lp(u, -30 + 7 * (u / 25) ** 2 + dv); });
      slab(P + 'Schienale', BACK, ccw([...arc(0), ...arc(4).reverse()]), 57.5, 71);
    }
  });
  kit.items.filter(i => /^\/Sedia_Ilan_/.test(i.n) && !i.tube).forEach(i => { i.ne = 1; });
}

// Mogg Costantina Opal floor lamp (Nava + Arosio): a totem of 7 opal glass elements (cylinders, cones, double cones)
// on a polished chrome disc base   overall Ø 40 (base), H 178 (retailer datasheets); element profiles traced from the
// user's product photo (scaled on the 40 cm base disc), so their sizes are estimate
// placed in the soggiorno corner on the left when entering (west wall / ingresso side); the user moves it
{ const cx = 25, cy = YS0 + 50, OP = [246, 244, 238, 255], CR = [205, 208, 212, 255], k = 178 / 625, zp = y => (770 - y) * k;
  const EL = [   // [photo y px, half width px], top to bottom
    [[145, 31], [180, 31], [232, 13]],
    [[235, 13], [280, 32], [332, 13]],
    [[335, 13], [365, 30], [425, 30]],
    [[427, 14], [458, 41], [490, 14]],
    [[492, 30], [540, 30], [580, 13]],
    [[582, 13], [610, 40], [640, 13]],
    [[642, 13], [680, 34], [748, 12]],
  ];
  defGroup('lampada-terra', 'Lampada da terra Costantina Opal (Mogg)', 'Luci');
  group('lampada-terra', () => {
    tube('/Lampada/Lampada_Base', CR, [[cx, cy, 0], [cx, cy, 1.5]], [20, 20], 32);
    tube('/Lampada/Lampada_Attacco', CR, [[cx, cy, 1.5], [cx, cy, zp(748) + 0.5]], [3, 3], 16);
    EL.forEach((pr, i) => {
      const p = pr.slice().reverse().map(([y]) => [cx, cy, zp(y)]), r = pr.slice().reverse().map(([, w]) => w * k);
      tube(`/Lampada/Lampada_Vetro_${String.fromCharCode(97 + i)}`, OP, p, r, 28);
    });
  });
  kit.items.filter(i => i.n.startsWith('/Lampada/Lampada_Vetro')).forEach(i => { i.em = 1; i.ne = 1; });   // glowing glass, no outlines between the elements
  kit.items.filter(i => /Lampada_(Base|Attacco)/.test(i.n)).forEach(i => { i.c = [232, 234, 238, 255]; i.mt = [1, 0.04]; i.ne = 1; });   // mirror-polished silver
  light({ p: [cx, cy, 120], a: 85, pen: 1, c: [255, 236, 210], i: 60, r: 600, sh: 1, g: 'lampada-terra' });
}

// black cat, ~7 kg (big but slim, white fur under the rear belly): standing, facing +x, in the soggiorno   sizes estimate (body ~48 cm, shoulder ~28 cm)
// leaf names carry no digits so the whole cat moves as one piece
{ const x = 180, y = 850, BK = [24, 24, 26, 255], WF = [238, 236, 230, 255], EY = [196, 170, 40, 255], NO = [60, 44, 44, 255];
  const ball = (n, c, cx, cy, cz, r) => { const p = [], rr = [];
    for (let k = 0; k <= 10; k++) { const a = Math.PI * k / 10; p.push([cx, cy, cz - r * Math.cos(a)]); rr.push(Math.max(0.2, r * Math.sin(a))); }
    tube(n, c, p, rr, 20); };
  defGroup('gatto', 'Gatto nero (7 kg)', 'Animali');
  group('gatto', () => {
    const bz = 24, bp = [0, 3, 8, 16, 26, 36, 43, 47].map(d => [x + d, y, bz + (d > 30 ? (d - 30) * 0.12 : 0)]);
    tube('/Gatto/Gatto_Corpo', BK, bp, [3.5, 7.5, 9.8, 10.3, 10.3, 9.8, 7.5, 3.5], 22);   // slimmer body (user)
    tube('/Gatto/Gatto_Pancia', WF, [7, 11, 17, 23, 29].map(d => [x + d, y, bz - 8.4]), [0.5, 4.4, 5.2, 4.2, 0.5], 18);   // white fur under the rear belly (user)
    for (const [n, dx, dy] of [['Ant_Sx', 40, 5], ['Ant_Dx', 40, -5], ['Post_Sx', 8, 5.5], ['Post_Dx', 8, -5.5]])
      tube(`/Gatto/Gatto_Zampa_${n}`, BK, [[x + dx, y + dy, 0], [x + dx, y + dy, 1.5], [x + dx, y + dy, bz]], [2.4, 2.2, 2.8], 12);
    const hx = x + 52, hz = bz + 12;
    ball('/Gatto/Gatto_Testa', BK, hx, y, hz, 7.5);
    ball('/Gatto/Gatto_Muso', BK, hx + 5.5, y, hz - 2.5, 3.6);
    tube('/Gatto/Gatto_Orecchio_Sx', BK, [[hx - 1, y + 4, hz + 5], [hx - 0.5, y + 5, hz + 10.5]], [2.8, 0.3], 10);
    tube('/Gatto/Gatto_Orecchio_Dx', BK, [[hx - 1, y - 4, hz + 5], [hx - 0.5, y - 5, hz + 10.5]], [2.8, 0.3], 10);
    ball('/Gatto/Gatto_Occhio_Sx', EY, hx + 6.2, y + 2.8, hz + 1.2, 1.1);
    ball('/Gatto/Gatto_Occhio_Dx', EY, hx + 6.2, y - 2.8, hz + 1.2, 1.1);
    ball('/Gatto/Gatto_Naso', NO, hx + 9, y, hz - 1.5, 0.7);
    tube('/Gatto/Gatto_Coda', BK, [[x + 1, y, bz + 3], [x - 7, y, bz + 6], [x - 11, y, bz + 16], [x - 10, y + 2, bz + 28], [x - 6, y + 3, bz + 34]], [3, 2.6, 2.4, 2.2, 1.2], 12);
  });
  kit.items.filter(i => i.n.startsWith('/Gatto/')).forEach(i => { i.ne = 1; });   // fur: no outlines
}

// Riflessi "Techwall" bookcase, from the maker's 3D files (.3ds, cm): floor-to-ceiling walnut posts 3 x 6.2 cm with bronze
// end caps and discs, bronze tray shelves L84 x 35 (1 cm base, 4.3 cm turned-up ends, smoked inner panel, hooks onto the
// posts), walnut container L84 x 35 x 40 with a drop-down (flap) door. Configured by the user: only the 2 central posts
// (one L84 bay), posts 315 cm high, a shelf at 40 cm, the container at 80-120 cm, 3 shelves evenly spaced between
// 140 and 315 cm (4 equal gaps). Same place as the former bookcase: on the open
// line between soggiorno and ingresso, against the west wall   heights: user
// leaf names carry no digits so the whole bookcase moves as one piece
{ const yc = (YI1 + YS0) / 2, xc = 52, PW = 3, PD = 6.2, GAP = 0.25, HK = 1.78, SL = 84, SD = 35;
  const xi0 = xc - SL / 2 - HK - GAP, xi1 = xc + SL / 2 + HK + GAP;                 // inner faces of the two posts
  const BRZ = [150, 122, 84, 255], NOCE = [92, 58, 38, 255], FUME = [70, 62, 54, 255], WOOD = { url: 'textures/noce-venato.webp', tile: kit.inch(60) };
  const L = i => 'abcdefghij'[i];
  const HT = 315, SH = [40, ...[1, 2, 3].map(k => 140 + k * (HT - 140) / 4)], CZ = 80;   // post height, shelf bottoms, container bottom
  defGroup('libreria', 'Libreria Riflessi Techwall (2 montanti h 315, 4 mensole L84 + contenitore a ribalta)', 'Arredi');
  group('libreria', () => {
    for (const [n, x0] of [['Sx', xi0 - PW], ['Dx', xi1]]) {                          // posts
      const cx = x0 + PW / 2, y0 = yc - PD / 2, y1 = yc + PD / 2;
      tube(`/Libreria/Libreria_Montante_${n}_Disco_Terra`, BRZ, [[cx, yc, 0], [cx, yc, 1.27]], [3.65, 3.65], 24);
      tube(`/Libreria/Libreria_Montante_${n}_Perno_Terra`, BRZ, [[cx, yc, 1.27], [cx, yc, 4.5]], [0.8, 0.8], 12);
      box(`/Libreria/Libreria_Montante_${n}_Piede`, BRZ, x0, y0, 4.5, x0 + PW, y1, 8.45);
      box(`/Libreria/Libreria_Montante_${n}_Fusto`, NOCE, x0, y0, 8.45, x0 + PW, y1, HT - 8.45);
      kit.items[kit.items.length - 1].tex = { ...WOOD, face: n === 'Sx' ? '-x' : '+x' };
      box(`/Libreria/Libreria_Montante_${n}_Testa`, BRZ, x0, y0, HT - 8.45, x0 + PW, y1, HT - 4.5);
      tube(`/Libreria/Libreria_Montante_${n}_Perno_Soffitto`, BRZ, [[cx, yc, HT - 4.5], [cx, yc, HT - 1.27]], [0.8, 0.8], 12);
      tube(`/Libreria/Libreria_Montante_${n}_Disco_Soffitto`, BRZ, [[cx, yc, HT - 1.27], [cx, yc, HT]], [3.65, 3.65], 24);
    }
    const hooks = (n, z0, z1) => {                                                    // brackets onto the posts
      box(`/Libreria/Libreria_${n}_Gancio_Sx`, BRZ, xi0, yc - 2.35, z0, xc - SL / 2, yc + 2.35, z1);
      box(`/Libreria/Libreria_${n}_Gancio_Dx`, BRZ, xc + SL / 2, yc - 2.35, z0, xi1, yc + 2.35, z1);
    };
    const ya = yc - SD / 2, yb = yc + SD / 2, xa = xc - SL / 2, xb = xc + SL / 2;
    SH.forEach((z, i) => {                                                            // tray shelves
      const n = `Mensola_${L(i)}`;
      box(`/Libreria/Libreria_${n}_Fondo`, BRZ, xa, ya, z, xb, yb, z + 1);
      box(`/Libreria/Libreria_${n}_Fume`, FUME, xa + 1, ya + 1, z + 1, xb - 1, yb - 1, z + 1.5);
      box(`/Libreria/Libreria_${n}_Sponda_Sx`, BRZ, xa, ya, z + 1, xa + 0.5, yb, z + 5.3);
      box(`/Libreria/Libreria_${n}_Sponda_Dx`, BRZ, xb - 0.5, ya, z + 1, xb, yb, z + 5.3);
      hooks(n, z, z + 5.3);
    });
    // container: walnut carcass (sides 1.9, top and bottom 1.5, back 1.5), flap door in front, small bronze pull
    const zc = CZ, zt = CZ + 40;
    box('/Libreria/Libreria_Contenitore_Fianco_Sx', NOCE, xa, ya, zc, xa + 1.9, yb, zt);
    box('/Libreria/Libreria_Contenitore_Fianco_Dx', NOCE, xb - 1.9, ya, zc, xb, yb, zt);
    box('/Libreria/Libreria_Contenitore_Fondo', NOCE, xa + 1.9, ya, zc, xb - 1.9, yb, zc + 1.5);
    box('/Libreria/Libreria_Contenitore_Cielo', NOCE, xa + 1.9, ya, zt - 1.5, xb - 1.9, yb, zt);
    kit.items[kit.items.length - 1].tex = { ...WOOD, face: '+z' };
    box('/Libreria/Libreria_Contenitore_Schiena', NOCE, xa + 1.9, yb - 1.5, zc + 1.5, xb - 1.9, yb, zt - 1.5);
    box('/Libreria/Libreria_Contenitore_Anta', NOCE, xa, ya - 1.6, zc, xb, ya - 0.1, zt);
    kit.items[kit.items.length - 1].tex = { ...WOOD, face: '-y' };
    box('/Libreria/Libreria_Contenitore_Maniglia', BRZ, xc - 8, ya - 2.4, zt - 4, xc + 8, ya - 1.6, zt - 2.5);
    hooks('Contenitore', zc + 5, zc + 10.3);
    hooks('Contenitore_Alto', zc + 30, zc + 35.3);
  });
  kit.items.filter(i => /Libreria_Montante_.*_(Disco|Perno)/.test(i.n)).forEach(i => { i.mt = [0.8, 0.35]; });
}

// OPTION (former version casa-poggi-porta-scorrevole): kept hidden, the user switches it on in the Groups panel
// bifold glass door between soggiorno and cucina (from the user's photo), flush with the soggiorno west wall face (x = 0),
// from the end of that wall to the pier; 250 cm high under an 80 cm wall up to the ceiling. Door + wall above are one
// movable piece (every leaf name starts with "Porta", no digits). Two halves, each = 2 leaves hinged at its jamb,
// meeting in the middle; drawn closed (user; th = half fold angle)
// door height user; leaf frame sizes, transom heights (from the photo) and the opening angle estimate
{ const DH = 250, y0 = YK0 - TK, y1 = YS1 - KP.d, x = 0, GR = [62, 64, 67, 255], GL = [205, 218, 222, 60];
  const L = (y1 - y0) / 4, th = 0, fw = 4, ft = 1.5;   // leaf width, half fold angle, frame width, half thickness
  defGroup('porta-cucina', 'Porta a soffietto cucina (vetro, grigio scuro)', 'Porte');
  group('porta-cucina', () => {
    box('/Porta_Cucina/Porta_Muro_Sopra', WHITE, x - 10, y0, DH, x, y1, H);   // wall from the door head to the ceiling, flush with the wall face
    kit.items[kit.items.length - 1].iw = 1;                               // part of the wall: no wall collision
    const leaf = (n, A, B) => {                      // one leaf from hinge line A to hinge line B (plan points)
      const d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], nr = [-d[1], d[0]];
      const P = (u, v) => [A[0] + d[0] * u + nr[0] * v, A[1] + d[1] * u + nr[1] * v];
      const part = (m, c, u0, u1, z0, z1, v) => slab(`/Porta_Cucina/Porta_${n}_${m}`, c, ccw([P(u0, -v), P(u1, -v), P(u1, v), P(u0, v)]), z0, z1);
      part('Montante_A', GR, 0, fw, 0, DH, ft);
      part('Montante_B', GR, L - fw, L, 0, DH, ft);
      part('Traverso_Basso', GR, fw, L - fw, 0, 8, ft);
      part('Traverso_Alto', GR, fw, L - fw, DH - fw, DH, ft);
      [0.25, 0.5, 0.75].forEach((f, i) => part(`Traverso_${'abc'[i]}`, GR, fw, L - fw, DH * f - 1, DH * f + 1, ft));
      part('Vetro', GL, fw, L - fw, 8, DH - fw, 0.4);
    };
    const c = Math.cos(th) * L, s2 = Math.sin(th) * L, xo = x + ft;   // hinges just in front of the wall face
    leaf('Sud_a', [xo, y0], [xo + s2, y0 + c]);            // south half: hinge on the end of the west wall
    leaf('Sud_b', [xo + s2, y0 + c], [xo, y0 + 2 * c]);
    leaf('Nord_a', [xo, y1], [xo + s2, y1 - c]);           // north half: hinge on the pier
    leaf('Nord_b', [xo + s2, y1 - c], [xo, y1 - 2 * c]);
  });
  kit.items.filter(i => i.n.endsWith('_Vetro')).forEach(i => { i.ne = 1; });
}

// OPTION (former version casa-poggi-gabbia-cucina): kept hidden, the user switches it on in the Groups panel
require('./gabbia-cucina')(kit, { H, Y0: YK0 - TK, Y1: YS1, WHITE });

// OPTION: realistic finishing details (skirting boards, window frames, door trims)
require('./dettagli-realistici')(kit, { XR, XC0, XB0, SW: ROOMS.soggiorno.w, YC1, YI0, YI1, YS0, YS1, YK0, XK0, XK1, KP, KA, KB, PF, CAM_PF, SOG_PF, CAM_DOOR,
  BATH_DOOR: { from: XB0 + 30, to: XB0 + 100 }, ENTRY, BAGNO_WIN, DOOR_H, ccw });

const out = process.argv[2] || path.join(__dirname, 'scene.json');
// built-in wardrobe on the east end wall of the ingresso (from the user's photos): full corridor width, 10 cm side frames,
// 2 upper doors (1 panel, lock on the right one) + 2 tall lower doors (4 panels)   width/top gap measured, recessed: only 5 cm (frame + doors) stand out of the wall, split heights estimate
{ const W = { d: 2.4, side: 10, top: H - 10, split: 225, rail: 10, c: [226, 213, 186, 255], line: [222, 208, 180, 255] };
  const xf = XR - W.d, y0 = YI0, y1 = YI1, yd0 = y0 + W.side, yd1 = y1 - W.side, ym = (yd0 + yd1) / 2;
  group('armadio', () => {
    box('/Armadio/Corpo', W.c, xf, y0, 0, XR, y1, W.top);
    const leaf = (n, ya, yb, za, zb, rows) => {
      box(`/Armadio/${n}`, W.c, xf - 2, ya + 0.3, za + 0.3, xf, yb - 0.3, zb - 0.3);
      const m = 7, ph = (zb - za - m * (rows + 1)) / rows;
      for (let r = 0; r < rows; r++) {
        const z0 = za + m + r * (ph + m), z1 = z0 + ph;
        box(`/Armadio/${n}_Riquadro${r + 1}`, W.line, xf - 2.6, ya + m, z0, xf - 2, yb - m, z1);   // one raised panel: a single outline instead of 4 strips
      }
    };
    leaf('Anta_Bassa_Sx', yd0, ym, 0, W.split, 4);
    leaf('Anta_Bassa_Dx', ym, yd1, 0, W.split, 4);
    leaf('Anta_Alta_Sx', yd0, ym, W.split + W.rail, W.top - W.rail, 1);
    leaf('Anta_Alta_Dx', ym, yd1, W.split + W.rail, W.top - W.rail, 1);
    // simple outer moulding along the sides and the top of the wardrobe (not up to the ceiling)
    const MC = [205, 190, 160, 255], mw = 3;
    box('/Armadio/Cornice_Sx', MC, xf - 3, y0, 0, xf, y0 + mw, W.top + mw);
    box('/Armadio/Cornice_Dx', MC, xf - 3, y1 - mw, 0, xf, y1, W.top + mw);
    box('/Armadio/Cornice_Alta', MC, xf - 3, y0, W.top, xf, y1, W.top + mw);
    tube('/Armadio/Serratura', [80, 60, 40, 255], [[xf - 2, ym + 6, W.split + 70], [xf - 3, ym + 6, W.split + 70]], [1, 1]);
  });
  defGroup('armadio', 'Armadio a muro', 'Arredi', null, { fixed: true }); }

// ---------- tile composer (viewer): materials laid tile by tile, only on the surfaces of the rooms they belong to ----------
// Floors for soggiorno + ingresso/corridoio: Grandinetti terrazzo 60 x 60 (product photos of one tile; every tile gets a
// random 90-degree turn so no two neighbours look identical), default = the whole floor, same variant as the other floors.
// Verde de' Lumi: binder recoloured with scripts/recolor-binder.py from the original photo texture (140,150,125 -> 102,118,105;
// user: the earlier 121,149,127 was a highlighter green), reference the darker Prachtscherben photo #677765. Measured on the
// render: shade hue 92, sat 0.07, L 0.50; sun hue 88, sat 0.11, L 0.57.
{ const FLOOR = [{ id: 'soggiorno-corridoio', o: [0, YI0, 0], poly: [[0, 0], [XR, 0], [XR, ROOMS.ingresso.d], [ROOMS.soggiorno.w, ROOMS.ingresso.d], [ROOMS.soggiorno.w, YS1 - YI0], [0, YS1 - YI0]] }];
  for (const [id, label, img] of [['pavimento-san-giuliano', '208 San Giuliano', 'san-giuliano'], ['pavimento-verde-de-lumi', "213 Verde de' Lumi", 'verde-de-lumi'], ['pavimento-arcobaleno', '212 Arcobaleno', 'arcobaleno']]) {
    defGroup(id, `Pavimento Grandinetti ${label} (60 x 60)`, 'Finiture', 'pavimento', { fixed: true });
    kit.compose({ g: id, url: `textures/grandinetti-${img}.webp`, w: 60, h: 60, t: 0.3, k: 1, rot: 1, gap: 0.1, def: 'full', surf: FLOOR });
  }
  // HUS Milano cement tiles 20 x 20 (user: reproduce the pattern as it is, regular lay, no random turns); textures = the single-tile
  // photos supplied by the user, so the pattern repeats as in their effect photo.
  defGroup('pavimento-tessieri-116-25', 'cementina 116/25 Tessieri', 'Finiture', 'pavimento', { fixed: true });   // hexagon 25 cm vertex to vertex (estimate); sheet = 6 x 4 half-steps of the lattice
  kit.compose({ g: 'pavimento-tessieri-116-25', url: 'textures/tessieri-116-25.webp', w: 75, h: 43.3, t: 0.9, k: 1, gap: 0.2, def: 'full', surf: FLOOR });
  for (const [id, label] of [['bianco-croci-819', 'Tessieri 718 sfondo bianco croci 819'], ['bianco-croci-814', 'Tessieri 718 sfondo bianco croci 814'], ['819-croci-bianche', 'Tessieri 718 sfondo 819 croci bianche'], ['814-croci-bianche', 'Tessieri 718 sfondo 814 croci bianche']]) {
    defGroup('pavimento-tessieri-718-' + id, label, 'Finiture', 'pavimento', { fixed: true });   // 20 x 20 cm tile (estimate), sheet = 2 x 2 tiles (the cross pattern repeats every 2 tiles)
    kit.compose({ g: 'pavimento-tessieri-718-' + id, url: `textures/tessieri-718-${id}.webp`, w: 40, h: 40, t: 0.9, k: 1, gap: 0.2, def: 'full', surf: FLOOR });
  }
  for (const [id, label, img] of [['pavimento-hus-mediterranean-87', 'Mediterranean 87 (originale)', 'hus-mediterranean-87-orig'], ['pavimento-hus-geometric-14', 'Geometric 14', 'hus-geometric-14'], ['pavimento-hus-mediterranean-38', 'Mediterranean 38', 'hus-mediterranean-38']]) {
    defGroup(id, `Pavimento HUS Milano ${label} (20 x 20)`, 'Finiture', 'pavimento', { fixed: true });
    // Geometric 14: the tile is half a circle on each side, so every second tile is turned 180 degrees (checkerboard, from the
    // user's effect photo) to close the circles; Mediterranean 38: every second tile is turned 90 degrees (checkerboard). Both
    // textures are 2 x 2 sheets (40 x 40) with the turns drawn in. Mediterranean 87 in the original colours (user's photo), with and without a dark pink frame. Frame groups: see below.
    const two = id.endsWith('geometric-14') || id.endsWith('mediterranean-38'), sz = two ? 40 : 20;
    kit.compose({ g: id, url: `textures/${img}.webp`, w: sz, h: sz, t: 0.9, k: 1, gap: 0.2, def: 'full', surf: FLOOR });
  }
  // Geometric 14, checkerboard lay (user photo): two tile types, two colours each (semicircle + ground). Type A: semicircles flat on the top and
  // bottom edges, curves meeting at the centre; type B: the same turned 90 degrees (semicircles left and right). Equal tiles only touch on the diagonal.
  for (const [id, label, img] of [['posa-terracotta', 'terracotta e rosa', 'hus-geometric-14-posa-terracotta-v2'], ['posa-tortora', 'tortora e ocra (Mediterranean 38)', 'hus-geometric-14-posa-tortora-ocra']]) {
    defGroup('pavimento-hus-geometric-14-' + id, `Pavimento HUS Milano Geometric 14 a semicerchi alternati, ${label} (20 x 20)`, 'Finiture', 'pavimento', { fixed: true });
    kit.compose({ g: 'pavimento-hus-geometric-14-' + id, url: `textures/${img}.webp`, w: 40, h: 40, t: 0.9, k: 1, gap: 0.2, def: 'full', surf: FLOOR });
  }
  // Mediterranean 38 with a frame (user: an option next to the plain floor): one row of plain 20 x 20 tiles in the dark taupe of the
  // pattern all along the walls of soggiorno + corridoio, the pattern laid inside it (starts after the frame, so it may be cut at the
  // far ends). Two compose specs of one group (pattern + frame), surfaces = inner field and 6 strips of the ring.
  for (const [id, label, pat, sz, frameTex] of [
    ['pavimento-hus-mediterranean-38-cornice', 'Mediterranean 38 con cornice tortora', 'hus-mediterranean-38', 40, 'hus-tortora-scuro'],
    ['pavimento-hus-geometric-14-cornice', 'Geometric 14 con cornice arancio', 'hus-geometric-14', 40, 'hus-arancio-v3'],
    ['pavimento-hus-mediterranean-87-cornice', 'Mediterranean 87 (originale) con cornice rosa scuro', 'hus-mediterranean-87-orig', 20, 'hus-rosa-scuro']]) {
    const FR = 20, d = ROOMS.ingresso.d, sw = ROOMS.soggiorno.w, h = YS1 - YI0;
    defGroup(id, `Pavimento HUS Milano ${label} (20 x 20)`, 'Finiture', 'pavimento', { fixed: true });
    kit.compose({ g: id, url: `textures/${pat}.webp`, w: sz, h: sz, t: 0.9, k: 1, gap: 0.2, def: 'full',
      surf: [{ id: 'campo', o: [FR, YI0 + FR, 0], poly: [[0, 0], [XR - 2 * FR, 0], [XR - 2 * FR, d - 2 * FR], [sw - 2 * FR, d - 2 * FR], [sw - 2 * FR, h - 2 * FR], [0, h - 2 * FR]] }] });
    const strips = [[0, 0, XR, FR], [XR - FR, FR, XR, d], [sw, d - FR, XR - FR, d], [sw - FR, d - FR, sw, h - FR], [0, h - FR, sw, h], [0, FR, FR, h - FR]];
    kit.compose({ g: id, url: `textures/${frameTex}.webp`, w: 20, h: 20, t: 0.9, k: 1, gap: 0.2, def: 'full',
      surf: strips.map(([x0, y0, x1, y1], i) => ({ id: `cornice-${i + 1}`, o: [x0, YI0 + y0, 0], poly: [[0, 0], [x1 - x0, 0], [x1 - x0, y1 - y0], [0, y1 - y0]] })) }); } }
// Bathroom wall tiles (Mutina, Ronan & Erwan Bouroullec; sizes from mutina.it): laid sheet by sheet, walls of the bagno only,
// nothing laid by default (the user composes them). Rombini Triangle Large Vert: 3 strips 6 x 31.5 on a 18.6 x 31.5 sheet,
// 2.2 cm; Punto Up: 5 strips 4 x 31.5 on a 21.1 x 31.5 sheet, 1.5 cm. Textures = sheets cut from the product photos.
{ const s = 0.3, BW = [
    { id: 'bagno-ovest', o: [XB0 + s, YS0, 0], n: [1, 0, 0], len: ROOMS.bagno.d, ht: H },
    { id: 'bagno-est', o: [XR - s, YS1, 0], n: [-1, 0, 0], len: ROOMS.bagno.d, ht: H },
    { id: 'bagno-nord', o: [XB0, YS1 - s, 0], n: [0, -1, 0], len: ROOMS.bagno.w, ht: H, holes: [[BAGNO_WIN.from - XB0, BAGNO_WIN.sill, BAGNO_WIN.to - XB0, BAGNO_WIN.head]] },
    { id: 'bagno-sud', o: [XR, YS0 + s, 0], n: [0, 1, 0], len: ROOMS.bagno.w, ht: H, holes: [[XR - XB0 - 100, 0, XR - XB0 - 30, DOOR_H]] },
  ];
  defGroup('rivestimento-rombini', 'Rivestimento bagno Mutina Rombini Large Vert (fogli 18,6 x 31,5)', 'Finiture', null, { fixed: true });
  kit.compose({ g: 'rivestimento-rombini', url: 'textures/mutina-rombini-large-vert.webp', w: 18.6, h: 31.5, t: 2.2, k: 6, gloss: 1, def: 'empty', surf: BW });
  defGroup('rivestimento-punto', 'Rivestimento bagno Mutina Punto Up (fogli 21,1 x 31,5)', 'Finiture', null, { fixed: true });
  kit.compose({ g: 'rivestimento-punto', url: 'textures/mutina-punto-up.webp', w: 21.1, h: 31.5, t: 1.5, k: 12, gloss: 1, def: 'empty', surf: BW });
  // More bathroom options (sizes from the makers' sites; Pico dot pitch and Onda thickness are estimates).
  defGroup('rivestimento-pico', 'Rivestimento bagno Mutina Pico puntini bordeaux (60 x 60)', 'Finiture', null, { fixed: true });
  kit.compose({ g: 'rivestimento-pico', url: 'textures/mutina-pico-bordeaux.webp', w: 60, h: 60, t: 1.2, k: 1, gloss: 0, def: 'empty', surf: BW });
  defGroup('rivestimento-pulse', 'Rivestimento bagno Terratinta Pulse Mist Prisma verde bottiglia (4 x 31,5)', 'Finiture', null, { fixed: true });
  kit.compose({ g: 'rivestimento-pulse', url: 'textures/terratinta-pulse-prisma-verde.webp', w: 4, h: 31.5, t: 0.85, k: 22, gloss: 1, def: 'empty', surf: BW });
  defGroup('rivestimento-reed', 'Rivestimento bagno Terratinta Reed Muted Moss (13,2 x 40)', 'Finiture', null, { fixed: true });
  kit.compose({ g: 'rivestimento-reed', url: 'textures/terratinta-reed-muted-moss.webp', w: 13.2, h: 40, t: 1.0, k: 3, gloss: 1, def: 'empty', surf: BW });
  defGroup('rivestimento-blunotte', 'Rivestimento bagno Florim Sensicolore Blunotte Onda 2 (5,7 x 23,2)', 'Finiture', null, { fixed: true });
  kit.compose({ g: 'rivestimento-blunotte', url: 'textures/florim-onda-blunotte.webp', w: 5.7, h: 23.2, t: 0.9, k: 10, gloss: 1, def: 'empty', surf: BW });
  defGroup('rivestimento-laguna', 'Rivestimento bagno Florim Sensicolore Laguna Onda 2 (5,7 x 23,2)', 'Finiture', null, { fixed: true });
  kit.compose({ g: 'rivestimento-laguna', url: 'textures/florim-onda-laguna.webp', w: 5.7, h: 23.2, t: 0.9, k: 10, gloss: 1, def: 'empty', surf: BW });
  // WOW Design Grace O, white matt (ref. 124915), 7.5 x 30 rounded-end tiles laid upright; the grout colour is sampled from the
  // maker's Blush / Teal tiles. Texture = 2 tiles (15 x 30) drawn from the product shape, thickness estimate.
  for (const [id, label, img] of [['rivestimento-grace-rosa', 'fuga rosa', 'grace-o-bianco-rosa'], ['rivestimento-grace-ottanio', 'fuga ottanio', 'grace-o-bianco-ottanio']]) {
    defGroup(id, `Rivestimento bagno WOW Design Grace O bianco opaco, ${label} (7,5 x 30)`, 'Finiture', null, { fixed: true });
    kit.compose({ g: id, url: `textures/${img}.webp`, w: 15, h: 30, t: 0.9, k: 1, gloss: 0, def: 'empty', surf: BW });
  }
  // Ceramica Rondine Ludo Nova 3D, 60 x 120 rectified, 8.2 mm (maker's page), stripes laid vertically. cipria e terra: the maker's
  // full-tile photo supplied by the user; avorio e giada and bianco e blu: the same tile recoloured (dark / light stripe colours
  // measured on the maker's swatches). Finish (matt) and the 3D relief depth are estimates.
  for (const [id, label, img] of [['rivestimento-ludo-cipria-terra', 'cipria e terra', 'cipria-terra'], ['rivestimento-ludo-avorio-giada', 'avorio e giada', 'avorio-giada'], ['rivestimento-ludo-bianco-blu', 'bianco e blu', 'bianco-blu']]) {
    defGroup(id, `Rivestimento bagno Ceramica Rondine Ludo Nova 3D ${label} (60 x 120)`, 'Finiture', null, { fixed: true });
    kit.compose({ g: id, url: `textures/rondine-ludo-${img}.webp`, w: 60, h: 120, t: 0.82, k: 1, gloss: 0, def: 'empty', surf: BW });
  } }
// ---------- surface finish for the realistic look: "ro" = roughness, 0 polished .. 1 matte (the viewer's default is 0.85) ----------
// one rule per material, the first match wins; metals ("mt") and glass keep their own values   all values estimate
{ const FINISH = [
    [/^\/Pavimento_Terrazzo\//, 0.1],                                    // high-gloss terrazzo (user: Rainbow Gleam glossy)
    [/^\/Pavimento_Marazzi\//, 0.5],                                     // porcelain stoneware, "Naturale" finish
    [/^\/Pavimento_Crogiolo\//, 0.62],                                   // matt cement-look tile
    [/^\/Casa\/Camera\/(Parquet|Fascia)/, 0.42],                         // varnished oak
    [/^\/Casa\/Pavimento_/, 0.6],
    [/Balcone_Cortile\/Piastrelle/, 0.7], [/Ringhiera\//, 0.5], [/Copertina_/, 0.6], [/Cordolo_/, 0.75],
    [/Porta_Ingresso\/Maniglia|Porta_Bagno\/(Placca|Maniglia)|Porta_Placca/, 0.35],   // door furniture
    [/^\/Casa\/Porta_(Ingresso|Bagno)\/|^\/Porta_Camera\/|^\/Armadio\//, 0.45],  // lacquered / varnished joinery
    [/^\/(Battiscopa|Infissi)\//, 0.5],
    [/^\/(Split_Camera|Condizionatore)\//, 0.4],                         // plastic, painted sheet metal
    [/Credenza_(Teca|Gamba)|^\/Gabbia_Cucina\/Gabbia_(Montante|Traverso)|^\/Porta_Cucina\/Porta_(Sud|Nord)/, 0.4],   // powder-coated steel, aluminium
    [/Credenza_Mobile|Libreria_Montante_.*_Fusto|Libreria_Contenitore/, 0.45],   // satin walnut
    [/^\/Libreria\//, 0.55], [/Consolle_Piano/, 0.5], [/^\/Consolle_Marshall\//, 0.45], [/^\/Tavolo_Lewis\//, 0.45], [/Sedia_(Gamba|Telaio)/, 0.4], [/^\/Sedia_Ilan_/, 1],
    [/Divano_(Gamba|Telaio)/, 0.3], [/_Piede_/, 0.5], [/^\/Divano_/, 1],  // chrome legs, steel frame, plastic feet, fabric
    [/Gatto_(Occhio|Naso)/, 0.25], [/^\/Gatto\//, 1],
    [/Lampada_Vetro/, 0.3],                                              // opal glass
  ];
  for (const i of kit.items) { if (i.mt || i.c[3] < 255) continue; const f = FINISH.find(([re]) => re.test(i.n)); if (f) i.ro = f[1]; } }

// ---------- surface relief for the realistic look: "bp" = bump strength; a textured item uses its own image as the height map
// (grout lines, plank gaps, ribs, grain), a plain box / rbox a small procedural noise (plaster, fabric). First match wins; all values estimate
{ const RELIEF = [
    [/^\/Pavimento_Terrazzo\//, 0.2],                                    // glossy terrazzo: chips barely felt
    [/^\/Pavimento_(Marazzi|Crogiolo)\//, 1.2],                          // tile joints
    [/^\/Casa\/Camera\/Parquet/, 1.5],                                    // plank gaps
    [/Balcone_Cortile\/Piastrelle/, 1.2],
    [/^\/Divano_Redoute\//, 2],                                          // corduroy ribs
    [/^\/Divano_Soderhamn\//, 0.8], [/^\/Sedia_Ilan_.*(Cuscino|Schienale)/, 0.8],                                      // woven fabric
    [/^\/(Credenza_Zoom|Consolle_Marshall|Libreria|Tavolo_Lewis)\//, 0.8],            // walnut grain (textured faces only)
    [/^\/Pittura\/|^\/Casa\/(Muro|Tramezzo|Pilastro)_/, 0.25],            // plaster
  ];
  for (const i of kit.items) { if (i.mt || i.c[3] < 255 || !(i.tex || i.box || i.rbox)) continue; const f = RELIEF.find(([re]) => re.test(i.n)); if (f) i.bp = f[1]; } }

// ---------- Groups panel: room > sub-group > objects (user). Every group gets its room and its sub-group here ----------
{ const S = 'Soggiorno', IC = 'Ingresso / corridoio', SC = 'Soggiorno + corridoio', B = 'Bagno', CA = 'Camera', CU = 'Cucina', BA = 'Balconi', TC = 'Tutta la casa';
  const PLACE = {
    'pavimento-terrazzo': [SC, 'Pavimenti'], 'pavimento-marazzi': [SC, 'Pavimenti'], 'pavimento-crogiolo': [SC, 'Pavimenti'],
    'pavimento-san-giuliano': [SC, 'Pavimenti'], 'pavimento-verde-de-lumi': [SC, 'Pavimenti'], 'pavimento-arcobaleno': [SC, 'Pavimenti'], 'pavimento-hus-mediterranean-87': [SC, 'Pavimenti'], 'pavimento-tessieri-116-25': [SC, 'Pavimenti'], 'pavimento-tessieri-718-bianco-croci-819': [SC, 'Pavimenti'], 'pavimento-tessieri-718-bianco-croci-814': [SC, 'Pavimenti'], 'pavimento-tessieri-718-819-croci-bianche': [SC, 'Pavimenti'], 'pavimento-tessieri-718-814-croci-bianche': [SC, 'Pavimenti'], 'pavimento-hus-geometric-14': [SC, 'Pavimenti'], 'pavimento-hus-geometric-14-posa-terracotta': [SC, 'Pavimenti'], 'pavimento-hus-geometric-14-posa-tortora': [SC, 'Pavimenti'], 'pavimento-hus-mediterranean-38': [SC, 'Pavimenti'], 'pavimento-hus-mediterranean-38-cornice': [SC, 'Pavimenti'], 'pavimento-hus-geometric-14-cornice': [SC, 'Pavimenti'], 'pavimento-hus-mediterranean-87-cornice': [SC, 'Pavimenti'],
    'credenza-zoom': [S, 'Arredi'], 'divano-soderhamn': [S, 'Divani'], 'divano-soderhamn-giallo': [S, 'Divani'], 'divano-redoute': [S, 'Divani'], 'divano-redoute-aperto': [S, 'Divani'], 'divano-redoute-cannella': [S, 'Divani'], 'divano-redoute-cannella-aperto': [S, 'Divani'],
    'libreria': [S, 'Arredi'], 'sedie-ilan': [S, 'Tavoli'], 'lampada-terra': [S, 'Luci'], 'gatto': [S, 'Animali'],
    'porte': [IC, 'Porte'], 'armadio': [IC, 'Arredi'],
    'gabbia-cucina': [CU, 'Pareti e vetrate'], 'porta-cucina': [CU, 'Porte'],
    'porta-bagno': [B, 'Porte'], 'rivestimento-rombini': [B, 'Rivestimenti'], 'rivestimento-punto': [B, 'Rivestimenti'], 'rivestimento-pico': [B, 'Rivestimenti'], 'rivestimento-pulse': [B, 'Rivestimenti'], 'rivestimento-reed': [B, 'Rivestimenti'], 'rivestimento-blunotte': [B, 'Rivestimenti'], 'rivestimento-laguna': [B, 'Rivestimenti'], 'rivestimento-grace-rosa': [B, 'Rivestimenti'], 'rivestimento-grace-ottanio': [B, 'Rivestimenti'], 'rivestimento-ludo-cipria-terra': [B, 'Rivestimenti'], 'rivestimento-ludo-avorio-giada': [B, 'Rivestimenti'], 'rivestimento-ludo-bianco-blu': [B, 'Rivestimenti'],
    'porta-camera': [CA, 'Porte'], 'split-camera': [CA, 'Impianti'],
    'condizionatore': [BA, 'Impianti'],
    'pittura': [TC, 'Pareti'], 'battiscopa': [TC, 'Finiture'], 'infissi': [TC, 'Infissi'],
  };
  for (const g of kit.GROUPS) {
    const p = PLACE[g.id] || (g.id.startsWith('consolle-') || g.id.startsWith('tavolo-lewis-') ? [S, 'Tavoli'] : null);
    if (!p) throw new Error('group without a room: ' + g.id);
    [g.room, g.cat] = p;
  }
  const ORDER = [IC, S, SC, CU, B, CA, BA, TC];   // panel order of the rooms
  kit.GROUPS.sort((a, b) => ORDER.indexOf(a.room) - ORDER.indexOf(b.room)); }

kit.write(out, {
  camera: kit.camera([-25, (ENTRY.from + ENTRY.to) / 2, 160], [300, 820, 120], 65),   // default view: standing in the front doorway, looking into ingresso and soggiorno
  spawn: kit.spawn([30, YI0 + 80], 0),
  // room views (user): from above each room's door, looking at the room's centre (orbit target there)   estimate
  views: [   // user: low view (eye 150 cm) from a corner by the door, wide angle, so every wall of the room is in sight
    { name: 'Ingresso', eye: [15, YI0 + 15, 150], target: [XR - 40, YI1 - 30, 110], fov: 90 },
    { name: 'Soggiorno', eye: [15, YS0 + 15, 150], target: [ROOMS.soggiorno.w - 30, YS1 - 30, 110], fov: 90 },
    { name: 'Cucina', eye: [XK1 - 10, YS1 - 10, 150], target: [XK0 + 30, YK0 + 40, 90], fov: 95 },
    { name: 'Bagno', eye: [XB0 + 15, YS0 + 90, 150], target: [XR - 15, YS1 - 30, 110], fov: 95 },
    { name: 'Camera', eye: [XR - 15, YC1 - 15, 150], target: [XC0 + 30, 30, 110], fov: 90 },
  ],
  look: 'real',
  shade: [[-TS - 300, YC1, 0, -TS, YK0 - TK, H]],   // the common stair behind the front door is a closed space: no daylight comes in from there (depth estimate)
  probes: [[180, 900, 131.37], [435, 900, 131.37], [320, 240, 131.37]],   // reflection probes: living area, bathroom, bedroom (estimate: room centres; the odd height keeps the camera off the exact plane of a shelf top, where the bump shader gives NaN edge-on)
  ceiling: kit.ceiling([[XC0, 0], [XR, 0], [XR, YS1], [XK0, YS1], KA, KB, [0, YK0], [0, YI0], [XC0, YI0]], H, H + 2),
});
console.log('wrote', path.relative(process.cwd(), out), '-', kit.items.length, 'items');
