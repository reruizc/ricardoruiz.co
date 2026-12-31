{
  const tarjeta = document.getElementById('hablemos');
  const ventana = document.getElementById('contacto');
  const formulario = document.getElementById('contacto-form');
  const pasos = [...formulario.querySelectorAll('section')];
  let actual = 0;

  function mostrarPaso(indice) {
    actual = indice;
    pasos.forEach((paso, i) => { paso.hidden = i !== actual; });
    pasos[actual].querySelector('h3').focus({ preventScroll: true });
    ventana.scrollTop = 0;
  }

  tarjeta.addEventListener('click', evento => {
    evento.preventDefault();
    ventana.showModal();
    mostrarPaso(actual);
  });
  ventana.querySelector('.cerrar').addEventListener('click', () => ventana.close());
  ventana.addEventListener('click', evento => {
    if (evento.target === ventana) ventana.close();
  });

  formulario.addEventListener('change', () => {
    const paso = pasos[actual];
    paso.querySelector('.avance').disabled = !paso.querySelector('input:checked');
  });
  formulario.querySelectorAll('.avance').forEach(boton => {
    boton.addEventListener('click', () => mostrarPaso(actual + 1));
  });
  formulario.querySelectorAll('.atras').forEach(boton => {
    boton.addEventListener('click', () => mostrarPaso(actual - 1));
  });

  formulario.addEventListener('submit', evento => {
    evento.preventDefault();
    if (actual !== pasos.length - 1) return;
    if (evento.submitter?.value === 'agenda') {
      window.open(tarjeta.href, '_blank', 'noopener,noreferrer');
      return;
    }
    const datos = new FormData(formulario);
    const mensaje = [
      'Hola, Ricardo.',
      '',
      'Mi perfil: ' + datos.get('origen'),
      'Me interesa:',
      ...datos.getAll('interes').map(interes => '• ' + interes),
      '',
      'Me gustaría conversar contigo sobre estos temas.'
    ].join('\r\n');
    location.href = 'mailto:hola@ricardoruiz.co?subject=' + encodeURIComponent('Hablemos de mi proyecto')
      + '&body=' + encodeURIComponent(mensaje);
  });
}
