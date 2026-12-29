'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Smartphone,
  ArrowLeft,
} from 'lucide-react';
import {
  ApiClientError,
  apiClient,
  type PaymentMethod,
  type Product,
  type PurchaseResponse,
  type RegisterPurchaseInput,
} from '@/lib/api';
import { formatBogotaDateTime, formatCop, cn } from '@/lib/utils';
import { AlertBanner, Badge, Button, Modal } from '@/components/ui';

export interface CartLine {
  product: Product;
  quantity: number;
}

export interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
  items: CartLine[];
  currentDebt: number | null;
  requestId: string;
  paymentMethod: PaymentMethod;
  onSelectPaymentMethod: (method: PaymentMethod) => void;
  onPurchaseSuccess: (receipt: PurchaseResponse) => void;
}

type CheckoutStep = 'review' | 'confirm_nequi' | 'receipt';

export function CheckoutModal({
  open,
  onClose,
  items,
  currentDebt,
  requestId,
  paymentMethod,
  onSelectPaymentMethod,
  onPurchaseSuccess,
}: CheckoutModalProps) {
  const queryClient = useQueryClient();
  const [step, setStep] = useState<CheckoutStep>('review');
  const [receipt, setReceipt] = useState<PurchaseResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const total = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );
  const projectedDebt = (currentDebt ?? 0) + total;

  const purchaseMutation = useMutation({
    mutationFn: (payload: RegisterPurchaseInput) =>
      apiClient.post<PurchaseResponse>('/purchases', payload),
    onSuccess: (data) => {
      setErrorMessage(null);
      setReceipt(data);
      setStep('receipt');
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['me'] });
      queryClient.invalidateQueries({ queryKey: ['my-purchases'] });
      onPurchaseSuccess(data);
    },
    onError: (err) => {
      if (err instanceof ApiClientError) {
        if (err.status === 409) {
          queryClient.invalidateQueries({ queryKey: ['products'] });
        }
        setErrorMessage(err.message);
      } else {
        setErrorMessage('No se pudo registrar la compra. Intenta nuevamente.');
      }
    },
  });

  const handleClose = () => {
    if (purchaseMutation.isPending) return;
    setStep('review');
    setReceipt(null);
    setErrorMessage(null);
    onClose();
  };

  const submitPurchase = () => {
    if (items.length === 0 || purchaseMutation.isPending) return;
    setErrorMessage(null);
    purchaseMutation.mutate({
      requestId,
      paymentMethod,
      items: items.map((line) => ({
        productId: line.product.id,
        quantity: line.quantity,
      })),
    });
  };

  const modalTitle =
    step === 'confirm_nequi'
      ? 'Confirmar pago (Nequi o efectivo)'
      : step === 'receipt'
        ? '¡Compra registrada!'
        : 'Confirmar compra';

  const modalFooter =
    step === 'review' ? (
      <>
        <Button
          variant="outline"
          onClick={handleClose}
          disabled={purchaseMutation.isPending}
        >
          Seguir eligiendo
        </Button>

        {paymentMethod === 'PAID' ? (
          <Button
            variant="primary"
            onClick={() => {
              setErrorMessage(null);
              setStep('confirm_nequi');
            }}
          >
            Continuar · Ya pagué ({formatCop(total)})
          </Button>
        ) : (
          <Button
            variant="amber"
            loading={purchaseMutation.isPending}
            onClick={submitPurchase}
          >
            Confirmar compra fiada
          </Button>
        )}
      </>
    ) : step === 'confirm_nequi' ? (
      <>
        <Button
          variant="outline"
          leftIcon={<ArrowLeft className="h-4 w-4" />}
          disabled={purchaseMutation.isPending}
          onClick={() => {
            setErrorMessage(null);
            setStep('review');
          }}
        >
          Volver
        </Button>
        <Button
          variant="primary"
          loading={purchaseMutation.isPending}
          onClick={submitPurchase}
        >
          Sí, ya pagué · Registrar compra
        </Button>
      </>
    ) : step === 'receipt' && receipt ? (
      <>
        <Button variant="outline" fullWidth onClick={handleClose}>
          Seguir comprando
        </Button>
        <Link
          href="/me"
          onClick={handleClose}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
        >
          Ver mi saldo
        </Link>
      </>
    ) : undefined;

  return (
    <Modal
      open={open}
      onClose={handleClose}
      closeDisabled={purchaseMutation.isPending}
      title={modalTitle}
      description={
        step === 'review'
          ? 'Revisa tus productos y selecciona cómo realizaste el pago.'
          : undefined
      }
      footer={modalFooter}
      size="md"
    >
      {step === 'review' && (
        <div className="space-y-3">
          {errorMessage && (
            <AlertBanner variant="error">{errorMessage}</AlertBanner>
          )}

          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
            <p className="mb-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Resumen de productos
            </p>
            <ul className="max-h-36 divide-y divide-slate-200 overflow-y-auto pr-1">
              {items.map(({ product, quantity }) => (
                <li
                  key={product.id}
                  className="flex items-center justify-between gap-3 py-1.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">
                      {product.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {quantity} × {formatCop(product.price)}
                    </p>
                  </div>
                  <span className="shrink-0 font-semibold text-slate-900">
                    {formatCop(product.price * quantity)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-2.5 flex items-center justify-between border-t border-slate-200 pt-2.5">
              <span className="text-sm font-semibold text-slate-700">
                Total a pagar
              </span>
              <span className="text-lg font-bold text-slate-900 sm:text-xl">
                {formatCop(total)}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-slate-800">
              ¿Cómo vas a pagar?
            </p>

            <button
              type="button"
              onClick={() => {
                setErrorMessage(null);
                onSelectPaymentMethod('ON_CREDIT');
              }}
              className={cn(
                'flex w-full items-start gap-3 rounded-2xl border p-3 text-left transition-all cursor-pointer',
                paymentMethod === 'ON_CREDIT'
                  ? 'border-amber-500 bg-amber-50/80 ring-2 ring-amber-200'
                  : 'border-slate-200 bg-white hover:border-slate-300',
              )}
            >
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 sm:h-10 sm:w-10">
                <CreditCard className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 sm:text-base">
                    Por pagar (Fiado)
                  </span>
                  <Badge variant="amber">Quincena</Badge>
                </div>
                <p className="mt-0.5 text-xs text-slate-600">
                  Se suma a tu cuenta y te llegará el cobro por WhatsApp al
                  cierre de quincena.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setErrorMessage(null);
                onSelectPaymentMethod('PAID');
              }}
              className={cn(
                'flex w-full items-start gap-3 rounded-2xl border p-3 text-left transition-all cursor-pointer',
                paymentMethod === 'PAID'
                  ? 'border-emerald-500 bg-emerald-50/80 ring-2 ring-emerald-200'
                  : 'border-slate-200 bg-white hover:border-slate-300',
              )}
            >
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 sm:h-10 sm:w-10">
                <Smartphone className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 sm:text-base">
                    Ya pagué (Nequi o efectivo)
                  </span>
                  <Badge variant="emerald">Saldado</Badge>
                </div>
                <p className="mt-0.5 text-xs text-slate-600">
                  Pagaste con el QR físico de Nequi o dejaste el dinero en
                  efectivo.
                </p>
              </div>
            </button>
          </div>

          {paymentMethod === 'ON_CREDIT' && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-sm text-amber-950">
              <div className="flex items-center justify-between text-xs text-amber-800">
                <span>Saldo actual</span>
                <span>
                  {currentDebt !== null ? formatCop(currentDebt) : '—'}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between text-xs text-amber-800">
                <span>Esta compra</span>
                <span>+ {formatCop(total)}</span>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-amber-200 pt-2 font-bold">
                <span>Nuevo saldo proyectado</span>
                <span>{formatCop(projectedDebt)}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {step === 'confirm_nequi' && (
        <div className="space-y-3">
          {errorMessage && (
            <AlertBanner variant="error">{errorMessage}</AlertBanner>
          )}

          <div className="flex flex-col items-center rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-5 text-center sm:px-5 sm:py-6">
            <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-xs sm:h-12 sm:w-12">
              <Smartphone className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase">
              Total pagado (Nequi o efectivo)
            </p>
            <p className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {formatCop(total)}
            </p>
            <p className="mt-2.5 text-sm font-medium text-slate-700">
              ¿Confirmas que ya pagaste con el QR físico de Nequi o dejaste el
              dinero en efectivo?
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Esta compra quedará marcada como <strong>Saldada</strong> y no se
              sumará a tu deuda.
            </p>
          </div>
        </div>
      )}

      {step === 'receipt' && receipt && (
        <div className="space-y-3">
          <div className="flex flex-col items-center rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-4 text-center sm:py-5">
            <CheckCircle2
              className="mb-2 h-9 w-9 text-emerald-600 sm:h-10 sm:w-10"
              aria-hidden="true"
            />
            <p className="text-base font-bold text-slate-900">
              Compra registrada con éxito
            </p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-700">
              {formatCop(receipt.total)}
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              <Badge
                variant={
                  receipt.paymentMethod === 'PAID' ? 'emerald' : 'amber'
                }
              >
                {receipt.paymentMethod === 'PAID'
                  ? 'Nequi / Efectivo · Saldado'
                  : 'Por pagar · Fiado'}
              </Badge>
              <Badge
                variant={receipt.status === 'SETTLED' ? 'emerald' : 'amber'}
              >
                {receipt.status === 'SETTLED' ? 'SETTLED' : 'PENDING'}
              </Badge>
            </div>
            <p className="mt-2 flex items-center gap-1 text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {formatBogotaDateTime(receipt.createdAt)}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-3 text-sm">
            <p className="mb-2 text-xs font-semibold text-slate-500 uppercase">
              Detalle ({receipt.items.length}{' '}
              {receipt.items.length === 1 ? 'ítem' : 'ítems'})
            </p>
            <ul className="max-h-32 space-y-1.5 overflow-y-auto text-slate-700">
              {receipt.items.map((item) => (
                <li
                  key={item.productId}
                  className="flex items-center justify-between text-xs"
                >
                  <span>
                    {item.quantity} × {formatCop(item.unitPrice)}
                  </span>
                  <span className="font-semibold text-slate-900">
                    {formatCop(item.subtotal)}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-2.5 border-t border-slate-100 pt-2 font-mono text-[11px] text-slate-400">
              Ref: {receipt.id}
            </p>
          </div>
        </div>
      )}
    </Modal>
  );
}
