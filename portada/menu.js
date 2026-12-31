/* Menú de consola: flechas para moverse, Enter para entrar; la barra de abajo explica lo seleccionado. */
{
  const ayuda = document.getElementById('ayuda');
  const vis = () => [...document.querySelectorAll('.t')].filter(e => e.offsetParent);
  const marcar = e => {
    document.querySelectorAll('.t.sel').forEach(x => x.classList.remove('sel'));
    if (!e) return; e.classList.add('sel');
    ayuda.textContent = ''; const b = document.createElement('b'); b.textContent = e.dataset.n + '. '; ayuda.append(b, e.dataset.d);
  };
  document.querySelectorAll('.t').forEach(e => { e.addEventListener('pointerenter', ev => ev.pointerType === 'mouse' && marcar(e)); e.addEventListener('focusin', () => marcar(e)); });
  addEventListener('keydown', ev => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
    if (!d || document.querySelector("dialog[open]") || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    const act = document.querySelector('.t.sel') || vis()[0]; if (!act) return;
    const a = act.getBoundingClientRect(), cx = a.x + a.width / 2, cy = a.y + a.height / 2; let mejor, min = 1e9;
    for (const e of vis()) { if (e === act) continue; const r = e.getBoundingClientRect(), dx = r.x + r.width / 2 - cx, dy = r.y + r.height / 2 - cy;
      const av = dx * d[0] + dy * d[1]; if (av < 20) continue; const p = av + 2.2 * Math.abs(d[0] ? dy : dx); if (p < min) { min = p; mejor = e; } }
    if (mejor) { ev.preventDefault(); (mejor.matches('a,[tabindex]') ? mejor : mejor.querySelector('a')).focus({ preventScroll: false }); marcar(mejor); }
  });
  if (matchMedia('(hover:hover) and (min-width:901px)').matches) marcar(document.querySelector('.t[data-ini]'));
}
