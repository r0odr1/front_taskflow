import { useEffect, useState } from 'react';
import { ArrowLeftRight, ShieldAlert, X } from 'lucide-react';

import { getAdminUsers, transferProjectOwner } from '../../services/adminService.js';

function TransferProjectModal({
  project,
  onClose,
  onTransferred,
}) {
  const [users, setUsers] = useState([]);
  const [newOwnerId, setNewOwnerId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function loadUsers() {
      try {
        setLoading(true);

        const data = await getAdminUsers(controller.signal);

        if (!controller.signal.aborted) {
          setUsers(data);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.response?.data?.message || 'No se pudieron consultar los usuarios.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadUsers();

    return () => controller.abort();
  }, []);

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

  const availableUsers = users.filter(
    (item) => Number(item.id) !== Number(project.propietario_id)
  );

  const selectedUser = availableUsers.find(
    (item) => Number(item.id) === Number(newOwnerId)
  );

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    setError('');

    if (loading) {
      setError('La lista de usuarios todavía está cargando.');
      return;
    }

    if (!newOwnerId || !selectedUser) {
      setError('Debes seleccionar un usuario para transferir el proyecto.');
      return;
    }

    setSaving(true);

    try {
      const result = await transferProjectOwner(
        project.id,
        Number(selectedUser.id)
      );

      onTransferred(result);
    } catch (err) {
      setError(err.response?.data?.message || 'No fue posible transferir el proyecto.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="project-modal-overlay">
      <section
        className="project-modal transfer-project-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="transfer-project-title"
      >
        <div className="project-modal-header">
          <div>
            <h2 id="transfer-project-title">
              Cambiar propietario
            </h2>

            <p className="sub">
              Transfiere la administración del proyecto
              a otro usuario registrado.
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
          <div className="transfer-project-current">
            <span>Proyecto</span>
            <strong>{project.nombre}</strong>

            <span>Propietario actual</span>
            <strong>{project.propietario}</strong>
          </div>

          <div className="project-form-field">
            <label htmlFor="transfer-new-owner">
              Nuevo propietario *
            </label>

            <select
              id="transfer-new-owner"
              value={newOwnerId}
              onChange={(event) => {
                setNewOwnerId(event.target.value);
                setError('');
              }}
              disabled={loading || saving}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'transfer-owner-error' : undefined}
            >
              <option value="">
                {loading
                  ? 'Cargando usuarios...'
                  : 'Selecciona un usuario'}
              </option>

              {availableUsers.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nombre} ({item.email})
                </option>
              ))}
            </select>

            {error && (
              <p
                id="transfer-owner-error"
                className="project-form-error"
                role="alert"
              >
                {error}
              </p>
            )}
          </div>

          {!loading && availableUsers.length === 0 && (
            <p className="sub">
              No hay otros usuarios disponibles
              para recibir este proyecto.
            </p>
          )}

          {selectedUser && (
            <div className="transfer-project-warning">
              <ShieldAlert size={20} />

              <p>
                Vas a transferir este proyecto a{' '}
                <strong>{selectedUser.nombre}</strong>.
                Esta acción cambiará quién puede
                administrarlo como propietario.
              </p>
            </div>
          )}

          <p className="transfer-project-note">
            El propietario anterior permanecerá como
            colaborador. Se conservarán las tareas,
            asignaciones y comentarios.
          </p>

          <div className="project-modal-actions">
            <button
              type="button"
              className="btn secondary"
              disabled={saving}
              onClick={onClose}
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="btn transfer-project-confirm"
              disabled={loading || saving }
            >
              <ArrowLeftRight size={17} />

              {saving
                ? 'Transfiriendo...'
                : 'Confirmar transferencia'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default TransferProjectModal;