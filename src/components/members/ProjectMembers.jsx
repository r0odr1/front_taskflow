import { useEffect, useState } from 'react';
import {Crown, Trash2, UserPlus, Users } from 'lucide-react';

import {addProjectMember, getProjectMembers,removeProjectMember } from '../../services/memberService.js';

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase() || 'TF';
}

function getErrorMessage(error, fallback) {
  return error.response?.data?.message || fallback;
}

function ProjectMembers({ projectId, canManage }) {
  const [members, setMembers] = useState([]);
  const [email, setEmail] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState(null);
  const [memberToRemove, setMemberToRemove] = useState(null);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function loadMembers() {
      try {
        setLoading(true);
        setError('');

        const data = await getProjectMembers(projectId, controller.signal);

        if (!controller.signal.aborted) {
          setMembers(data);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(getErrorMessage(err, 'No fue posible consultar los colaboradores.'));
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadMembers();

    return () => controller.abort();
  }, [projectId]);

  const handleAddMember = async (event) => {
    event.preventDefault();

    if (!canManage || saving) return;

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) return;

    try {
      setSaving(true);
      setError('');
      setSuccess('');

      const member = await addProjectMember(projectId, cleanEmail);

      setMembers((previous) => [...previous, member]);
      setEmail('');
      setSuccess('Colaborador agregado correctamente.');
    } catch (err) {
      setError(getErrorMessage(err, 'No fue posible agregar el colaborador.'));
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveMember = async () => {
    if (!canManage || !memberToRemove || removingId !== null) {
      return;
    }

    const member = memberToRemove;

    try {
      setRemovingId(member.id);
      setError('');
      setSuccess('');

      await removeProjectMember(projectId, member.id);

      setMembers((previous) =>
        previous.filter((item) => item.id !== member.id)
      );

      setSuccess('Colaborador retirado correctamente.');
      setMemberToRemove(null);
    } catch (err) {
      setError(getErrorMessage(err, 'No fue posible retirar el colaborador.'));
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <section className="panel project-members">
      <div className="project-members-heading">
        <div className="project-detail-heading">
          <Users size={23} />
          <h2>Colaboradores</h2>
        </div>

        <span className="project-members-count">
          {members.length} integrantes
        </span>
      </div>

      {canManage && (
        <form
          className="project-members-form"
          onSubmit={handleAddMember}
        >
          <label htmlFor="member-email">
            Agregar colaborador por correo
          </label>

          <div className="project-members-form-row">
            <input
              id="member-email"
              type="email"
              autoComplete="email"
              placeholder="colaborador@correo.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              maxLength={150}
              required
              disabled={saving}
            />

            <button
              type="submit"
              className="btn"
              disabled={saving || !email.trim()}
            >
              <UserPlus size={17} />
              {saving ? 'Agregando...' : 'Agregar'}
            </button>
          </div>

          <p className="sub">
            El usuario debe tener una cuenta registrada en TaskFlow.
          </p>
        </form>
      )}

      {error && (
        <p className="project-members-error" role="alert">
          {error}
        </p>
      )}

      {success && (
        <p className="project-members-success" role="status">
          {success}
        </p>
      )}

      {loading ? (
        <p className="sub">Cargando colaboradores...</p>
      ) : members.length === 0 ? (
        <p className="sub">
          Este proyecto todavía no tiene integrantes registrados.
        </p>
      ) : (
        <div className="project-members-list">
          {members.map((member) => {
            const isOwner =
              member.rol_proyecto === 'PROPIETARIO';

            return (
              <div className="project-member" key={member.id}>
                <span
                  className="project-member-avatar"
                  aria-hidden="true"
                >
                  {getInitials(member.nombre)}
                </span>

                <div className="project-member-info">
                  <strong>{member.nombre}</strong>
                  <span>{member.email}</span>
                </div>

                <span className="project-member-role">
                  {isOwner ? (
                    <>
                      <Crown size={15} />
                      Propietario
                    </>
                  ) : (
                    'Colaborador'
                  )}
                </span>

                {canManage && !isOwner && (
                  <button
                    type="button"
                    className="project-member-remove"
                    aria-label={`Retirar a ${member.nombre}`}
                    title="Retirar colaborador"
                    disabled={removingId !== null}
                    onClick={() => {
                      setError('');
                      setSuccess('');
                      setMemberToRemove(member);
                    }}
                  >
                    <Trash2 size={18} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {memberToRemove && (
        <div className="project-members-confirm-backdrop">
          <div
            className="project-members-confirm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="remove-member-title"
          >
            <h3 id="remove-member-title">
              Retirar colaborador
            </h3>

            <p>
              ¿Deseas retirar a{' '}
              <strong>{memberToRemove.nombre}</strong> de este
              proyecto?
            </p>

            <div className="project-members-confirm-actions">
              <button
                type="button"
                className="btn"
                disabled={removingId !== null}
                onClick={() => setMemberToRemove(null)}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="btn project-members-confirm-remove"
                disabled={removingId !== null}
                onClick={handleRemoveMember}
              >
                {removingId !== null
                  ? 'Retirando...'
                  : 'Sí, retirar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default ProjectMembers;