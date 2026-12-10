import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Kaushan_Script, Black_Han_Sans } from 'next/font/google';

const script = Kaushan_Script({ weight: '400', subsets: ['latin'], variable: '--font-script', display: 'swap' });
const display = Black_Han_Sans({ weight: '400', subsets: ['latin'], variable: '--font-display', display: 'swap', preload: false });
import RegisterSW from './register-sw';

export const metadata: Metadata = {
  title: { default: '신수학 Shin Mathematics', template: '%s · 신수학' },
  description: '초등 수학 전문 교습소 신수학',
  appleWebApp: { capable: true, title: '신수학', statusBarStyle: 'default' },
};

export const viewport: Viewport = { themeColor: '#1f3a5f', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={`${script.variable} ${display.variable}`}>
      <body>
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
