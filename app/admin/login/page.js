'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, LockKey, SignIn, WarningCircle } from '@phosphor-icons/react';
import ThemeToggle from '@/components/ui/ThemeToggle';
import Spinner from '@/components/ui/Spinner';
import { apiFetch } from '@/lib/api';

export default function AdminLoginPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    apiFetch('/api/admin/me')
      .then((data) => {
        if (!cancelled && data.authenticated) router.replace('/admin');
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await apiFetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      router.replace('/admin');
    } catch (loginError) {
      setError(loginError.message || 'Login gagal. Coba lagi.');
      setBusy(false);
    }
  };

  if (checking) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-bg">
        <Spinner size={22} className="text-muted" />
      </div>
    );
  }

  return (
    <div className="relative flex min-h-dvh items-center justify-center bg-bg px-4 py-10">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-sm">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-fg"
        >
          <ArrowLeft size={14} />
          Kembali ke DeepChat
        </Link>

        <div className="rounded-xl border border-border bg-surface p-6 shadow-float">
          <div className="mb-5 flex items-center gap-2.5">
            <Image src="/logo.png" alt="" width={30} height={30} className="h-[30px] w-[30px] object-contain" />
            <div>
              <h1 className="text-base font-semibold tracking-tight">Admin DeepChat</h1>
              <p className="text-xs text-muted">Kelola kode voucher dan statistik.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label htmlFor="admin-username" className="label mb-1.5 block">
                Username
              </label>
              <input
                id="admin-username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                autoComplete="username"
                required
                className="input"
                placeholder="admin"
              />
            </div>
            <div>
              <label htmlFor="admin-password" className="label mb-1.5 block">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
                className="input"
                placeholder="••••••••"
              />
            </div>

            {error ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger"
              >
                <WarningCircle size={15} className="mt-0.5 shrink-0" />
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={busy || !username || !password}
              className="btn-primary w-full gap-2"
            >
              {busy ? <Spinner size={16} /> : <SignIn size={17} />}
              {busy ? 'Memeriksa...' : 'Masuk'}
            </button>
          </form>

          <p className="mt-4 flex items-center gap-1.5 text-[0.68rem] leading-4 text-muted">
            <LockKey size={12} />
            Sesi berakhir otomatis setelah 8 jam.
          </p>
        </div>
      </div>
    </div>
  );
}
