import { api } from './api.js';

/**
 * Consulta usuarios registrados.
 * Solo disponible para ADMIN.
 */
export const getAdminUsers = async (signal) => {
  const response = await api.get('/api/admin/usuarios', {
    signal,
  });

  return response.data.data;
};

/**
 * Modifica el rol global de un usuario.
 * Solo disponible para ADMIN.
 */
export const changeAdminUserRole = async (userId, rol) => {
  const response = await api.patch(`/api/admin/usuarios/${userId}/rol`, {
    rol
  });

  return response.data.data;
};

/**
 * Transfiere la propiedad de un proyecto.
 * Operación exclusiva de ADMIN.
 */
export const transferProjectOwner = async (
  projectId,
  newOwnerId
) => {
  const response = await api.patch(`/api/admin/proyectos/${projectId}/propietario`, {
      nuevo_propietario_id: newOwnerId,
    }
  );

  return response.data.data;
};