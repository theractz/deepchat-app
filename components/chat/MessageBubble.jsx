'use client';

import Image from 'next/image';
import { FileText } from '@phosphor-icons/react';
import Markdown from './Markdown';
import { getModel } from '@/lib/models';
import { formatCost, formatCredit } from '@/lib/format';

export default function MessageBubble({ message }) {
  const isUser = message.role === 'user';
  const model = getModel(message.modelId);

  if (isUser) {
    return (
      <div className="flex animate-fade-up justify-end">
        <div className="max-w-[88%] rounded-2xl rounded-br-md border border-border bg-elevated px-4 py-3 text-[0.94rem] leading-7">
          {message.fileName ? (
            <div className="mb-2 inline-flex max-w-full items-center gap-1.5 rounded border border-border bg-surface px-2 py-1 text-xs text-muted">
              <FileText size={14} className="shrink-0" />
              <span className="truncate">{message.fileName}</span>
            </div>
          ) : null}
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex animate-fade-up gap-3">
      <div
        className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-surface"
        style={{ color: model?.color || 'rgb(var(--primary))' }}
      >
        <Image src="/logo.png" alt="" width={18} height={18} className="h-[18px] w-[18px] object-contain" />
      </div>
      <div className="min-w-0 max-w-[92%]">
        <div className="mb-1 text-xs font-medium text-muted">{model?.name || 'AI'}</div>
        <Markdown content={message.content} />
        {typeof message.cost === 'number' ? (
          <div className="mt-2 text-xs text-muted">
            Potong {formatCost(message.cost)} kredit. Sisa {formatCredit(message.balanceAfter)} kredit.
          </div>
        ) : null}
      </div>
    </div>
  );
}
