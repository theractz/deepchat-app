'use client';

import { useEffect, useState } from 'react';
import Modal from '@/components/ui/Modal';
import Spinner from '@/components/ui/Spinner';
import { MAX_PERSONA_CHARS } from '@/lib/limits';

export default function PersonaModal({ open, onClose, value, onSave, saving }) {
  const [draft, setDraft] = useState(value || '');

  useEffect(() => {
    if (open) setDraft(value || '');
  }, [open, value]);

  const handleSave = async () => {
    try {
      await onSave(draft.trim());
    } catch {
      // parent already reported the error
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Persona AI"
      description="Atur kepribadian AI agar jawabannya sesuai gaya yang kamu mau."
      className="max-w-md"
    >
      <label htmlFor="persona-input" className="label mb-1.5 block">
        Instruksi persona
      </label>
      <textarea
        id="persona-input"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        rows={5}
        maxLength={MAX_PERSONA_CHARS}
        placeholder="Contoh: Kamu adalah teman ngobrol yang asik, ramah, dan suka bercanda."
        className="input resize-none leading-6"
      />
      <div className="mt-1 flex items-center justify-between text-[0.7rem] text-muted">
        <span>Tersimpan di akun, sama di semua device.</span>
        <span>
          {draft.length}/{MAX_PERSONA_CHARS}
        </span>
      </div>
      <button type="button" onClick={handleSave} disabled={saving} className="btn-primary mt-4 w-full gap-2">
        {saving ? <Spinner size={16} /> : null}
        {saving ? 'Menyimpan...' : 'Simpan Persona'}
      </button>
    </Modal>
  );
}
