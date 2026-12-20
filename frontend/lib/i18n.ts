export type Language = 'hi' | 'en';
const english = {
  shop: 'Shop name', logout: 'Log out', dashboard: 'Dashboard', customers: 'Customers', login: 'Sign in',
  signup: 'Create account', email: 'Email', password: 'Password', newAccount: 'Create a new account',
  existingAccount: 'Already have an account', totalDue: 'Total outstanding', topDues: 'Largest balances',
  noDue: 'No outstanding balances.', addCustomer: 'Add customer', name: 'Name', phone: 'Phone (10 digits)',
  search: 'Search by name or phone', save: 'Save', edit: 'Edit', cancel: 'Cancel', overdue: 'Overdue',
  history: 'Account history', dueGiven: 'Credit given', paymentReceived: 'Payment received',
  amount: 'Amount (rupees)', note: 'Note (optional)', download: 'Download history', noHistory: 'No entries yet.',
  loading: 'Loading...'
} as const;
export function getLanguage(): Language { return 'en'; }
export function setLanguage(value: Language) { localStorage.setItem('udhaar-language', value); }
export function translate(_language: Language, key: keyof typeof english) { return english[key]; }
