import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { getProjectMembers } from '../../services/memberService.js';

import {
  createTask,
  updateTask,
} from '../../services/taskService.js';

const initialForm = {
  proyecto_id: '',
  titulo: '',
  descripcion: '',
  estado: 'PENDIENTE',
  prioridad: 'MEDIA',
  fecha_limite: '',
  asignado_id: '',
};

function toDateInput(value) {
  return value ? String(value).slice(0, 10) : '';
}

/**
 * Formulario reutilizable para crear y editar tareas.
 * El proyecto y el responsable se conservan al editar.
 */
function TaskFormModal({
  projects,
  task = null,
  initialProjectId = '',
  onClose,
  onCreated,
  onUpdated,
}) {
  const isEditing = Boolean(task);

  const [form, setForm] = useState(() =>
    task
      ? {
          proyecto_id: String(task.proyecto_id),
          titulo: task.titulo ?? '',
          descripcion: task.descripcion ?? '',
          estado: task.estado ?? 'PENDIENTE',
          prioridad: task.prioridad ?? 'MEDIA',
          fecha_limite: toDateInput(task.fecha_limite),
          asignado_id: task.asignado_id == null ? '' : String(task.asignado_id),
        }
      : {
          ...initialForm,
          proyecto_id: initialProjectId
            ? String(initialProjectId)
            : String(projects[0]?.id ?? ''),
        }
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [members, setMembers] = useState([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [membersError, setMembersError] = useState('');

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === 'Escape' && !saving) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleEscape);

    return () => {
      window.removeEventListener('keydown', handleEscape);
    };
  }, [onClose, saving]);

  useEffect(() => {
    const projectId = Number(form.proyecto_id);

    if (!Number.isSafeInteger(projectId) || projectId <= 0) {
      return;
    }

    const controller = new AbortController();

    async function loadMembers() {
      setLoadingMembers(true);
      setMembers([]);
      setMembersError('');

      try {
        const data = await getProjectMembers(projectId, controller.signal);

        if (!controller.signal.aborted) {
          setMembers(data);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setMembersError(err.response?.data?.message || 'No fue posible consultar los responsables.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingMembers(false);
        }
      }
    }

    loadMembers();

    return () => controller.abort();
  }, [form.proyecto_id]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,

      // Si cambia el proyecto, se limpia el responsable.
      ...(name === 'proyecto_id'
        ? { asignado_id: '' }
        : {}),
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    setError('');

    const titulo = form.titulo.trim();
    const projectId = Number(form.proyecto_id);

    if (!titulo || titulo.length > 150) {
      setError('El título debe tener entre 1 y 150 caracteres.');
      return;
    }

    if (form.descripcion.length > 5000) {
      setError('La descripción no puede superar 5000 caracteres.');
      return;
    }

    if (!Number.isSafeInteger(projectId) || projectId <= 0 || !projects.some((project) => Number(project.id) === projectId)) {
      setError('Selecciona un proyecto válido.');
      return;
    }

    if (loadingMembers) {
      setError('Espera mientras se cargan los responsables.');
      return;
    }

    if (membersError) {
      setError('No se pudieron cargar los responsables. Intenta nuevamente.');
      return;
    }

    const assignedId = form.asignado_id ? Number(form.asignado_id) : null;

    if (assignedId !== null) {
      const validMember = !membersError && Number.isSafeInteger(assignedId) && members.some((member) => Number(member.id) === assignedId);

      if (!validMember) {
        setError('Selecciona un responsable válido del proyecto.');
        return;
      }
    }

    // Datos obligatorios tanto para POST como para PUT.
    const taskData = {
      titulo,
      descripcion: form.descripcion.trim() || null,
      estado: form.estado,
      prioridad: form.prioridad,
      fecha_limite: form.fecha_limite || null,

      // Asigna o actualiza el responsable seleccionado.
      asignado_id: assignedId,
    };

    // El backend no permite cambiar de proyecto en PUT.
    if (!isEditing) {
      taskData.proyecto_id = projectId;
    }

    setSaving(true);

    try {
      const savedTask = isEditing
        ? await updateTask(task.id, taskData)
        : await createTask(taskData);

      if (isEditing) {
        onUpdated(savedTask);
      } else {
        onCreated(savedTask);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'No fue posible guardar la tarea.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="project-modal-overlay">
      <section
        className="project-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
      >
        <div className="project-modal-header">
          <div>
            <h2 id="task-modal-title">
              {isEditing ? 'Editar tarea' : 'Nueva tarea'}
            </h2>

            <p className="sub">
              {isEditing
                ? 'Actualiza la información de la tarea.'
                : 'Registra una actividad dentro de un proyecto.'}
            </p>
          </div>

          <button
            type="button"
            className="project-modal-close"
            onClick={onClose}
            disabled={saving}
            aria-label="Cerrar formulario"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="project-form-field">
            <label htmlFor="task-project">
              Proyecto *
            </label>

            <select
              id="task-project"
              name="proyecto_id"
              value={form.proyecto_id}
              onChange={handleChange}
              required
              disabled={saving || isEditing}
            >
              <option value="">
                Seleccionar proyecto
              </option>

              {projects.map((project) => (
                <option
                  key={project.id}
                  value={String(project.id)}
                >
                  {project.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="project-form-field">
            <label htmlFor="task-assignee">
              Responsable
            </label>

            <select
              id="task-assignee"
              name="asignado_id"
              value={form.asignado_id}
              onChange={handleChange}
              disabled={
                saving || loadingMembers || Boolean(membersError) || !form.proyecto_id
              }
            >
              <option value="">Sin asignar</option>

              {members.map((member) => (
                <option
                  key={member.id}
                  value={String(member.id)}
                >
                  {member.nombre}
                  {member.rol_proyecto === 'PROPIETARIO'
                    ? ' (Propietario)'
                    : ''}
                </option>
              ))}
            </select>

            {loadingMembers && (
              <p className="sub" role="status">
                Cargando responsables...
              </p>
            )}

            {membersError && (
              <p className="project-form-error" role="alert">
                {membersError}
              </p>
            )}
          </div>

          <div className="project-form-field">
            <label htmlFor="task-title">
              Título de la tarea *
            </label>

            <input
              id="task-title"
              name="titulo"
              type="text"
              maxLength={150}
              required
              autoFocus
              value={form.titulo}
              onChange={handleChange}
              disabled={saving}
              placeholder="Ej. Implementar autenticación"
            />
          </div>

          <div className="project-form-field">
            <label htmlFor="task-description">
              Descripción
            </label>

            <textarea
              id="task-description"
              name="descripcion"
              rows={4}
              maxLength={5000}
              value={form.descripcion}
              onChange={handleChange}
              disabled={saving}
              placeholder="Describe la actividad..."
            />
          </div>

          <div className="task-form-grid">
            <div className="project-form-field">
              <label htmlFor="task-status">
                Estado
              </label>

              <select
                id="task-status"
                name="estado"
                value={form.estado}
                onChange={handleChange}
                disabled={saving}
              >
                <option value="PENDIENTE">
                  Por hacer
                </option>
                <option value="EN_PROGRESO">
                  En progreso
                </option>
                <option value="EN_REVISION">
                  En revisión
                </option>
                <option value="COMPLETADA">
                  Completada
                </option>
              </select>
            </div>

            <div className="project-form-field">
              <label htmlFor="task-priority">
                Prioridad
              </label>

              <select
                id="task-priority"
                name="prioridad"
                value={form.prioridad}
                onChange={handleChange}
                disabled={saving}
              >
                <option value="BAJA">Baja</option>
                <option value="MEDIA">Media</option>
                <option value="ALTA">Alta</option>
              </select>
            </div>
          </div>

          <div className="project-form-field">
            <label htmlFor="task-deadline">
              Fecha límite
            </label>

            <input
              id="task-deadline"
              name="fecha_limite"
              type="date"
              value={form.fecha_limite}
              onChange={handleChange}
              disabled={saving}
            />
          </div>

          {error && (
            <p className="project-form-error" role="alert">
              {error}
            </p>
          )}

          <div className="project-modal-actions">
            <button
              type="button"
              className="btn secondary"
              onClick={onClose}
              disabled={saving}
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="btn"
              disabled={saving}
            >
              {saving
                ? 'Guardando...'
                : isEditing
                  ? 'Guardar cambios'
                  : 'Crear tarea'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default TaskFormModal;