'use client';

import Image from 'next/image';

export default function TypingIndicator() {
  return (
    <div className="flex animate-fade-up gap-3" role="status" aria-label="AI sedang mengetik">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-surface">
        <Image src="/logo.png" alt="" width={18} height={18} className="h-[18px] w-[18px] object-contain" />
      </div>
      <div className="flex items-center gap-1.5 pt-2">
        <span className="h-2 w-2 animate-dot-bounce rounded-full bg-muted" />
        <span className="h-2 w-2 animate-dot-bounce rounded-full bg-muted [animation-delay:150ms]" />
        <span className="h-2 w-2 animate-dot-bounce rounded-full bg-muted [animation-delay:300ms]" />
      </div>
    </div>
  );
}
