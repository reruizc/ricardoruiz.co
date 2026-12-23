/* Barra superior nueva (prueba, dic-2026): agrega las cuatro secciones y recoge el nombre al bajar. La apariencia está en barra-rr.css. */
(() => {
  const n = document.querySelector('.electoral-nav'); if (!n || n.querySelector('.rr-secc')) return;
  const aqui = location.pathname.split('/').pop() || 'index.html', d = document.createElement('div'); d.className = 'rr-secc';
  d.innerHTML = [['electoral.html', 'Electoral'], ['legislativo.html', 'Legislativo'], ['candidato-360.html', 'Candidato 360'], ['analisis-estructural.html', 'Lab']]
    .map(([h, t]) => `<a href="${h}"${h === aqui ? ' class="on" aria-current="page"' : ''}>${t}</a>`).join('');
  n.append(d);
  const baja = () => n.classList.toggle('rr-baja', (window.scrollY || document.documentElement.scrollTop) > 8);
  addEventListener('scroll', baja, { passive: true }); baja();
})();
