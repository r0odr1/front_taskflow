import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  FolderKanban,
  MessageCircle,
  Send,
  Trash2,
  UserRound,
  AlertCircle
} from 'lucide-react';

import { useAuth } from '../hooks/useAuth.js';
import { getTaskById, updateTaskStatus } from '../services/taskService.js';
import { getTaskComments, createTaskComment, deleteTaskComment } from '../services/commentService.js';

import '../styles/task-detail.css';

const STATUS_OPTIONS = [
  { value: 'PENDIENTE', label: 'Por hacer' },
  { value: 'EN_PROGRESO', label: 'En progreso' },
  { value: 'EN_REVISION', label: 'En revisión' },
  { value: 'COMPLETADA', label: 'Completada' },
];

const PRIORITIES = {
  BAJA: 'Baja',
  MEDIA: 'Media',
  ALTA: 'Alta',
};

function formatDate(value) {
  if (!value) return 'Sin definir';

  const [year, month, day] = String(value)
    .slice(0, 10)
    .split('-')
    .map(Number);

  if (!year || !month || !day) return 'Sin definir';

  return new Intl.DateTimeFormat('es-CO', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

function formatDateTime(value) {
  if (!value) return '';

  return new Intl.DateTimeFormat('es-CO', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function TaskDetailPage() {
  const { id } = useParams();
  const taskId = Number(id);
  const invalidId = !/^[1-9]\d*$/.test(id ?? '') || !Number.isSafeInteger(taskId);

  const { user } = useAuth();

  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [contenido, setContenido] = useState('');
  const [posting, setPosting] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState(null);

  const [actionError, setActionError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (invalidId) return;

    const controller = new AbortController();

    async function loadDetail() {
      try {
        setLoading(true);
        setError('');

        const [taskData, commentsData] = await Promise.all([
          getTaskById(taskId, controller.signal),
          getTaskComments(taskId, controller.signal),
        ]);

        if (!controller.signal.aborted) {
          setTask(taskData);
          setComments(commentsData);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err.response?.status === 404
              ? 'La tarea no existe o no tienes acceso.'
              : 'No fue posible consultar el detalle de la tarea.'
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadDetail();

    return () => controller.abort();
  }, [taskId, invalidId]);

  const isOwner = task !== null && Number(task.propietario_id) === Number(user?.id);

  const isAssignee = task !== null && task.asignado_id != null && Number(task.asignado_id) === Number(user?.id);

  // El backend sigue siendo responsable de autorizar.
  const canChangeStatus = isOwner || isAssignee;

  const handleStatusChange = async (event) => {
    const estado = event.target.value;

    if (!canChangeStatus || savingStatus) return;

    try {
      setSavingStatus(true);
      setActionError('');
      setSuccess('');

      const result = await updateTaskStatus(taskId, estado);

      setTask((previous) => ({
        ...previous,
        estado: result.estado,
      }));

      setSuccess('Estado actualizado correctamente.');
    } catch (err) {
      setActionError(err.response?.data?.message || 'No fue posible cambiar el estado.');
    } finally {
      setSavingStatus(false);
    }
  };

  const handleSubmitComment = async (event) => {
    event.preventDefault();

    const text = contenido.trim();

    if (posting || text.length < 1 || text.length > 2000) {
      return;
    }

    try {
      setPosting(true);
      setActionError('');
      setSuccess('');

      const comment = await createTaskComment(taskId, text);

      setComments((previous) => [...previous, comment]);
      setContenido('');
      setSuccess('Comentario publicado correctamente.');
    } catch (err) {
      setActionError(err.response?.data?.message || 'No fue posible publicar el comentario.');
    } finally {
      setPosting(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (deletingCommentId !== null) return;

    const confirmed = window.confirm('¿Deseas eliminar este comentario?');

    if (!confirmed) return;

    try {
      setDeletingCommentId(commentId);
      setActionError('');
      setSuccess('');

      await deleteTaskComment(taskId, commentId);

      setComments((previous) =>
        previous.filter((comment) => comment.id !== commentId)
      );

      setSuccess('Comentario eliminado correctamente.');
    } catch (err) {
      setActionError(err.response?.data?.message || 'No fue posible eliminar el comentario.');
    } finally {
      setDeletingCommentId(null);
    }
  };

  if (invalidId || error) {
    return (
      <section
        className="panel task-detail-error"
        role="alert"
      >
        <div className="task-detail-error-icon">
          <AlertCircle size={28} />
        </div>

        <h2>No se pudo mostrar la tarea</h2>

        <p>
          {invalidId
            ? 'El identificador de la tarea no es válido.'
            : error}
        </p>

        <Link
          to="/tareas"
          className="btn task-detail-error-link"
        >
          <ArrowLeft size={17} />
          Volver a mis tareas
        </Link>
      </section>
    );
  }

  if (loading || !task) {
    return (
      <section className="panel" role="status">
        Cargando detalle de la tarea...
      </section>
    );
  }

  return (
    <div className="task-detail">
      <Link to="/tareas" className="project-back-link">
        <ArrowLeft size={17} />
        Volver a mis tareas
      </Link>

      <section className="panel task-detail-overview">
        <div className="task-detail-header">
          <div>
            <span className="tag">Tarea #{task.id}</span>
            <h1>{task.titulo}</h1>
          </div>

          <span
            className={`task-priority task-priority-${task.prioridad?.toLowerCase()}`}
          >
            {PRIORITIES[task.prioridad] || task.prioridad}
          </span>
        </div>

        <p className="task-detail-description">
          {task.descripcion || 'Sin descripción registrada.'}
        </p>

        <div className="task-detail-info">
          <div>
            <FolderKanban size={18} />
            <span>
              <small>Proyecto</small>
              <strong>{task.proyecto}</strong>
            </span>
          </div>

          <div>
            <UserRound size={18} />
            <span>
              <small>Responsable</small>
              <strong>{task.asignado || 'Sin asignar'}</strong>
            </span>
          </div>

          <div>
            <CalendarDays size={18} />
            <span>
              <small>Fecha límite</small>
              <strong>{formatDate(task.fecha_limite)}</strong>
            </span>
          </div>
        </div>

        <div className="task-detail-status">
          <label htmlFor="detail-task-status">
            Estado de la tarea
          </label>

          <select
            id="detail-task-status"
            value={task.estado}
            onChange={handleStatusChange}
            disabled={!canChangeStatus || savingStatus}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          {!canChangeStatus && (
            <p className="sub">
              Solo el propietario o el responsable asignado
              puede cambiar este estado.
            </p>
          )}
        </div>
      </section>

      <section className="panel task-detail-comments">
        <div className="task-detail-comments-heading">
          <MessageCircle size={23} />
          <h2>Comentarios ({comments.length})</h2>
        </div>

        <div className="task-comments-list">
          {comments.length === 0 ? (
            <p className="sub">
              Aún no hay comentarios. Inicia la conversación.
            </p>
          ) : (
            comments.map((comment) => (
              <article className="task-comment" key={comment.id}>
                <div className="task-comment-header">
                  <div>
                    <strong>{comment.autor}</strong>
                    <time dateTime={comment.created_at}>
                      {formatDateTime(comment.created_at)}
                    </time>
                  </div>

                  {Number(comment.usuario_id) === Number(user?.id) && (
                    <button
                      type="button"
                      className="task-comment-delete"
                      aria-label="Eliminar mi comentario"
                      title="Eliminar comentario"
                      disabled={deletingCommentId !== null}
                      onClick={() => handleDeleteComment(comment.id)}
                    >
                      <Trash2 size={17} />
                    </button>
                  )}
                </div>

                <p>{comment.contenido}</p>
              </article>
            ))
          )}
        </div>

        {actionError && (
          <p className="project-form-error" role="alert">
            {actionError}
          </p>
        )}

        {success && (
          <p className="task-detail-success" role="status">
            {success}
          </p>
        )}

        <form
          className="task-comment-form"
          onSubmit={handleSubmitComment}
        >
          <label htmlFor="task-comment-content">
            Escribir comentario
          </label>

          <textarea
            id="task-comment-content"
            value={contenido}
            onChange={(event) => setContenido(event.target.value)}
            maxLength={2000}
            rows={4}
            required
            disabled={posting}
            placeholder="Describe tu avance o comparte una observación..."
          />

          <div className="task-comment-form-footer">
            <span>{contenido.length}/2000 caracteres</span>

            <button
              type="submit"
              className="btn"
              disabled={posting || !contenido.trim()}
            >
              <Send size={17} />
              {posting ? 'Publicando...' : 'Publicar comentario'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default TaskDetailPage;