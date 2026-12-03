import { api } from './api.js';

/**
 * Obtiene los integrantes de un proyecto accesible.
 */
export async function getProjectMembers(projectId, signal) {
  const response = await api.get(`/api/proyectos/${projectId}/miembros`, { signal });

  return response.data.data;
}

/**
 * Agrega un usuario registrado mediante su correo.
 */
export async function addProjectMember(projectId, email) {
  const response = await api.post(`/api/proyectos/${projectId}/miembros`, { email });

  return response.data.data;
}

/**
 * Retira un colaborador del proyecto.
 */
export async function removeProjectMember(projectId, memberId) {
  const response = await api.delete(`/api/proyectos/${projectId}/miembros/${memberId}`);

  return response.data.data;
}