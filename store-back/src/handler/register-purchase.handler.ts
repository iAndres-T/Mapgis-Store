import { Injectable } from '@nestjs/common';
import { RegisterPurchaseUseCase } from '@domain/usecase';
import { PurchaseResponse, RegisterPurchaseDto } from '@model/dto';
import { PurchaseMapper } from '@model/mapper';

@Injectable()
export class RegisterPurchaseHandler {
  constructor(
    private readonly registerPurchaseUseCase: RegisterPurchaseUseCase,
  ) {}

  async execute(
    userId: string,
    dto: RegisterPurchaseDto,
  ): Promise<PurchaseResponse> {
    const purchase = await this.registerPurchaseUseCase.execute({
      userId,
      requestId: dto.requestId,
      paymentMethod: dto.paymentMethod,
      lines: dto.items,
    });
    return PurchaseMapper.toResponse(purchase);
  }
}
