// =============================================================================
// MARCADORES Y RÓTULOS DEL MAPA (compartido por escritorio y celular)
//   LEMUY.markers.layout(o)   decide qué se ve, dónde y con qué nombre
//   LEMUY.markers.draw(c, o)  dibuja los marcadores; .names(c, o) los rótulos
//   LEMUY.markers.hit(x, y)   qué hay bajo el puntero: lugar, agrupación o localidad
//   LEMUY.markers.list(...)   lista contextual cuando ni acercando se separan
//   LEMUY.roads(c, …)         caminos: grosor según el acercamiento
//
// Cómo decide layout():
//   1. Nivel de detalle: 0 isla, 1 territorio, 2 local, 3 pueblo. Sube en un umbral y
//      baja en otro algo menor, para que nada parpadee al hacer zoom.
//   2. Prioridad: elegido, paradas de la ruta, resultados de un filtro, iglesias UNESCO,
//      accesos, localidades, emblemas, naturaleza y patrimonio, alojar y comer, servicios.
//   3. Choques: se coloca en ese orden. Quien no cabe se corre un poco, se junta en un
//      contador o espera a que haya espacio. Las iglesias UNESCO nunca se juntan.
// El cálculo usa coordenadas del mapa: arrastrar no lo repite, solo cambiar el zoom.
// z = píxeles de pantalla por unidad del mapa de 3600. K = MAP_W / 3600.
// =============================================================================
(function () {
  'use strict';
  const L = window.LEMUY = window.LEMUY || {};
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const SERIF = '"Sanchez", Georgia, serif', SANS = 'Outfit, system-ui, sans-serif', CREAM = '#fdf7e8', INK = '#2f382f', WOOD = '#a9472f';
  const MODE_KEY = 'isladelemuy_places_mode_v1', FADE = 240;

  const MINOR = /^(De|Del|La|El|Y)$/;
  const title = t => t.toLowerCase().replace(/(^|\s)(\S)/g, (m, a, b) => a + b.toUpperCase()).split(' ').map((w, i) => i && MINOR.test(w) ? w.toLowerCase() : w).join(' ');
  const meter = document.createElement('canvas').getContext('2d'), widths = new Map();
  function textW(font, txt) { const k = font + txt; let w = widths.get(k); if (w === undefined) { meter.font = font; w = meter.measureText(txt).width; widths.set(k, w); } return w; }
  if (document.fonts) Promise.all(['400 14px Sanchez', 'italic 400 14px Sanchez', '600 11px Outfit'].map(f => document.fonts.load(f))).then(() => { widths.clear(); M.wake(); }, () => {});

  // Cajas en píxeles, relativas al mapa al zoom del cálculo
  const hits = (a, b, pad) => a[0] < b[2] + pad && a[2] > b[0] - pad && a[1] < b[3] + pad && a[3] > b[1] - pad;

  let level = 0, plan = null, planKey = '', planS = 0;
  const seen = new Map(); // clave -> {e, a, to, h}: aparición, desaparición y realce
  let lastT = 0, ctrl = [], ctrlAt = 0;

  const M = L.markers = {
    items: [], towns: [], hidden: [], busy: false,
    mode: L.store.load(MODE_KEY, 'explorar') === 'todos' ? 'todos' : 'explorar',
    setMode(m) { M.mode = m === 'todos' ? 'todos' : 'explorar'; L.store.save(MODE_KEY, M.mode); planKey = ''; M.wake(); },
    get level() { return level; },
    wake() { planKey = ''; if (L.app) L.app.redraw(); },

    // Umbrales según cuánto ocupa la isla completa en esta pantalla (fit)
    limits(fit) { const a = clamp(fit * 1.5, .2, .46); return [a, clamp(a * 2.1, .5, .86), 1.5]; },
    levelAt(z, fit) {
      const T = M.limits(fit);
      while (level < 3 && z >= T[level]) level++;
      while (level > 0 && z < T[level - 1] * .88) level--;
      return level;
    },
    size(t, lv, o) {
      const small = o.cw < 600;
      if (t.tier === 1) return (small ? [38, 43, 49, 54] : [46, 50, 54, 56])[lv] * (L.isUnescoKey(t.key) ? 1 : .8);
      if (M.mode === 'todos') return t.tier === 2 ? [20, 22, 25, 28][lv] : [15, 16, 18, 20][lv];
      return t.tier === 2 ? (small ? [22, 24, 27, 29] : [24, 26, 28, 30])[lv] : [17, 18, 19, 21][lv];
    },

    // o: {pois, all, isResult(p), focus, labels, streets, shields, scale, z, K, fit, cw, ch, dpr,
    //     selected, hovered, visited, controls(), now}
    layout(o) {
      const lv = M.levelAt(o.z, o.fit), tour = L.tourLayer && L.tourLayer.active;
      const sig = [lv, M.mode, o.sig, o.selected || '', tour ? tour.id + tour.stops.map(p => p.id) : '', o.cw < 600, o.focus ? 1 : 0].join('|');
      const r = planS ? o.scale / planS : 0;
      if (plan && sig === planKey && r > .91 && r < 1.1 && (o.moving || Math.abs(r - 1) < .02)) return plan;
      planKey = sig; planS = o.scale;
      return plan = compute(o, lv, tour);
    },

    // ¿Queda libre este rectángulo de pantalla? (nombres de las aguas)
    free(w2s, box) { return !plan || !plan.boxes.some(b => { const s = w2s(b.ax, b.ay); return hits(box, [s.x + b.r[0], s.y + b.r[1], s.x + b.r[2], s.y + b.r[3]], 2); }); },

    draw(c, o) {
      const P = M.layout(o), live = L.motion.level > 0, dt = lastT ? Math.min(60, o.now - lastT) : 16; lastT = o.now;
      if (o.now - ctrlAt > 500) { ctrl = o.controls ? o.controls() : []; ctrlAt = o.now; }
      const want = new Set();
      P.items.forEach(e => { want.add(e.key); const v = seen.get(e.key); if (v) { v.e = e; v.to = 1; } else seen.set(e.key, { e, a: live ? 0 : 1, to: 1, h: 0 }); });
      M.items = []; M.busy = false; M.towns = [];
      const show = [];
      seen.forEach((v, key) => {
        if (!want.has(key)) v.to = 0;
        if (!live) v.a = v.to; else if (v.a !== v.to) { v.a = clamp(v.a + (v.to ? dt : -dt) / FADE, 0, 1); if (v.a !== v.to) M.busy = true; }
        if (!v.a && !v.to) { seen.delete(key); return; }
        const s = o.w2s(v.e.p.x, v.e.p.y), e = v.e, over = e.p.id === o.hovered && v.to ? 1 : 0;
        if (v.h !== over) { v.h = live ? clamp(v.h + (over ? dt : -dt) / 130, 0, 1) : over; if (v.h !== over) M.busy = true; }
        const x = s.x + e.dx, y = s.y + e.dy;
        if (x < -80 || x > o.cw + 80 || y < -30 || y > o.ch + 90) return;
        // Bajo un control flotante no se ve ni se puede tocar: mejor no asomarse a medias
        const under = !e.sel && ctrl.some(b => x > b[0] - 3 && x < b[2] + 3 && y > b[1] - 3 && y < b[3] + 3);
        if (under) return;
        show.push({ v, e, s, x, y });
        if (v.to) M.items.push({ g: e.g, e, x, y, w: e.w, a: v.a });
      });
      show.sort((a, b) => (a.e.sel ? 1 : 0) - (b.e.sel ? 1 : 0) || b.e.t.tier - a.e.t.tier || a.y - b.y).forEach(q => paint(c, o, q));
    },

    // Rótulos de localidades, calles, escudos de caminos y nombres de lugares
    names(c, o) {
      const P = plan; if (!P) return;
      c.save(); c.lineJoin = 'round'; c.textBaseline = 'middle';
      P.streets.forEach(s => {
        const q = o.w2s(s.x, s.y); if (q.x < -120 || q.x > o.cw + 120 || q.y < -60 || q.y > o.ch + 60) return;
        c.save(); c.translate(q.x + s.dx, q.y + s.dy); c.rotate(s.ang); c.textAlign = 'center'; c.font = s.font;
        c.lineWidth = 3.2; c.strokeStyle = 'rgba(253,247,232,.92)'; c.fillStyle = '#4b4031'; c.strokeText(s.text, 0, 0); c.fillText(s.text, 0, 0); c.restore();
      });
      P.shields.forEach(s => {
        const q = o.w2s(s.x, s.y); if (q.x < -40 || q.x > o.cw + 40 || q.y < -20 || q.y > o.ch + 20) return;
        c.font = s.font; c.textAlign = 'center'; c.beginPath(); c.roundRect(q.x - s.w / 2, q.y - 7.5, s.w, 15, 4);
        c.fillStyle = 'rgba(253,247,232,.94)'; c.fill(); c.lineWidth = 1; c.strokeStyle = 'rgba(75,64,49,.6)'; c.stroke(); c.fillStyle = '#4b4031'; c.fillText(s.text, q.x, q.y + .5);
      });
      P.items.forEach(e => {
        if (!e.name) return;
        const v = seen.get(e.key), q = o.w2s(e.p.x, e.p.y), n = e.name; if (!v || q.x < -160 || q.x > o.cw + 160 || q.y < -60 || q.y > o.ch + 60) return;
        c.globalAlpha = v.a * (e.dim ? .55 : 1); c.font = n.font; c.textAlign = n.al; c.lineWidth = 3.2; c.strokeStyle = 'rgba(253,247,232,.94)'; c.fillStyle = INK;
        n.lines.forEach((t, i) => { const y = q.y + e.dy + n.dy + i * 12.5; c.strokeText(t, q.x + e.dx + n.dx, y); c.fillText(t, q.x + e.dx + n.dx, y); });
      });
      c.globalAlpha = 1; c.textAlign = 'center';
      P.towns.forEach(n => {
        const q = o.w2s(n.lb.x, n.lb.y); let x = q.x + n.dx; const y = q.y + n.dy, h = n.w / 2 + 6;
        if (q.x < -40 || q.x > o.cw + 40 || y < -20 || y > o.ch + 20) return;
        x = clamp(x, h, Math.max(h, o.cw - h));
        c.font = n.font; c.lineWidth = 3.4; c.strokeStyle = 'rgba(28,38,32,.82)'; c.fillStyle = n.main ? '#fffaf0' : '#efe8d6';
        c.strokeText(n.text, x, y); c.fillText(n.text, x, y);
        if (n.town && o.hoverTown === n.town.sector) { c.beginPath(); c.moveTo(x - n.w / 2, y + n.sz * .68); c.lineTo(x + n.w / 2, y + n.sz * .68); c.lineWidth = 1.6; c.strokeStyle = '#fffaf0'; c.stroke(); }
        if (n.town) M.towns.push({ town: n.town, name: n.text, x, y, w: n.w, h: n.sz });
      });
      c.restore();
    },

    // {poi, group, expand} o {town, name}. expand: el toque abre la agrupación
    hit(x, y, finger) {
      let best = null, bd = Infinity;
      for (const it of M.items) {
        const t = it.e.t, art = t.tier === 1, min = finger ? 22 : 12, r = Math.max(min, it.w * (art ? .44 : .62));
        const cy = it.y - (art ? it.w * .36 : t.tier === 2 && !it.e.disc ? it.w * .3 : 0), d = Math.hypot(x - it.x, y - cy);
        if (d < r && d / r < bd) { bd = d / r; best = it; }
      }
      const tw = M.towns.find(n => Math.abs(x - n.x) < n.w / 2 + (finger ? 8 : 4) && Math.abs(y - n.y) < n.h * .6 + (finger ? 9 : 3));
      if (tw && !(best && bd < .6)) return { town: tw.town, name: tw.name, x: tw.x, y: tw.y - tw.h * .7 };
      return best && { poi: best.g.p, group: best.g, expand: best.g.n > 1, x: best.x, y: best.y - best.w * (best.e.t.tier === 1 ? .85 : .75) };
    },
    label(g) { const n = g.all.slice(0, 3).map(p => short(p.name)); return `${g.n} lugares: ${n.join(', ')}${g.n > 3 ? '…' : ''}`; },
    // ¿Se separan al acercar hasta maxScale? Si no, conviene la lista
    splits(g, maxScale) { let d = 0; g.all.forEach(a => g.all.forEach(b => { d = Math.max(d, Math.hypot(a.x - b.x, a.y - b.y)); })); return d * maxScale > 60; },

    list(host, hit, pick) {
      M.closeList();
      const box = document.createElement('div'); box.className = 'mk-list'; box.id = 'mkList'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', `${hit.group.n} lugares aquí`);
      const esc = L.util.esc;
      box.innerHTML = `<p>${hit.group.n} lugares aquí<button type="button" aria-label="Cerrar">×</button></p><ul>${hit.group.all.map(p => `<li><button type="button" data-id="${esc(p.id)}">${L.picto.svg(p, 32)}<span>${esc(p.name)}</span></button></li>`).join('')}</ul>`;
      host.appendChild(box);
      const W = host.clientWidth, H = host.clientHeight, w = box.offsetWidth, h = box.offsetHeight;
      box.style.left = clamp(hit.x - w / 2, 10, Math.max(10, W - w - 10)) + 'px';
      box.style.top = clamp(hit.y - h - 8 > 70 ? hit.y - h - 8 : hit.y + 36, 10, Math.max(10, H - h - 90)) + 'px';
      box.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) pick(b.dataset.id); if (b || e.target.closest('p button')) M.closeList(); });
      box.addEventListener('keydown', e => { if (e.key === 'Escape') M.closeList(); });
      box.querySelector('[data-id]').focus({ preventScroll: true });
    },
    closeList() { const b = document.getElementById('mkList'); if (b) b.remove(); }
  };
  L.isUnescoKey = k => k === 'ichuac' || k === 'aldachildo' || k === 'detif';
  const short = n => n.replace(/\s*\((UNESCO|Isla Lemuy|Transportes Puelche|Punta Bruja|Jardín[^)]*|Plaza[^)]*)\)/gi, '').replace(/^Ilustre /, '').replace(/^Iglesia (Natividad de María|Jesús Nazareno|Santiago Apóstol) de /, 'Iglesia de ').replace(/^Rampa Transbordador /, 'Rampa ').trim();

  // --------------------------------------------------------- cálculo del plano
  function compute(o, lv, tour) {
    const S = o.scale, gap = o.cw < 500 ? 3 : o.cw < 1000 ? 4 : 5, all = M.mode === 'todos', items = [], boxes = [];
    const stops = new Set(tour ? tour.stops.map(p => p.id) : []), have = new Set(o.pois.map(p => p.id));
    // Las iglesias y los accesos quedan como referencia aunque el filtro no los incluya
    const extra = o.all.filter(p => !have.has(p.id) && (p.id === o.selected || stops.has(p.id) || L.picto.of(p).tier === 1 || p.id === 'c_fer1' || p.id === 'c_fer_huicha'));
    const add = (ax, ay, r, kind, e) => { const b = { ax, ay, r, kind, e, q: [ax * S + r[0], ay * S + r[1], ax * S + r[2], ay * S + r[3]] }; boxes.push(b); return b; };
    const clash = (ax, ay, r, pad) => { const q = [ax * S + r[0], ay * S + r[1], ax * S + r[2], ay * S + r[3]]; return boxes.filter(b => hits(q, b.q, pad)); };
    const shape = (t, w) => t.tier === 1 ? [-w * .4, -w * .84, w * .42, w * .12] : t.tier === 2 ? [-w / 2, -w * .82, w / 2, w * .18] : [-w / 2, -w / 2, w / 2, w / 2];

    const cand = [];
    const consider = (p, ctx) => {
      const t = L.picto.of(p), sel = p.id === o.selected, stop = stops.has(p.id), res = !ctx && o.isResult(p);
      if (!(sel || stop || res || all || ctx || t.level <= lv)) return;
      const unesco = L.isUnesco(p), ramp = p.id === 'c_fer1' || p.id === 'c_fer_huicha', own = L.photos && L.photos.byPlace[p.id];
      const rank = unesco ? 0 : sel ? 1 : stop ? 2 : res ? 3 : ramp ? 4 : t.tier === 1 || p.isCustom ? 6 : t.highlight ? 6.5 : t.tier === 2 ? 7 : t.family === 'gastronomia' || t.family === 'alojamiento' ? 8 : t.family === 'emergencias' ? 9 : 10;
      cand.push({ p, t, sel, stop, res, unesco, ramp, rank: rank + (own && !own[2] ? 0 : .2) + (p.sensitive ? .3 : 0), dim: o.focus && !(sel || stop || res) });
    };
    o.pois.forEach(p => consider(p, false)); extra.forEach(p => consider(p, true));
    cand.sort((a, b) => a.rank - b.rank || a.p.y - b.p.y);

    // Muelles donde se dibujan las barcazas
    (o.docks || []).forEach(d => add(d.x, d.y, [-17, -12, 17, 13], 'boat'));
    const towns = o.labels.filter(b => b.kind !== 'water').map(lb => {
      const town = L.mapLevels.towns.find(t => t.text === lb.text), at = town ? town.level || 0 : lb.minZoom > .6 ? 2 : 1;
      return { lb, town, at, main: !!town && !town.level };
    });
    // Primero las localidades con iglesia UNESCO: su nombre tiene un lugar fijo, al pie
    const host = n => n.town && items.some(e => e.g.unesco && e.p.region === n.town.sector) ? 0 : 1;
    const doneTowns = [];
    const placeTown = n => {
      if (n.at > lv && !(o.focus && n.main)) return;
      const small = o.cw < 600, sz = n.main ? clamp((small ? 12.5 : 14) + o.z * 2.2, 12.5, 18) : small ? 11 : 12, text = title(n.lb.text), font = `400 ${sz}px ${SERIF}`, w = textW(font, text);
      const X = n.lb.x * S, Y = n.lb.y * S, box = (dx, dy) => [dx - w / 2 - 2, dy - sz * .55, dx + w / 2 + 2, dy + sz * .6];
      const opts = [];
      // Junto a una iglesia o figura grande, el nombre va a sus pies
      items.forEach(e => { if (e.t.tier !== 1 || !n.town || e.p.region !== n.town.sector) return; const ex = e.p.x * S - X, ey = e.p.y * S - Y; if (Math.hypot(ex, ey) < e.w * 1.15) opts.push([ex, ey + e.w * .12 + sz * .8 + 2], [ex, ey - e.w * .84 - sz * .7], [ex - e.w * .5 - w / 2, ey - e.w * .2], [ex + e.w * .5 + w / 2, ey - e.w * .2]); });
      opts.push([0, sz * .6], [0, -sz], [0, sz * 2.1], [w / 2 + 16, 0], [-w / 2 - 16, 0], [0, -sz * 2.5], [0, sz * 3.4], [w / 2 + 26, sz * 1.4], [-w / 2 - 26, sz * 1.4]);
      const hit = opts.find(([dx, dy]) => !clash(n.lb.x, n.lb.y, box(dx, dy), 1).length);
      if (!hit) return;
      add(n.lb.x, n.lb.y, box(...hit), 'town');
      doneTowns.push({ lb: n.lb, town: n.town, main: n.main, text, font, w, sz, dx: hit[0], dy: hit[1] });
    };

    const put = (d, w, dx, dy) => {
      const e = { key: d.p.id, p: d.p, t: d.t, w, dx, dy, sel: d.sel, dim: d.dim, res: d.res || d.stop, g: { p: d.p, all: [d.p], n: 1, unesco: d.unesco, solo: true } };
      const r = shape(d.t, w); e.box = add(d.p.x, d.p.y, [r[0] + dx, r[1] + dy, r[2] + dx, r[3] + dy], 'poi', e);
      items.push(e); return e;
    };
    const join = (e, d) => {
      e.g.all.push(d.p); e.g.n++; e.g.solo = false; e.disc = true; e.key = 'g' + e.p.id; e.w = Math.max(20, e.g.n > 9 ? 23 : 21);
      e.box.r = [e.dx - e.w / 2, e.dy - e.w / 2, e.dx + e.w / 2, e.dy + e.w / 2];
      if (L.picto.of(d.p).family !== e.t.family) e.mixed = true;
    };
    let townsDone = false;
    const placeTowns = main => towns.filter(n => n.main === main).sort((a, b) => host(a) - host(b)).forEach(placeTown);
    let minorDone = false;
    M.hidden = [];
    cand.forEach(d => {
      if (!townsDone && d.rank >= 6) { placeTowns(true); townsDone = true; }
      if (!minorDone && d.rank >= 8) { placeTowns(false); minorDone = true; }
      const w = M.size(d.t, lv, o) * (d.sel ? 1.15 : 1), r = shape(d.t, w), at = d.p;
      let dx = 0, dy = 0;
      if (d.ramp && o.docks) { // el símbolo de la rampa va en tierra, detrás de la nave
        const me = o.docks[d.p.id === 'c_fer1' ? 0 : 1], other = o.docks[d.p.id === 'c_fer1' ? 1 : 0], ax = me.x - other.x, ay = me.y - other.y, n = Math.hypot(ax, ay) || 1;
        dx = me.x * S - at.x * S + ax / n * 27; dy = me.y * S - at.y * S + ay / n * 27;
      }
      const moved = (x, y) => [r[0] + x, r[1] + y, r[2] + x, r[3] + y];
      let bad = clash(at.x, at.y, moved(dx, dy), gap);
      if (d.unesco || d.sel && !bad.some(b => b.e && b.e.unesco)) return put(d, w, dx, dy);
      if (!bad.length) return put(d, w, dx, dy);
      const strong = d.sel || d.stop || d.res;
      // 1. Se junta con otro marcador del mismo grupo de interés
      const canJoin = (lv >= 2 || all || d.res) && !d.sel && !d.stop && d.t.tier !== 1 && !d.ramp;
      const mate = (reach) => {
        let best = null, bd = Infinity;
        for (const b of reach ? boxes : bad) { const e = b.e; if (!e || e.t.tier === 1 || e.sel || e.stop || e.g.p.id === 'c_fer1' || e.g.p.id === 'c_fer_huicha' || !!e.res !== !!d.res) continue;
          if (e.t.tier === 2 && !e.disc && !d.res && !all && d.t.tier === 3) continue; // un servicio no convierte un atractivo en contador
          const q = Math.hypot((e.p.x - at.x) * S + e.dx, (e.p.y - at.y) * S + e.dy); if (q < bd && q < (reach || 1e9)) { bd = q; best = e; } }
        return best;
      };
      if (canJoin) { const e = mate(0); if (e) return join(e, d); }
      // 2. Se corre a un costado, con una línea fina hasta su lugar real
      if (strong || lv === 3 || all || d.rank < 7) {
        const tries = [];
        bad.forEach(b => { const q = b.q, X = at.x * S, Y = at.y * S; tries.push([q[2] - X - r[0] + gap + .5, dy], [q[0] - X - r[2] - gap - .5, dy], [dx, q[3] - Y - r[1] + gap + .5], [dx, q[1] - Y - r[3] - gap - .5]); });
        const ok = tries.filter(([x, y]) => Math.hypot(x - dx, y - dy) < (strong ? 90 : lv === 3 || all ? 34 : 22) && !clash(at.x, at.y, moved(x, y), gap).length).sort((a, b) => Math.hypot(...a) - Math.hypot(...b))[0];
        if (ok) return put(d, w, ok[0], ok[1]);
      }
      // 3. Se suma al contador más cercano, o espera a que haya espacio
      if (canJoin) { const e = mate(lv === 3 ? 70 : 46); if (e) return join(e, d); }
      if (d.sel || d.stop) return put(d, w, dx, dy);
      M.hidden.push(d.p);
    });
    if (!townsDone) placeTowns(true);
    if (!minorDone) placeTowns(false);
    boxes.forEach(b => { b.q = [b.ax * S + b.r[0], b.ay * S + b.r[1], b.ax * S + b.r[2], b.ay * S + b.r[3]]; });

    // Calles: cada nombre se desliza por su calle hasta encontrar un tramo libre
    const streets = [], shields = [];
    if (lv === 3 && o.z >= 1.55) (o.streets || []).forEach(([text, x, y, a0]) => {
      let ang = a0; if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI;
      const font = `600 ${clamp(9.5 + o.z * .5, 10.5, 13)}px ${SANS}`, w = textW(font, text), ca = Math.cos(ang), sa = Math.sin(ang);
      const parts = (dx, dy) => { const n = Math.max(2, Math.ceil(w / 14)); return [...Array(n + 1)].map((_, i) => { const t = (i / n - .5) * w; return [dx + ca * t - 6, dy + sa * t - 6, dx + ca * t + 6, dy + sa * t + 6]; }); };
      for (const k of [0, 30, -30, 60, -60, 95, -95]) for (const off of [-9, 9]) {
        const dx = ca * k - sa * off, dy = sa * k + ca * off, ps = parts(dx, dy);
        if (ps.some(q => clash(x, y, q, 0).length)) continue;
        ps.forEach(q => add(x, y, q, 'street')); streets.push({ text, x, y, dx, dy, ang, font }); return;
      }
    });
    if (o.z >= .7) (o.shields || []).forEach(([text, x, y]) => {
      const font = `600 10px ${SANS}`, w = textW(font, text) + 10, r = [-w / 2, -8, w / 2, 8];
      if (!clash(x, y, r, 2).length) { add(x, y, r, 'shield'); shields.push({ text, x, y, w, font }); }
    });
    // Nombres de lugares, solo donde sobra espacio
    items.forEach(e => {
      if (e.disc || e.dim) return;
      if (!(e.sel || e.res && (o.z > .2 || e.t.tier < 3) || lv === 3 && o.z > 2 || e.t.tier === 1 && lv >= 2 && !L.isUnesco(e.p))) return;
      const font = `600 11px ${SANS}`, lines = wrap(short(e.p.name), font, 118), w = Math.max(...lines.map(t => textW(font, t))), h = lines.length * 12.5, b = e.box.r, my = (b[1] + b[3]) / 2, mx = (b[0] + b[2]) / 2;
      const spots = [['left', b[2] + 4, my], ['right', b[0] - 4, my], ['center', mx, b[3] + 4 + h / 2], ['center', mx, b[1] - 3 - h / 2]];
      for (const [al, x, y] of spots) {
        const x0 = al === 'left' ? x : al === 'right' ? x - w : x - w / 2, r = [x0, y - h / 2, x0 + w, y + h / 2];
        if (clash(e.p.x, e.p.y, r, 1).some(k => k.e !== e)) continue;
        add(e.p.x, e.p.y, r, 'name'); e.name = { al, dx: x - e.dx, dy: y - e.dy - h / 2 + 6.5, lines, font }; break;
      }
    });
    return { items, boxes, towns: doneTowns, streets, shields, level: lv };
  }
  function wrap(t, font, max) {
    const out = ['']; t.split(' ').forEach(w => { const l = out[out.length - 1], n = l ? l + ' ' + w : w; if (!l || textW(font, n) <= max) out[out.length - 1] = n; else out.push(w); });
    if (out.length > 2) { out.length = 2; out[1] = out[1].replace(/ (de|del|la|el|y)$/i, '') + '…'; }
    return out;
  }

  // --------------------------------------------------------------- dibujo
  function paint(c, o, { v, e, s, x, y }) {
    const ease = 1 - (1 - v.a) * (1 - v.a), w = e.w * (.82 + .18 * ease) * (1 + .12 * v.h);
    c.save(); c.globalAlpha = ease * (e.dim && !v.h ? .5 : 1);
    if (Math.hypot(e.dx, e.dy) > 22 && e.p.id !== 'c_fer1' && e.p.id !== 'c_fer_huicha') { // corrido: marca su punto exacto
      c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(x, y); c.strokeStyle = CREAM; c.lineWidth = 2.6; c.stroke(); c.strokeStyle = e.t.color || INK; c.lineWidth = 1; c.stroke();
      c.beginPath(); c.arc(s.x, s.y, 2.6, 0, TAU); c.fillStyle = e.t.color || INK; c.fill(); c.lineWidth = 1.2; c.strokeStyle = CREAM; c.stroke();
    }
    if (e.disc) {
      const col = e.mixed ? '#5d665f' : e.t.color;
      c.beginPath(); c.arc(x, y, w / 2, 0, TAU); c.fillStyle = CREAM; c.fill(); c.lineWidth = 1.6; c.strokeStyle = col; c.stroke();
      c.font = '600 11.5px ' + SANS; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(e.g.n, x, y + .8);
    } else if (e.t.art) {
      if (e.sel) ring(c, x, y, w * .6, 'rgba(253,247,232,.75)', WOOD); else if (e.g.unesco) ring(c, x, y, w * .5, null, '#d9a441');
      if (!L.illus.draw(c, e.t.key, x, y, w, o.dpr)) dot(c, x, y, e);
    } else {
      const cy = e.t.tier === 2 ? y - w * .32 : y;
      if (e.sel) { c.beginPath(); c.arc(x, cy, w * .5 + 8, 0, TAU); c.fillStyle = CREAM; c.fill(); c.lineWidth = 2; c.strokeStyle = WOOD; c.stroke(); }
      const spr = L.picto.sprite(e.t.key, e.t.color, e.w * o.dpr);
      if (spr) { const W = w * spr.k; c.drawImage(spr, x - W / 2, cy - W / 2, W, W); } else dot(c, x, cy, e);
      if (o.visited.has(e.p.id)) seal(c, x + w * .5, cy + w * .42);
    }
    c.restore();
  }
  function dot(c, x, y, e) { c.beginPath(); c.arc(x, y, 3.5, 0, TAU); c.fillStyle = e.t.color || CREAM; c.fill(); }
  function ring(c, x, y, r, fill, line) { c.beginPath(); c.ellipse(x, y, r, r * .5, 0, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } c.lineWidth = 2; c.strokeStyle = line; c.stroke(); }
  function seal(c, x, y) { // timbre de visitado, pequeño y a un costado
    const r = 5; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = WOOD; c.fill(); c.lineWidth = 1.1; c.strokeStyle = CREAM; c.stroke();
    c.beginPath(); c.moveTo(x - r * .42, y + r * .02); c.lineTo(x - r * .08, y + r * .36); c.lineTo(x + r * .46, y - r * .32); c.lineWidth = 1.3; c.lineCap = 'round'; c.stroke();
  }

  // ------------------------------------------------------- nombres de las aguas
  L.waterLabels = function (c, labels, w2s, o) {
    c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
    const small = o.cw < 600; c.font = `italic 400 ${small ? 11.5 : 13}px ${SERIF}`; c.fillStyle = 'rgba(226,240,236,.72)';
    if ('letterSpacing' in c) c.letterSpacing = small ? '1.5px' : '3px';
    labels.forEach(lb => {
      if (lb.kind !== 'water') return;
      const s = w2s(lb.x, lb.y), t = title(lb.text), h = c.measureText(t).width / 2 + 6;
      if (s.x < 0 || s.x > o.cw || s.y < -20 || s.y > o.ch + 20) return;
      const x = clamp(s.x, h, Math.max(h, o.cw - h));
      if (Math.abs(x - s.x) >= o.cw * .07) return;
      // Si el eclipse ocupa ese sitio, el nombre se corre arriba o abajo
      const k = L.eclipseMap && L.eclipseMap.covers([x - h, s.y - 8, x + h, s.y + 8]) ? L.eclipseMap.box() : null;
      const y = [s.y].concat(k ? [k[1] - 30, k[3] + 26] : []).find(v => Math.abs(v - s.y) < 130 && v > 70 && v < o.ch - 16 && !(k && L.eclipseMap.covers([x - h, v - 8, x + h, v + 8])) && M.free(w2s, [x - h, v - 8, x + h, v + 8]));
      if (y !== undefined) c.fillText(t, x, y);
    });
    c.restore();
  };

  // ------------------------------------------------------------- isla completa
  // Encuadre a partir de la costa real. pad: espacio que ocupan barras, controles y márgenes.
  // Incluye el canal y la rampa de Huicha si la isla no se achica demasiado.
  L.isleFit = function (coast, ferry, cw, ch, pad) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < coast.length; i += 2) { x0 = Math.min(x0, coast[i]); x1 = Math.max(x1, coast[i]); y0 = Math.min(y0, coast[i + 1]); y1 = Math.max(y1, coast[i + 1]); }
    const w = Math.max(80, cw - pad.left - pad.right), h = Math.max(80, ch - pad.top - pad.bottom);
    const fit = x => Math.min(w / (x1 - x), h / (y1 - y0)), hx = ferry[0] - (x1 - x0) * .035;
    const left = fit(hx) > fit(x0) * .84 ? hx : x0, z = fit(left);
    return { x: (left + x1) / 2 + (pad.right - pad.left) / 2 / z, y: (y0 + y1) / 2 + (pad.bottom - pad.top) / 2 / z, z };
  };

  // -------------------------------------------------------------------- caminos
  // Mismo trazado de siempre; solo cambia cómo se pinta. Grosores en píxeles de pantalla.
  //                 z:  .12  .3   1    3    10
  const ROAD_Z = [.12, .3, 1, 3, 10], ROAD = [[1.8, 2.5, 4, 6.4, 9], [.9, 1.2, 2.2, 4.2, 6.2], [0, .6, 1.4, 3, 4.6], [0, 0, 1, 1.5, 2]];
  function roadPx(k, z) {
    let i = 0; while (i < 3 && z > ROAD_Z[i + 1]) i++;
    const t = clamp(Math.log(z / ROAD_Z[i]) / Math.log(ROAD_Z[i + 1] / ROAD_Z[i]), 0, 1);
    return lerp(ROAD[k][i], ROAD[k][i + 1], t);
  }
  // c ya está escalado: un píxel de pantalla mide 1 / scale
  L.roads = function (c, paths, z, scale) {
    const u = 1 / scale; c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    if (z >= .55) { // senderos y huellas: discontinuos, sin contorno
      c.globalAlpha = clamp((z - .5) * 2, 0, .9); c.strokeStyle = '#efe2bd'; c.lineWidth = roadPx(3, z) * u; c.setLineDash([5 * u, 4 * u]); c.stroke(paths[3]); c.setLineDash([]); c.globalAlpha = 1;
    }
    const line = (k, edge, fill, more) => { const w = roadPx(k, z); c.strokeStyle = edge; c.lineWidth = (w + more) * u; c.stroke(paths[k]); c.strokeStyle = fill; c.lineWidth = w * u; c.stroke(paths[k]); };
    if (z >= .38) { c.globalAlpha = clamp((z - .3) * 3, 0, 1); line(2, 'rgba(92,82,60,.38)', '#efe6cf', 1.2); c.globalAlpha = 1; }
    line(1, 'rgba(86,76,56,.42)', '#f4ecd8', 1.3);
    line(0, 'rgba(78,66,46,.62)', '#fbf4e3', 1.9);
    c.restore();
  };
})();
