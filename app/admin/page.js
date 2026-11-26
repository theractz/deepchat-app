'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ArrowsClockwise,
  ChatCircleDots,
  CheckCircle,
  Clock,
  Copy,
  Plus,
  SignOut,
  Ticket,
  Users,
  Wallet,
} from '@phosphor-icons/react';
import ThemeToggle from '@/components/ui/ThemeToggle';
import Spinner from '@/components/ui/Spinner';
import { useToast } from '@/components/providers/ToastProvider';
import { apiFetch } from '@/lib/api';
import { formatCredit, formatDate } from '@/lib/format';

function StatCard({ label, value, icon: Icon }) {
  return (
    <div className="surface p-4 shadow-soft">
      <div className="flex items-center justify-between">
        <span className="text-[0.7rem] font-medium uppercase tracking-wide text-muted">
          {label}
        </span>
        <Icon size={17} className="text-muted" />
      </div>
      <div className="mt-2 font-mono text-xl font-semibold tracking-tight">
        {value ?? '—'}
      </div>
    </div>
  );
}

export default function AdminPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [authed, setAuthed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [codes, setCodes] = useState([]);
  const [prefix, setPrefix] = useState('DEEP');
  const [amount, setAmount] = useState('6000');
  const [generating, setGenerating] = useState(false);
  const [generated, setGenerated] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadStats = useCallback(async () => {
    const data = await apiFetch('/api/admin/stats');
    setStats(data);
  }, []);

  const loadCodes = useCallback(async () => {
    const data = await apiFetch('/api/admin/codes');
    setCodes(Array.isArray(data.codes) ? data.codes : []);
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([loadStats(), loadCodes()]);
    } catch (error) {
      toast(error.message || 'Gagal memuat data admin.', 'error');
    } finally {
      setRefreshing(false);
    }
  }, [loadStats, loadCodes, toast]);

  useEffect(() => {
    let cancelled = false;
    apiFetch('/api/admin/me')
      .then((data) => {
        if (cancelled) return;
        if (!data.authenticated) {
          router.replace('/admin/login');
          return;
        }
        setAuthed(true);
        return Promise.all([loadStats(), loadCodes()]);
      })
      .catch(() => {
        if (!cancelled) router.replace('/admin/login');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [router, loadStats, loadCodes]);

  const handleGenerate = async (event) => {
    event.preventDefault();
    if (generating) return;
    const parsed = Number(amount);
    if (!prefix.trim() || !Number.isInteger(parsed) || parsed < 1) {
      toast('Isi prefix dan jumlah kredit yang valid.', 'info');
      return;
    }

    setGenerating(true);
    try {
      const data = await apiFetch('/api/admin/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prefix: prefix.trim(), amount: parsed }),
      });
      setGenerated(data);
      setCodes((prev) => [
        {
          code: data.code,
          credit_amount: data.amount,
          is_used: 0,
          used_at: null,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      loadStats().catch(() => {});
      toast('Kode berhasil dibuat.', 'success');
    } catch (error) {
      toast(error.message || 'Gagal membuat kode.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      toast('Kode disalin.', 'success');
    } catch {
      toast('Gagal menyalin. Salin manual saja.', 'error');
    }
  };

  const handleLogout = async () => {
    try {
      await apiFetch('/api/admin/logout', { method: 'POST' });
    } catch {
      // cookie is cleared client-side by the redirect anyway
    }
    router.replace('/admin/login');
  };

  if (loading || !authed) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-bg">
        <Spinner size={22} className="text-muted" />
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-bg">
      <header className="sticky top-0 z-30 border-b border-border bg-bg/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Image src="/logo.png" alt="" width={24} height={24} className="h-6 w-6 object-contain" />
            <div>
              <div className="text-sm font-semibold leading-tight">DeepChat Admin</div>
              <div className="text-[0.65rem] text-muted">Voucher & statistik</div>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={refresh}
              disabled={refreshing}
              className="icon-btn"
              aria-label="Muat ulang data"
              title="Muat ulang"
            >
              <ArrowsClockwise size={18} className={refreshing ? 'animate-spin' : ''} />
            </button>
            <ThemeToggle />
            <button
              type="button"
              onClick={handleLogout}
              className="icon-btn hover:text-danger"
              aria-label="Logout admin"
              title="Logout"
            >
              <SignOut size={19} />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          <StatCard label="Users" value={stats ? formatCredit(stats.users) : null} icon={Users} />
          <StatCard label="Saldo total" value={stats ? formatCredit(stats.credits) : null} icon={Wallet} />
          <StatCard label="Chats" value={stats ? formatCredit(stats.chats) : null} icon={ChatCircleDots} />
          <StatCard label="Pesan" value={stats ? formatCredit(stats.messages) : null} icon={ChatCircleDots} />
          <StatCard label="Kode terpakai" value={stats ? formatCredit(stats.usedCodes) : null} icon={CheckCircle} />
          <StatCard label="Kode tersedia" value={stats ? formatCredit(stats.unusedCodes) : null} icon={Clock} />
        </section>

        <section className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="surface p-5 shadow-soft">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Ticket size={18} />
              </span>
              <div>
                <h2 className="text-sm font-semibold">Buat kode voucher</h2>
                <p className="text-xs text-muted">Kode sekali pakai untuk top up kredit.</p>
              </div>
            </div>

            <form onSubmit={handleGenerate} className="mt-4 space-y-3">
              <div>
                <label htmlFor="code-prefix" className="label mb-1.5 block">
                  Prefix
                </label>
                <input
                  id="code-prefix"
                  value={prefix}
                  onChange={(event) =>
                    setPrefix(
                      event.target.value
                        .toUpperCase()
                        .replace(/[^A-Z0-9-]/g, '')
                        .slice(0, 24)
                    )
                  }
                  maxLength={24}
                  className="input font-mono uppercase"
                  placeholder="DEEP"
                />
              </div>
              <div>
                <label htmlFor="code-amount" className="label mb-1.5 block">
                  Jumlah kredit
                </label>
                <input
                  id="code-amount"
                  type="number"
                  min={1}
                  max={1000000}
                  step={1}
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  className="input font-mono"
                  placeholder="6000"
                />
              </div>
              <button
                type="submit"
                disabled={generating || !prefix.trim() || !amount}
                className="btn-primary w-full gap-2"
              >
                {generating ? <Spinner size={16} /> : <Plus size={17} />}
                {generating ? 'Membuat...' : 'Generate kode'}
              </button>
            </form>

            {generated ? (
              <div className="mt-4 rounded-lg border border-primary/40 bg-primary/5 p-3">
                <div className="text-[0.7rem] font-medium uppercase tracking-wide text-muted">
                  Kode baru
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <code className="min-w-0 flex-1 break-all font-mono text-sm font-semibold">
                    {generated.code}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyText(generated.code)}
                    className="icon-btn h-8 w-8"
                    aria-label="Salin kode"
                    title="Salin kode"
                  >
                    <Copy size={15} />
                  </button>
                </div>
                <div className="mt-1 text-xs text-muted">
                  {formatCredit(generated.amount)} kredit · sekali pakai
                </div>
              </div>
            ) : null}
          </div>

          <div className="surface overflow-hidden shadow-soft">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold">Riwayat kode</h2>
                <p className="text-xs text-muted">100 kode terbaru.</p>
              </div>
              <span className="chip px-2 py-0.5 text-[0.65rem]">{codes.length} kode</span>
            </div>

            {codes.length === 0 ? (
              <div className="px-4 py-10 text-center text-sm text-muted">
                Belum ada kode voucher.
              </div>
            ) : (
              <div className="max-h-[26rem] overflow-auto">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 z-10 bg-elevated text-muted">
                    <tr>
                      <th className="px-4 py-2 font-medium">Kode</th>
                      <th className="px-3 py-2 text-right font-medium">Kredit</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                      <th className="px-3 py-2 font-medium">Dibuat</th>
                      <th className="px-3 py-2 font-medium">Dipakai</th>
                      <th className="px-3 py-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {codes.map((code) => (
                      <tr key={code.code} className="border-t border-border">
                        <td className="max-w-[12rem] truncate px-4 py-2 font-mono font-medium">
                          {code.code}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-right font-mono">
                          {formatCredit(code.credit_amount)}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.62rem] font-semibold ${
                              code.is_used
                                ? 'bg-danger/10 text-danger'
                                : 'bg-success/10 text-success'
                            }`}
                          >
                            {code.is_used ? 'Terpakai' : 'Tersedia'}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-muted">
                          {formatDate(code.created_at)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-muted">
                          {code.used_at ? formatDate(code.used_at) : '-'}
                        </td>
                        <td className="px-3 py-2 text-right">
                          <button
                            type="button"
                            onClick={() => copyText(code.code)}
                            className="icon-btn h-7 w-7"
                            aria-label={`Salin ${code.code}`}
                            title="Salin"
                          >
                            <Copy size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
