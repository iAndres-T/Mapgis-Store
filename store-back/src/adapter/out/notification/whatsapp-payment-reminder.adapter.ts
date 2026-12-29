import { Injectable } from '@nestjs/common';
import { formatBogotaDate, formatCop } from '@common/utils';
import { IPaymentReminder, PaymentReminderData } from '@domain/interface';

@Injectable()
export class WhatsAppPaymentReminderAdapter implements IPaymentReminder {
  buildLink(reminder: PaymentReminderData): string {
    const period = reminder.periodStart
      ? `del ${formatBogotaDate(reminder.periodStart)} al ${formatBogotaDate(reminder.closedAt)}`
      : `hasta el ${formatBogotaDate(reminder.closedAt)}`;

    const message =
      `Holis ${reminder.name}, te comparto el saldo pendiente de la Tienda ` +
      `correspondiente al periodo ${period}: ${formatCop(reminder.amount)}. ` +
      `\n\nLlave: @3007051374 ` +
      `\n\n¡Muchas gracias!`;

    return `https://wa.me/${reminder.phone}?text=${encodeURIComponent(message)}`;
  }
}
