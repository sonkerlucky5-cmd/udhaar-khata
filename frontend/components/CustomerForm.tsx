'use client';
import { useRef, useState } from 'react';
import type { Customer, CustomerInput } from '@udhaar/contracts';
import { useShop } from './Shell';
import { ApiError } from '@/lib/api';
import { shopApi, message } from '@/lib/ledger';
import { decimal, toPaise } from '@/lib/format';
import { translate } from '@/lib/i18n';

export default function CustomerForm({
  customer,
  onSave,
  cancel,
}: {
  customer?: Customer;
  onSave: (customer: Customer) => void;
  cancel: () => void;
}) {
  const { shopId, owner, lang, hi } = useShop();
  const [error, fail] = useState(''),
    [busy, setBusy] = useState(false);
  const lock = useRef(false);
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    fail('');
    try {
      const form = new FormData(e.currentTarget);
      const field = (key: string) => String(form.get(key) ?? '').trim();
      const data: CustomerInput = {
        name: field('name'),
        phone: field('phone') || null,
        notes: field('notes') || null,
        address: field('address') || null,
      };
      if (owner) data.creditLimitPaise = field('limit') ? toPaise(field('limit'), true) : null;
      const send = () => shopApi(shopId).save(data, customer?.id);
      try {
        onSave(await send());
      } catch (err) {
        if (!(err instanceof ApiError) || err.code !== 'POSSIBLE_DUPLICATE') throw err;
        if (
          confirm(
            hi
              ? 'Ye naam ya phone pehle se hai. Alag customer ke liye save karein?'
              : 'This name or phone already exists. Save as a separate customer?',
          )
        ) {
          data.confirmDuplicate = true;
          onSave(await send());
        }
      }
    } catch (err) {
      fail(message(err, hi));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <form className="form" onSubmit={save}>
      <label>
        {translate(lang, 'name')}
        <input name="name" defaultValue={customer?.name} maxLength={100} autoFocus required />
      </label>
      <label>
        {translate(lang, 'phone')}
        <input
          name="phone"
          inputMode="tel"
          type="tel"
          defaultValue={customer?.phone ?? ''}
          maxLength={25}
        />
      </label>
      <label>
        {hi ? 'पता' : 'Address'}
        <input name="address" defaultValue={customer?.address ?? ''} maxLength={300} />
      </label>
      <label>
        {hi ? 'नोट्स' : 'Notes'}
        <input name="notes" defaultValue={customer?.notes ?? ''} maxLength={1000} />
      </label>
      {owner && (
        <label>
          {hi ? 'उधार सीमा (₹, वैकल्पिक)' : 'Credit limit (₹, optional)'}
          <input
            name="limit"
            inputMode="decimal"
            defaultValue={customer?.creditLimitPaise ? decimal(customer.creditLimitPaise) : ''}
          />
        </label>
      )}
      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <button disabled={busy} className="btn btn-brand">
          {busy ? '…' : translate(lang, 'save')}
        </button>
        <button disabled={busy} type="button" className="btn btn-ghost" onClick={cancel}>
          {translate(lang, 'cancel')}
        </button>
      </div>
    </form>
  );
}
