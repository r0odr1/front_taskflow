import { api } from './api.js';

/**
 * Obtiene las tareas asociadas a un proyecto.
 *
 * @param {number} projectId
 * @param {AbortSignal} signal
 * @returns {Promise<object[]>}
 */
export async function getTasksByProject(projectId, signal) {
  const response = await api.get('/api/tareas', {
    params: {
      proyecto_id: projectId,
    },
    signal,
  });

  return response.data.data;
}


/**
 * Obtiene las tareas accesibles al usuario autenticado.
 *
 * @param {AbortSignal} signal
 * @returns {Promise<object[]>}
 */
export async function getTasks(signal) {
  const response = await api.get('/api/tareas', { signal });

  return response.data.data;
}

/**
 * Crea una tarea dentro de un proyecto propio.
 *
 * @param {object} taskData
 * @returns {Promise<object>}
 */
export async function createTask(taskData) {
  const response = await api.post('/api/tareas', taskData);

  return response.data.data;
}

/**
 * Actualiza una tarea de un proyecto propio.
 *
 * @param {number} taskId
 * @param {object} taskData
 * @returns {Promise<object>}
 */
export async function updateTask(taskId, taskData) {
  const response = await api.put(
    `/api/tareas/${taskId}`,
    taskData
  );

  return response.data.data;
}

/**
 * Elimina una tarea de un proyecto propio.
 *
 * @param {number} taskId
 * @returns {Promise<object>}
 */
export async function deleteTask(taskId) {
  const response = await api.delete(
    `/api/tareas/${taskId}`
  );

  return response.data.data;
}

/**
 * Consulta una tarea accesible por su identificador.
 */
export async function getTaskById(taskId, signal) {
  const response = await api.get(`/api/tareas/${taskId}`, { signal });

  return response.data.data;
}

/**
 * Cambia el estado de una tarea.
 * Disponible para el propietario o responsable asignado.
 */
export async function updateTaskStatus(taskId, estado) {
  const response = await api.patch(`/api/tareas/${taskId}/estado`, { estado });

  return response.data.data;
}