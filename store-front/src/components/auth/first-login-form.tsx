'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Phone,
} from 'lucide-react';
import {
  ApiClientError,
  apiClient,
  type ClientUser,
  type FirstLoginResult,
} from '@/lib/api';
import { decodeJwtPayload } from '@/lib/auth/jwt';
import { setAuthToken, useSession } from '@/lib/auth/session-store';
import {
  AlertBanner,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from '@/components/ui';

const COLOMBIAN_MOBILE_REGEX = /^3\d{9}$/;

export function FirstLoginForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const session = useSession();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const firstLoginMutation = useMutation({
    mutationFn: async (input: { newPassword: string; phone: string }) => {
      const result = await apiClient.post<FirstLoginResult>(
        '/auth/first-login',
        input,
      );

      queryClient.clear();
      setAuthToken(result.token);

      try {
        const profile = await apiClient.get<ClientUser>('/auth/me');
        setAuthToken(result.token, profile);
      } catch {
        // SessionChrome hidratará el perfil si es necesario.
      }

      return result;
    },
    onSuccess: (result) => {
      setFormError(null);
      const payload = decodeJwtPayload(result.token);
      router.replace(payload?.role === 'ADMIN' ? '/admin' : '/shop');
    },
    onError: (err) => {
      setFormError(
        err instanceof ApiClientError
          ? err.message
          : 'No se pudo completar el primer ingreso.',
      );
    },
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();

    if (newPassword.length < 6) {
      setFormError('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (newPassword === '12345*') {
      setFormError(
        'La nueva contraseña debe ser diferente a la contraseña inicial (12345*).',
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setFormError('Las contraseñas no coinciden.');
      return;
    }

    const cleanPhone = phone.replace(/\D/g, '');
    if (!COLOMBIAN_MOBILE_REGEX.test(cleanPhone)) {
      setFormError(
        'Ingresa un celular colombiano válido de 10 dígitos iniciando en 3 (ej. 3001234567).',
      );
      return;
    }

    setFormError(null);
    firstLoginMutation.mutate({ newPassword, phone: cleanPhone });
  };

  const handleBackToLogin = () => {
    session.clearSession();
    queryClient.clear();
    router.replace('/login');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8">
      <Card className="w-full max-w-md shadow-sm">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <KeyRound className="h-6 w-6" aria-hidden="true" />
          </div>
          <CardTitle className="text-xl">Activa tu cuenta</CardTitle>
          <CardDescription>
            Por seguridad, cambia la clave inicial y registra tu WhatsApp para
            recibir los cobros de quincena.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {formError && <AlertBanner variant="error">{formError}</AlertBanner>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Nueva contraseña"
              type={showPassword ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                setFormError(null);
              }}
              placeholder="Mínimo 6 caracteres"
              hint="Debe ser diferente de 12345*."
              autoComplete="new-password"
              leftAddon={<Lock className="h-4 w-4" aria-hidden="true" />}
              rightAddon={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? 'Ocultar contraseña' : 'Ver contraseña'
                  }
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              }
              disabled={firstLoginMutation.isPending}
              required
            />

            <Input
              label="Confirmar contraseña"
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                setFormError(null);
              }}
              placeholder="Repite la nueva contraseña"
              autoComplete="new-password"
              leftAddon={<Lock className="h-4 w-4" aria-hidden="true" />}
              disabled={firstLoginMutation.isPending}
              required
            />

            <Input
              label="Celular (WhatsApp)"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                setFormError(null);
              }}
              placeholder="3001234567"
              hint="10 dígitos iniciando en 3 (formato Colombia)."
              leftAddon={<Phone className="h-4 w-4" aria-hidden="true" />}
              disabled={firstLoginMutation.isPending}
              required
            />

            <Button
              type="submit"
              fullWidth
              size="lg"
              loading={firstLoginMutation.isPending}
            >
              Guardar y continuar
            </Button>
          </form>

          <Button
            variant="ghost"
            fullWidth
            size="sm"
            leftIcon={<LogOut className="h-4 w-4" />}
            disabled={firstLoginMutation.isPending}
            onClick={handleBackToLogin}
          >
            Volver al ingreso
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
