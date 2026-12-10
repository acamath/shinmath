import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Kaushan_Script } from 'next/font/google';

const script = Kaushan_Script({ weight: '400', subsets: ['latin'], variable: '--font-script', display: 'swap' });
import RegisterSW from './register-sw';

export const metadata: Metadata = {
  title: { default: '신수학 Shin Mathematics', template: '%s · 신수학' },
  description: '초등 수학 전문 교습소 신수학',
  appleWebApp: { capable: true, title: '신수학', statusBarStyle: 'default' },
};

export const viewport: Viewport = { themeColor: '#1f3a5f', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={script.variable}>
      <body>
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
