import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  Customer,
  CustomerInput,
  Dashboard,
  Entry,
  Page,
  Posting,
  Receipt,
  Reversal,
  Statement,
  Summary,
} from '@udhaar/contracts';
import { api, ApiError } from './api';

export function shopApi(shop: string) {
  const root = '/shops/' + encodeURIComponent(shop);
  const customer = (id: string) => root + '/customers/' + encodeURIComponent(id);
  return {
    dashboard: () => api<Dashboard>(root + '/dashboard'),
    list: (params: URLSearchParams) => api<Page<Customer>>(root + '/customers?' + params),
    customer: (id: string) => api<Customer>(customer(id)),
    save: (data: CustomerInput, id?: string) =>
      api<Customer>(id ? customer(id) : root + '/customers', id ? 'PATCH' : 'POST', data),
    archive: (id: string, restore: boolean) =>
      api<Customer>(customer(id) + (restore ? '/restore' : '/archive'), 'POST'),
    summary: (id: string) => api<Summary>(customer(id) + '/summary'),
    history: (id: string, cursor?: string) =>
      api<Page<Entry>>(customer(id) + '/ledger' + (cursor ? '?cursor=' + cursor : '')),
    statement: (id: string, cursor?: string) =>
      api<Statement>(customer(id) + '/statement?limit=100' + (cursor ? '&cursor=' + cursor : '')),
    post: (id: string, data: Posting, key: string) =>
      api<Receipt>(customer(id) + '/ledger', 'POST', data, key),
    reverse: (id: string, data: Reversal, key: string) =>
      api<Receipt>(root + '/ledger/' + encodeURIComponent(id) + '/reverse', 'POST', data, key),
  };
}

export function message(error: unknown, _hi: boolean) {
  const code = error instanceof ApiError ? error.code : (error as Error).message;
  const messages: Record<string, string> = {
    INVALID_INPUT: 'Check the name, phone, date and amount.',
    INVALID_AMOUNT: 'Enter a valid amount with up to two decimal places.',
    INSUFFICIENT_BALANCE: 'This would overpay the balance. Check earlier payments.',
    BALANCE_NOT_ZERO: 'Settle the balance before archiving.',
    CUSTOMER_ARCHIVED: 'Restore the customer first.',
    ALREADY_REVERSED: 'This entry has already been reversed.',
    OWNER_REQUIRED: 'Owner access required.',
    RATE_LIMITED: 'Try again in a minute.',
    ACCESS_DENIED: 'Check your shop access.',
    NOT_FOUND: 'Record not found.',
    BALANCE_OVERFLOW: 'This amount exceeds the ledger maximum.',
    RECONCILIATION_REQUIRED: 'Reconcile the legacy advance first.',
  };
  return messages[code] ?? 'Check the ledger and try again.';
}

// Ignore stale results after a search, shop switch or unmount.
export function useResource<T>(read: () => Promise<T>, hi: boolean, refresh = false) {
  const [data, set] = useState<T>(),
    [error, fail] = useState('');
  const sequence = useRef(0);
  const invalidate = useCallback(() => {
    sequence.current += 1;
  }, []);
  const load = useCallback(async () => {
    const version = ++sequence.current;
    try {
      const result = await read();
      if (version === sequence.current) {
        set(result);
        fail('');
      }
    } catch (e) {
      if (version === sequence.current) {
        set(undefined);
        fail(message(e, hi));
      }
    }
  }, [read, hi]);
  useEffect(() => {
    set(undefined);
    fail('');
    void load();
    const check = () => {
      if (!document.hidden) void load();
    };
    const timer = refresh ? window.setInterval(check, 30000) : undefined;
    if (refresh) window.addEventListener('focus', check);
    return () => {
      invalidate();
      window.clearInterval(timer);
      window.removeEventListener('focus', check);
    };
  }, [load, refresh, invalidate]);
  return { data, error, load };
}
