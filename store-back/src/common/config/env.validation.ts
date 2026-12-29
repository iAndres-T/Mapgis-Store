import { plainToInstance, Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
  Validate,
  ValidateIf,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  validateSync,
} from 'class-validator';
import { type CloudinaryFolderMode, parseCloudinaryUrl } from './app.config';

const trimToUndefined = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() || undefined : value;

@ValidatorConstraint({ name: 'isCloudinaryUrl', async: false })
class IsCloudinaryUrlConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return typeof value === 'string' && parseCloudinaryUrl(value) !== null;
  }

  defaultMessage(): string {
    return 'CLOUDINARY_URL debe tener el formato cloudinary://<api_key>:<api_secret>@<cloud_name>';
  }
}

export class EnvironmentVariables {
  @IsOptional()
  @IsIn(['development', 'production', 'test'])
  NODE_ENV: string = 'development';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;

  @IsString()
  @IsNotEmpty()
  DB_HOST!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  DB_PORT!: number;

  @IsString()
  @IsNotEmpty()
  DB_NAME!: string;

  @IsString()
  @IsNotEmpty()
  DB_USER!: string;

  @IsString()
  @IsNotEmpty()
  DB_PASSWORD!: string;

  @IsString()
  @IsNotEmpty()
  DB_SCHEMA!: string;

  @IsOptional()
  @IsIn(['true', 'false'])
  DB_SYNCHRONIZE?: string;

  @ValidateIf((env: EnvironmentVariables) => env.NODE_ENV === 'production')
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  JWT_SECRET?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  LOGIN_THROTTLE_LIMIT: number = 5;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1000)
  LOGIN_THROTTLE_TTL_MS: number = 60000;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  ADMIN_SEED_NAME?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  ADMIN_SEED_PASSWORD?: string;

  @IsOptional()
  @IsString()
  CORS_ORIGINS?: string;

  @IsOptional()
  @Transform(trimToUndefined)
  @IsString()
  @Validate(IsCloudinaryUrlConstraint)
  CLOUDINARY_URL?: string;

  @ValidateIf((env: EnvironmentVariables) =>
    Boolean(
      env.CLOUDINARY_CLOUD_NAME ||
      env.CLOUDINARY_API_KEY ||
      env.CLOUDINARY_API_SECRET,
    ),
  )
  @Transform(trimToUndefined)
  @IsString()
  @IsNotEmpty()
  CLOUDINARY_CLOUD_NAME?: string;

  @ValidateIf((env: EnvironmentVariables) =>
    Boolean(
      env.CLOUDINARY_CLOUD_NAME ||
      env.CLOUDINARY_API_KEY ||
      env.CLOUDINARY_API_SECRET,
    ),
  )
  @Transform(trimToUndefined)
  @IsString()
  @IsNotEmpty()
  CLOUDINARY_API_KEY?: string;

  @ValidateIf((env: EnvironmentVariables) =>
    Boolean(
      env.CLOUDINARY_CLOUD_NAME ||
      env.CLOUDINARY_API_KEY ||
      env.CLOUDINARY_API_SECRET,
    ),
  )
  @Transform(trimToUndefined)
  @IsString()
  @IsNotEmpty()
  CLOUDINARY_API_SECRET?: string;

  @IsOptional()
  @Transform(trimToUndefined)
  @IsString()
  @IsNotEmpty()
  CLOUDINARY_FOLDER?: string;

  @IsOptional()
  @Transform(trimToUndefined)
  @IsIn(['dynamic', 'fixed'])
  CLOUDINARY_FOLDER_MODE?: CloudinaryFolderMode;
}

export function validateEnv(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const validatedConfig = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: false,
  });

  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    const details = errors
      .map((err) => Object.values(err.constraints ?? {}).join(', '))
      .join('; ');
    throw new Error(`Variables de entorno inválidas: ${details}`);
  }

  return validatedConfig;
}
