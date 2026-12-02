import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'TravelFinder US — Flight & Bundle Deal Catcher',
  description:
    'Catch discounted US flights and Flight + Hotel bundles across Expedia, Booking.com, and public US travel deal feeds.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
