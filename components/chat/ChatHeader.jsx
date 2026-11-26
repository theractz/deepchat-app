'use client';

import { useEffect, useRef, useState } from 'react';
import {
  CreditCard,
  Gear,
  List,
  Stack,
  UserCircle,
} from '@phosphor-icons/react';
import ThemeToggle from '@/components/ui/ThemeToggle';
import Spinner from '@/components/ui/Spinner';

export default function ChatHeader({
  modelName,
  onMenu,
  onOpenBilling,
  onOpenPersona,
  onOpenSkills,
  skillsCount,
  user,
  authReady,
  loggingIn,
  onLogin,
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsRef = useRef(null);

  useEffect(() => {
    const onPointerDown = (event) => {
      if (settingsRef.current && !settingsRef.current.contains(event.target)) {
        setSettingsOpen(false);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setSettingsOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return (
    <header className="flex h-14 shrink-0 items-center gap-1.5 border-b border-border bg-surface px-2.5 sm:px-4">
      <button
        type="button"
        onClick={onMenu}
        className="icon-btn md:hidden"
        aria-label="Buka menu"
      >
        <List size={22} />
      </button>

      <div className="min-w-0 flex-1 px-1">
        <h1 className="truncate text-sm font-medium text-muted">{modelName}</h1>
      </div>

      <div className="flex items-center gap-0.5">
        <ThemeToggle />

        <button
          type="button"
          onClick={onOpenBilling}
          disabled={!user}
          className="icon-btn"
          aria-label="Usage dan Billing"
          title="Usage & Billing"
        >
          <CreditCard size={20} />
        </button>

        <div ref={settingsRef} className="relative">
          <button
            type="button"
            onClick={() => setSettingsOpen((prev) => !prev)}
            disabled={!user}
            className="icon-btn"
            aria-label="Pengaturan AI"
            aria-haspopup="menu"
            aria-expanded={settingsOpen}
            title="Pengaturan AI"
          >
            <Gear size={20} />
            {skillsCount > 0 ? (
              <span className="absolute right-1 top-1 min-w-[15px] rounded bg-fg px-1 text-[0.6rem] font-semibold leading-[15px] text-bg">
                {skillsCount}
              </span>
            ) : null}
          </button>

          {settingsOpen ? (
            <div
              role="menu"
              aria-label="Pengaturan AI"
              className="absolute right-0 top-full z-40 mt-2 w-56 rounded-lg border border-border bg-surface p-1 shadow-float"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setSettingsOpen(false);
                  onOpenPersona();
                }}
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-elevated"
              >
                <UserCircle size={18} className="text-muted" />
                Persona AI
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setSettingsOpen(false);
                  onOpenSkills();
                }}
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-elevated"
              >
                <Stack size={18} className="text-muted" />
                Skill
                {skillsCount > 0 ? (
                  <span className="ml-auto rounded bg-elevated px-1.5 py-0.5 text-[0.65rem] font-semibold text-muted">
                    {skillsCount}
                  </span>
                ) : null}
              </button>
            </div>
          ) : null}
        </div>

        {!user ? (
          <button
            type="button"
            onClick={onLogin}
            disabled={!authReady || loggingIn}
            className="btn-primary ml-1 hidden min-h-9 px-3 text-xs sm:inline-flex"
          >
            {loggingIn ? <Spinner size={14} /> : null}
            {loggingIn ? 'Membuka...' : 'Login'}
          </button>
        ) : null}
      </div>
    </header>
  );
}
