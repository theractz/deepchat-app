'use client';

import Image from 'next/image';
import { GoogleLogo, Sparkle } from '@phosphor-icons/react';
import Spinner from '@/components/ui/Spinner';

const STARTERS = [
  'Rangkum file yang gue upload',
  'Bantu cari bug di kode saya',
  'Rapikan paragraf ini',
  'Jelasin konsep ini pakai contoh',
];

export default function Welcome({ loggedIn, authReady, loggingIn, onLogin, onStarter }) {
  return (
    <div className="my-auto flex w-full flex-col items-center px-2 py-10 text-center">
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl border border-border bg-surface shadow-soft">
        <Image src="/logo.png" alt="DeepChat" width={34} height={34} className="h-[34px] w-[34px] object-contain" />
      </div>
      <h1 className="max-w-[20ch] text-balance text-2xl font-semibold tracking-tight sm:text-3xl">
        Selamat datang di DeepChat
      </h1>
      <p className="mt-3 max-w-[46ch] text-sm leading-6 text-muted">
        Pilih model di sidebar, upload file, atau atur persona. Semua riwayat dan saldo
        tersimpan di akunmu, jadi tetap sama saat pindah device.
      </p>

      {!loggedIn ? (
        <div className="mt-7 w-full max-w-sm">
          <button
            type="button"
            onClick={onLogin}
            disabled={!authReady || loggingIn}
            className="btn-secondary w-full gap-2.5"
          >
            {loggingIn ? <Spinner size={18} /> : <GoogleLogo size={18} weight="bold" />}
            {loggingIn
              ? 'Membuka Google...'
              : authReady
                ? 'Login dengan Google'
                : 'Memeriksa login...'}
          </button>
          <p className="mt-3 text-xs text-muted">Gratis. Cukup satu akun untuk semua device.</p>
        </div>
      ) : (
        <div className="mt-8 flex max-w-xl flex-wrap justify-center gap-2">
          {STARTERS.map((starter) => (
            <button
              key={starter}
              type="button"
              onClick={() => onStarter(starter)}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-2 text-xs font-medium text-muted shadow-soft transition-colors hover:bg-elevated hover:text-fg"
            >
              <Sparkle size={14} />
              {starter}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
