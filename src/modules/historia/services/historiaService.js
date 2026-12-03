import { API_BASE_URL } from '../../../config/apiConfig';
import { APP_SLUG } from '../../../config/appConfig';
import { getSession } from './sessionService';

async function request(path, options = {}) {
  const session = await getSession();
  if (!session?.token) throw new Error('Tu sesión no está activa. Inicia sesión nuevamente.');

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.token}`,
        ...options.headers,
      },
    });
  } catch {
    throw new Error('No se pudo conectar con VIRTU. Comprueba tu conexión a Internet.');
  }

  let body = {};
  try {
    body = await response.json();
  } catch {
    body = {};
  }

  if (!response.ok) {
    const messages = {
      400: 'La solicitud no es válida. Revisa los datos e inténtalo nuevamente.',
      401: 'Tu sesión expiró. Inicia sesión nuevamente.',
      403: 'No tienes permiso para realizar esta acción.',
      404: 'No se encontró la información solicitada.',
      500: 'El servidor tuvo un problema. Inténtalo más tarde.',
    };
    throw new Error(
      body.message || messages[response.status] || 'Ocurrió un error al consultar VIRTU.',
    );
  }

  return body.data ?? body;
}

const post = (path, data) => request(path, { method: 'POST', body: JSON.stringify(data ?? {}) });

export const getHistoria = () => request(`/contenidos/${APP_SLUG}`);
export const getLeccion = (id) => request(`/lecciones/${id}`);
export const marcarLeccionEstudiada = (id) => post(`/lecciones/${id}/marcar-estudiado`);
export const iniciarCuestionario = (id) => post(`/cuestionarios/${id}/iniciar`);
export const responderPregunta = (intentoId, preguntaId, opcionSeleccionadaId) =>
  post(`/intentos/${intentoId}/responder`, { preguntaId, opcionSeleccionadaId });
export const finalizarCuestionario = (intentoId) => post(`/intentos/${intentoId}/finalizar`);
export const buscarGlosario = (query = '') =>
  request(`/glosarios/${APP_SLUG}${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`);
export const getLineaTiempo = (id) => request(`/glosarios/${APP_SLUG}/linea-tiempo/${id}`);
export const getCursosDocente = () => request('/docente/cursos');
export const getEstudiantesCurso = (cursoId) => request(`/docente/cursos/${cursoId}/estudiantes`);
export const getDetalleEstudianteLeccion = (estudianteId, leccionId) =>
  request(`/docente/estudiantes/${estudianteId}/lecciones/${leccionId}`);
