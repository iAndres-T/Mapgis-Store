import { ProductImage } from '@domain/model';

export interface ImageFile {
  buffer: Buffer;
  mimeType: string;
}

export interface IImageStorage {
  upload(file: ImageFile): Promise<ProductImage>;
  delete(publicId: string): Promise<void>;
}
