import React from 'react';
import type { Metadata, Viewport } from 'next';
import '@/index.css';
import { Providers } from '@/store/providers';

export const dynamic = 'force-dynamic';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: 'SuperAdmin',
  description: 'Enterprise-grade Next.js starter template with modern layout, static auth, and ReusableTable',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const runtimeEnv = {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || '',
    NEXT_PUBLIC_TENANT_NAME: process.env.NEXT_PUBLIC_TENANT_NAME || '',
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased" suppressHydrationWarning>
        <script
          dangerouslySetInnerHTML={{
            __html: `window.__ENV__=${JSON.stringify(runtimeEnv).replace(/</g, '\\u003c')};`,
          }}
        />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
