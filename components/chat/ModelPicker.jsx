'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { CaretDown, Check } from '@phosphor-icons/react';
import { MODELS, getModel } from '@/lib/models';

export default function ModelPicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const current = getModel(value);

  useEffect(() => {
    const onPointerDown = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Pilih model"
        className="flex w-full items-center gap-3 rounded-md border border-border bg-surface p-2 text-left shadow-soft transition-colors hover:bg-elevated"
      >
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
          style={{ backgroundColor: `${current.color}22`, color: current.color }}
        >
          <Image src="/logo.png" alt="" width={18} height={18} className="h-[18px] w-[18px] object-contain" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{current.name}</span>
          <span className="block truncate text-xs text-muted">{current.subtitle}</span>
        </span>
        <CaretDown
          size={16}
          className={`shrink-0 text-muted transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open ? (
        <div
          role="listbox"
          aria-label="Daftar model"
          className="absolute bottom-full left-0 right-0 z-30 mb-2 flex flex-col gap-0.5 rounded-lg border border-border bg-surface p-1 shadow-float"
        >
          {MODELS.map((model) => (
            <button
              key={model.id}
              type="button"
              role="option"
              aria-selected={model.id === value}
              onClick={() => {
                onChange(model.id);
                setOpen(false);
              }}
              className={`flex items-center gap-3 rounded-md p-2 text-left transition-colors hover:bg-elevated ${
                model.id === value ? 'bg-elevated' : ''
              }`}
            >
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded"
                style={{ backgroundColor: `${model.color}22`, color: model.color }}
              >
                <Image src="/logo.png" alt="" width={16} height={16} className="h-4 w-4 object-contain" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{model.name}</span>
                <span className="block truncate text-xs text-muted">{model.subtitle}</span>
              </span>
              {model.id === value ? <Check size={16} weight="bold" /> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
