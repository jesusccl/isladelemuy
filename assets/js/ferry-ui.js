// =============================================================================
// PANEL DE BARCAZAS (compartido por escritorio y celular)
// Todo sale de LEMUY.ferry (assets/data/ferry.js). Reglas de presentación:
// - Los horarios son PROGRAMADOS: se rotulan así y nunca como "en vivo".
// - La ubicación de las naves en el mapa es una POSICIÓN ESTIMADA según horario.
// - Los avisos de suspensión solo aparecen si existen en ferry.notices (fuente
//   oficial con enlace y fecha).
// - Hora de referencia: America/Santiago (la entrega cada página en clk).
// =============================================================================
(function (L) {
  'use strict';
  const F = L.ferry;
  const esc = L.util.esc;
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  function hm(min) {
    const m = ((Math.round(min) % 1440) + 1440) % 1440;
    return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  }
  function wait(min) {
    const m = Math.max(0, Math.round(min));
    if (m < 1) return 'ahora';
    if (m < 60) return 'en ' + m + ' min';
    const h = Math.floor(m / 60), r = m % 60;
    return 'en ' + h + ' h' + (r ? ' ' + r + ' min' : '');
  }
  function shortWait(min) {
    const m = Math.max(0, Math.round(min));
    if (m < 1) return 'ahora';
    if (m < 60) return m + ' min';
    return Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0');
  }
  // "2026-01" o "2026-01-15" -> "enero de 2026" / "15 de enero de 2026"
  function fecha(s) {
    if (!s) return '';
    const p = String(s).split('-').map(Number);
    if (p.length >= 3 && p[2]) return p[2] + ' de ' + MESES[p[1] - 1] + ' de ' + p[0];
    if (p.length >= 2) return MESES[p[1] - 1] + ' de ' + p[0];
    return String(p[0]);
  }
  function host(url) { try { return new URL(url).hostname.replace(/^www\./, ''); } catch (_) { return url; } }

  // Avisos oficiales vigentes (si "until" ya pasó, no se muestra).
  function activeNotices(now) {
    const t = (now || new Date()).getTime();
    return (F.notices || []).filter(n => n && n.source && (!n.until || new Date(n.until).getTime() > t));
  }

  function summary(minNow) {
    const a = L.ferryUtil.nextDepartures('lemuy', minNow, 1)[0];
    const b = L.ferryUtil.nextDepartures('chiloe', minNow, 1)[0];
    return {
      lemuy: a, chiloe: b,
      text: (a ? F.directions.lemuy.short + ' ' + shortWait(a.wait) : '') + (a && b ? ' · ' : '') + (b ? F.directions.chiloe.short + ' ' + shortWait(b.wait) : '')
    };
  }

  function dirCard(key, minNow) {
    const d = F.directions[key];
    const list = L.ferryUtil.nextDepartures(key, minNow, 4);
    const first = list[0];
    const next = list.slice(1);
    return `
      <section class="fy-dir fy-dir-${key}" aria-label="${esc(d.subtitle)}: ${esc(d.title)}">
        <div class="fy-dir-h"><span class="fy-dir-t">${esc(d.subtitle)}</span><span class="fy-dir-s">${esc(d.title)}</span></div>
        ${first ? `
        <div class="fy-next">
          <span class="fy-time">${hm(first.t)}</span>
          <span class="fy-wait">${wait(first.wait)}</span>
        </div>
        <div class="fy-nave">${esc(first.nave.label)} · programada</div>
        <ol class="fy-list" aria-label="Siguientes salidas programadas">
          ${next.map(x => `<li><span>${hm(x.t)}</span><small>${esc(x.nave.label)}</small></li>`).join('')}
        </ol>` : '<p class="fy-muted">Sin salidas programadas en las próximas 24 horas.</p>'}
      </section>`;
  }

  function fleetHtml(states, onNave) {
    if (!states || !states.length) return '';
    return `
      <div class="fy-sec">
        <div class="fy-sec-h"><span>Naves según horario</span><span class="fy-tag">posición estimada</span></div>
        <div class="fy-fleet">
          ${states.map((st, i) => {
            const n = F.naves[i];
            const label = st.isLive ? 'Señal AIS' : (st.shortStatus || '');
            return `<button type="button" class="fy-boat" data-nave="${i}" onclick="${onNave}(${i})">
                <span class="fy-boat-n"><span><b>${esc(n ? n.label : 'Nave ' + (i + 1))}</b> · ${esc(st.boat.name.replace(/^Barcaza\s+/i, ''))}</span><small>${esc(n ? n.hours : '')}</small></span>
                <span class="fy-boat-s${st.resting ? ' is-rest' : (st.docked ? '' : ' is-move')}">${esc(label)}</span>
              </button>`;
          }).join('')}
        </div>
        <p class="fy-muted">La ubicación de cada barcaza en el mapa se calcula a partir del horario programado. No es seguimiento GPS.</p>
      </div>`;
  }

  function tariffsHtml() {
    const T = F.tariffs;
    return `
      <details class="fy-sec fy-tar">
        <summary><span>Tarifas por cruce</span><span class="fy-tag">${T.status === 'vigente' ? 'vigentes' : 'referenciales'}</span></summary>
        <ul class="fy-tlist">
          ${L.ferryUtil.tariffRows().map(t => `<li${t.highlight ? ' class="is-hl"' : ''}><span>${esc(t.label)}</span><b${t.price === 'Gratis' ? ' class="is-free"' : ''}>${esc(t.price)}</b></li>`).join('')}
        </ul>
        <p class="fy-muted">${esc(T.note || '')} Revisado: ${esc(fecha(T.verifiedAt))}. Fuente: <a href="${esc(T.source)}" target="_blank" rel="noopener noreferrer">${esc(host(T.source))}</a>.</p>
      </details>`;
  }

  function noticesHtml() {
    const ns = activeNotices();
    if (!ns.length) return '';
    return ns.map(n => `
      <div class="fy-notice" role="alert">
        <b>${esc(n.title || 'Aviso del servicio')}</b>
        ${n.text ? `<p>${esc(n.text)}</p>` : ''}
        <small>Fuente: <a href="${esc(n.source)}" target="_blank" rel="noopener noreferrer">${esc(n.sourceName || host(n.source))}</a>${n.date ? ' · ' + esc(fecha(n.date)) : ''}</small>
      </div>`).join('');
  }

  // opts: { clk: {label, minFloat}, states, onNave: 'nombreFuncionGlobal', onCenter: 'nombreFuncionGlobal' }
  function render(el, opts) {
    if (!el) return;
    const minNow = opts.clk.minFloat;
    const S = F.schedule, O = F.operator;
    const open = el.querySelector('details.fy-tar')?.open;
    el.innerHTML = `
      ${noticesHtml()}
      <div class="fy-status">
        <span class="fy-chip">Horario programado</span>
        <span class="fy-clock">Hora de Chile ${esc(opts.clk.label)}</span>
      </div>
      <div class="fy-dirs">${dirCard('lemuy', minNow)}${dirCard('chiloe', minNow)}</div>
      <p class="fy-muted">${esc(F.crossingNote)} ${esc(F.service)}</p>
      ${fleetHtml(opts.states, opts.onNave)}
      ${tariffsHtml()}
      <div class="fy-actions">
        ${opts.onCenter ? `<button type="button" class="fy-btn" onclick="${opts.onCenter}()">Ver el Canal de Yal</button>` : ''}
        <a class="fy-btn" href="tel:${esc(O.phone.replace(/\s/g, ''))}">Llamar ${esc(O.phone)}</a>
        <a class="fy-btn fy-btn-wide" href="${esc(O.web)}" target="_blank" rel="noopener noreferrer">Horario oficial en ${esc(host(O.web))} ↗</a>
      </div>
      <p class="fy-foot">${esc(S.note)}<br>${esc(S.label)} · revisado ${esc(fecha(S.verifiedAt))} · operador ${esc(O.name)}.</p>`;
    if (open) { const d = el.querySelector('details.fy-tar'); if (d) d.open = true; }
  }

  // Texto para la ficha de una barcaza (nunca afirma que está operando).
  function boatText(st, minNow) {
    const s = summary(minNow);
    return {
      category: st.isLive ? 'Señal AIS' : 'Posición estimada según horario',
      desc: `${st.boat.capacity}. Opera para ${F.operator.name} en el Canal de Yal. La posición que ves en el mapa es una estimación calculada con el horario programado, no un seguimiento GPS.`,
      next: `Próximas salidas programadas: ${F.directions.lemuy.short} ${s.lemuy ? hm(s.lemuy.t) + ' (' + wait(s.lemuy.wait) + ')' : '—'} · ${F.directions.chiloe.short} ${s.chiloe ? hm(s.chiloe.t) + ' (' + wait(s.chiloe.wait) + ')' : '—'}`,
      contact: `${F.operator.name}: ${F.operator.phone} · horario sujeto a clima`
    };
  }

  L.ferryUI = { render, summary, boatText, hm, wait, shortWait, fecha, activeNotices };
})(window.LEMUY);
