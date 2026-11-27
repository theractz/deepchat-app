'use client';

import { useEffect, useState } from 'react';
import { Ticket } from '@phosphor-icons/react';
import Modal from '@/components/ui/Modal';
import Spinner from '@/components/ui/Spinner';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/providers/ToastProvider';

export default function RedeemModal({ open, onClose, getToken, onSuccess }) {
  const { toast } = useToast();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) setCode('');
  }, [open]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const value = code.trim().toUpperCase();
    if (!value || busy) return;

    setBusy(true);
    try {
      const token = await getToken();
      const data = await apiFetch('/api/redeem', {
        token,
        getToken,
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: value }),
      });
      toast(`Berhasil! ${data.added} kredit ditambahkan.`, 'success');
      onSuccess?.(data);
      onClose();
    } catch (error) {
      toast(error.message || 'Gagal menukar kode.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Tukar Kode Voucher"
      description="Masukkan kode dari admin untuk menambah saldo kredit."
      className="max-w-sm"
    >
      <form onSubmit={handleSubmit}>
        <label htmlFor="redeem-code" className="label mb-1.5 block">
          Kode voucher
        </label>
        <input
          id="redeem-code"
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          placeholder="CONTOH-PROMO-12345"
          autoComplete="off"
          maxLength={64}
          className="input font-mono uppercase tracking-wide"
        />
        <button type="submit" disabled={!code.trim() || busy} className="btn-primary mt-4 w-full gap-2">
          {busy ? <Spinner size={16} /> : <Ticket size={17} />}
          {busy ? 'Memproses...' : 'Tukar Kode'}
        </button>
      </form>
      <p className="mt-3 text-xs leading-5 text-muted">
        Kode hanya bisa dipakai satu kali. Saldo akan langsung masuk ke akun ini dan
        tersedia di semua device.
      </p>
    </Modal>
  );
}
