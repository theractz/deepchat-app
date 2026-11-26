'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  GoogleLogo,
  Plus,
  SignOut,
  Trash,
  Wallet,
  X,
} from '@phosphor-icons/react';
import ModelPicker from './ModelPicker';
import Spinner from '@/components/ui/Spinner';
import { formatCredit } from '@/lib/format';

function Avatar({ user }) {
  const name = user?.displayName || user?.email || 'Pengguna';
  const initial = name.trim().charAt(0).toUpperCase() || '?';

  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/15 text-xs font-semibold text-primary">
      {user?.photoURL ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={user.photoURL}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      ) : (
        initial
      )}
    </div>
  );
}

function HistorySkeleton() {
  return (
    <div className="space-y-1.5 px-1 py-1" aria-hidden="true">
      {[0, 1, 2, 3].map((item) => (
        <div key={item} className="h-8 animate-pulse rounded-md bg-border/50" />
      ))}
    </div>
  );
}

export default function Sidebar({
  user,
  authReady,
  authError,
  loggingIn,
  onLogin,
  onLogout,
  chats,
  chatsLoading,
  currentChatId,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  onClearChats,
  modelId,
  onModelChange,
  billing,
  onTopUp,
  skillsCount,
  onClose,
}) {
  const balance = Number(billing?.balance) || 0;
  const capacity = Number(billing?.capacity) || 0;
  const ratio = capacity > 0 ? Math.min(1, balance / capacity) : 0;
  const percent = balance > 0 ? Math.max(1, Math.round(ratio * 100)) : 0;
  const low = balance <= 0 || ratio <= 0.15;

  let meterNote = 'Login untuk melihat saldo.';
  if (user) {
    if (billing?.error) meterNote = 'Saldo gagal dimuat.';
    else if (!billing?.loaded) meterNote = 'Memuat saldo...';
    else if (balance <= 0) meterNote = 'Saldo habis. Top Up untuk lanjut.';
    else meterNote = `${percent}% tersisa${low ? '. Hampir habis.' : ''}`;
  }

  return (
    <aside className="flex h-full w-[280px] shrink-0 flex-col gap-3 border-r border-border bg-elevated p-3">
      <div className="flex items-center justify-between px-1">
        <Link href="/" className="flex items-center gap-2 text-[0.95rem] font-semibold tracking-tight">
          <Image src="/logo.png" alt="" width={26} height={26} className="h-[26px] w-[26px] object-contain" />
          <span>DeepChat</span>
        </Link>
        <button
          type="button"
          onClick={onClose}
          className="icon-btn h-8 w-8 md:hidden"
          aria-label="Tutup menu"
        >
          <X size={18} />
        </button>
      </div>

      {user ? (
        <div className="flex items-center gap-2 rounded-md border border-border bg-surface p-2">
          <Avatar user={user} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">
              {user.displayName || 'Pengguna'}
            </div>
            <div className="truncate text-xs text-muted">{user.email}</div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="icon-btn h-8 w-8"
            title="Logout"
            aria-label="Logout"
          >
            <SignOut size={16} />
          </button>
        </div>
      ) : (
        <div>
          <button
            type="button"
            onClick={onLogin}
            disabled={!authReady || loggingIn}
            className="btn-secondary w-full gap-2 text-sm"
          >
            {loggingIn ? <Spinner size={18} /> : <GoogleLogo size={18} weight="bold" />}
            {loggingIn
              ? 'Membuka Google...'
              : authReady
                ? 'Login dengan Google'
                : 'Memeriksa login...'}
          </button>
          {authError ? (
            <p className="mt-1.5 px-1 text-xs text-danger">Layanan login gagal dimuat.</p>
          ) : null}
        </div>
      )}

      <button
        type="button"
        onClick={onNewChat}
        className="flex min-h-9 items-center gap-2 rounded-md border border-border bg-surface px-3 text-sm font-medium shadow-soft transition-colors hover:bg-elevated"
      >
        <Plus size={18} />
        Chat Baru
      </button>

      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex items-center justify-between px-1">
          <span className="text-[0.7rem] font-medium uppercase tracking-wide text-muted">
            Riwayat Chat
          </span>
          {user && chats.length > 0 ? (
            <button
              type="button"
              onClick={onClearChats}
              className="rounded px-1 py-0.5 text-[0.7rem] text-muted transition-colors hover:text-danger"
            >
              Hapus semua
            </button>
          ) : null}
        </div>

        <div className="mt-1 flex-1 space-y-0.5 overflow-y-auto pr-0.5">
          {chatsLoading ? (
            <HistorySkeleton />
          ) : !user ? (
            <p className="px-1 py-2 text-xs text-muted">Login untuk melihat riwayat chat.</p>
          ) : chats.length === 0 ? (
            <p className="px-1 py-2 text-xs text-muted">Belum ada riwayat chat.</p>
          ) : (
            chats.map((chat) => {
              const active = chat.id === currentChatId;
              return (
                <div
                  key={chat.id}
                  className={`group flex items-center gap-0.5 rounded-md ${active ? 'bg-surface' : ''}`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectChat(chat.id)}
                    title={chat.title}
                    className={`min-w-0 flex-1 truncate rounded-md px-2.5 py-2 text-left text-sm transition-colors hover:bg-surface hover:text-fg ${
                      active ? 'text-fg' : 'text-muted'
                    }`}
                  >
                    {chat.title}
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onDeleteChat(chat);
                    }}
                    className="icon-btn h-8 w-8 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
                    aria-label={`Hapus ${chat.title}`}
                    title="Hapus obrolan"
                  >
                    <Trash size={14} />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      <ModelPicker value={modelId} onChange={onModelChange} />

      <div className="rounded-lg border border-border bg-surface p-3 shadow-soft">
        <div className="flex items-center justify-between">
          <span className="text-[0.7rem] font-medium uppercase tracking-wide text-muted">
            Saldo
          </span>
          <span className="font-mono text-sm font-semibold">
            {user ? (billing?.loaded ? formatCredit(balance) : '...') : '—'}
          </span>
        </div>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-border"
          role="progressbar"
          aria-label="Saldo kredit tersisa"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              low ? 'bg-danger' : 'bg-primary'
            }`}
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="mt-1.5 text-[0.7rem] text-muted">{meterNote}</p>
        {user && billing?.lite ? (
          <p className="mt-1 text-[0.7rem] text-muted">
            Lite gratis: {billing.lite.remaining}/{billing.lite.limit} hari ini
          </p>
        ) : null}
        <button
          type="button"
          onClick={onTopUp}
          disabled={!user}
          className="mt-2.5 flex min-h-9 w-full items-center justify-center gap-1.5 rounded-md bg-accent px-3 text-sm font-semibold text-black transition-colors hover:bg-accent/90 disabled:opacity-50"
        >
          <Wallet size={16} weight="bold" />
          Top Up
        </button>
        {skillsCount > 0 ? (
          <p className="mt-2 text-center text-[0.7rem] text-muted">
            {skillsCount} skill aktif
          </p>
        ) : null}
      </div>
    </aside>
  );
}
