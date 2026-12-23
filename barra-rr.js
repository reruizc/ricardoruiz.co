/* Barra superior nueva (prueba, dic-2026): agrega las cuatro secciones y recoge el nombre al bajar. La apariencia está en barra-rr.css. */
(() => {
  const n = document.querySelector('.electoral-nav, nav.topbar'); if (!n || n.querySelector('.rr-secc')) return;
  const aqui = location.pathname.split('/').pop() || 'index.html', d = document.createElement('div'); d.className = 'rr-secc';
  // A qué sección pertenece la página, para marcarla en el menú.
  const sec = [/^(electoral|senado|camara|presidencial|consultas|citrep|endoso|analisis-candidato|analisis-partidos|comparar-candidatos|descargas|alcaldias|concejo|resultados|atipica|segunda-vuelta|veleta|barrios-veleta|oportunidad|previa|proyeccion|ponderador|tunja)/, /^(legislativo|comision|mi-congreso|curul-360)/, /^candidato-360/, /^(analisis-estructural|mactor|problema-publico|evaluacion|alternativas|ain|prospect-escenarios|comunicar|lab-)/].findIndex(r => r.test(aqui));
  d.innerHTML = [['electoral.html', 'Electoral'], ['legislativo.html', 'Legislativo'], ['candidato-360.html', 'Candidato 360'], ['analisis-estructural.html', 'Lab']]
    .map(([h, t], i) => `<a href="${h}"${i === sec ? ' class="on" aria-current="page"' : ''}>${t}</a>`).join('');
  n.append(d);
  const baja = () => n.classList.toggle('rr-baja', (window.scrollY || document.documentElement.scrollTop) > 8);
  addEventListener('scroll', baja, { passive: true }); baja();
})();
