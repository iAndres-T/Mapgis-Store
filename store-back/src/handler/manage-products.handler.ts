import { Injectable } from '@nestjs/common';
import { ImageFile } from '@domain/interface';
import { ManageProductsUseCase } from '@domain/usecase';
import {
  CreateProductDto,
  ProductResponse,
  UpdateProductDto,
} from '@model/dto';
import { ProductMapper } from '@model/mapper';

@Injectable()
export class ManageProductsHandler {
  constructor(private readonly manageProductsUseCase: ManageProductsUseCase) {}

  async create(
    dto: CreateProductDto,
    image?: ImageFile,
  ): Promise<ProductResponse> {
    const product = await this.manageProductsUseCase.create({ ...dto, image });
    return ProductMapper.toResponse(product);
  }

  async list(search?: string): Promise<ProductResponse[]> {
    const products = await this.manageProductsUseCase.list(search);
    return products.map((product) => ProductMapper.toResponse(product));
  }

  async findById(id: string): Promise<ProductResponse> {
    const product = await this.manageProductsUseCase.findById(id);
    return ProductMapper.toResponse(product);
  }

  async update(
    id: string,
    dto: UpdateProductDto,
    image?: ImageFile,
  ): Promise<ProductResponse> {
    const product = await this.manageProductsUseCase.update(id, {
      ...dto,
      image,
    });
    return ProductMapper.toResponse(product);
  }

  async delete(id: string): Promise<void> {
    await this.manageProductsUseCase.delete(id);
  }
}
