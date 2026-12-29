'use client';

import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Minus,
  Package,
  Plus,
  Search,
  ShoppingBag,
  ShoppingCart,
  X,
} from 'lucide-react';
import {
  ApiClientError,
  apiClient,
  type PaymentMethod,
  type Product,
} from '@/lib/api';
import { useSession } from '@/lib/auth/session-store';
import { cn, formatCop, generateUuidV4 } from '@/lib/utils';
import {
  AlertBanner,
  Badge,
  Button,
  EmptyState,
  Input,
  Spinner,
} from '@/components/ui';
import {
  CheckoutModal,
  ClientShell,
  useMeQuery,
  type CartLine,
} from '@/components/client';

function ShopCatalog() {
  const meQuery = useMeQuery();
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [cartQuantities, setCartQuantities] = useState<Record<string, number>>(
    {},
  );
  const [knownProducts, setKnownProducts] = useState<Record<string, Product>>(
    {},
  );
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>('ON_CREDIT');
  const [requestId, setRequestId] = useState<string>(() => generateUuidV4());
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const productsQuery = useQuery({
    queryKey: ['products', debouncedSearch],
    queryFn: () =>
      apiClient.get<Product[]>('/products', {
        query: debouncedSearch ? { search: debouncedSearch } : undefined,
      }),
  });

  useEffect(() => {
    if (!productsQuery.data) return;
    setKnownProducts((prev) => {
      const next = { ...prev };
      for (const product of productsQuery.data) {
        next[product.id] = product;
      }
      return next;
    });
  }, [productsQuery.data]);

  const cartLines = useMemo<CartLine[]>(() => {
    const lines: CartLine[] = [];
    for (const [productId, quantity] of Object.entries(cartQuantities)) {
      const product = knownProducts[productId];
      if (product && quantity > 0) {
        lines.push({ product, quantity });
      }
    }
    return lines;
  }, [cartQuantities, knownProducts]);

  const totalItems = useMemo(
    () => cartLines.reduce((sum, line) => sum + line.quantity, 0),
    [cartLines],
  );
  const totalAmount = useMemo(
    () =>
      cartLines.reduce(
        (sum, line) => sum + line.product.price * line.quantity,
        0,
      ),
    [cartLines],
  );

  const updateQuantity = (product: Product, delta: number) => {
    setKnownProducts((prev) => ({ ...prev, [product.id]: product }));
    const current = cartQuantities[product.id] ?? 0;
    const nextQty = Math.max(0, Math.min(product.stock, current + delta));
    if (nextQty === current) {
      return;
    }
    setCartQuantities((prev) => {
      const next = { ...prev };
      if (nextQty === 0) {
        delete next[product.id];
      } else {
        next[product.id] = nextQty;
      }
      return next;
    });
    setRequestId(generateUuidV4());
  };

  const handlePaymentMethodChange = (nextMethod: PaymentMethod) => {
    if (nextMethod !== paymentMethod) {
      setPaymentMethod(nextMethod);
      setRequestId(generateUuidV4());
    }
  };

  const handlePurchaseSuccess = () => {
    setCartQuantities({});
    setPaymentMethod('ON_CREDIT');
    setRequestId(generateUuidV4());
  };

  const products = productsQuery.data ?? [];

  return (
    <div className={cn('space-y-4', totalItems > 0 && 'pb-24')}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Alacena de productos
          </h1>
          <p className="text-sm text-slate-500">
            Elige lo que vas a llevar y suma a tu quincena o paga con Nequi /
            efectivo.
          </p>
        </div>
      </div>

      {meQuery.isError && meQuery.error instanceof ApiClientError && (
        <AlertBanner variant="warning" title="Perfil de empleado no encontrado">
          {meQuery.error.message} Verifica que tu sesión corresponda a un
          empleado activo.
        </AlertBanner>
      )}

      <div className="sticky top-[65px] z-20 -mx-4 bg-slate-50/95 px-4 py-2 backdrop-blur-xs sm:static sm:mx-0 sm:bg-transparent sm:p-0">
        <Input
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Buscar snacks, bebidas, dulces..."
          aria-label="Buscar productos"
          leftAddon={<Search className="h-4 w-4" aria-hidden="true" />}
          rightAddon={
            searchInput ? (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Limpiar búsqueda"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            ) : undefined
          }
        />
      </div>

      {productsQuery.isLoading ? (
        <div className="flex flex-col items-center justify-center gap-2 py-16">
          <Spinner size="lg" label="Cargando catálogo..." />
          <p className="text-sm text-slate-500">Cargando catálogo...</p>
        </div>
      ) : productsQuery.isError ? (
        <AlertBanner variant="error" title="No se pudo cargar el catálogo">
          {productsQuery.error instanceof Error
            ? productsQuery.error.message
            : 'Error de conexión con el servidor.'}
        </AlertBanner>
      ) : products.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-6 w-6" aria-hidden="true" />}
          title={
            debouncedSearch
              ? 'No encontramos ese producto'
              : 'Aún no hay productos disponibles'
          }
          description={
            debouncedSearch
              ? `No hay coincidencias para "${debouncedSearch}".`
              : 'Pide al administrador que agregue productos a la alacena.'
          }
          action={
            debouncedSearch ? (
              <Button variant="outline" onClick={() => setSearchInput('')}>
                Ver todos los productos
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => {
            const qty = cartQuantities[product.id] ?? 0;
            const outOfStock = product.stock <= 0;
            const maxReached = qty >= product.stock;

            return (
              <article
                key={product.id}
                className={cn(
                  'flex items-center gap-3.5 rounded-2xl border bg-white p-3.5 shadow-xs transition-colors sm:flex-col sm:items-stretch',
                  qty > 0
                    ? 'border-emerald-400 ring-1 ring-emerald-200'
                    : 'border-slate-200',
                  outOfStock && 'opacity-75',
                )}
              >
                <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 sm:h-36 sm:w-full">
                  {product.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Package
                      className="h-8 w-8 text-slate-400"
                      aria-hidden="true"
                    />
                  )}
                  {outOfStock && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-900/50">
                      <Badge variant="red">Agotado</Badge>
                    </div>
                  )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between gap-2.5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="line-clamp-2 text-sm font-semibold text-slate-900 sm:text-base">
                        {product.name}
                      </h2>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-base font-bold text-emerald-700">
                        {formatCop(product.price)}
                      </span>
                      {!outOfStock && (
                        <span className="text-xs font-medium text-slate-500">
                          Disp: {product.stock}
                        </span>
                      )}
                    </div>
                  </div>

                  {outOfStock ? (
                    <Button variant="outline" size="sm" disabled fullWidth>
                      Agotado
                    </Button>
                  ) : qty === 0 ? (
                    <Button
                      variant="primary"
                      size="sm"
                      fullWidth
                      leftIcon={<Plus className="h-4 w-4" />}
                      onClick={() => updateQuantity(product, 1)}
                    >
                      Agregar
                    </Button>
                  ) : (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-1">
                      <button
                        type="button"
                        aria-label={`Quitar uno de ${product.name}`}
                        onClick={() => updateQuantity(product, -1)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-white text-slate-700 shadow-2xs transition-colors hover:bg-slate-100 cursor-pointer"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="min-w-8 text-center text-sm font-bold text-emerald-900">
                        {qty}
                      </span>
                      <button
                        type="button"
                        aria-label={`Agregar uno más de ${product.name}`}
                        disabled={maxReached}
                        onClick={() => updateQuantity(product, 1)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-2xs transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-300 cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {totalItems > 0 && (
        <div className="fixed inset-x-0 bottom-16 z-30 px-4 sm:bottom-5">
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 rounded-2xl border border-emerald-700/20 bg-slate-900 px-4 py-3 text-white shadow-xl">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <ShoppingCart className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs text-slate-300">
                  {totalItems}{' '}
                  {totalItems === 1 ? 'producto' : 'productos'}
                </p>
                <p className="text-lg font-bold tracking-tight">
                  {formatCop(totalAmount)}
                </p>
              </div>
            </div>

            <Button
              variant="primary"
              size="md"
              onClick={() => setCheckoutOpen(true)}
            >
              Confirmar compra
            </Button>
          </div>
        </div>
      )}

      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        items={cartLines}
        currentDebt={meQuery.data?.debt ?? null}
        requestId={requestId}
        paymentMethod={paymentMethod}
        onSelectPaymentMethod={handlePaymentMethodChange}
        onPurchaseSuccess={handlePurchaseSuccess}
      />
    </div>
  );
}

export default function ShopPage() {
  const session = useSession();

  return (
    <ClientShell>
      <ShopCatalog key={session.userId ?? 'anonymous'} />
    </ClientShell>
  );
}
