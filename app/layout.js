import './globals.css';
import { ThemeProvider } from '@/components/providers/ThemeProvider';
import { ToastProvider } from '@/components/providers/ToastProvider';
import { AuthProvider } from '@/components/providers/AuthProvider';

export const metadata = {
  title: {
    default: 'DeepChat — AI Chat dengan Kredit',
    template: '%s · DeepChat',
  },
  description:
    'Chat AI multi-model dengan riwayat, persona, skill, dan saldo kredit yang tersimpan di akunmu. Satu akun, semua device.',
  applicationName: 'DeepChat',
  icons: {
    icon: '/favicon.png',
    apple: '/favicon.png',
  },
  openGraph: {
    title: 'DeepChat — AI Chat dengan Kredit',
    description:
      'Chat AI multi-model dengan riwayat, persona, skill, dan saldo kredit yang tersimpan di akunmu.',
    type: 'website',
    locale: 'id_ID',
    siteName: 'DeepChat',
  },
  twitter: {
    card: 'summary',
    title: 'DeepChat — AI Chat dengan Kredit',
    description: 'Chat AI multi-model yang nyambung di semua device.',
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f6f3' },
    { media: '(prefers-color-scheme: dark)', color: '#101211' },
  ],
};

const themeScript = `(function(){try{var saved=localStorage.getItem('deepchat_theme');var dark=saved==='dark'||(saved!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);var root=document.documentElement;root.classList.toggle('dark',dark);root.dataset.theme=dark?'dark':'light';}catch(e){}})();`;

export default function RootLayout({ children }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>{children}</AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
