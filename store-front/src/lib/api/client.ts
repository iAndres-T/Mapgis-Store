import { sessionHeaderProvider } from '@/lib/auth/session-store';
import type { ApiResponse } from './types';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api/backend'
).replace(/\/+$/, '');

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors?: string[];

  constructor(
    status: number,
    code: string,
    message: string,
    fieldErrors?: string[],
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export type QueryValue = string | number | boolean | null | undefined;

export interface ApiRequestOptions
  extends Omit<RequestInit, 'body' | 'headers'> {
  body?: unknown;
  headers?: Record<string, string>;
  query?: Record<string, QueryValue>;
  skipUnauthorizedHandler?: boolean;
}

function buildRequestUrl(
  path: string,
  query?: Record<string, QueryValue>,
): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const baseUrl = `${API_BASE_URL}${normalizedPath}`;

  if (!query) {
    return baseUrl;
  }

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value));
    }
  }

  const queryString = params.toString();
  return queryString ? `${baseUrl}?${queryString}` : baseUrl;
}

function normalizeErrorMessage(
  rawMessage: unknown,
  fallbackStatus: number,
): { message: string; fieldErrors?: string[] } {
  if (Array.isArray(rawMessage)) {
    const messages = rawMessage
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
    if (messages.length > 0) {
      return {
        message: messages.join('. '),
        fieldErrors: messages,
      };
    }
  }

  if (typeof rawMessage === 'string' && rawMessage.trim().length > 0) {
    return { message: rawMessage };
  }

  if (fallbackStatus === 429) {
    return {
      message: 'Demasiados intentos. Espera un momento antes de intentar de nuevo.',
    };
  }

  if (fallbackStatus === 401) {
    return {
      message: 'Tu sesión no es válida o expiró. Inicia sesión nuevamente.',
    };
  }

  return {
    message: 'Ocurrió un error inesperado al comunicarse con el servidor.',
  };
}

function fallbackErrorCode(status: number): string {
  switch (status) {
    case 400:
      return 'BAD_REQUEST';
    case 401:
      return 'UNAUTHORIZED';
    case 403:
      return 'FORBIDDEN';
    case 404:
      return 'NOT_FOUND';
    case 409:
      return 'CONFLICT';
    case 422:
      return 'UNPROCESSABLE_ENTITY';
    case 429:
      return 'TOO_MANY_REQUESTS';
    case 503:
      return 'SERVICE_UNAVAILABLE';
    default:
      return status >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR';
  }
}

function isApiEnvelope<T>(value: unknown): value is ApiResponse<T> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'data' in value &&
    'status' in value &&
    'code' in value
  );
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const {
    body,
    headers: customHeaders,
    query,
    skipUnauthorizedHandler = false,
    ...fetchOptions
  } = options;

  const url = buildRequestUrl(path, query);
  const headers = new Headers({
    Accept: 'application/json',
    ...sessionHeaderProvider.getAuthHeaders(),
    ...customHeaders,
  });

  let requestBody: BodyInit | undefined;
  if (body instanceof FormData) {
    headers.delete('Content-Type');
    requestBody = body;
  } else if (body !== undefined) {
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    requestBody = typeof body === 'string' ? body : JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...fetchOptions,
      headers,
      body: requestBody,
    });
  } catch {
    throw new ApiClientError(
      0,
      'NETWORK_ERROR',
      'No se pudo conectar con el servidor. Verifica tu conexión e inténtalo de nuevo.',
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const rawText = await response.text();
  let parsed: unknown = null;

  if (rawText.trim().length > 0) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      if (!response.ok) {
        throw new ApiClientError(
          response.status,
          fallbackErrorCode(response.status),
          normalizeErrorMessage(null, response.status).message,
        );
      }
      throw new ApiClientError(
        response.status,
        'INVALID_RESPONSE',
        'La respuesta del servidor no tiene un formato JSON válido.',
      );
    }
  }

  if (!response.ok) {
    const errorEnvelope =
      typeof parsed === 'object' && parsed !== null
        ? (parsed as Partial<ApiResponse<null>>)
        : null;
    const code =
      typeof errorEnvelope?.code === 'string' && errorEnvelope.code.length > 0
        ? errorEnvelope.code
        : fallbackErrorCode(response.status);
    const { message, fieldErrors } = normalizeErrorMessage(
      errorEnvelope?.message,
      response.status,
    );

    if (response.status === 401 && !skipUnauthorizedHandler) {
      const normalizedPath = path.startsWith('/') ? path : `/${path}`;
      sessionHeaderProvider.onUnauthorized?.({ path: normalizedPath });
    }

    throw new ApiClientError(response.status, code, message, fieldErrors);
  }

  if (isApiEnvelope<T>(parsed)) {
    return parsed.data;
  }

  return parsed as T;
}

export const apiClient = {
  get<T>(
    path: string,
    options?: Omit<ApiRequestOptions, 'method' | 'body'>,
  ): Promise<T> {
    return apiRequest<T>(path, { ...options, method: 'GET' });
  },
  post<T>(
    path: string,
    body?: unknown,
    options?: Omit<ApiRequestOptions, 'method' | 'body'>,
  ): Promise<T> {
    return apiRequest<T>(path, { ...options, method: 'POST', body });
  },
  patch<T>(
    path: string,
    body?: unknown,
    options?: Omit<ApiRequestOptions, 'method' | 'body'>,
  ): Promise<T> {
    return apiRequest<T>(path, { ...options, method: 'PATCH', body });
  },
  delete<T = void>(
    path: string,
    options?: Omit<ApiRequestOptions, 'method'>,
  ): Promise<T> {
    return apiRequest<T>(path, { ...options, method: 'DELETE' });
  },
};
