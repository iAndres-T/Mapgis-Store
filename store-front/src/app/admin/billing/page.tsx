'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BellRing,
  CalendarClock,
  ExternalLink,
  MessageCircle,
  Receipt,
} from 'lucide-react';
import {
  ApiClientError,
  apiClient,
  type BillingCycle,
  type BillingCycleDetail,
  type ClientUser,
} from '@/lib/api';
import {
  formatBogotaDate,
  formatBogotaDateTime,
  formatCop,
} from '@/lib/utils';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  Modal,
  Spinner,
} from '@/components/ui';
import { AdminShell } from '@/components/admin';

export default function AdminBillingPage() {
  const queryClient = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedCycleId, setSelectedCycleId] = useState<string | null>(null);
  const [createdDetail, setCreatedDetail] = useState<BillingCycleDetail | null>(
    null,
  );
  const [closeError, setCloseError] = useState<string | null>(null);

  const clientsQuery = useQuery({
    queryKey: ['clients'],
    queryFn: () => apiClient.get<ClientUser[]>('/clients'),
  });

  const cyclesQuery = useQuery({
    queryKey: ['billing-cycles'],
    queryFn: () => apiClient.get<BillingCycle[]>('/billing-cycles'),
  });

  const detailQuery = useQuery({
    queryKey: ['billing-cycle-detail', selectedCycleId],
    queryFn: () =>
      apiClient.get<BillingCycleDetail>(`/billing-cycles/${selectedCycleId}`),
    enabled: Boolean(selectedCycleId),
  });

  const closeCycleMutation = useMutation({
    mutationFn: () => apiClient.post<BillingCycleDetail>('/billing-cycles'),
    onSuccess: (detail) => {
      setConfirmOpen(false);
      setCloseError(null);
      setCreatedDetail(detail);
      setSelectedCycleId(detail.id);
      queryClient.invalidateQueries({ queryKey: ['billing-cycles'] });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['me'] });
    },
    onError: (err) => {
      setConfirmOpen(false);
      setCloseError(
        err instanceof ApiClientError
          ? err.message
          : 'No se pudo cerrar el ciclo de cobro.',
      );
    },
  });

  const debtors = (clientsQuery.data ?? []).filter((c) => c.debt > 0);
  const totalPendingDebt = debtors.reduce((sum, c) => sum + c.debt, 0);
  const cycles = cyclesQuery.data ?? [];

  const activeDetail =
    detailQuery.data ??
    (createdDetail && createdDetail.id === selectedCycleId
      ? createdDetail
      : null);

  return (
    <AdminShell>
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Cierres y cobros
            </h1>
            <p className="text-sm text-slate-500">
              Cierra la quincena para generar los enlaces de cobro por WhatsApp.
            </p>
          </div>
          <Button
            variant="primary"
            leftIcon={<BellRing className="h-4 w-4" />}
            onClick={() => {
              setCloseError(null);
              setConfirmOpen(true);
            }}
          >
            Notificar Cobro
          </Button>
        </div>

        {closeError && (
          <AlertBanner variant="warning" title="No se pudo realizar el cierre">
            {closeError}
          </AlertBanner>
        )}

        <Card className="border-amber-200 bg-amber-50/50">
          <CardContent className="flex flex-col justify-between gap-4 pt-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold tracking-wide text-amber-800 uppercase">
                Saldo pendiente por cobrar
              </p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">
                {clientsQuery.isLoading
                  ? 'Calculando...'
                  : formatCop(totalPendingDebt)}
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                {debtors.length === 0
                  ? 'No hay empleados con saldo fiado pendiente.'
                  : `${debtors.length} ${debtors.length === 1 ? 'empleado con saldo pendiente' : 'empleados con saldo pendiente'}.`}
              </p>
            </div>
            <p className="text-xs text-slate-500 sm:max-w-xs sm:text-right">
              Regla de negocio: deben transcurrir al menos 10 días calendario
              entre cierres de quincena.
            </p>
          </CardContent>
        </Card>

        {cyclesQuery.isLoading ? (
          <div className="flex justify-center py-12">
            <Spinner size="lg" label="Cargando ciclos de cobro..." />
          </div>
        ) : cyclesQuery.isError ? (
          <AlertBanner variant="error" title="Error al cargar ciclos">
            {cyclesQuery.error instanceof Error
              ? cyclesQuery.error.message
              : 'No se pudo consultar /api/billing-cycles.'}
          </AlertBanner>
        ) : cycles.length === 0 ? (
          <EmptyState
            icon={<Receipt className="h-6 w-6" aria-hidden="true" />}
            title="Aún no hay cierres registrados"
            description='Cuando cierres la primera quincena con "Notificar Cobro", podrás consultar los cobros aquí.'
          />
        ) : (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold tracking-wide text-slate-600 uppercase">
              Historial de ciclos ({cycles.length})
            </h2>
            {cycles.map((cycle) => (
              <Card key={cycle.id} className="p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold text-slate-900">
                        {formatCop(cycle.totalAmount)}
                      </span>
                      <Badge variant="emerald">Cerrado</Badge>
                    </div>
                    <p className="flex items-center gap-1.5 text-xs text-slate-500">
                      <CalendarClock className="h-3.5 w-3.5" />
                      <span>
                        Cierre: {formatBogotaDateTime(cycle.closedAt)}
                        {cycle.periodStart
                          ? ` · Periodo desde ${formatBogotaDate(cycle.periodStart)}`
                          : ' · Primer cierre'}
                      </span>
                    </p>
                  </div>

                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<MessageCircle className="h-4 w-4" />}
                    onClick={() => setSelectedCycleId(cycle.id)}
                  >
                    Ver cobros / WhatsApp
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => {
          if (!closeCycleMutation.isPending) setConfirmOpen(false);
        }}
        closeDisabled={closeCycleMutation.isPending}
        title="Confirmar cierre de quincena"
        description="Se liquidarán los saldos pendientes de los empleados y se generarán los enlaces de WhatsApp."
        size="md"
        footer={
          <>
            <Button
              variant="outline"
              disabled={closeCycleMutation.isPending}
              onClick={() => setConfirmOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              variant="primary"
              loading={closeCycleMutation.isPending}
              onClick={() => closeCycleMutation.mutate()}
            >
              Confirmar y Notificar Cobro
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {debtors.length === 0 ? (
            <AlertBanner variant="warning">
              Actualmente no hay clientes con deuda mayor a $0. Si confirmas, el
              servidor rechazará el cierre.
            </AlertBanner>
          ) : (
            <>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex items-center justify-between text-sm font-semibold text-slate-900">
                  <span>Total del cierre ({debtors.length} empleados)</span>
                  <span className="text-lg text-emerald-700">
                    {formatCop(totalPendingDebt)}
                  </span>
                </div>
                <ul className="mt-2.5 max-h-52 divide-y divide-slate-200 overflow-y-auto text-xs">
                  {debtors.map((d) => (
                    <li
                      key={d.id}
                      className="flex items-center justify-between py-2"
                    >
                      <span className="font-medium text-slate-800">
                        {d.name}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {formatCop(d.debt)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <p className="text-xs text-slate-500">
                Tras cerrar, las compras fiadas pasarán a estado Saldado y el
                saldo de estos empleados volverá a $0.
              </p>
            </>
          )}
        </div>
      </Modal>

      <Modal
        open={Boolean(selectedCycleId)}
        onClose={() => setSelectedCycleId(null)}
        title="Detalle del ciclo de cobro"
        description={
          activeDetail
            ? `Cerrado el ${formatBogotaDateTime(activeDetail.closedAt)} · Total ${formatCop(activeDetail.totalAmount)}`
            : 'Cargando cobros generados...'
        }
        size="lg"
      >
        {detailQuery.isLoading && !activeDetail ? (
          <div className="flex justify-center py-8">
            <Spinner size="lg" />
          </div>
        ) : detailQuery.isError && !activeDetail ? (
          <AlertBanner variant="error">
            {detailQuery.error instanceof Error
              ? detailQuery.error.message
              : 'No se pudo cargar el detalle del ciclo.'}
          </AlertBanner>
        ) : activeDetail ? (
          <div className="space-y-3">
            {activeDetail.notices.length === 0 ? (
              <EmptyState title="No hubo cobros en este ciclo" />
            ) : (
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {activeDetail.notices.map((notice) => (
                  <li
                    key={notice.chargeId}
                    className="flex flex-col gap-2.5 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">
                        {notice.userName}
                      </p>
                      <p className="text-sm font-bold text-amber-700">
                        {formatCop(notice.amount)}
                      </p>
                    </div>

                    {notice.whatsappLink ? (
                      <a
                        href={notice.whatsappLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                        <span>Enviar cobro por WhatsApp</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ) : (
                      <Badge variant="neutral">Sin celular</Badge>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </Modal>
    </AdminShell>
  );
}
