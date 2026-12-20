import { z } from 'zod';

export const maxPaise = 9223372036854775807n;
const digits = z
  .string()
  .regex(/^(0|[1-9]\d{0,18})$/)
  .refine((s) => /^\d{1,19}$/.test(s) && BigInt(s) <= maxPaise);
export const positivePaise = digits.refine((s) => s !== '0');
export const requestKey = z.string().regex(/^[a-zA-Z0-9_-][a-zA-Z0-9_.:-]{7,127}$/);
export const uuid = z.string().uuid().toLowerCase();
const text = (n: number) =>
  z
    .string()
    .trim()
    .max(n)
    .refine((s) => !s.includes('\0'));
const phone = z
  .string()
  .trim()
  .max(25)
  .transform((s) => s.replace(/[ ()-]/g, ''))
  .pipe(z.string().regex(/^(?:0|\+?91)?\d{10}$/))
  .transform((s) => '+91' + s.slice(-10));
export const customerInput = z
  .object({
    name: text(100).refine(Boolean),
    phone: phone.nullish(),
    address: text(300).nullish(),
    notes: text(1000).nullish(),
    creditLimitPaise: digits.nullish(),
    confirmDuplicate: z.boolean().optional(),
  })
  .strict();
export const customerPatch = customerInput
  .partial()
  .refine((v) => Object.keys(v).some((k) => k !== 'confirmDuplicate'));
export const posting = z
  .object({
    type: z.enum(['CREDIT', 'PAYMENT']),
    amountPaise: positivePaise,
    note: text(500).nullish(),
    dueDate: z
      .string()
      .date()
      .refine((d) => !d.startsWith('0000'))
      .nullish(),
    occurredAt: z
      .string()
      .datetime({ offset: true, precision: undefined })
      .refine((s) => !s.startsWith('0000') && Date.parse(s) <= Date.now())
      .optional(),
  })
  .strict()
  .refine((v) => v.type === 'CREDIT' || !v.dueDate);
export const reversal = z.object({ reason: text(500).refine(Boolean) }).strict();

const page = {
  cursor: z
    .string()
    .regex(/^[\w-]{1,1500}$/)
    .optional(),
  limit: z
    .string()
    .regex(/^(?:[1-9]\d?|100)$/)
    .default('25')
    .transform(Number),
  q: text(100).default(''),
};
export const customersQuery = z
  .object({
    ...page,
    sort: z.enum(['name', 'newest', 'balance', 'overdue']).default('name'),
    status: z.enum(['active', 'archived', 'all']).default('active'),
    balance: z.enum(['all', 'outstanding', 'settled', 'overdue', 'advance']).default('all'),
  })
  .strict();
const date = z
  .string()
  .date()
  .refine((d) => !d.startsWith('0000'))
  .optional();
export const ledgerQuery = z
  .object({
    ...page,
    from: date,
    to: date,
    type: z.enum(['CREDIT', 'PAYMENT', 'REVERSAL']).optional(),
  })
  .strict()
  .refine((v) => !v.from || !v.to || v.from <= v.to);

export type CustomerInput = z.input<typeof customerInput>;
export type Posting = z.input<typeof posting>;
export type Reversal = z.input<typeof reversal>;
export type Page<T> = { items: T[]; nextCursor: string | null };
export type Customer = {
  id: string;
  shopId: string;
  name: string;
  phone: string | null;
  address: string | null;
  notes: string | null;
  creditLimitPaise: string | null;
  createdBy: string | null;
  archivedAt: string | null;
  updatedAt: string;
  createdAt: string;
  outstandingPaise: string;
  overduePaise: string;
  reconciliationRequired: boolean;
  earliestOverdueDate: string | null;
  daysOverdue: number;
};
export type Summary = {
  customerId: string;
  outstandingPaise: string;
  creditPaise: string;
  paymentPaise: string;
  overduePaise: string;
  daysOverdue: number;
  earliestUnpaidDueDate: string | null;
  creditLimitPaise: string | null;
  availablePaise: string | null;
  utilizationPercent: string | null;
  limitWarning: boolean;
  reconciliationRequired: boolean;
  aging: Record<
    'notYetDue' | 'days1to7' | 'days8to30' | 'days31to60' | 'days61to90' | 'days91Plus' | 'undated',
    string
  >;
};
export type Receipt = {
  id: string;
  shopId: string;
  customerId: string;
  type: Posting['type'] | 'REVERSAL';
  amountPaise: string;
  note: string | null;
  dueDate: string | null;
  occurredAt: string;
  createdBy: string;
  createdAt: string;
  reversesEntryId: string | null;
  limitWarning: boolean;
};
export type Entry = Receipt & {
  customerName: string;
  reversedByEntryId: string | null;
  reversedBy: string | null;
  reversedAt: string | null;
  remainingPaise: string | null;
  daysOverdue: number;
  localDate: string;
};
export type EntryDetail = Entry & {
  allocations: { creditId: string; paymentId: string; amountPaise: string }[];
};
export type Statement = Page<Entry> & {
  openingPaise: string;
  creditPaise: string;
  paymentPaise: string;
  closingPaise: string;
};
export type Month = { month: string; creditPaise: string; paymentPaise: string };
export type Dashboard = {
  totalCustomers: number;
  activeCustomers: number;
  outstandingPaise: string;
  overduePaise: string;
  outstandingCustomers: number;
  overdueCustomers: number;
  reconciliationCustomers: number;
  todayCreditPaise: string;
  todayPaymentPaise: string;
  monthlyCreditPaise: string;
  monthlyPaymentPaise: string;
  trends: Month[];
  overdue: Customer[];
  topCustomers: Customer[];
  recentTransactions: Entry[];
};
