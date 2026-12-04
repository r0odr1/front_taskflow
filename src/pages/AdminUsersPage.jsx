import { useEffect, useState } from 'react';
import {
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';

import { useAuth } from '../hooks/useAuth.js';
import { getAdminUsers, changeAdminUserRole } from '../services/adminService.js';

import '../styles/admin-users.css';

function AdminUsersPage() {
  const { user } = useAuth();

  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [pendingChange, setPendingChange] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const loadUsers = async () => {
      try {
        setLoading(true);
        setError('');

        const data = await getAdminUsers(controller.signal);

        if (!controller.signal.aborted) {
          setUsers(data);
        }
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err.response?.status === 403
            ? 'No tienes permisos para consultar usuarios.'
            : 'No se pudieron consultar los usuarios.'
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadUsers();

    return () => controller.abort();
  }, [refreshKey]);

  const adminCount = users.filter(
    (item) => item.rol === 'ADMIN'
  ).length;

  const normalizedSearch = search.trim().toLowerCase();

  const filteredUsers = users.filter((item) => {
    const searchable = [
      item.nombre,
      item.email,
      item.rol,
    ].join(' ').toLowerCase();

    return searchable.includes(normalizedSearch);
  });

  const handleConfirmRole = async () => {
    if (!pendingChange || saving) return;

    const target = pendingChange;
    const nextRole = target.rol === 'ADMIN'
      ? 'USER'
      : 'ADMIN';

    try {
      setSaving(true);
      setError('');
      setSuccess('');

      const updatedUser = await changeAdminUserRole(
        target.id,
        nextRole
      );

      setUsers((previous) =>
        previous.map((item) =>
          item.id === updatedUser.id
            ? { ...item, rol: updatedUser.rol }
            : item
        )
      );

      setPendingChange(null);
      setSuccess(
        `Se actualizó el rol de ${target.nombre} correctamente.`
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'No se pudo actualizar el rol del usuario.'
      );
      setPendingChange(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-users-page">
      <div className="pagehead">
        <div>
          <h1>Administración de usuarios</h1>
          <p className="sub">
            Consulta usuarios y administra sus permisos globales.
          </p>
        </div>

        <button
          type="button"
          className="btn admin-refresh-btn"
          disabled={loading || saving}
          onClick={() => {
            setSuccess('');
            setRefreshKey((value) => value + 1);
          }}
        >
          <RefreshCw size={17} />
          Actualizar
        </button>
      </div>

      <div className="admin-stats">
        <section className="panel admin-stat">
          <Users size={22} />
          <span>Usuarios registrados</span>
          <strong>{users.length}</strong>
        </section>

        <section className="panel admin-stat">
          <ShieldCheck size={22} />
          <span>Administradores</span>
          <strong>{adminCount}</strong>
        </section>
      </div>

      {error && (
        <p className="admin-notice admin-notice-error" role="alert">
          {error}
        </p>
      )}

      {success && (
        <p className="admin-notice admin-notice-success" role="status">
          {success}
        </p>
      )}

      <section className="panel admin-users-panel">
        <div className="admin-users-heading">
          <h2>Usuarios registrados</h2>

          <label className="admin-users-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Buscar por nombre, correo o rol..."
              aria-label="Buscar usuarios"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
        </div>

        {loading ? (
          <p className="sub" role="status">
            Cargando usuarios...
          </p>
        ) : filteredUsers.length === 0 ? (
          <p className="sub">
            No se encontraron usuarios.
          </p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-users-table">
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th>Correo</th>
                  <th>Rol</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.map((item) => {
                  const isSelf = Number(item.id) === Number(user?.id);
                  const nextRole = item.rol === 'ADMIN'
                    ? 'USER'
                    : 'ADMIN';

                  return (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.nombre}</strong>
                        {isSelf && (
                          <span className="admin-self-label">
                            Tú
                          </span>
                        )}
                      </td>

                      <td>{item.email}</td>

                      <td>
                        <span
                          className={`admin-role admin-role-${item.rol.toLowerCase()}`}
                        >
                          {item.rol}
                        </span>
                      </td>

                      <td>
                        {isSelf ? (
                          <span className="admin-protected">
                            Cuenta protegida
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="admin-role-button"
                            disabled={saving}
                            onClick={() => {
                              setError('');
                              setSuccess('');
                              setPendingChange(item);
                            }}
                          >
                            Cambiar a {nextRole}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {pendingChange && (
        <div
          className="admin-modal-overlay"
          role="presentation"
        >
          <section
            className="admin-confirm-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="admin-confirm-title"
            aria-describedby="admin-confirm-description"
          >
            <div className="admin-confirm-icon">
              <ShieldCheck size={24} />
            </div>

            <h2 id="admin-confirm-title">
              Confirmar cambio de rol
            </h2>

            <p id="admin-confirm-description">
              ¿Quieres cambiar el rol de{' '}
              <strong>{pendingChange.nombre}</strong> a{' '}
              <strong>
                {pendingChange.rol === 'ADMIN' ? 'USER' : 'ADMIN'}
              </strong>?
            </p>

            <p className="admin-confirm-warning">
              Este cambio modificará sus permisos de acceso
              a TaskFlow.
            </p>

            <div className="admin-confirm-actions">
              <button
                type="button"
                className="admin-cancel-btn"
                disabled={saving}
                onClick={() => setPendingChange(null)}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="btn"
                disabled={saving}
                onClick={handleConfirmRole}
              >
                {saving ? 'Guardando...' : 'Confirmar cambio'}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default AdminUsersPage;