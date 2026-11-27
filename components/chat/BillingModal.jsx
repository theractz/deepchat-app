'use client';

import { useCallback, useEffect, useState } from 'react';
import { ArrowSquareOut, Receipt, Ticket } from '@phosphor-icons/react';
import Modal from '@/components/ui/Modal';
import Spinner from '@/components/ui/Spinner';
import { apiFetch } from '@/lib/api';
import { formatCost, formatCredit, formatDate } from '@/lib/format';
import { getModel } from '@/lib/models';
import { useToast } from '@/components/providers/ToastProvider';

const WHATSAPP = '6282245114303';

const PACKAGES = [
  { name: 'Lite', credits: 1500, price: 'Rp 3.000' },
  { name: 'Plus', credits: 6000, price: 'Rp 10.000' },
  { name: 'Max', credits: 35000, price: 'Rp 50.000' },
];

const RATES = [
  { label: 'DeepSeek V4 Flash', price: '5 / 10' },
  { label: 'DeepSeek V4.1 Flash', price: '5 / 25' },
  { label: 'DeepSeek V4 Pro', price: '8 / 20' },
  { label: 'GLM-5.3 Flash', price: '8 / 25' },
  { label: 'GPT-6 Luna', price: '5 / 20' },
];

function waLink(pkg) {
  const text = `Halo Admin, saya mau beli Paket ${pkg.name} (${pkg.credits} Kredit)`;
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
}

function modelLabel(modelId) {
  if (modelId === 'whisper-large-v3-turbo') return 'Transkrip Audio';
  return getModel(modelId)?.name || (modelId ? modelId.split('/').pop() : '-');
}

export default function BillingModal({
  open,
  onClose,
  onOpenRedeem,
  billing,
  onRefresh,
  getToken,
  user,
}) {
  const { toast } = useToast();
  const [tab, setTab] = useState('topup');
  const [transactions, setTransactions] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  const balance = Number(billing?.balance) || 0;
  const capacity = Number(billing?.capacity) || 0;
  const percent = capacity > 0 ? Math.max(0, Math.min(100, Math.round((balance / capacity) * 100))) : 0;

  const loadHistory = useCallback(async () => {
    if (!user) return;
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const token = await getToken();
      const data = await apiFetch('/api/billing/transactions?limit=50', {
        token,
        getToken,
      });
      setTransactions(Array.isArray(data.transactions) ? data.transactions : []);
    } catch (error) {
      setHistoryError(error.message || 'Gagal memuat riwayat.');
    } finally {
      setHistoryLoading(false);
    }
  }, [user, getToken]);

  useEffect(() => {
    if (!open) return;
    onRefresh?.();
    if (tab === 'history') loadHistory();
  }, [open, tab, loadHistory, onRefresh]);

  const handleRedeem = () => {
    onClose();
    onOpenRedeem();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Usage & Billing"
      description="Pantau saldo, top up kredit, dan lihat riwayat pemakaian."
      className="max-w-lg"
    >
      <div className="mb-4 rounded-lg border border-border bg-elevated/60 p-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">Saldo Kredit</span>
          <span className="font-mono text-lg font-semibold">{formatCredit(balance)}</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
          <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
        </div>
        {billing?.lite ? (
          <p className="mt-2 text-xs text-muted">
            Kuota gratis DeepSeek Lite: {billing.lite.remaining}/{billing.lite.limit} tersisa hari ini.
          </p>
        ) : null}
      </div>

      <div className="mb-4 grid grid-cols-2 gap-1 rounded-lg border border-border bg-elevated p-1">
        <button
          type="button"
          onClick={() => setTab('topup')}
          className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
            tab === 'topup' ? 'bg-surface text-fg shadow-soft' : 'text-muted hover:text-fg'
          }`}
        >
          Top Up
        </button>
        <button
          type="button"
          onClick={() => setTab('history')}
          className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
            tab === 'history' ? 'bg-surface text-fg shadow-soft' : 'text-muted hover:text-fg'
          }`}
        >
          Riwayat
        </button>
      </div>

      {tab === 'topup' ? (
        <div className="space-y-4">
          <div>
            <h3 className="mb-2 text-sm font-semibold">Price List Kredit</h3>
            <div className="space-y-2">
              {PACKAGES.map((pkg) => (
                <div
                  key={pkg.name}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface p-3"
                >
                  <div>
                    <div className="text-sm font-semibold">{formatCredit(pkg.credits)} Kredit</div>
                    <div className="text-xs text-muted">{pkg.price}</div>
                  </div>
                  <a
                    href={waLink(pkg)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-8 items-center gap-1 rounded-md bg-primary px-3 text-xs font-semibold text-primary-fg transition-colors hover:bg-primary/90"
                  >
                    Beli
                    <ArrowSquareOut size={13} />
                  </a>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-border bg-elevated/60 p-3 text-center">
            <p className="mb-2 text-xs leading-5 text-muted">
              Setelah transfer via WhatsApp, kamu akan menerima kode voucher. Tukarkan kode
              tersebut untuk menambah saldo.
            </p>
            <button type="button" onClick={handleRedeem} className="btn-primary w-full gap-2">
              <Ticket size={17} />
              Tukar Kode Voucher
            </button>
          </div>

          <div className="rounded-lg border border-border p-3">
            <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-muted">
              <Receipt size={14} />
              Tarif potongan kredit (per 1.000 token)
            </h4>
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted">
                  <th className="pb-1.5 text-left font-medium">Model</th>
                  <th className="pb-1.5 text-right font-medium">Input / Output</th>
                </tr>
              </thead>
              <tbody>
                {RATES.map((rate) => (
                  <tr key={rate.label}>
                    <td className="pt-1.5">{rate.label}</td>
                    <td className="pt-1.5 text-right font-mono font-medium">{rate.price}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-[0.7rem] leading-4 text-muted">
              Potongan aktual menyesuaikan panjang percakapan dan jawaban.
            </p>
          </div>
        </div>
      ) : (
        <div>
          {historyLoading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted">
              <Spinner size={18} />
              Memuat riwayat...
            </div>
          ) : historyError ? (
            <div className="py-8 text-center text-sm text-danger">{historyError}</div>
          ) : transactions.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted">
              Belum ada riwayat pemakaian.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-left text-xs">
                <thead className="bg-elevated text-muted">
                  <tr>
                    <th className="px-3 py-2 font-medium">Tanggal</th>
                    <th className="px-3 py-2 font-medium">Model</th>
                    <th className="px-3 py-2 text-right font-medium">Token</th>
                    <th className="px-3 py-2 text-right font-medium">Potongan</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((item, index) => (
                    <tr key={`${item.created_at}-${index}`} className="border-t border-border">
                      <td className="whitespace-nowrap px-3 py-2 text-muted">
                        {formatDate(item.created_at)}
                      </td>
                      <td className="px-3 py-2">{modelLabel(item.model_id)}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-right text-muted">
                        {formatCredit(item.input_tokens)} / {formatCredit(item.output_tokens)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-right font-semibold text-danger">
                        -{formatCost(item.credit_deducted)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
