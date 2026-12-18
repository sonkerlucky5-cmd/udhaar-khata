const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });

// Paisa hamesha integer paise mein store hota hai (150.50 rupees = 15050)
export const rupees = (paise: number) => inr.format(paise / 100);
export const toPaise = (v: string) => Math.round(parseFloat(v) * 100);

export function cleanPhone(p: string) {
  const d = p.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) return d.slice(2);
  if (d.length === 11 && d.startsWith('0')) return d.slice(1);
  return d;
}

export function waLink(name: string, phone: string, paise: number, shop: string) {
  const msg = `Namaste ${name} ji, ${shop} pe aapka ${rupees(paise)} baki hai. Jab suvidha ho tab de dijiye. Dhanyavaad.`;
  return `https://wa.me/91${cleanPhone(phone)}?text=${encodeURIComponent(msg)}`;
}
