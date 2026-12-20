const grouped = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
export function decimal(paise: string, group = false) {
  const value = BigInt(paise);
  const abs = value < 0n ? -value : value;
  const units = abs / 100n;
  return (
    (value < 0n ? '-' : '') +
    (group ? grouped.format(units) : String(units)) +
    '.' +
    String(abs % 100n).padStart(2, '0')
  );
}
export const rupees = (paise: string) => '₹' + decimal(paise, true);

export function toPaise(input: string, allowZero = false) {
  const match = /^(\d{1,17})(?:\.(\d{1,2}))?$/.exec(input.trim());
  if (!match) throw Error('INVALID_AMOUNT');
  const value = BigInt(match[1]) * 100n + BigInt((match[2] ?? '').padEnd(2, '0'));
  if ((!allowZero && value === 0n) || value > 9223372036854775807n) throw Error('INVALID_AMOUNT');
  return String(value);
}
export function waLink(name: string, phone: string, paise: string, shop: string) {
  if (!/^\+91\d{10}$/.test(phone)) return undefined;
  const msg = `${shop}: your current outstanding balance is ${rupees(paise)}. Please pay when convenient. Thank you.`;
  return `https://wa.me/${phone.slice(1)}?text=${encodeURIComponent(msg)}`;
}
