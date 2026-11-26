'use client';

import { useRef, useState } from 'react';
import { Plus, Trash, UploadSimple, X } from '@phosphor-icons/react';
import Modal from '@/components/ui/Modal';
import Spinner from '@/components/ui/Spinner';
import { useToast } from '@/components/providers/ToastProvider';
import {
  MAX_SKILL_CHARS,
  MAX_SKILL_DESCRIPTION,
  MAX_SKILL_NAME,
  MAX_STORED_SKILLS,
} from '@/lib/limits';

function parseSkillText(text, fileName) {
  const out = { name: '', description: '', body: text.trim() };
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);

  if (match) {
    const lines = match[1].split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
      const kv = lines[i].match(/^(name|description)\s*:\s*(.*)$/);
      if (!kv) continue;
      let value = kv[2].trim();
      if (/^[>|][-+]?$/.test(value)) {
        const parts = [];
        while (i + 1 < lines.length && /^\s+\S/.test(lines[i + 1])) {
          parts.push(lines[(i += 1)].trim());
        }
        value = parts.join(' ');
      }
      out[kv[1]] = value.replace(/^["']|["']$/g, '');
    }
    out.body = match[2].trim();
  }

  if (!out.name) {
    const heading = out.body.match(/^#\s+(.+)$/m);
    out.name = heading ? heading[1].trim() : (fileName || '').replace(/\.[^.]+$/, '');
  }

  return out;
}

export default function SkillsModal({
  open,
  onClose,
  skills,
  onToggle,
  onAdd,
  onDelete,
  busy,
}) {
  const { toast } = useToast();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', instructions: '' });
  const [reading, setReading] = useState(false);
  const fileRef = useRef(null);

  const enabledCount = skills.filter((skill) => skill.enabled).length;
  const limitReached = skills.length >= MAX_STORED_SKILLS;

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 400 * 1024) {
      toast('File skill maksimal 400 KB.', 'error');
      return;
    }
    setReading(true);
    try {
      const text = await file.text();
      const parsed = parseSkillText(text, file.name);
      setForm({
        name: parsed.name.slice(0, MAX_SKILL_NAME),
        description: parsed.description.slice(0, MAX_SKILL_DESCRIPTION),
        instructions: parsed.body.slice(0, MAX_SKILL_CHARS),
      });
      setShowAdd(true);
    } catch (error) {
      toast(error.message || 'Gagal membaca file skill.', 'error');
    } finally {
      setReading(false);
    }
  };

  const handleAdd = async () => {
    if (!form.name.trim() || !form.instructions.trim() || busy) return;
    try {
      await onAdd({
        name: form.name.trim(),
        description: form.description.trim(),
        instructions: form.instructions.trim(),
      });
      setForm({ name: '', description: '', instructions: '' });
      setShowAdd(false);
    } catch {
      // parent already reported the error
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Skill"
      description="Instruksi tambahan yang dipakai AI saat relevan. Maksimal 3 aktif, 10 tersimpan."
      className="max-w-lg"
    >
      <div className="mb-3 flex items-center justify-between text-xs text-muted">
        <span>
          {enabledCount}/3 aktif · {skills.length}/{MAX_STORED_SKILLS} tersimpan
        </span>
        <button
          type="button"
          onClick={() => setShowAdd((prev) => !prev)}
          disabled={limitReached || busy}
          className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-fg transition-colors hover:bg-elevated disabled:opacity-50"
        >
          {showAdd ? <X size={14} /> : <Plus size={14} />}
          {showAdd ? 'Batal' : 'Tambah skill'}
        </button>
      </div>

      {skills.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted">
          Belum ada skill. Unggah file SKILL.md atau tulis instruksinya di bawah.
        </div>
      ) : (
        <div className="space-y-2">
          {skills.map((skill) => (
            <div
              key={skill.id}
              className="flex items-start gap-3 rounded-lg border border-border bg-surface p-3"
            >
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(skill.enabled)}
                aria-label={`${skill.enabled ? 'Nonaktifkan' : 'Aktifkan'} ${skill.name}`}
                onClick={() => onToggle(skill.id)}
                disabled={busy}
                className={`relative mt-0.5 h-6 w-10 shrink-0 rounded-full transition-colors ${
                  skill.enabled ? 'bg-primary' : 'bg-border'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    skill.enabled ? 'translate-x-[18px]' : 'translate-x-0.5'
                  }`}
                />
              </button>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{skill.name}</div>
                {skill.description ? (
                  <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-muted">
                    {skill.description}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => onDelete(skill)}
                disabled={busy}
                className="icon-btn h-8 w-8 shrink-0 hover:text-danger"
                aria-label={`Hapus ${skill.name}`}
              >
                <Trash size={15} />
              </button>
            </div>
          ))}
        </div>
      )}

      {showAdd ? (
        <div className="mt-4 space-y-2 rounded-lg border border-border bg-elevated/50 p-3">
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-border px-3 py-2.5 text-xs text-muted transition-colors hover:bg-surface hover:text-fg">
            {reading ? <Spinner size={14} /> : <UploadSimple size={16} />}
            {reading ? 'Membaca file...' : 'Unggah file SKILL.md atau .txt'}
            <input
              ref={fileRef}
              type="file"
              accept=".md,.txt,text/markdown,text/plain"
              onChange={handleFile}
              className="hidden"
            />
          </label>
          <input
            value={form.name}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                name: event.target.value.slice(0, MAX_SKILL_NAME),
              }))
            }
            placeholder="Nama skill"
            maxLength={MAX_SKILL_NAME}
            className="input"
          />
          <input
            value={form.description}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                description: event.target.value.slice(0, MAX_SKILL_DESCRIPTION),
              }))
            }
            placeholder="Kapan skill ini dipakai (opsional)"
            maxLength={MAX_SKILL_DESCRIPTION}
            className="input"
          />
          <textarea
            value={form.instructions}
            onChange={(event) =>
              setForm((current) => ({ ...current, instructions: event.target.value }))
            }
            rows={6}
            maxLength={MAX_SKILL_CHARS}
            placeholder="Tulis atau tempel instruksi skill di sini"
            className="input resize-y font-mono text-xs leading-5"
          />
          <button
            type="button"
            onClick={handleAdd}
            disabled={!form.name.trim() || !form.instructions.trim() || busy || limitReached}
            className="btn-primary w-full gap-2"
          >
            {busy ? <Spinner size={16} /> : <Plus size={16} />}
            {busy ? 'Menyimpan...' : 'Simpan skill'}
          </button>
        </div>
      ) : null}
    </Modal>
  );
}
