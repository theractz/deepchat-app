'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  CaretDown,
  CheckCircle,
  CloudCheck,
  FileArrowUp,
  GoogleLogo,
  LockKey,
  ShieldCheck,
  SlidersHorizontal,
  Sparkle,
  Stack,
  Wallet,
} from '@phosphor-icons/react';
import ThemeToggle from '@/components/ui/ThemeToggle';
import { useAuth } from '@/components/providers/AuthProvider';

const WHATSAPP = '6282245114303';

const FEATURES = [
  {
    icon: CloudCheck,
    title: 'Riwayat tersimpan di akun',
    body: 'Lanjutkan obrolan dari HP, laptop, atau tablet. Semua pesan tersinkron otomatis.',
  },
  {
    icon: Wallet,
    title: 'Saldo kredit aman',
    body: 'Potongan kredit dihitung di server. Tidak bisa diakali dari browser.',
  },
  {
    icon: FileArrowUp,
    title: 'Upload file & audio',
    body: 'PDF, Word, Excel, gambar, sampai transkrip audio. Cukup lampirkan dan tanya.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Persona & skill',
    body: 'Atur gaya jawaban AI dan simpan instruksi khusus yang dipakai saat relevan.',
  },
  {
    icon: Stack,
    title: 'Banyak model',
    body: 'DeepSeek, GPT, dan GLM dalam satu tempat. Ganti model kapan saja.',
  },
  {
    icon: LockKey,
    title: 'Login aman',
    body: 'Masuk dengan Google. Token diverifikasi di server sebelum request diproses.',
  },
];

const STEPS = [
  {
    title: 'Login dengan Google',
    body: 'Satu klik, tanpa password baru. Akun langsung aktif di semua device.',
  },
  {
    title: 'Pilih model & mulai chat',
    body: 'Coba DeepSeek Lite gratis 20 pesan/hari atau pakai model premium.',
  },
  {
    title: 'Top up saat butuh',
    body: 'Beli paket kredit via WhatsApp, tukar kode voucher, saldo langsung masuk.',
  },
];

const PLANS = [
  {
    name: 'Gratis',
    credits: '20 pesan/hari',
    price: 'Rp 0',
    note: 'DeepSeek Lite',
    cta: 'Mulai gratis',
    href: '/chat',
    free: true,
  },
  {
    name: 'Lite',
    credits: '1.500 kredit',
    price: 'Rp 3.000',
    note: 'Cocok buat coba-coba',
    cta: 'Beli Lite',
    href: `https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Halo Admin, saya mau beli Paket Lite (1500 Kredit)')}`,
  },
  {
    name: 'Plus',
    credits: '6.000 kredit',
    price: 'Rp 10.000',
    note: 'Paling sering dipilih',
    cta: 'Beli Plus',
    href: `https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Halo Admin, saya mau beli Paket Plus (6000 Kredit)')}`,
    popular: true,
  },
  {
    name: 'Max',
    credits: '35.000 kredit',
    price: 'Rp 50.000',
    note: 'Buat pemakaian harian',
    cta: 'Beli Max',
    href: `https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Halo Admin, saya mau beli Paket Max (35000 Kredit)')}`,
  },
];

const FAQ = [
  {
    q: 'Apakah riwayat chat hilang kalau ganti device?',
    a: 'Tidak. Riwayat, persona, skill, dan saldo disimpan di akun, bukan di browser. Login dengan akun yang sama di device mana pun dan semuanya tetap ada.',
  },
  {
    q: 'Apakah kredit bisa diakali dari browser?',
    a: 'Tidak. Semua pemotongan kredit dihitung dan dicatat di server. Browser hanya menampilkan saldo terbaru dari server.',
  },
  {
    q: 'Model apa saja yang tersedia?',
    a: 'DeepSeek V4 Flash, DeepSeek V4.1 Flash, DeepSeek V4 Pro, GPT-6 Luna, GLM-5.3 Flash, dan DeepSeek Lite yang gratis 20 pesan/hari.',
  },
  {
    q: 'Bagaimana cara top up?',
    a: 'Pilih paket, lanjut ke WhatsApp admin, lalu transfer. Setelah dikonfirmasi, kamu akan menerima kode voucher untuk ditukar di menu Billing.',
  },
];

function SectionLabel({ children }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
      <span className="h-1 w-1 rounded-full bg-primary" />
      {children}
    </span>
  );
}

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-dvh bg-bg">
      <header className="sticky top-0 z-40 border-b border-border bg-bg/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <Image src="/logo.png" alt="" width={28} height={28} className="h-7 w-7 object-contain" />
            <span className="text-[1.05rem]">DeepChat</span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm text-muted md:flex">
            <a href="#fitur" className="transition-colors hover:text-fg">
              Fitur
            </a>
            <a href="#cara-kerja" className="transition-colors hover:text-fg">
              Cara kerja
            </a>
            <a href="#harga" className="transition-colors hover:text-fg">
              Harga
            </a>
          </nav>

          <div className="flex items-center gap-1.5">
            <ThemeToggle className="h-9 w-9" />
            <Link href="/chat" className="btn-primary min-h-9 px-3.5 text-sm">
              {user ? 'Buka Chat' : 'Mulai Chat'}
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(58% 55% at 72% 18%, rgb(var(--primary) / 0.12), transparent 70%)',
            }}
          />
          <div className="relative mx-auto grid max-w-6xl gap-12 px-4 pb-16 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16 lg:pb-24 lg:pt-24">
            <div>
              <span className="chip">
                <Sparkle size={14} className="text-primary" />
                Satu akun, semua device
              </span>
              <h1 className="mt-5 max-w-[15ch] text-balance text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-[3.4rem]">
                Chat AI yang <span className="text-primary">nyambung</span> di semua device.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-muted sm:text-[1.05rem]">
                Riwayat, persona, skill, dan saldo kredit tersimpan di akun. Ganti device
                kapan saja, obrolan tetap lanjut dari titik yang sama.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-2.5">
                <Link href="/chat" className="btn-primary min-h-11 px-5">
                  Mulai Chat Gratis
                  <ArrowRight size={18} />
                </Link>
                <a href="#harga" className="btn-secondary min-h-11 px-5">
                  Lihat Harga
                </a>
              </div>

              <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted">
                {['Login Google', '20 pesan gratis/hari', 'Saldo aman di server'].map(
                  (item) => (
                    <li key={item} className="inline-flex items-center gap-1.5">
                      <CheckCircle size={15} weight="fill" className="text-primary" />
                      {item}
                    </li>
                  )
                )}
              </ul>
            </div>

            <div className="relative mx-auto w-full max-w-md lg:max-w-none">
              <div className="absolute -inset-5 rounded-[2rem] bg-primary/5 blur-2xl" />
              <div className="relative overflow-hidden rounded-2xl border border-border bg-surface shadow-float">
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-bg">
                      <Image src="/logo.png" alt="" width={20} height={20} className="h-5 w-5 object-contain" />
                    </span>
                    <div>
                      <div className="text-xs font-semibold">DeepChat</div>
                      <div className="text-[0.65rem] text-muted">DeepSeek V4.1 Flash</div>
                    </div>
                  </div>
                  <span className="chip px-2 py-0.5 text-[0.65rem]">
                    <span className="h-1.5 w-1.5 rounded-full bg-success" />
                    Online
                  </span>
                </div>

                <div className="space-y-3 p-4">
                  <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-elevated px-3.5 py-2.5 text-sm leading-6">
                    Bikin rencana belajar Python 30 hari dong.
                  </div>
                  <div className="flex gap-2.5">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border bg-bg">
                      <Image src="/logo.png" alt="" width={16} height={16} className="h-4 w-4 object-contain" />
                    </span>
                    <div className="max-w-[86%] rounded-2xl rounded-bl-md border border-border bg-bg px-3.5 py-2.5 text-sm leading-6">
                      <p>Siap. Ini kerangka 30 harinya:</p>
                      <div className="mt-2 space-y-1.5 text-[0.8rem] text-muted">
                        {[
                          'Hari 1–7: dasar & sintaks',
                          'Hari 8–14: struktur data',
                          'Hari 15–21: proyek kecil',
                          'Hari 22–30: portofolio',
                        ].map((item) => (
                          <div key={item} className="flex items-center gap-1.5">
                            <span className="h-1 w-1 rounded-full bg-primary" />
                            {item}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 pl-9 text-[0.65rem] text-muted">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                    Potong 3 kredit · Sisa 1.247
                  </div>
                </div>

                <div className="border-t border-border p-3">
                  <div className="flex items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-xs text-muted">
                    <span className="flex-1">Tanya lanjutan...</span>
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-primary-fg">
                      <ArrowRight size={13} />
                    </span>
                  </div>
                </div>
              </div>

              <div className="absolute -bottom-4 -left-3 hidden items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 shadow-soft sm:flex">
                <Wallet size={17} className="text-primary" />
                <div>
                  <div className="text-[0.62rem] text-muted">Saldo tersinkron</div>
                  <div className="font-mono text-xs font-semibold">1.250 kredit</div>
                </div>
              </div>
              <div className="absolute -right-2 -top-3 hidden items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-[0.65rem] text-muted shadow-soft sm:flex">
                <ShieldCheck size={14} className="text-primary" />
                Server-authoritative
              </div>
            </div>
          </div>
        </section>

        <section id="fitur" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
          <div className="max-w-2xl">
            <SectionLabel>Fitur</SectionLabel>
            <h2 className="mt-3 text-balance text-2xl font-semibold tracking-tight sm:text-3xl">
              Semua yang bikin chat lebih nyambung.
            </h2>
            <p className="mt-3 text-sm leading-7 text-muted sm:text-base">
              Bukan cuma chat. DeepChat menyimpan konteks, pengaturan, dan saldo di akun,
              jadi pengalamanmu konsisten di mana pun.
            </p>
          </div>

          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="surface p-5 shadow-soft transition-colors hover:bg-elevated/50"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon size={21} />
                  </span>
                  <h3 className="mt-4 text-sm font-semibold">{feature.title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-muted">{feature.body}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section id="cara-kerja" className="border-y border-border bg-elevated/40">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
            <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
              <div>
                <SectionLabel>Cara kerja</SectionLabel>
                <h2 className="mt-3 text-balance text-2xl font-semibold tracking-tight sm:text-3xl">
                  Mulai dalam hitungan detik.
                </h2>
                <p className="mt-3 max-w-sm text-sm leading-7 text-muted">
                  Tanpa instalasi. Login, pilih model, lalu kirim pesan pertama. Kuota
                  gratis sudah menunggu.
                </p>
                <Link href="/chat" className="btn-primary mt-6 min-h-10 px-4">
                  Coba sekarang
                  <ArrowRight size={16} />
                </Link>
              </div>

              <ol className="grid gap-3 sm:grid-cols-3">
                {STEPS.map((step, index) => (
                  <li key={step.title} className="surface p-4">
                    <span className="flex h-8 w-8 items-center justify-center rounded-md bg-fg font-mono text-xs font-semibold text-bg">
                      {index + 1}
                    </span>
                    <h3 className="mt-3 text-sm font-semibold">{step.title}</h3>
                    <p className="mt-1.5 text-xs leading-5 text-muted">{step.body}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section id="harga" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <SectionLabel>Harga</SectionLabel>
            <h2 className="mt-3 text-balance text-2xl font-semibold tracking-tight sm:text-3xl">
              Bayar sesuai kebutuhan.
            </h2>
            <p className="mt-3 text-sm leading-7 text-muted sm:text-base">
              Mulai gratis dengan DeepSeek Lite. Saat butuh model premium, top up kredit
              sekali saja — tanpa langganan bulanan.
            </p>
          </div>

          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`relative flex flex-col rounded-lg border bg-surface p-5 shadow-soft ${
                  plan.popular ? 'border-primary ring-1 ring-primary' : 'border-border'
                }`}
              >
                {plan.popular ? (
                  <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-primary px-2.5 py-0.5 text-[0.62rem] font-semibold text-primary-fg">
                    Paling populer
                  </span>
                ) : null}
                <div className="text-sm font-semibold">{plan.name}</div>
                <div className="mt-2 font-mono text-2xl font-semibold tracking-tight">
                  {plan.price}
                </div>
                <div className="mt-1 text-xs text-muted">{plan.credits}</div>
                <p className="mt-3 flex-1 text-xs leading-5 text-muted">{plan.note}</p>
                {plan.free ? (
                  <Link href={plan.href} className="btn-secondary mt-5 min-h-9 w-full text-xs">
                    {plan.cta}
                  </Link>
                ) : (
                  <a
                    href={plan.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`mt-5 inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors ${
                      plan.popular
                        ? 'bg-primary text-primary-fg hover:bg-primary/90'
                        : 'border border-border bg-surface text-fg hover:bg-elevated'
                    }`}
                  >
                    {plan.cta}
                    <ArrowRight size={14} />
                  </a>
                )}
              </div>
            ))}
          </div>

          <p className="mt-4 text-center text-xs text-muted">
            Kredit tidak hangus. Potongan mengikuti panjang percakapan dan jawaban.
          </p>
        </section>

        <section className="mx-auto max-w-3xl px-4 pb-16 sm:px-6 lg:pb-24">
          <div className="text-center">
            <SectionLabel>FAQ</SectionLabel>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
              Pertanyaan umum
            </h2>
          </div>
          <div className="mt-7 divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
            {FAQ.map((item) => (
              <details key={item.q} className="group p-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium">
                  {item.q}
                  <CaretDown
                    size={16}
                    className="shrink-0 text-muted transition-transform group-open:rotate-180"
                  />
                </summary>
                <p className="mt-2 pr-6 text-sm leading-6 text-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
          <div className="relative overflow-hidden rounded-2xl border border-border bg-surface p-7 shadow-soft sm:p-10">
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(45% 80% at 85% 20%, rgb(var(--primary) / 0.14), transparent 70%)',
              }}
            />
            <div className="relative flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-balance text-xl font-semibold tracking-tight sm:text-2xl">
                  Siap mulai? Chat pertamamu gratis.
                </h2>
                <p className="mt-1.5 text-sm text-muted">
                  Login dengan Google, tanpa kartu kredit.
                </p>
              </div>
              <Link href="/chat" className="btn-primary min-h-10 shrink-0 px-5">
                <GoogleLogo size={17} weight="bold" />
                Mulai dengan Google
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2">
            <Image src="/logo.png" alt="" width={22} height={22} className="h-[22px] w-[22px] object-contain" />
            <span className="font-medium text-fg">DeepChat</span>
          </div>
          <div className="flex flex-wrap gap-4 text-xs">
            <Link href="/chat" className="transition-colors hover:text-fg">
              Chat
            </Link>
            <a href="#fitur" className="transition-colors hover:text-fg">
              Fitur
            </a>
            <a href="#harga" className="transition-colors hover:text-fg">
              Harga
            </a>
            <a
              href={`https://wa.me/${WHATSAPP}`}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-fg"
            >
              WhatsApp
            </a>
          </div>
          <p className="text-xs">© 2026 DeepChat. Dibuat untuk produktivitas.</p>
        </div>
      </footer>
    </div>
  );
}
