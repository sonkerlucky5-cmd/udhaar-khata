'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import type { Customer } from '@udhaar/contracts';
import Shell, { useShop } from '@/components/Shell';
import CustomerForm from '@/components/CustomerForm';
import { shopApi, useResource } from '@/lib/ledger';
import { rupees, waLink } from '@/lib/format';
import { translate } from '@/lib/i18n';

function Customers() {
  const { shopId, shopName, hi, lang } = useShop();
  const [editing, edit] = useState<Customer | 'new'>();
  const [search, setSearch] = useState(''),
    [q, query] = useState('');
  const [status, filter] = useState('active'),
    [sort, order] = useState('name');
  const [pages, page] = useState<string[]>([]);
  const cursor = pages.at(-1);
  useEffect(() => {
    const timer = setTimeout(() => {
      query(search);
      page([]);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);
  const read = useCallback(() => {
    const params = new URLSearchParams({
      q,
      sort,
      status: status === 'archived' ? 'archived' : 'active',
    });
    if (!['active', 'archived'].includes(status)) params.set('balance', status);
    if (cursor) params.set('cursor', cursor);
    return shopApi(shopId).list(params);
  }, [q, sort, status, cursor, shopId]);
  const { data, error, load } = useResource(read, hi);
  const label = translate(lang, 'addCustomer');
  return (
    <>
      <div className="between">
        <h1>Customers</h1>
        <button className="btn btn-brand" onClick={() => edit(editing ? undefined : 'new')}>
          {editing ? translate(lang, 'cancel') : label}
        </button>
      </div>
      {editing && (
        <CustomerForm
          key={editing === 'new' ? 'new' : editing.id}
          customer={editing === 'new' ? undefined : editing}
          cancel={() => edit(undefined)}
          onSave={() => {
            edit(undefined);
            setSearch('');
            query('');
            filter('active');
            page([]);
            void load();
          }}
        />
      )}
      <input
        className="search"
        aria-label={translate(lang, 'search')}
        value={search}
        maxLength={100}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={translate(lang, 'search')}
      />
      <div className="actions">
        <select
          className="btn btn-ghost"
          aria-label={hi ? 'फ़िल्टर' : 'Filter'}
          value={status}
          onChange={(e) => {
            filter(e.target.value);
            page([]);
          }}
        >
          <option value="active">{hi ? 'सभी सक्रिय' : 'All active'}</option>
          <option value="outstanding">{hi ? 'बकाया' : 'Outstanding'}</option>
          <option value="overdue">{translate(lang, 'overdue')}</option>
          <option value="settled">{hi ? 'निपटाया गया' : 'Settled'}</option>
          <option value="archived">{hi ? 'आर्काइव किए गए' : 'Archived'}</option>
        </select>
        <select
          className="btn btn-ghost"
          aria-label={hi ? 'क्रम' : 'Sort'}
          value={sort}
          onChange={(e) => {
            order(e.target.value);
            page([]);
          }}
        >
          <option value="name">{translate(lang, 'name')} A–Z</option>
          <option value="newest">{hi ? 'नए पहले' : 'Newest first'}</option>
          <option value="balance">{translate(lang, 'topDues')}</option>
          <option value="overdue">{hi ? 'सबसे अधिक बकाया' : 'Highest overdue'}</option>
        </select>
      </div>
      {error ? (
        <button className="err" onClick={load}>
          {error} ↻
        </button>
      ) : !data ? (
        <p role="status">{translate(lang, 'loading')}</p>
      ) : !data.items.length ? (
        <p className="muted">{hi ? 'कोई ग्राहक नहीं मिला।' : 'No customers found.'}</p>
      ) : (
        <div className="list">
          {data.items.map((c) => {
            const reminder =
              c.phone &&
              BigInt(c.outstandingPaise) > 0n &&
              waLink(c.name, c.phone, c.outstandingPaise, shopName);
            return (
              <div className="row customer-row" key={c.id}>
                <div className="avatar">{c.name[0].toUpperCase()}</div>
                <Link href={'/customers/' + c.id} className="grow">
                  <b>{c.name}</b>
                  <span className="muted">{c.phone}</span>
                  {c.daysOverdue > 0 && (
                    <span className="t-due">
                      {translate(lang, 'overdue')} · {rupees(c.overduePaise)}
                    </span>
                  )}
                </Link>
                <span className={'amt num ' + (BigInt(c.outstandingPaise) > 0n ? 't-due' : 'muted')}>
                  {rupees(c.outstandingPaise)}
                </span>
                {reminder && (
                  <a className="btn btn-paid btn-sm" target="_blank" rel="noreferrer" href={reminder}>
                    Reminder
                  </a>
                )}
                {!c.archivedAt && (
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      edit(c);
                      window.scrollTo(0, 0);
                    }}
                  >
                    {translate(lang, 'edit')}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
      <div className="between">
        {pages.length > 0 && (
          <button className="btn btn-ghost" onClick={() => page(pages.slice(0, -1))}>
            ← {hi ? 'पिछला' : 'Previous'}
          </button>
        )}
        {data?.nextCursor && (
          <button className="btn btn-ghost" onClick={() => page([...pages, data.nextCursor!])}>
            {hi ? 'अगला' : 'Next'} →
          </button>
        )}
      </div>
    </>
  );
}
export default function Page() {
  return (
    <Shell>
      <Customers />
    </Shell>
  );
}
