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
      `Hola ${reminder.name}, te comparto el saldo pendiente de la Tienda de Confianza ` +
      `correspondiente al periodo ${period}: ${formatCop(reminder.amount)}. ¡Muchas gracias!`;

    return `https://wa.me/${reminder.phone}?text=${encodeURIComponent(message)}`;
  }
}
