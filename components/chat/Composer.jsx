'use client';

import { useEffect, useRef } from 'react';
import { FileText, Paperclip, PaperPlaneRight, X } from '@phosphor-icons/react';
import Spinner from '@/components/ui/Spinner';
import { formatBytes } from '@/lib/format';

const ACCEPT =
  '.txt,.md,.markdown,.js,.mjs,.cjs,.ts,.jsx,.tsx,.json,.html,.htm,.css,.scss,.py,.csv,.tsv,.xml,.yml,.yaml,.log,.sql,.java,.c,.h,.cpp,.cs,.go,.rs,.php,.rb,.sh,.ini,.toml,.svg,.pdf,.docx,.xlsx,.xlsm,.xlsb,.xls,.ods,.pptx,.odt,.odp,.rtf,.png,.jpg,.jpeg,.webp,.bmp,.gif,.mp3,.wav,.m4a,.ogg,.flac,.webm,.mp4,.mpeg,.mpga';

export default function Composer({
  value,
  onChange,
  onSend,
  onFile,
  onRemoveFile,
  disabled,
  placeholder,
  isTyping,
  attachedFile,
}) {
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = 'auto';
    element.style.height = `${Math.min(element.scrollHeight, 160)}px`;
  }, [value]);

  const sendDisabled = disabled || isTyping || !value.trim() || Boolean(attachedFile?.loading);

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (!sendDisabled) onSend();
    }
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) onFile(file);
  };

  return (
    <div className="mx-auto w-full max-w-3xl">
      {attachedFile ? (
        <div className="mb-2 flex items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2 text-sm shadow-soft">
          <FileText size={18} className="shrink-0 text-muted" />
          <div className="min-w-0 flex-1">
            <div className="truncate font-medium">{attachedFile.name}</div>
            <div className="truncate text-xs text-muted">
              {attachedFile.loading
                ? attachedFile.status || 'Membaca file...'
                : `${attachedFile.kind ? `${String(attachedFile.kind).toUpperCase()} · ` : ''}${formatBytes(
                    attachedFile.size
                  )}${attachedFile.truncated ? ' · Terpotong' : ''}`}
            </div>
          </div>
          {attachedFile.loading ? <Spinner size={16} className="text-muted" /> : null}
          <button
            type="button"
            onClick={onRemoveFile}
            className="icon-btn h-8 w-8"
            aria-label="Hapus file terlampir"
          >
            <X size={16} />
          </button>
        </div>
      ) : null}

      <div className="flex items-end gap-1.5 rounded-xl border border-border bg-surface p-1.5 pl-2.5 shadow-soft transition-colors focus-within:border-primary/60 focus-within:ring-4 focus-within:ring-primary/10">
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPT}
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled || isTyping}
          className="icon-btn mb-0.5 h-9 w-9"
          aria-label="Lampirkan file"
          title="Lampirkan file"
        >
          <Paperclip size={20} />
        </button>

        <textarea
          ref={textareaRef}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          disabled={disabled}
          placeholder={placeholder}
          aria-label="Pesan"
          className="max-h-40 flex-1 resize-none bg-transparent px-1 py-2.5 text-[0.94rem] leading-6 outline-none placeholder:text-muted/80 disabled:cursor-not-allowed"
        />

        <button
          type="button"
          onClick={onSend}
          disabled={sendDisabled}
          className="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-fg transition-colors hover:bg-primary/90 disabled:opacity-40"
          aria-label="Kirim pesan"
        >
          {isTyping ? <Spinner size={16} /> : <PaperPlaneRight size={18} weight="fill" />}
        </button>
      </div>

      <div className="mt-2 hidden items-center justify-between px-1 text-[0.7rem] text-muted sm:flex">
        <span>Enter untuk kirim · Shift+Enter baris baru</span>
        {attachedFile?.truncated ? <span>File dipotong agar hemat konteks</span> : null}
      </div>
    </div>
  );
}
