'use client';

import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ImagePlus, Trash2 } from 'lucide-react';
import { ApiClientError, apiClient, type Product } from '@/lib/api';
import { AlertBanner, Button, Input, Modal } from '@/components/ui';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export interface ProductFormModalProps {
  open: boolean;
  onClose: () => void;
  product: Product | null;
}

function ProductFormBody({
  product,
  onClose,
}: {
  product: Product | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(product);

  const [name, setName] = useState(product?.name ?? '');
  const [price, setPrice] = useState(
    product !== null ? String(product.price) : '',
  );
  const [stock, setStock] = useState(
    product !== null ? String(product.stock) : '0',
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [cloudinaryFallbackReady, setCloudinaryFallbackReady] = useState(false);

  const saveMutation = useMutation({
    mutationFn: async (opts?: { skipImage?: boolean }) => {
      const cleanName = name.trim();
      const parsedPrice = Number(price.trim());
      const parsedStock = Number(stock.trim());
      const fileToSend = opts?.skipImage ? null : imageFile;

      if (!isEditing) {
        if (fileToSend) {
          const formData = new FormData();
          formData.append('name', cleanName);
          formData.append('price', String(parsedPrice));
          formData.append('stock', String(parsedStock));
          formData.append('image', fileToSend);
          return apiClient.post<Product>('/products', formData);
        }

        return apiClient.post<Product>('/products', {
          name: cleanName,
          price: parsedPrice,
          stock: parsedStock,
        });
      }

      if (!product) {
        throw new Error('Producto no encontrado');
      }

      // En PATCH omitimos campos sin cambios o vacíos para evitar coerción "" -> 0.
      if (fileToSend) {
        const formData = new FormData();
        if (cleanName !== product.name) {
          formData.append('name', cleanName);
        }
        if (parsedPrice !== product.price) {
          formData.append('price', String(parsedPrice));
        }
        if (parsedStock !== product.stock) {
          formData.append('stock', String(parsedStock));
        }
        formData.append('image', fileToSend);
        return apiClient.patch<Product>(`/products/${product.id}`, formData);
      }

      const patchPayload: { name?: string; price?: number; stock?: number } =
        {};
      if (cleanName !== product.name) {
        patchPayload.name = cleanName;
      }
      if (parsedPrice !== product.price) {
        patchPayload.price = parsedPrice;
      }
      if (parsedStock !== product.stock) {
        patchPayload.stock = parsedStock;
      }

      if (Object.keys(patchPayload).length === 0) {
        return product;
      }

      return apiClient.patch<Product>(`/products/${product.id}`, patchPayload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      onClose();
    },
    onError: (err) => {
      if (err instanceof ApiClientError && err.status === 422 && imageFile) {
        setCloudinaryFallbackReady(true);
        setValidationError(
          `${err.message} Puedes guardar el producto sin imagen por ahora.`,
        );
      } else if (err instanceof ApiClientError) {
        setCloudinaryFallbackReady(false);
        setValidationError(err.message);
      } else {
        setCloudinaryFallbackReady(false);
        setValidationError('No se pudo guardar el producto.');
      }
    },
  });

  const validateForm = (): boolean => {
    const cleanName = name.trim();
    if (!cleanName) {
      setValidationError('El nombre del producto es obligatorio.');
      return false;
    }
    if (cleanName.length > 120) {
      setValidationError('El nombre no puede superar 120 caracteres.');
      return false;
    }

    const priceTrimmed = price.trim();
    if (!/^\d+$/.test(priceTrimmed) || Number(priceTrimmed) < 1) {
      setValidationError('El precio debe ser un entero positivo en COP (mínimo $1).');
      return false;
    }

    const stockTrimmed = stock.trim();
    if (!/^\d+$/.test(stockTrimmed)) {
      setValidationError('El stock debe ser un número entero mayor o igual a 0.');
      return false;
    }

    setValidationError(null);
    return true;
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setCloudinaryFallbackReady(false);
    if (!validateForm()) return;
    saveMutation.mutate({});
  };

  const handleSaveWithoutImage = () => {
    setImageFile(null);
    setFileInputKey((k) => k + 1);
    setCloudinaryFallbackReady(false);
    if (!validateForm()) return;
    saveMutation.mutate({ skipImage: true });
  };

  const handleFileChange = (file: File | undefined) => {
    setCloudinaryFallbackReady(false);
    if (!file) {
      setImageFile(null);
      return;
    }
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setValidationError(
        'Formato no permitido. Usa únicamente JPG, PNG o WebP.',
      );
      setImageFile(null);
      setFileInputKey((k) => k + 1);
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setValidationError('La imagen no puede superar los 2 MB.');
      setImageFile(null);
      setFileInputKey((k) => k + 1);
      return;
    }
    setValidationError(null);
    setImageFile(file);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {validationError && (
        <AlertBanner variant={cloudinaryFallbackReady ? 'warning' : 'error'}>
          <div className="space-y-2">
            <p>{validationError}</p>
            {cloudinaryFallbackReady && (
              <Button
                size="sm"
                variant="outline"
                loading={saveMutation.isPending}
                onClick={handleSaveWithoutImage}
              >
                Guardar sin imagen
              </Button>
            )}
          </div>
        </AlertBanner>
      )}

      <Input
        label="Nombre del producto"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Ej. Coca-Cola 400ml"
        maxLength={120}
        required
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Input
          label="Precio (COP)"
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="3500"
          hint="Sin puntos ni decimales"
          required
        />

        <Input
          label="Stock disponible"
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          value={stock}
          onChange={(e) => setStock(e.target.value)}
          placeholder="12"
          required
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="product-image-input"
          className="text-sm font-medium text-slate-700"
        >
          Imagen (opcional)
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="product-image-input"
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ImagePlus className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <span>
              {imageFile ? imageFile.name : 'Seleccionar imagen (JPG/PNG/WebP)'}
            </span>
          </label>
          <input
            key={fileInputKey}
            id="product-image-input"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => handleFileChange(e.target.files?.[0])}
          />
          {imageFile && (
            <Button
              size="sm"
              variant="ghost"
              leftIcon={<Trash2 className="h-4 w-4" />}
              onClick={() => {
                setImageFile(null);
                setFileInputKey((k) => k + 1);
                setCloudinaryFallbackReady(false);
              }}
            >
              Quitar
            </Button>
          )}
        </div>
        <p className="text-xs text-slate-500">
          Máximo 2 MB. Si Cloudinary aún no está configurado en el servidor,
          puedes crear el producto sin foto.
        </p>
      </div>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button
          variant="outline"
          onClick={onClose}
          disabled={saveMutation.isPending}
        >
          Cancelar
        </Button>
        <Button type="submit" loading={saveMutation.isPending}>
          {isEditing ? 'Guardar cambios' : 'Crear producto'}
        </Button>
      </div>
    </form>
  );
}

export function ProductFormModal({
  open,
  onClose,
  product,
}: ProductFormModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={product ? 'Editar producto' : 'Nuevo producto'}
      description={
        product
          ? 'Modifica el nombre, precio, stock o foto del producto.'
          : 'Agrega un producto al catálogo de la alacena.'
      }
      size="md"
    >
      {open && (
        <ProductFormBody
          key={product?.id ?? 'new'}
          product={product}
          onClose={onClose}
        />
      )}
    </Modal>
  );
}
