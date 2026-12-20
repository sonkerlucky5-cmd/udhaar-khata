import './globals.css';
import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: 'Udhaar Khata',
  description: 'Customer accounts, credit, payments, and WhatsApp reminders for your shop.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#7367F0' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
