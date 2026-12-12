// TAIF SMART CUT: guillotine cutting engine (pure functions, no DOM). Units: cm.
const U = 100; // work in integer hundredths of a cm
const iu = v => Math.round(Number(v) * U);
const cm = v => v / U;

export function usableArea(sheet, p) {
  const m = iu(p.trim_margin_cm || 0) + iu(p.print_margin_cm || 0);
  return { x: m, y: m, w: iu(sheet.w) - 2 * m, l: iu(sheet.l) - 2 * m - iu(p.gripper_cm || 0) };
}

function normalSet(max, a, b, g) {
  const s = new Set();
  const A = [a + g], B = b ? [b + g] : [];
  const ma = Math.floor((max + g) / A[0]);
  for (let i = 0; i <= ma; i++) {
    const mb = B.length ? Math.floor((max + g - i * A[0]) / B[0]) : 0;
    for (let j = 0; j <= mb; j++) {
      if (i + j === 0) continue;
      const v = i * A[0] + j * (B[0] || 0) - g;
      if (v > 0 && v <= max) s.add(v);
    }
  }
  return [...s].sort((x, y) => x - y);
}

// exact guillotine optimum for one piece size inside a w x l region (all ints)
export function solve(RW, RL, pw, pl, g, rot, budget = 600000) {
  const memo = new Map();
  let ops = 0, exact = true;
  const oris = rot && pw !== pl ? [[pw, pl, false], [pl, pw, true]] : [[pw, pl, false]];
  const X = normalSet(RW, pw, rot ? pl : 0, g), Y = normalSet(RL, pl, rot ? pw : 0, g);
  const grid = (w, l) => {
    let best = null;
    for (const [a, b, r] of oris) {
      const cols = Math.floor((w + g) / (a + g)), rows = Math.floor((l + g) / (b + g));
      const n = cols * rows;
      if (n > 0 && (!best || n > best.n)) best = { n, t: 'g', cols, rows, a, b, r, bw: cols * (a + g) - g, bl: rows * (b + g) - g };
    }
    return best;
  };
  function f(w, l) {
    const key = w * 100003 + l;
    if (memo.has(key)) return memo.get(key);
    let best = grid(w, l) || { n: 0, t: 'e' };
    for (const x of X) {
      if (x + g >= w || x > w - x - g) break;
      if (++ops > budget) { exact = false; throw new Error('budget'); }
      const A = f(x, l), B = f(w - x - g, l);
      if (A.n + B.n > best.n) best = { n: A.n + B.n, t: 'v', at: x, A, B };
    }
    for (const y of Y) {
      if (y + g >= l || y > l - y - g) break;
      if (++ops > budget) { exact = false; throw new Error('budget'); }
      const A = f(w, y), B = f(w, l - y - g);
      if (A.n + B.n > best.n) best = { n: A.n + B.n, t: 'h', at: y, A, B };
    }
    memo.set(key, best);
    return best;
  }
  let root;
  try { root = f(RW, RL); } catch (e) { exact = false; root = grid(RW, RL) || { n: 0, t: 'e' }; }
  const gridAll = (w, l) => {
    const r = [];
    for (const [a, b, ro] of oris) {
      const cols = Math.floor((w + g) / (a + g)), rows = Math.floor((l + g) / (b + g));
      if (cols * rows > 0) r.push({ n: cols * rows, t: 'g', cols, rows, a, b, r: ro, bw: cols * (a + g) - g, bl: rows * (b + g) - g });
    }
    return r;
  };
  return { root, exact, f, X, Y, grid, gridAll, g, oris };
}

function expand(tree, x, y, w, l, g, out) {
  if (tree.t === 'g') {
    for (let r = 0; r < tree.rows; r++) for (let c = 0; c < tree.cols; c++)
      out.pieces.push({ x: x + c * (tree.a + g), y: y + r * (tree.b + g), w: tree.a, l: tree.b, rot: tree.r });
    out.leaves.push({ x, y, rw: w, rl: l, bw: tree.bw, bl: tree.bl, cols: tree.cols, rows: tree.rows, rot: tree.r });
  } else if (tree.t === 'v') {
    expand(tree.A, x, y, tree.at, l, g, out);
    expand(tree.B, x + tree.at + g, y, w - tree.at - g, l, g, out);
  } else if (tree.t === 'h') {
    expand(tree.A, x, y, w, tree.at, g, out);
    expand(tree.B, x, y + tree.at + g, w, l - tree.at - g, g, out);
  }
}

function cutsOf(tree, g) {
  if (tree.t === 'g') return (tree.cols - 1 + tree.rows - 1) * (g > 0 ? 2 : 1) + 2;
  if (tree.t === 'e') return 0;
  return 1 + cutsOf(tree.A, g) + cutsOf(tree.B, g);
}

const isUsable = (w, l, mw, ml) => w > 0 && l > 0 && ((w >= mw && l >= ml) || (w >= ml && l >= mw));

function freeRects(leaves, g, mw, ml) {
  const out = [];
  for (const L of leaves) {
    const rs = L.rw - L.bw - g, ts = L.rl - L.bl - g;
    const o1 = [rs > 0 && { x: L.x + L.bw + g, y: L.y, w: rs, l: L.rl }, ts > 0 && { x: L.x, y: L.y + L.bl + g, w: L.bw, l: ts }].filter(Boolean);
    const o2 = [ts > 0 && { x: L.x, y: L.y + L.bl + g, w: L.rw, l: ts }, rs > 0 && { x: L.x + L.bw + g, y: L.y, w: rs, l: L.bl }].filter(Boolean);
    const score = o => o.reduce((m, r) => Math.max(m, isUsable(r.w, r.l, mw, ml) ? r.w * r.l : 0), 0) * 1e6 + o.reduce((a, r) => a + (isUsable(r.w, r.l, mw, ml) ? r.w * r.l : 0), 0);
    out.push(...(score(o2) > score(o1) ? o2 : o1));
  }
  return out.map(r => ({ ...r, usable: isUsable(r.w, r.l, mw, ml) }));
}

function describe(tree, root, S, pw, pl, g, mw, ml) {
  const out = { pieces: [], leaves: [] };
  expand(tree, S.x, S.y, S.w, S.l, g, out);
  const free = freeRects(out.leaves, g, mw, ml);
  const usableFree = free.filter(r => r.usable);
  const rot = out.pieces.some(p => p.rot), plain = out.pieces.some(p => !p.rot);
  return {
    n: out.pieces.length, pieces: out.pieces, free, cuts: cutsOf(tree, g),
    leaves: out.leaves.length, mixed: rot && plain,
    remnantArea: usableFree.reduce((a, r) => a + r.w * r.l, 0),
    maxRemnant: usableFree.reduce((m, r) => Math.max(m, r.w * r.l), 0), usableFree
  };
}

// compact layout for the last (partial) sheet: r pieces in the smallest block
function lastSheet(r, S, pw, pl, g, rot, mw, ml) {
  let best = null;
  const oris = rot && pw !== pl ? [[pw, pl, false], [pl, pw, true]] : [[pw, pl, false]];
  for (const [a, b, ro] of oris) {
    const maxC = Math.floor((S.w + g) / (a + g)), maxR = Math.floor((S.l + g) / (b + g));
    for (let c = 1; c <= Math.min(maxC, r); c++) {
      const rows = Math.ceil(r / c);
      if (rows > maxR) continue;
      const bw = c * (a + g) - g, bl = rows * (b + g) - g;
      const area = bw * bl;
      const tree = { t: 'g', cols: c, rows, a, b, r: ro, bw, bl };
      const d = describe(tree, null, S, pw, pl, g, mw, ml);
      d.n = r;
      d.pieces = d.pieces.slice(0, r);
      const key = [d.maxRemnant, -area];
      if (!best || key[0] > best.k[0] || (key[0] === best.k[0] && key[1] > best.k[1])) best = { d, k: key };
    }
  }
  return best && best.d;
}

export function plan({ sheet, piece, qty, params, weights, remnants = [] }) {
  const p = Object.assign({ trim_margin_cm: 0, print_margin_cm: 0, gutter_cm: 0, gripper_cm: 0, allow_rotation: true, grain_mode: 'ignore' }, params);
  const g = iu(p.gutter_cm), pw = iu(piece.w), pl = iu(piece.l);
  const rot = !!p.allow_rotation && p.grain_mode === 'ignore';
  const mw = iu(p.min_remnant_w_cm ?? 10), ml = iu(p.min_remnant_l_cm ?? 10);
  const wts = Object.assign({ w_waste: 40, w_remnant: 35, w_ease: 15, w_cuts: 10 }, weights);
  const S = usableArea(sheet, p);
  const res = { usable: { w: cm(S.w), l: cm(S.l) }, exact: true, plans: [], notes: [] };
  if (!(qty > 0) || pw <= 0 || pl <= 0) { res.notes.push('invalid input'); return res; }
  if (S.w <= 0 || S.l <= 0) { res.notes.push('no usable area'); return res; }

  // 1) remnants first
  const pieceA = pw * pl;
  let need = qty;
  const rUse = [];
  const cand = remnants.filter(r => r.qty > 0).map(r => {
    const s = solve(iu(r.w), iu(r.l), pw, pl, g, rot);
    return { r, n: s.root.n, area: iu(r.w) * iu(r.l), eff: s.root.n * pieceA / (iu(r.w) * iu(r.l)), s };
  }).filter(c => c.n > 0).sort((a, b) => b.eff - a.eff);
  for (const c of cand) {
    if (need <= 0) break;
    let uses = Math.min(c.r.qty, Math.ceil(need / c.n));
    const piecesFrom = Math.min(need, uses * c.n);
    rUse.push({ remnant: c.r, uses, pieces: piecesFrom, per: c.n });
    need -= piecesFrom;
  }

  // 2) candidate layouts on a new sheet
  const sol = solve(S.w, S.l, pw, pl, g, rot);
  res.exact = sol.exact;
  const out = [];
  const seen = new Set();
  const addOpt = tree => {
    if (!tree || tree.n <= 0) return;
    const d = describe(tree, null, S, pw, pl, g, mw, ml);
    const sig = d.n + '|' + d.cuts + '|' + d.maxRemnant + '|' + d.remnantArea + '|' + d.leaves;
    if (seen.has(sig)) return;
    seen.add(sig);
    out.push({ tree, d });
  };
  addOpt(sol.root);
  const g1 = sol.grid(S.w, S.l); addOpt(g1);
  if (sol.exact) {
    const opts = (w, l) => { const o = [sol.f(w, l), ...sol.gridAll(w, l)]; return o.filter((z, i) => z && z.n > 0 && o.findIndex(q => q && q.n === z.n && q.t === z.t && q.r === z.r && q.cols === z.cols && q.rows === z.rows) === i); };
    for (const x of sol.X) { if (x + g >= S.w) break; for (const A of opts(x, S.l)) for (const B of opts(S.w - x - g, S.l)) if (A.n + B.n > 0) addOpt({ n: A.n + B.n, t: 'v', at: x, A, B }); }
    for (const y of sol.Y) { if (y + g >= S.l) break; for (const A of opts(S.w, y)) for (const B of opts(S.w, S.l - y - g)) if (A.n + B.n > 0) addOpt({ n: A.n + B.n, t: 'h', at: y, A, B }); }
  }
  if (!out.length) { res.notes.push('piece does not fit the usable area'); res.remnantsUsed = rUse; return res; }

  const sheetsFor = n => (need > 0 ? Math.ceil(need / n) : 0);
  const maxN = Math.max(...out.map(o => o.d.n));
  const A = out.filter(o => o.d.n === maxN).sort((a, b) => b.d.maxRemnant - a.d.maxRemnant || a.d.cuts - b.d.cuts)[0];
  const SA = sheetsFor(A.d.n);
  const same = out.filter(o => sheetsFor(o.d.n) === SA);

  const evalPlan = (o, variant) => {
    const sheets = sheetsFor(o.d.n);
    let last = null, fullSheets = sheets, remArea = 0, remMax = 0, cuts = 0, remList = [];
    if (sheets > 0) {
      const r = need - (sheets - 1) * o.d.n;
      fullSheets = sheets - 1;
      cuts = o.d.cuts * fullSheets;
      remArea = o.d.remnantArea * fullSheets; remMax = o.d.maxRemnant;
      o.d.usableFree.forEach(f => remList.push({ w: f.w, l: f.l, qty: fullSheets }));
      if (r < o.d.n) {
        last = lastSheet(r, S, pw, pl, g, rot, mw, ml) || o.d;
        cuts += last.cuts; remArea += last.remnantArea; remMax = Math.max(remMax, last.maxRemnant);
        last.usableFree.forEach(f => remList.push({ w: f.w, l: f.l, qty: 1 }));
      } else { fullSheets = sheets; cuts = o.d.cuts * sheets; remArea = o.d.remnantArea * sheets; remList = []; o.d.usableFree.forEach(f => remList.push({ w: f.w, l: f.l, qty: sheets })); }
    }
    const sheetArea = iu(sheet.w) * iu(sheet.l) * sheets;
    const piecesArea = (qty - 0) * pieceA;
    const remPiecesArea = rUse.reduce((a, u) => a + u.pieces * pieceA, 0);
    const usedPiecesFromSheets = need * pieceA;
    const scrap = sheets ? Math.max(0, sheetArea - usedPiecesFromSheets - remArea) : 0;
    const wastePct = sheets ? (scrap / sheetArea) * 100 : 0;
    const remPct = sheets ? (remArea / sheetArea) * 100 : 0;
    return {
      variant, o, sheets, fullSheets, last, perSheet: o.d.n, wastePct, remPct, cuts, remArea, remMax,
      remList, scrap, leaves: o.d.leaves, mixed: o.d.mixed, piecesArea, remPiecesArea
    };
  };

  const plans = [];
  plans.push(evalPlan(A, 'A'));
  const B = same.slice().sort((a, b) => (b.d.remnantArea - a.d.remnantArea) || (a.d.cuts - b.d.cuts))[0];
  plans.push(evalPlan(B, 'B'));
  const C = same.slice().sort((a, b) => (b.d.maxRemnant - a.d.maxRemnant) || (b.d.remnantArea - a.d.remnantArea))[0];
  plans.push(evalPlan(C, 'C'));
  const minCuts = Math.min(...plans.map(x => x.cuts || 1)) || 1;
  for (const x of plans) {
    const ease = 100 / (x.leaves + (x.mixed ? 1 : 0));
    x.score = (wts.w_waste * (100 - x.wastePct) + wts.w_remnant * Math.min(100, x.remPct * 2) + 150 * Math.min(100, (x.o.d.maxRemnant / (S.w * S.l)) * 100 * 3) + wts.w_ease * ease + wts.w_cuts * (100 * minCuts / Math.max(x.cuts, 1))) / 100;
  }
  const dedup = [], sigs = new Set();
  for (const x of plans) {
    const s = x.o.d.n + '|' + x.o.d.cuts + '|' + x.o.d.maxRemnant + '|' + x.o.d.remnantArea + '|' + x.o.d.leaves;
    if (sigs.has(s)) continue;
    sigs.add(s); dedup.push(x);
  }
  const bestScore = Math.max(...dedup.map(x => x.score));
  let recDone = false;
  res.plans = dedup.map(x => ({
    variant: x.variant, is_recommended: (x.score === bestScore && !recDone && (recDone = true)), score: Number(x.score.toFixed(2)),
    sheets_needed: x.sheets, pieces_per_sheet: x.perSheet, waste_pct: Number(x.wastePct.toFixed(2)), remnant_pct: Number(x.remPct.toFixed(2)),
    cuts: x.cuts, exact: sol.exact, remnants_used: rUse.map(u => ({ id: u.remnant.id, code: u.remnant.code, uses: u.uses, pieces: u.pieces })),
    pieces_from_remnants: qty - need,
    layout: {
      sheet: { w: Number(sheet.w), l: Number(sheet.l) }, usable: { x: cm(S.x), y: cm(S.y), w: cm(S.w), l: cm(S.l) }, gripper: Number(p.gripper_cm || 0),
      pieces: x.o.d.pieces.map(q => ({ x: cm(q.x), y: cm(q.y), w: cm(q.w), l: cm(q.l), rot: q.rot })),
      free: x.o.d.free.map(r => ({ x: cm(r.x), y: cm(r.y), w: cm(r.w), l: cm(r.l), usable: r.usable })),
      last: x.last ? { n: x.last.n, pieces: x.last.pieces.map(q => ({ x: cm(q.x), y: cm(q.y), w: cm(q.w), l: cm(q.l), rot: q.rot })), free: x.last.free.map(r => ({ x: cm(r.x), y: cm(r.y), w: cm(r.w), l: cm(r.l), usable: r.usable })) } : null
    },
    remnant_candidates: x.remList.filter(r => r.qty > 0).map(r => ({ w: cm(r.w), l: cm(r.l), qty: r.qty })).reduce((acc, r) => { const k = r.w + 'x' + r.l; const e = acc.find(z => z.k === k); if (e) e.qty += r.qty; else acc.push({ k, w: r.w, l: r.l, qty: r.qty }); return acc; }, [])
  }));
  res.remnantsUsed = rUse.map(u => ({ id: u.remnant.id, code: u.remnant.code, uses: u.uses, pieces: u.pieces, per: u.per }));
  res.piecesNeededFromSheets = need;
  return res;
}
