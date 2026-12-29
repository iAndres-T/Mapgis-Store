import { Injectable } from '@nestjs/common';
import { AppLoggerService } from '@common/logger';
import { BusinessRuleException } from '@domain/common';
import { IImageStorage, ImageFile } from '@domain/interface';
import { ProductImage } from '@domain/model';

// TEMPORAL: se reemplaza por CloudinaryImageStorageAdapter cuando se integre Cloudinary.
@Injectable()
export class NoopImageStorageAdapter implements IImageStorage {
  constructor(private readonly logger: AppLoggerService) {}

  upload(_file: ImageFile): Promise<ProductImage> {
    void _file;
    return Promise.reject(
      new BusinessRuleException(
        'El servicio de almacenamiento de imágenes (Cloudinary) aún no está configurado',
      ),
    );
  }

  delete(publicId: string): Promise<void> {
    this.logger.warn(
      `Omitiendo borrado de imagen '${publicId}': almacenamiento de imágenes aún no configurado`,
      NoopImageStorageAdapter.name,
    );
    return Promise.resolve();
  }
}
