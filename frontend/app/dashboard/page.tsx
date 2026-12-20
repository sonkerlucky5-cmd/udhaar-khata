'use client';
import { useCallback } from 'react';
import Link from 'next/link';
import Shell, { useShop } from '@/components/Shell';
import { shopApi, useResource } from '@/lib/ledger';
import { rupees, waLink } from '@/lib/format';
import { translate } from '@/lib/i18n';

function Dashboard() {
  const { shopId, shopName, lang: language, hi } = useShop();
  const read = useCallback(() => shopApi(shopId).dashboard(), [shopId]);
  const { data, error, load } = useResource(read, hi, true);
  if (error)
    return (
      <button className="err" onClick={load}>
        {error} ↻
      </button>
    );
  if (!data) return <p role="status">{translate(language, 'loading')}</p>;
  const { outstandingPaise: total, overdue, topCustomers: owing, trends } = data;
  const months = trends.map((m) => ({
    key: m.month,
    label: new Date(m.month + '-01T00:00:00').toLocaleDateString('en-IN', { month: 'short' }),
    credit: BigInt(m.creditPaise),
    payment: BigInt(m.paymentPaise),
  }));
  const max = months.flatMap((m) => [m.credit, m.payment]).reduce((a, b) => (b > a ? b : a), 0n);
  const height = (n: bigint) => (n ? String((n * 100n) / max || 1n) + '%' : '0%');
  const paidSix = String(months.reduce((s, m) => s + m.payment, 0n));
  const creditSix = String(months.reduce((s, m) => s + m.credit, 0n));
  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">SHOP OVERVIEW</p>
          <h1>
            Welcome,
            {shopName}
          </h1>
          <p className="muted">
            Your current balances and collections at a glance.
          </p>
        </div>
        <Link href="/customers" className="btn btn-dark">
          ＋ + Add customer
        </Link>
      </div>
      <section className="metric-grid" aria-label="Key metrics">
        <article className="metric-card metric-primary">
          <div className="metric-label">
            {translate(language, 'totalDue')}
            <span className="metric-icon">₹</span>
          </div>
          <strong className="metric-value">{rupees(total)}</strong>
          <span className="metric-foot">
            {data.outstandingCustomers} customers with a balance
          </span>
        </article>
        <article className="metric-card">
          <div className="metric-label">
            Customers
            <span className="metric-icon">♙</span>
          </div>
          <strong className="metric-value">{data.totalCustomers}</strong>
          <span className="metric-foot">
            {data.activeCustomers} active
          </span>
        </article>
        <article className="metric-card">
          <div className="metric-label">
            {hi ? 'Collected ? 6 months' : 'Collected · 6 months'}
            <span className="metric-icon metric-icon-green">↗</span>
          </div>
          <strong className="metric-value">{rupees(paidSix)}</strong>
          <span className="metric-foot">
            Payments received recently
          </span>
        </article>
        <article className="metric-card">
          <div className="metric-label">
            Overdue
            <span className="metric-icon metric-icon-warn">!</span>
          </div>
          <strong className="metric-value">{data.overdueCustomers}</strong>
          <span className="metric-foot">{rupees(data.overduePaise)}</span>
        </article>
      </section>
      <p className="muted">
        Credit today {rupees(data.todayCreditPaise)} ·{' '}
        Collected {rupees(data.todayPaymentPaise)} ·{' '}
        This month {rupees(data.monthlyCreditPaise)} /{' '}
        {rupees(data.monthlyPaymentPaise)}
      </p>
      <section className="dashboard-grid">
        <article className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <h2>Credit and collections</h2>
              <p className="muted">Last 6 months</p>
            </div>
            <div className="chart-legend">
              <span>
                <i className="legend-credit" />
                Credit
              </span>
              <span>
                <i className="legend-paid" />
                Collected
              </span>
            </div>
          </div>
          {max === 0n ? (
            <div className="chart-empty">
              {hi
                ? 'Your chart will appear after the first entry.'
                : 'Your chart will appear after the first entry.'}
            </div>
          ) : (
            <div className="analytics-chart">
              {months.map((m) => (
                <div className="analytics-month" key={m.key}>
                  <div className="analytics-bars">
                    <span
                      className="analytics-credit"
                      title={`$Credit: ${rupees(String(m.credit))}`}
                      style={{ height: height(m.credit) }}
                    />
                    <span
                      className="analytics-paid"
                      title={`$Collected: ${rupees(String(m.payment))}`}
                      style={{ height: height(m.payment) }}
                    />
                  </div>
                  <small>{m.label}</small>
                </div>
              ))}
            </div>
          )}
          <div className="chart-summary">
            <span>
              Total credit <b>{rupees(creditSix)}</b>
            </span>
            <span>
              Total collected <b>{rupees(paidSix)}</b>
            </span>
          </div>
        </article>
        <article className="panel overdue-panel">
          <div className="panel-heading">
            <div>
              <h2>Needs attention</h2>
              <p className="muted">Past due date</p>
            </div>
            <span className="count-pill">{data.overdueCustomers}</span>
          </div>
          {data.overdueCustomers === 0 ? (
            <div className="attention-empty">
              <span className="success-mark">✓</span>
              <b>All caught up</b>
              <p className="muted">
                No overdue balances right now.
              </p>
            </div>
          ) : (
            <div className="attention-list">
              {overdue.slice(0, 4).map((c) => (
                <Link href={`/customers/${c.id}`} className="attention-row" key={c.id}>
                  <span className="mini-avatar">{c.name[0]?.toUpperCase()}</span>
                  <span className="attention-name">
                    <b>{c.name}</b>
                    <small>Overdue</small>
                  </span>
                  <strong>{rupees(c.overduePaise)}</strong>
                </Link>
              ))}
              {data.overdueCustomers > 4 && (
                <Link href="/customers" className="panel-link">
                  View all customers →
                </Link>
              )}
            </div>
          )}
        </article>
      </section>
      <section className="panel balances-panel">
        <div className="panel-heading">
          <div>
            <h2>Largest balances</h2>
            <p className="muted">
              Customers with the highest outstanding balance
            </p>
          </div>
          <Link href="/customers" className="panel-link">
            View all →
          </Link>
        </div>
        {owing.length === 0 ? (
          <div className="chart-empty">
            {translate(language, 'noDue')}{' '}
            <Link href="/customers" className="panel-link">
              {translate(language, 'addCustomer')} →
            </Link>
          </div>
        ) : (
          <div className="balance-table">
            <div className="balance-head">
              <span>{hi ? 'CUSTOMER' : 'CUSTOMER'}</span>
              <span>{hi ? 'PHONE' : 'PHONE'}</span>
              <span>OUTSTANDING</span>
              <span />
            </div>
            {owing.slice(0, 5).map((c) => (
              <div className="balance-row" key={c.id}>
                <Link href={`/customers/${c.id}`} className="balance-person">
                  <span className="mini-avatar">{c.name[0]?.toUpperCase()}</span>
                  <b>{c.name}</b>
                </Link>
                <span className="balance-phone">{c.phone || '—'}</span>
                <strong className="balance-amount">{rupees(c.outstandingPaise)}</strong>
                {c.phone && /^\+91\d{10}$/.test(c.phone) ? (
                  <a
                    className="reminder-link"
                    target="_blank"
                    rel="noreferrer"
                    href={waLink(c.name, c.phone, c.outstandingPaise, shopName)}
                  >
                    {hi ? 'Reminder' : 'Remind'} ↗
                  </a>
                ) : (
                  <Link href={`/customers/${c.id}`} className="reminder-link">
                    Details →
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
export default function Page() {
  return (
    <Shell>
      <Dashboard />
    </Shell>
  );
}
