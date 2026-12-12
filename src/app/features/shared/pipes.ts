import { Pipe, type PipeTransform } from '@angular/core';

import { fileUrl } from '../../core/api/api-url';
import type { CurrencyCode, LocalDateTime, TransactionType } from '../../core/models/model';

import { formatDate, formatPrice, formatRelative } from './format';

@Pipe({ name: 'price' })
export class PricePipe implements PipeTransform {
  transform(price: number, currency: CurrencyCode, transaction?: TransactionType): string {
    return formatPrice(price, currency, transaction);
  }
}

@Pipe({ name: 'fileUrl' })
export class FileUrlPipe implements PipeTransform {
  transform(path: string | null | undefined): string | null {
    return fileUrl(path);
  }
}

@Pipe({ name: 'dateFr' })
export class DateFrPipe implements PipeTransform {
  transform(value: LocalDateTime | null | undefined, withTime = false): string {
    return formatDate(value, withTime);
  }
}

@Pipe({ name: 'relative' })
export class RelativeDatePipe implements PipeTransform {
  transform(value: LocalDateTime | null | undefined): string {
    return formatRelative(value);
  }
}

/** Libellé français d'une valeur d'énumération : {{ property.status | label: PROPERTY_STATUSES }} */
@Pipe({ name: 'label' })
export class LabelPipe implements PipeTransform {
  transform<K extends string>(value: K | null | undefined, map: Record<K, string>): string {
    return value == null ? '' : (map[value] ?? String(value));
  }
}
