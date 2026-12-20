'use client';
import { useCallback, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import type { Entry, Posting } from '@udhaar/contracts';
import Shell, { useShop } from '@/components/Shell';
import CustomerForm from '@/components/CustomerForm';
import { rupees, toPaise, waLink } from '@/lib/format';
import { message, shopApi, useResource } from '@/lib/ledger';
import { downloadStatement } from '@/lib/statement';
import { translate } from '@/lib/i18n';

function Detail() {
  const { id } = useParams<{ id: string }>();
  const { shopId, shopName, hi, lang, owner } = useShop();
  const api = shopApi(shopId);
  const [editing, edit] = useState(false);
  const [kind, choose] = useState<Posting['type']>();
  const [target, reverse] = useState<Entry>();
  const [busy, saving] = useState(false),
    [error, fail] = useState('');
  const [older, append] = useState<Entry[]>([]),
    [next, setNext] = useState<string | null>();
  const pending = useRef(false);
  const retry = useRef({ fingerprint: '', key: '' });
  const read = useCallback(async () => {
    const client = shopApi(shopId);
    const [customer, summary, history] = await Promise.all([
      client.customer(id),
      client.summary(id),
      client.history(id),
    ]);
    return { customer, summary, history };
  }, [id, shopId]);
  const { data, error: loadError, load } = useResource(read, hi);
  async function refresh() {
    append([]);
    setNext(undefined);
    edit(false);
    choose(undefined);
    reverse(undefined);
    fail('');
    await load();
  }
  async function run(fn: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    saving(true);
    fail('');
    try {
      await fn();
    } catch (err) {
      fail(message(err, hi));
    } finally {
      pending.current = false;
      saving(false);
    }
  }
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const get = (name: string) => String(form.get(name) ?? '').trim();
    void run(async () => {
      const keyFor = (payload: object) => {
        const fingerprint = JSON.stringify([id, target?.id, payload]);
        if (fingerprint !== retry.current.fingerprint)
          retry.current = { fingerprint, key: crypto.randomUUID() };
        return retry.current.key;
      };
      if (target) {
        const body = { reason: get('reason') };
        if (!body.reason) throw Error('INVALID_INPUT');
        await api.reverse(target.id, body, keyFor(body));
      } else if (kind) {
        const body: Posting = {
          type: kind,
          amountPaise: toPaise(get('amount')),
          note: get('note') || null,
          dueDate: kind === 'CREDIT' ? get('due') || null : null,
        };
        await api.post(id, body, keyFor(body));
      } else return;
      retry.current = { fingerprint: '', key: '' };
      await refresh();
    });
  }
  if (loadError)
    return (
      <>
        <Link href="/customers">← Customers</Link>
        <button className="err" onClick={load}>
          {loadError} ↻
        </button>
      </>
    );
  if (!data) return <p role="status">{translate(lang, 'loading')}</p>;
  const { customer: c, summary: s, history } = data;
  const owes = BigInt(s.outstandingPaise) > 0n;
  const reminder = c.phone && owes && waLink(c.name, c.phone, s.outstandingPaise, shopName);
  const entries = [...history.items, ...older];
  const cursor = next === undefined ? history.nextCursor : next;
  const active = !c.archivedAt;
  const label = (type: Entry['type']) =>
    type === 'REVERSAL'
      ? hi
        ? 'Sudhaar'
        : 'Reversal'
      : translate(lang, type === 'CREDIT' ? 'dueGiven' : 'paymentReceived');
  const archiveLabel = active ? (hi ? 'Archive' : 'Archive') : hi ? 'Restore' : 'Restore';
  const warning = hi ? 'Credit limit exceeded.' : 'Credit limit exceeded.';
  return (
    <>
      <Link href="/customers" className="muted">
        ← Customers
      </Link>
      <section className={'hero ' + (owes ? 'hero-due' : 'hero-paid')}>
        <small>
          {c.name} {c.phone}{' '}
          {active && (
            <button disabled={busy} className="linkbtn" onClick={() => edit(!editing)}>
              {translate(lang, 'edit')}
            </button>
          )}
        </small>
        <div className="big num">{rupees(s.outstandingPaise)}</div>
        <small>
          {s.reconciliationRequired
            ? hi
              ? 'Reconcile this advance before posting.'
              : 'Advance needs reconciliation'
            : owes
              ? hi
                ? 'outstanding'
                : 'Outstanding'
              : hi
                ? 'Settled'
                : 'Settled'}
        </small>
        {s.daysOverdue > 0 && (
          <p>
            {translate(lang, 'overdue')} · {rupees(s.overduePaise)} · {s.daysOverdue}{' '}
            {hi ? 'days' : 'days'}
          </p>
        )}
        {s.earliestUnpaidDueDate && (
          <p>
            {hi ? 'Earliest due date' : 'Earliest due'} · {s.earliestUnpaidDueDate}
          </p>
        )}
        {s.creditLimitPaise !== null && (
          <p>
            {hi ? 'Credit limit' : 'Limit'} {rupees(s.creditLimitPaise)} · {hi ? 'Available' : 'Available'}{' '}
            {rupees(s.availablePaise!)} {s.utilizationPercent && ' · ' + s.utilizationPercent + '%'}
          </p>
        )}
        {s.limitWarning && <strong role="status">{warning}</strong>}
        {c.address && <p>{c.address}</p>}
        {c.notes && <p>{c.notes}</p>}
      </section>
      {editing && <CustomerForm customer={c} cancel={() => edit(false)} onSave={refresh} />}
      <div className="actions">
        {active &&
          !s.reconciliationRequired &&
          (['CREDIT', 'PAYMENT'] as const).map((type) => (
            <button
              key={type}
              disabled={busy}
              className={'btn ' + (type === 'CREDIT' ? 'btn-due' : 'btn-paid')}
              onClick={() => {
                choose(type);
                reverse(undefined);
                fail('');
              }}
            >
              {label(type)}
            </button>
          ))}
        {reminder && (
          <a className="btn btn-info" target="_blank" rel="noreferrer" href={reminder}>
            WhatsApp reminder
          </a>
        )}
        {owner && s.outstandingPaise === '0' && (
          <button
            className="btn btn-ghost"
            disabled={busy}
            onClick={() => {
              if (confirm(archiveLabel + ' · ' + c.name + '?'))
                void run(async () => {
                  await api.archive(id, !active);
                  await refresh();
                });
            }}
          >
            {archiveLabel}
          </button>
        )}
      </div>
      {(kind || target) && (
        <form key={target?.id ?? kind} onSubmit={submit} className="form">
          {target ? (
            <>
              <b>
                {hi ? 'Reverse this entry?' : 'Reverse this entry?'} {label(target.type)} ·{' '}
                {rupees(target.amountPaise)} · {target.localDate}
              </b>
              <label>
                {hi ? 'Reason' : 'Reason'}
                <input name="reason" required maxLength={500} autoFocus />
              </label>
            </>
          ) : (
            <>
              <b>{label(kind!)}</b>
              <label>
                {translate(lang, 'amount')}
                <input name="amount" inputMode="decimal" required placeholder="150.50" autoFocus />
              </label>
              {kind === 'CREDIT' && (
                <label>
                  {hi ? 'Due date (optional)' : 'Due date (optional)'}
                  <input type="date" name="due" />
                </label>
              )}
              <label>
                {translate(lang, 'note')}
                <input name="note" maxLength={500} />
              </label>
            </>
          )}
          <div className="actions">
            <button className="btn btn-brand" disabled={busy}>
              {busy
                ? '…'
                : target
                  ? hi
                    ? 'Confirm reversal'
                    : 'Confirm reversal'
                  : translate(lang, 'save')}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={busy}
              onClick={() => {
                reverse(undefined);
                choose(undefined);
                fail('');
              }}
            >
              {translate(lang, 'cancel')}
            </button>
          </div>
        </form>
      )}
      {error && (
        <p role="alert" className="err">
          {error}
        </p>
      )}
      <div className="between">
        <h2>{translate(lang, 'history')}</h2>
        {owner && (
          <button
            disabled={busy}
            className="btn btn-ghost btn-sm"
            onClick={() => run(() => downloadStatement(shopId, id))}
          >
            {translate(lang, 'download')}
          </button>
        )}
      </div>
      {!entries.length ? (
        <p className="muted">{translate(lang, 'noHistory')}</p>
      ) : (
        <div className="list">
          {entries.map((t) => (
            <div className="row" key={t.id}>
              <div className="grow">
                <b>
                  {label(t.type)} {t.reversedByEntryId && (hi ? ' · Reverse ho gaya' : ' · Reversed')}
                </b>
                <span className="muted">
                  {t.localDate}
                  {t.note ? ' · ' + t.note : ''}
                  {t.dueDate ? ' · Due ' + t.dueDate : ''}
                </span>
                {t.remainingPaise !== null && (
                  <span className="muted">
                    {hi ? 'Remaining' : 'Remaining'} {rupees(t.remainingPaise)}
                  </span>
                )}
              </div>
              <span
                className={
                  'amt num ' +
                  (t.reversedByEntryId || t.type === 'REVERSAL'
                    ? 'muted'
                    : t.type === 'CREDIT'
                      ? 't-due'
                      : 't-paid')
                }
              >
                {rupees(t.amountPaise)}
              </span>
              {active && owner && t.type !== 'REVERSAL' && !t.reversedByEntryId && (
                <button
                  disabled={busy}
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    reverse(t);
                    choose(undefined);
                    fail('');
                  }}
                >
                  {hi ? 'Reverse' : 'Reverse'}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {cursor && (
        <button
          className="btn btn-ghost"
          disabled={busy}
          onClick={() =>
            run(async () => {
              const result = await api.history(id, cursor);
              append([...older, ...result.items]);
              setNext(result.nextCursor);
            })
          }
        >
          {hi ? 'Older entries' : 'Older entries'}
        </button>
      )}
    </>
  );
}
export default function Page() {
  const { id } = useParams<{ id: string }>();
  return (
    <Shell>
      <Detail key={id} />
    </Shell>
  );
}
