import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { Roles } from '@common/decorators';
import { ManageProductsHandler } from '@handler/manage-products.handler';
import {
  CreateProductDto,
  ProductResponse,
  UpdateProductDto,
} from '@model/dto';
import { Role } from '@model/enum';
import { imageFilePipe, ImageInterceptor, toImageFile } from './image-upload';

@Controller('products')
export class ProductController {
  constructor(private readonly products: ManageProductsHandler) {}

  @Post()
  @Roles(Role.ADMIN)
  @UseInterceptors(ImageInterceptor)
  create(
    @Body() dto: CreateProductDto,
    @UploadedFile(imageFilePipe) file?: Express.Multer.File,
  ): Promise<ProductResponse> {
    return this.products.create(dto, toImageFile(file));
  }

  @Get()
  list(@Query('search') search?: string): Promise<ProductResponse[]> {
    return this.products.list(search);
  }

  @Get(':id')
  findById(@Param('id', ParseUUIDPipe) id: string): Promise<ProductResponse> {
    return this.products.findById(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  @UseInterceptors(ImageInterceptor)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProductDto,
    @UploadedFile(imageFilePipe) file?: Express.Multer.File,
  ): Promise<ProductResponse> {
    return this.products.update(id, dto, toImageFile(file));
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.products.delete(id);
  }
}
