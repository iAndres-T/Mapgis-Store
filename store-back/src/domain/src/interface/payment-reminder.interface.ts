export interface PaymentReminderData {
  name: string;
  phone: string;
  amount: number;
  periodStart: Date | null;
  closedAt: Date;
}

export interface IPaymentReminder {
  // Devuelve el link https://wa.me/<phone>?text=<mensaje>
  buildLink(reminder: PaymentReminderData): string;
}
