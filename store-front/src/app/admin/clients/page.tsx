'use client';

import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  KeyRound,
  Pencil,
  Phone,
  Plus,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { ApiClientError, apiClient, type ClientUser } from '@/lib/api';
import { formatCop, formatPhoneDisplay } from '@/lib/utils';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Spinner,
} from '@/components/ui';
import { AdminShell } from '@/components/admin';

function ClientNameModal({
  open,
  onClose,
  client,
}: {
  open: boolean;
  onClose: () => void;
  client: ClientUser | null;
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(client?.name ?? '');
  const [error, setError] = useState<string | null>(null);

  const saveMutation = useMutation({
    mutationFn: (cleanName: string) => {
      if (client) {
        return apiClient.patch<ClientUser>(`/clients/${client.id}`, {
          name: cleanName,
        });
      }
      return apiClient.post<ClientUser>('/clients', { name: cleanName });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['auth-users'] });
      onClose();
    },
    onError: (err) => {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'No se pudo guardar el cliente.',
      );
    },
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const clean = name.trim();
    if (!clean) {
      setError('El nombre del empleado es obligatorio.');
      return;
    }
    if (clean.length > 120) {
      setError('El nombre no puede superar 120 caracteres.');
      return;
    }
    setError(null);
    saveMutation.mutate(clean);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      closeDisabled={saveMutation.isPending}
      title={client ? 'Editar nombre del cliente' : 'Nuevo cliente'}
      description={
        client
          ? 'Actualiza el nombre visible en el selector de ingreso.'
          : 'El cliente ingresará con la contraseña inicial 12345* y deberá cambiarla en su primer ingreso.'
      }
      size="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <AlertBanner variant="error">{error}</AlertBanner>}

        <Input
          label="Nombre completo"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ej. Laura Gómez"
          maxLength={120}
          required
        />

        {!client && (
          <AlertBanner variant="info">
            Contraseña inicial automática: <strong>12345*</strong>. El
            empleado registrará su número de celular al ingresar por primera vez.
          </AlertBanner>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            variant="outline"
            disabled={saveMutation.isPending}
            onClick={onClose}
          >
            Cancelar
          </Button>
          <Button type="submit" loading={saveMutation.isPending}>
            {client ? 'Guardar nombre' : 'Crear cliente'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default function AdminClientsPage() {
  const queryClient = useQueryClient();
  const [nameModalOpen, setNameModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientUser | null>(null);
  const [resetTarget, setResetTarget] = useState<ClientUser | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ClientUser | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    variant: 'success' | 'error';
    message: string;
  } | null>(null);

  const clientsQuery = useQuery({
    queryKey: ['clients'],
    queryFn: () => apiClient.get<ClientUser[]>('/clients'),
  });

  const resetPasswordMutation = useMutation({
    mutationFn: (id: string) =>
      apiClient.post<void>(`/clients/${id}/reset-password`),
    onSuccess: () => {
      const targetName = resetTarget?.name ?? 'El cliente';
      setResetTarget(null);
      setActionFeedback({
        variant: 'success',
        message: `Contraseña de ${targetName} restablecida a 12345*. Deberá cambiarla al volver a ingresar.`,
      });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
    },
    onError: (err) => {
      setResetTarget(null);
      setActionFeedback({
        variant: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : 'No se pudo restablecer la contraseña.',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete<void>(`/clients/${id}`),
    onSuccess: () => {
      const targetName = deleteTarget?.name ?? 'El cliente';
      setDeleteTarget(null);
      setActionFeedback({
        variant: 'success',
        message: `${targetName} fue eliminado correctamente.`,
      });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['auth-users'] });
    },
    onError: (err) => {
      setDeleteTarget(null);
      setActionFeedback({
        variant: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : 'No se pudo eliminar el cliente.',
      });
    },
  });

  const clients = clientsQuery.data ?? [];

  return (
    <AdminShell>
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Clientes
            </h1>
            <p className="text-sm text-slate-500">
              Empleados registrados en la tienda, su saldo actual y estado de
              ingreso.
            </p>
          </div>
          <Button
            leftIcon={<UserPlus className="h-4 w-4" />}
            onClick={() => {
              setActionFeedback(null);
              setEditingClient(null);
              setNameModalOpen(true);
            }}
          >
            Nuevo cliente
          </Button>
        </div>

        {actionFeedback && (
          <AlertBanner variant={actionFeedback.variant}>
            {actionFeedback.message}
          </AlertBanner>
        )}

        {clientsQuery.isLoading ? (
          <div className="flex justify-center py-12">
            <Spinner size="lg" label="Cargando clientes..." />
          </div>
        ) : clientsQuery.isError ? (
          <AlertBanner variant="error" title="Error al cargar clientes">
            {clientsQuery.error instanceof Error
              ? clientsQuery.error.message
              : 'No se pudo consultar /api/clients.'}
          </AlertBanner>
        ) : clients.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" aria-hidden="true" />}
            title="No hay empleados registrados"
            description="Crea el primer empleado para que pueda comprar desde el QR."
            action={
              <Button
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={() => {
                  setEditingClient(null);
                  setNameModalOpen(true);
                }}
              >
                Crear cliente
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {clients.map((client) => {
              const hasDebt = client.debt > 0;
              return (
                <Card key={client.id} className="p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-slate-900">
                          {client.name}
                        </h2>
                        {client.mustChangePassword ? (
                          <Badge variant="amber">Clave inicial (12345*)</Badge>
                        ) : (
                          <Badge variant="emerald">Activo</Badge>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                          {client.phone
                            ? formatPhoneDisplay(client.phone)
                            : 'Primer ingreso pendiente'}
                        </span>
                        <span>
                          Saldo:{' '}
                          <strong
                            className={
                              hasDebt ? 'text-amber-700' : 'text-emerald-700'
                            }
                          >
                            {formatCop(client.debt)}
                          </strong>
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={<Pencil className="h-3.5 w-3.5" />}
                        onClick={() => {
                          setActionFeedback(null);
                          setEditingClient(client);
                          setNameModalOpen(true);
                        }}
                      >
                        Editar
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={<KeyRound className="h-3.5 w-3.5" />}
                        onClick={() => {
                          setActionFeedback(null);
                          setResetTarget(client);
                        }}
                      >
                        Restablecer clave
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        disabled={hasDebt}
                        title={
                          hasDebt
                            ? 'No se puede eliminar un cliente con saldo pendiente'
                            : 'Eliminar cliente'
                        }
                        className="border-rose-200 text-rose-600 hover:bg-rose-50 disabled:border-slate-200 disabled:text-slate-400"
                        leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                        onClick={() => {
                          setActionFeedback(null);
                          setDeleteTarget(client);
                        }}
                      >
                        Eliminar
                      </Button>
                    </div>
                  </div>
                  {hasDebt && (
                    <p className="mt-2 text-[11px] text-amber-700">
                      Tiene saldo pendiente de {formatCop(client.debt)}: no
                      puede eliminarse hasta cerrar cobro.
                    </p>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {nameModalOpen && (
        <ClientNameModal
          key={editingClient?.id ?? 'new'}
          open={nameModalOpen}
          onClose={() => setNameModalOpen(false)}
          client={editingClient}
        />
      )}

      <Modal
        open={Boolean(resetTarget)}
        onClose={() => {
          if (!resetPasswordMutation.isPending) setResetTarget(null);
        }}
        closeDisabled={resetPasswordMutation.isPending}
        title="Restablecer contraseña"
        description={
          resetTarget
            ? `¿Deseas restablecer la contraseña de ${resetTarget.name}?`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button
              variant="outline"
              disabled={resetPasswordMutation.isPending}
              onClick={() => setResetTarget(null)}
            >
              Cancelar
            </Button>
            <Button
              variant="amber"
              loading={resetPasswordMutation.isPending}
              onClick={() => {
                if (resetTarget) {
                  resetPasswordMutation.mutate(resetTarget.id);
                }
              }}
            >
              Restablecer a 12345*
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          La contraseña volverá a ser <strong>12345*</strong> y el empleado
          tendrá que definir una nueva contraseña en su próximo ingreso.
        </p>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleteMutation.isPending) setDeleteTarget(null);
        }}
        closeDisabled={deleteMutation.isPending}
        title="Eliminar cliente"
        description={
          deleteTarget
            ? `¿Seguro que deseas eliminar a ${deleteTarget.name}?`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button
              variant="outline"
              disabled={deleteMutation.isPending}
              onClick={() => setDeleteTarget(null)}
            >
              Cancelar
            </Button>
            <Button
              variant="danger"
              loading={deleteMutation.isPending}
              onClick={() => {
                if (deleteTarget) {
                  deleteMutation.mutate(deleteTarget.id);
                }
              }}
            >
              Sí, eliminar
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          El cliente ya no podrá ingresar ni aparecerá en los listados activos,
          conservando su historial financiero.
        </p>
      </Modal>
    </AdminShell>
  );
}
