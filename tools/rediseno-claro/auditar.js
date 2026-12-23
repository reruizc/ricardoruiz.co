/* Auditoría del estilo claro: se carga en la vista previa y deja window.auditaClaro(doc).
   Lista textos que no se leen (contraste bajo contra su fondo real), bloques que siguen oscuros,
   letras que no son Elza y desbordes. Solo lee; no cambia la página. */
window.auditaClaro = function (doc, opts) {
  doc = doc || document; opts = opts || {};
  const win = doc.defaultView, min = opts.min || 2.6;
  const rgba = s => { const m = /rgba?\(([^)]+)\)/.exec(s || ''); if (!m) return null; const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const sobre = (a, b) => { const al = a[3]; return [a[0] * al + b[0] * (1 - al), a[1] * al + b[1] * (1 - al), a[2] * al + b[2] * (1 - al), 1]; };
  const fondo = el => {
    const pila = []; let e = el, img = false;
    while (e && e.nodeType === 1) {
      const cs = win.getComputedStyle(e), c = rgba(cs.backgroundColor);
      if (cs.backgroundImage && cs.backgroundImage !== 'none' && e !== doc.body) {
        const g = rgba(cs.backgroundImage); if (g && g[3] > .5) { pila.push(g); if (g[3] >= 1) break; } else if (/url\(/.test(cs.backgroundImage)) img = true;
      }
      if (c && c[3] > 0) { pila.push(c); if (c[3] >= 1) break; }
      e = e.parentElement;
    }
    let base = [252, 232, 222, 1];
    for (let i = pila.length - 1; i >= 0; i--) base = sobre(pila[i], base);
    return { c: base, img };
  };
  const firma = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : '');
  const vistos = {}, oscuros = {}, letras = {};
  const w = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  let n, total = 0;
  while ((n = w.nextNode())) {
    const tx = n.nodeValue.trim(); if (tx.length < 2) continue;
    const el = n.parentElement; if (!el || /^(SCRIPT|STYLE|NOSCRIPT|OPTION)$/.test(el.tagName)) continue;
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    const cs = win.getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    let op = 1, e = el; while (e && e.nodeType === 1) { op *= parseFloat(win.getComputedStyle(e).opacity); e = e.parentElement; } if (op < .15) continue;
    total++;
    const f = fondo(el); let c = rgba(cs.color) || rgba(cs.fill); if (!c) continue;
    if (el instanceof win.SVGElement) c = rgba(cs.fill) || c;
    const cc = sobre([c[0], c[1], c[2], c[3] * op], f.c);
    const la = lum(cc), lb = lum(f.c), k = (Math.max(la, lb) + .05) / (Math.min(la, lb) + .05);
    if (k < min && !f.img) { const s = firma(el); (vistos[s] = vistos[s] || { n: 0, k: +k.toFixed(2), color: cs.color, fondo: f.c.map(Math.round).slice(0, 3).join(','), ej: tx.slice(0, 40) }).n++; }
    if (!/elza/i.test(cs.fontFamily)) { const s = firma(el); letras[s] = (letras[s] || 0) + 1; }
  }
  doc.querySelectorAll('body *').forEach(el => {
    const r = el.getBoundingClientRect(); if (r.width * r.height < 4000) return;
    const cs = win.getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < .2) return;
    const c = rgba(cs.backgroundColor); if (c && c[3] > .5 && lum(c) < .06) { const s = firma(el); oscuros[s] = (oscuros[s] || 0) + 1; }
  });
  const de = doc.documentElement;
  const top = o => Object.entries(o).sort((a, b) => (b[1].n || b[1]) - (a[1].n || a[1])).slice(0, opts.max || 25);
  return { textos: total, ilegibles: top(vistos), oscuros: top(oscuros), sinElza: top(letras).slice(0, 6), desborde: de.scrollWidth - de.clientWidth, body: doc.body.className };
};

/* Varias páginas de una vez, cada una en un iframe del ancho pedido. */
window.auditaLote = async function (urls, ancho, espera, opts) {
  const res = {};
  for (const u of urls) {
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;left:0;top:0;width:' + (ancho || 1440) + 'px;height:900px;border:0;z-index:999999;background:#fff';
    f.src = u + (u.includes('?') ? '&' : '?') + 'aud=' + Date.now();
    document.body.append(f);
    await new Promise(r => { f.onload = r; setTimeout(r, 15000); });
    await new Promise(r => setTimeout(r, espera || 4500));
    try {
      const errs = [];
      const r = window.auditaClaro.call(null, f.contentDocument, Object.assign({ max: 12 }, opts));
      r.ilegibles = r.ilegibles.map(([s, o]) => s + ' ×' + o.n + ' k' + o.k + ' [' + o.color.replace(/\s/g, '') + ' / ' + o.fondo + '] «' + o.ej + '»');
      r.oscuros = r.oscuros.map(([s, n]) => s + ' ×' + n);
      r.sinElza = r.sinElza.map(([s, n]) => s + ' ×' + n);
      res[u] = r;
    } catch (e) { res[u] = 'ERROR ' + e.message; }
    f.remove();
  }
  return res;
};
