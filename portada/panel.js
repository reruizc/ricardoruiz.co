/* El ancho del nombre depende de la fuente, del usuario y del espacio que deja el menú. */
{
  const acciones = document.querySelector('header .der');
  const entrar = acciones.querySelector('.entra');
  const boton = acciones.querySelector('.fuerte');
  const precios = acciones.querySelector('.extra');
  const registro = boton.getAttribute('href');
  const corto = document.createElement('span');
  const largo = document.createElement('span');
  corto.className = 'panel-corto';
  corto.textContent = 'Mi panel';
  largo.className = 'panel-largo';
  const escritorio = matchMedia('(min-width:761px)');

  function ajustar() {
    const disponible = acciones.clientWidth - precios.offsetWidth - (precios.offsetWidth ? 6 : 0);
    const ancho = largo.getBoundingClientRect().width + 2 * parseFloat(getComputedStyle(boton).paddingLeft);
    boton.classList.toggle('personalizado', !!largo.textContent && escritorio.matches && ancho <= disponible);
  }

  const medidas = new ResizeObserver(ajustar);
  medidas.observe(acciones);
  medidas.observe(precios);
  medidas.observe(largo);

  function mostrar(usuario) {
    boton.classList.remove('personalizado');
    if (!usuario) {
      largo.textContent = '';
      boton.href = registro;
      boton.textContent = 'Registrarse';
      acciones.insertBefore(entrar, boton);
      return;
    }
    const nombre = (usuario.name || '').trim().split(/\s+/)[0];
    entrar.remove();
    boton.href = 'dashboard.html';
    largo.textContent = nombre ? 'Panel de ' + nombre : '';
    boton.replaceChildren(corto, largo);
    ajustar();
  }

  async function sesion() {
    let token, usuario;
    try {
      token = localStorage.getItem('rr-token');
      usuario = JSON.parse(localStorage.getItem('rr-user') || 'null');
    } catch {}
    mostrar(token && usuario);
    if (!token || !usuario) return;
    try {
      const respuesta = await fetch('https://rr-auth.reruizc.workers.dev/auth/me', {
        headers: { Authorization: 'Bearer ' + token }
      });
      if (localStorage.getItem('rr-token') !== token) return;
      if (respuesta.status === 401) {
        localStorage.removeItem('rr-token');
        localStorage.removeItem('rr-user');
        mostrar(null);
      } else if (respuesta.ok) {
        const datos = await respuesta.json();
        if (datos.ok && datos.user && localStorage.getItem('rr-token') === token) mostrar(datos.user);
      }
    } catch {
      // Sin conexión, se conserva la sesión local.
    }
  }

  sesion();
  addEventListener('pageshow', evento => { if (evento.persisted) sesion(); });
  addEventListener('storage', evento => { if (!evento.key || evento.key === 'rr-token' || evento.key === 'rr-user') sesion(); });
}
