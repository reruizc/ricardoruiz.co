{
  const tarjeta = document.getElementById('hablemos');
  const ventana = document.getElementById('contacto');
  const formulario = document.getElementById('contacto-form');
  const sector = document.getElementById('sector');
  const proyecto = document.getElementById('proyecto');

  tarjeta.addEventListener('click', evento => {
    evento.preventDefault();
    ventana.showModal();
    sector.focus();
  });
  ventana.querySelector('.cerrar').addEventListener('click', () => ventana.close());
  ventana.addEventListener('click', evento => {
    if (evento.target === ventana) ventana.close();
  });
  proyecto.addEventListener('input', () => proyecto.setCustomValidity(''));
  formulario.addEventListener('submit', evento => {
    evento.preventDefault();
    const objetivo = proyecto.value.trim();
    if (!objetivo) {
      proyecto.setCustomValidity('Cuéntame qué quieres lograr con tu proyecto.');
      proyecto.reportValidity();
      return;
    }
    if (evento.submitter?.value === 'agenda') {
      window.open(tarjeta.href, '_blank', 'noopener,noreferrer');
      return;
    }
    const asunto = 'Hablemos de mi proyecto';
    const mensaje = [
      'Hola, Ricardo.',
      '',
      'Sector: ' + sector.value,
      'Objetivo del proyecto: ' + objetivo,
      '',
      'Me gustaría conversar contigo sobre este proyecto.'
    ].join('\r\n');
    location.href = 'mailto:hola@ricardoruiz.co?subject=' + encodeURIComponent(asunto)
      + '&body=' + encodeURIComponent(mensaje);
  });
}
