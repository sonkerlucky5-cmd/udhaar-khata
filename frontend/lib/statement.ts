import { decimal } from './format';
import { shopApi } from './ledger';

export async function downloadStatement(shopId: string, id: string) {
  const rows = [
    ['Date', 'Type', 'Amount (rupees)', 'Note', 'Entry ID', 'Reverses', 'Reversed by entry'],
  ];
  let cursor: string | undefined;
  do {
    const page = await shopApi(shopId).statement(id, cursor);
    for (const t of page.items)
      rows.push([
        t.localDate,
        t.type,
        decimal(t.amountPaise),
        t.note ?? '',
        t.id,
        t.reversesEntryId ?? '',
        t.reversedByEntryId ?? '',
      ]);
    cursor = page.nextCursor ?? undefined;
  } while (cursor);
  const cell = (value: string) =>
    '"' + (/^\s*[=+\-@]/.test(value) ? "'" : '') + value.replaceAll('"', '""') + '"';
  const body = '\uFEFF' + rows.map((row) => row.map(cell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([body], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'hisaab-' + id + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
