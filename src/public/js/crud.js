const keyInput = document.getElementById('apiKeyInput');
const salida = document.getElementById('resultado');
const statusTag = document.getElementById('statusTag');
const seccionRespuesta = document.getElementById('seccionRespuesta');

keyInput.value = localStorage.getItem('apiKey') || 'Karely123';

function guardarKey() {
  localStorage.setItem('apiKey', keyInput.value.trim());
  mostrar({ mensaje: 'API Key actualizada en el navegador', apiKey: keyInput.value.trim() }, 200);
}

function headersConKey(conJson = false) {
  const h = { 'x-api-key': keyInput.value.trim() };
  if (conJson) h['Content-Type'] = 'application/json';
  return h;
}

function mostrar(data, status = 200) {
  salida.textContent = JSON.stringify(data, null, 2);
  statusTag.textContent = `HTTP ${status}`;
  statusTag.className = status >= 200 && status < 300 ? 'status-tag ok' : 'status-tag err';

  seccionRespuesta.classList.remove('highlight');
  void seccionRespuesta.offsetWidth;
  seccionRespuesta.classList.add('highlight');
  seccionRespuesta.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

async function consultarPelicula() {
  const id = document.getElementById('getId').value.trim();
  const url = id ? `/peliculas/${id}` : '/peliculas';
  const res = await fetch(url, { headers: headersConKey() });
  mostrar(await res.json(), res.status);
}

async function consultarTodas() {
  document.getElementById('getId').value = '';
  await consultarPelicula();
}

async function crearPelicula() {
  const body = {
    titulo: document.getElementById('postTitulo').value.trim(),
    genero: document.getElementById('postGenero').value.trim(),
    año: Number(document.getElementById('postAnio').value),
    duracion: Number(document.getElementById('postDuracion').value),
    foto: document.getElementById('postFoto').value.trim() || 'default.jpg'
  };
  const res = await fetch('/peliculas', {
    method: 'POST',
    headers: headersConKey(true),
    body: JSON.stringify(body)
  });
  mostrar(await res.json(), res.status);
}

async function cargarParaEditar() {
  const id = document.getElementById('putId').value.trim();
  if (!id) return mostrar({ error: 'Escribe primero el ID que quieres cargar' }, 400);
  const res = await fetch(`/peliculas/${id}`, { headers: headersConKey() });
  const data = await res.json();
  mostrar(data, res.status);
  if (res.ok) {
    document.getElementById('putTitulo').value = data.titulo || '';
    document.getElementById('putGenero').value = data.genero || '';
    document.getElementById('putAnio').value = data.año || '';
    document.getElementById('putDuracion').value = data.duracion || '';
    document.getElementById('putFoto').value = data.foto || '';
  }
}

async function editarPelicula() {
  const id = document.getElementById('putId').value.trim();
  if (!id) return mostrar({ error: 'Escribe el ID de la película a actualizar' }, 400);
  const body = {
    titulo: document.getElementById('putTitulo').value.trim(),
    genero: document.getElementById('putGenero').value.trim(),
    año: Number(document.getElementById('putAnio').value),
    duracion: Number(document.getElementById('putDuracion').value),
    foto: document.getElementById('putFoto').value.trim() || 'default.jpg'
  };
  const res = await fetch(`/peliculas/${id}`, {
    method: 'PUT',
    headers: headersConKey(true),
    body: JSON.stringify(body)
  });
  mostrar(await res.json(), res.status);
}

async function borrarPelicula() {
  const id = document.getElementById('deleteId').value.trim();
  if (!id) return mostrar({ error: 'Escribe el ID de la película a eliminar' }, 400);
  const res = await fetch(`/peliculas/${id}`, {
    method: 'DELETE',
    headers: headersConKey()
  });
  mostrar(await res.json(), res.status);
}