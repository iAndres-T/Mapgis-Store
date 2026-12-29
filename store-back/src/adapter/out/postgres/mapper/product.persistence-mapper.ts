import { Product } from '@domain/model';
import { ProductEntity } from '../entity';

export class ProductPersistenceMapper {
  static toDomain(entity: ProductEntity): Product {
    return Product.restore({
      id: entity.id,
      name: entity.name,
      price: entity.price,
      stock: entity.stock,
      image:
        entity.imageUrl && entity.imagePublicId
          ? { url: entity.imageUrl, publicId: entity.imagePublicId }
          : null,
    });
  }

  static toEntity(product: Product): Partial<ProductEntity> {
    return {
      id: product.id,
      name: product.name,
      price: product.price,
      stock: product.stock,
      imageUrl: product.image?.url ?? null,
      imagePublicId: product.image?.publicId ?? null,
    };
  }
}
