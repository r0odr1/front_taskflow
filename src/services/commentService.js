import { api } from './api.js';

/**
 * Consulta los comentarios de una tarea.
 */
export async function getTaskComments(taskId, signal) {
  const response = await api.get(`/api/tareas/${taskId}/comentarios`, { signal }
  );

  return response.data.data;
}

/**
 * Publica un comentario en una tarea accesible.
 */
export async function createTaskComment(taskId, contenido) {
  const response = await api.post(`/api/tareas/${taskId}/comentarios`, { contenido });

  return response.data.data;
}

/**
 * Elimina un comentario propio.
 */
export async function deleteTaskComment(taskId, commentId) {
  const response = await api.delete(`/api/tareas/${taskId}/comentarios/${commentId}`);

  return response.data.data;
}