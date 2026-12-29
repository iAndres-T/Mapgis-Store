import { registerAs } from '@nestjs/config';

const DEV_JWT_SECRET_FALLBACK = 'dev-only-jwt-secret-change-in-production';

export interface AppConfig {
  nodeEnv: string;
  port: number;
  corsOrigins: string[];
}

export interface DatabaseConfig {
  host: string;
  port: number;
  name: string;
  user: string;
  password: string;
  schema: string;
  synchronize: boolean;
}

export interface JwtConfig {
  secret: string;
  usingFallback: boolean;
}

export interface ThrottleConfig {
  loginLimit: number;
  loginTtlMs: number;
}

export interface AdminSeedConfig {
  name: string;
  password?: string;
}

export type CloudinaryFolderMode = 'dynamic' | 'fixed';

export interface CloudinaryCredentials {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

export interface CloudinaryConfig {
  enabled: boolean;
  cloudName?: string;
  apiKey?: string;
  apiSecret?: string;
  folder: string;
  folderMode: CloudinaryFolderMode;
}

export function parseCloudinaryUrl(
  rawUrl: string,
): CloudinaryCredentials | null {
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== 'cloudinary:') {
      return null;
    }

    const cloudName = decodeURIComponent(url.hostname).trim();
    const apiKey = decodeURIComponent(url.username).trim();
    const apiSecret = decodeURIComponent(url.password).trim();

    if (!cloudName || !apiKey || !apiSecret) {
      return null;
    }

    return { cloudName, apiKey, apiSecret };
  } catch {
    return null;
  }
}

export const appConfig = registerAs('app', (): AppConfig => {
  const rawOrigins = process.env.CORS_ORIGINS ?? '';
  const corsOrigins = rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  return {
    nodeEnv: process.env.NODE_ENV ?? 'development',
    port: Number(process.env.PORT ?? 3000),
    corsOrigins,
  };
});

export const databaseConfig = registerAs('database', (): DatabaseConfig => {
  const nodeEnv = process.env.NODE_ENV ?? 'development';
  const synchronize =
    process.env.DB_SYNCHRONIZE !== undefined
      ? process.env.DB_SYNCHRONIZE === 'true'
      : nodeEnv !== 'production';

  return {
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    name: process.env.DB_NAME ?? '',
    user: process.env.DB_USER ?? '',
    password: process.env.DB_PASSWORD ?? '',
    schema: process.env.DB_SCHEMA ?? 'store',
    synchronize,
  };
});

export const jwtConfig = registerAs('jwt', (): JwtConfig => {
  const configuredSecret = process.env.JWT_SECRET?.trim();
  if (configuredSecret) {
    return {
      secret: configuredSecret,
      usingFallback: false,
    };
  }

  return {
    secret: DEV_JWT_SECRET_FALLBACK,
    usingFallback: true,
  };
});

export const throttleConfig = registerAs('throttle', (): ThrottleConfig => ({
  loginLimit: Number(process.env.LOGIN_THROTTLE_LIMIT ?? 5),
  loginTtlMs: Number(process.env.LOGIN_THROTTLE_TTL_MS ?? 60000),
}));

export const adminSeedConfig = registerAs('adminSeed', (): AdminSeedConfig => {
  const name = process.env.ADMIN_SEED_NAME?.trim() || 'Admin';
  const password = process.env.ADMIN_SEED_PASSWORD?.trim();
  return {
    name,
    ...(password ? { password } : {}),
  };
});

export const cloudinaryConfig = registerAs(
  'cloudinary',
  (): CloudinaryConfig => {
    const folder =
      process.env.CLOUDINARY_FOLDER?.trim() || 'mapgis-store/products';
    const folderMode: CloudinaryFolderMode =
      process.env.CLOUDINARY_FOLDER_MODE?.trim() === 'fixed'
        ? 'fixed'
        : 'dynamic';

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

    if (cloudName && apiKey && apiSecret) {
      return {
        enabled: true,
        cloudName,
        apiKey,
        apiSecret,
        folder,
        folderMode,
      };
    }

    const rawUrl = process.env.CLOUDINARY_URL?.trim();
    if (rawUrl) {
      const parsed = parseCloudinaryUrl(rawUrl);
      if (parsed) {
        return {
          enabled: true,
          ...parsed,
          folder,
          folderMode,
        };
      }
    }

    return {
      enabled: false,
      folder,
      folderMode,
    };
  },
);
