import { BillingCycle } from '@domain/model';

// Modelo de lectura para regenerar los links de WhatsApp de un ciclo ya cerrado
export interface ChargeRecipient {
  chargeId: string;
  userId: string;
  userName: string;
  phone: string | null;
  amount: number;
}

export interface IBillingRepository {
  lockForClosing(): Promise<void>;
  findLastClosedAt(): Promise<Date | null>;
  save(cycle: BillingCycle): Promise<void>;
  findById(id: string): Promise<BillingCycle | null>;
  findAll(): Promise<BillingCycle[]>;
  findChargeRecipients(cycleId: string): Promise<ChargeRecipient[]>;
}
