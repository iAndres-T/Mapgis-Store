import { Injectable } from '@nestjs/common';
import { v2 as cloudinary, UploadApiOptions } from 'cloudinary';
import type { CloudinaryConfig } from '@common/config';
import { AppLoggerService } from '@common/logger';
import { ResponseStates } from '@common/response-states';
import { BusinessRuleException } from '@domain/common';
import { IImageStorage, ImageFile } from '@domain/interface';
import { ProductImage } from '@domain/model';
import { AppHttpException } from '@model/exceptions';

@Injectable()
export class CloudinaryImageStorageAdapter implements IImageStorage {
  constructor(
    private readonly config: CloudinaryConfig,
    private readonly logger: AppLoggerService,
  ) {
    if (
      !config.enabled ||
      !config.cloudName ||
      !config.apiKey ||
      !config.apiSecret
    ) {
      throw new Error(
        'CloudinaryImageStorageAdapter requires complete Cloudinary credentials',
      );
    }

    cloudinary.config({
      cloud_name: config.cloudName,
      api_key: config.apiKey,
      api_secret: config.apiSecret,
      secure: true,
    });
  }

  upload(file: ImageFile): Promise<ProductImage> {
    if (!file.buffer || file.buffer.length === 0) {
      return Promise.reject(
        new BusinessRuleException('La imagen está vacía o es inválida'),
      );
    }

    const folderOption: UploadApiOptions =
      this.config.folderMode === 'fixed'
        ? { folder: this.config.folder }
        : { asset_folder: this.config.folder };

    return new Promise<ProductImage>((resolve, reject) => {
      let settled = false;

      const fail = (reason: unknown, contextMessage: string): void => {
        if (settled) return;
        settled = true;
        const trace =
          reason instanceof Error
            ? (reason.stack ?? reason.message)
            : String(reason);
        this.logger.error(
          contextMessage,
          trace,
          CloudinaryImageStorageAdapter.name,
        );
        reject(
          new AppHttpException(
            ResponseStates.SERVICE_UNAVAILABLE,
            'No se pudo subir la imagen a Cloudinary. Intenta de nuevo más tarde.',
          ),
        );
      };

      const uploadStream = cloudinary.uploader.upload_stream(
        {
          resource_type: 'image',
          unique_filename: true,
          ...folderOption,
        },
        (error, result) => {
          if (error) {
            fail(error, `Error al subir imagen a Cloudinary: ${error.message}`);
            return;
          }

          if (!result?.secure_url || !result?.public_id) {
            fail(
              new Error(
                'Missing secure_url or public_id in Cloudinary upload response',
              ),
              'Respuesta incompleta de Cloudinary al subir imagen',
            );
            return;
          }

          if (settled) return;
          settled = true;
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
          });
        },
      );

      uploadStream.on('error', (streamError) => {
        fail(
          streamError,
          `Error de stream al subir imagen a Cloudinary: ${streamError.message}`,
        );
      });

      uploadStream.end(file.buffer);
    });
  }

  async delete(publicId: string): Promise<void> {
    if (!publicId.trim()) {
      return;
    }

    try {
      const rawResult: unknown = await cloudinary.uploader.destroy(publicId, {
        resource_type: 'image',
        invalidate: true,
      });

      const status =
        typeof rawResult === 'object' &&
        rawResult !== null &&
        'result' in rawResult &&
        typeof rawResult.result === 'string'
          ? rawResult.result
          : undefined;

      if (status === 'not found') {
        this.logger.warn(
          `Imagen '${publicId}' no encontrada en Cloudinary durante el borrado`,
          CloudinaryImageStorageAdapter.name,
        );
        return;
      }

      if (status !== 'ok') {
        this.logger.warn(
          `Resultado inesperado al eliminar imagen '${publicId}' en Cloudinary: ${status ?? 'desconocido'}`,
          CloudinaryImageStorageAdapter.name,
        );
      }
    } catch (error) {
      const trace =
        error instanceof Error ? (error.stack ?? error.message) : String(error);
      this.logger.error(
        `Error al eliminar imagen '${publicId}' en Cloudinary`,
        trace,
        CloudinaryImageStorageAdapter.name,
      );
      throw new AppHttpException(
        ResponseStates.SERVICE_UNAVAILABLE,
        'No se pudo eliminar la imagen en Cloudinary. Intenta de nuevo más tarde.',
      );
    }
  }
}
