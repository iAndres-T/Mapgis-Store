'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { ApiClientError, apiClient, type Product } from '@/lib/api';
import { formatCop } from '@/lib/utils';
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
import { AdminShell, ProductFormModal } from '@/components/admin';

export default function AdminProductsPage() {
  const queryClient = useQueryClient();
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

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

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete<void>(`/products/${id}`),
    onSuccess: () => {
      setDeletingProduct(null);
      setDeleteError(null);
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
    onError: (err) => {
      setDeleteError(
        err instanceof ApiClientError
          ? err.message
          : 'No se pudo eliminar el producto.',
      );
    },
  });

  const products = productsQuery.data ?? [];

  const openCreate = () => {
    setEditingProduct(null);
    setFormOpen(true);
  };

  const openEdit = (product: Product) => {
    setEditingProduct(product);
    setFormOpen(true);
  };

  return (
    <AdminShell>
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Productos
            </h1>
            <p className="text-sm text-slate-500">
              Administra el catálogo, precios en COP y existencias.
            </p>
          </div>
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            Nuevo producto
          </Button>
        </div>

        <Input
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Buscar producto por nombre..."
          aria-label="Buscar productos"
          leftAddon={<Search className="h-4 w-4" aria-hidden="true" />}
          rightAddon={
            searchInput ? (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Limpiar búsqueda"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            ) : undefined
          }
        />

        {productsQuery.isLoading ? (
          <div className="flex justify-center py-12">
            <Spinner size="lg" label="Cargando productos..." />
          </div>
        ) : productsQuery.isError ? (
          <AlertBanner variant="error" title="Error al cargar productos">
            {productsQuery.error instanceof Error
              ? productsQuery.error.message
              : 'No se pudo consultar /api/products.'}
          </AlertBanner>
        ) : products.length === 0 ? (
          <EmptyState
            icon={<Package className="h-6 w-6" aria-hidden="true" />}
            title={
              debouncedSearch
                ? 'Sin coincidencias'
                : 'No hay productos registrados'
            }
            description={
              debouncedSearch
                ? `No encontramos productos que coincidan con "${debouncedSearch}".`
                : 'Crea el primer producto de la alacena para comenzar.'
            }
            action={
              !debouncedSearch ? (
                <Button
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={openCreate}
                >
                  Crear producto
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            {/* Tabla para escritorio */}
            <Card className="hidden overflow-hidden md:block">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    <tr>
                      <th className="px-4 py-3">Producto</th>
                      <th className="px-4 py-3">Precio</th>
                      <th className="px-4 py-3">Stock</th>
                      <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {products.map((product) => (
                      <tr key={product.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
                              {product.imageUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={product.imageUrl}
                                  alt={product.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <Package
                                  className="h-4 w-4 text-slate-400"
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                            <span className="font-semibold text-slate-900">
                              {product.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-800">
                          {formatCop(product.price)}
                        </td>
                        <td className="px-4 py-3">
                          {product.stock === 0 ? (
                            <Badge variant="red">Agotado (0)</Badge>
                          ) : (
                            <Badge variant="emerald">{product.stock} und.</Badge>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              leftIcon={<Pencil className="h-3.5 w-3.5" />}
                              onClick={() => openEdit(product)}
                            >
                              Editar
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                              onClick={() => {
                                setDeleteError(null);
                                setDeletingProduct(product);
                              }}
                            >
                              Eliminar
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Tarjetas para móvil */}
            <div className="space-y-3 md:hidden">
              {products.map((product) => (
                <Card key={product.id} className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
                      {product.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Package
                          className="h-5 w-5 text-slate-400"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900">
                        {product.name}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-emerald-700">
                          {formatCop(product.price)}
                        </span>
                        {product.stock === 0 ? (
                          <Badge variant="red">Agotado</Badge>
                        ) : (
                          <Badge variant="emerald">
                            Stock: {product.stock}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2 border-t border-slate-100 pt-3">
                    <Button
                      size="sm"
                      variant="outline"
                      fullWidth
                      leftIcon={<Pencil className="h-3.5 w-3.5" />}
                      onClick={() => openEdit(product)}
                    >
                      Editar
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      fullWidth
                      className="border-rose-200 text-rose-600 hover:bg-rose-50"
                      leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                      onClick={() => {
                        setDeleteError(null);
                        setDeletingProduct(product);
                      }}
                    >
                      Eliminar
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>

      <ProductFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        product={editingProduct}
      />

      <Modal
        open={Boolean(deletingProduct)}
        onClose={() => {
          if (!deleteMutation.isPending) {
            setDeletingProduct(null);
          }
        }}
        closeDisabled={deleteMutation.isPending}
        title="Eliminar producto"
        description={
          deletingProduct
            ? `¿Seguro que deseas eliminar "${deletingProduct.name}" del catálogo?`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button
              variant="outline"
              disabled={deleteMutation.isPending}
              onClick={() => setDeletingProduct(null)}
            >
              Cancelar
            </Button>
            <Button
              variant="danger"
              loading={deleteMutation.isPending}
              onClick={() => {
                if (deletingProduct) {
                  deleteMutation.mutate(deletingProduct.id);
                }
              }}
            >
              Sí, eliminar
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-sm text-slate-600">
          {deleteError && <AlertBanner variant="error">{deleteError}</AlertBanner>}
          <p>
            El producto dejará de aparecer en el catálogo, pero el historial de
            compras pasadas se mantiene intacto.
          </p>
        </div>
      </Modal>
    </AdminShell>
  );
}
