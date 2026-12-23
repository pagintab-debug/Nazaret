import React, { useEffect, useRef, useState } from 'react';
import { Copy, Check, ImagePlus, Loader2, HeartHandshake, QrCode } from 'lucide-react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, generateSafeId, handleFirestoreError, OperationType } from '../lib/firebase';
import { compressImageFile, uploadPostMedia } from '../lib/mediaUtils';
import { formatRupiah } from '../lib/seedData';
import { useChurch } from '../context/ChurchContext';
import {
  FIELD_LIMITS,
  type AppPage,
  type FundType,
  type Offering,
  type OfferingMethod,
} from '../types/gbkp';

interface PersembahanPageProps {
  onNavigate: (page: AppPage) => void;
}

const FUND_OPTIONS: FundType[] = [
  'Kebaktian',
  'Persepuluhan',
  'Diakonia',
  'Pembangunan',
  'KAKR',
  'PERMATA',
  'Moria',
  'Mamre',
  'Saitun',
];

const STATUS_LABEL: Record<Offering['status'], string> = {
  pending: 'Menunggu Verifikasi',
  verified: 'Diterima Bendahara',
  rejected: 'Perlu Dicek Ulang',
};

export const PersembahanPage: React.FC<PersembahanPageProps> = ({ onNavigate }) => {
  const { user, member, settings, signInWithGoogle, logActivity, showToast } = useChurch();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [myOfferings, setMyOfferings] = useState<Offering[]>([]);

  const [fundType, setFundType] = useState<FundType>('Kebaktian');
  const [amount, setAmount] = useState('100000');
  const [transferDate, setTransferDate] = useState(new Date().toISOString().slice(0, 10));
  const [method, setMethod] = useState<OfferingMethod>('Transfer Bank');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [note, setNote] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) {
      setMyOfferings([]);
      return;
    }
    const q = query(
      collection(db, 'offerings'),
      where('donorId', '==', user.uid),
      limit(20)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Offering, 'id'>) }));
        list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setMyOfferings(list);
      },
      (err) => console.warn('Offerings listener:', err.message)
    );
    return unsub;
  }, [user?.uid]);

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      showToast('Nomor rekening berhasil disalin.', 'success');
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      showToast('Salin secara manual: ' + text, 'info');
    }
  };

  const handleReceiptPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const comp = await compressImageFile(f, 960, FIELD_LIMITS.mediaMaxChars, 0.72);
      setReceiptFile(f);
      setReceiptPreview(comp.dataUrl);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat bukti transfer.', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const numAmount = Number(amount.replace(/[^\d]/g, ''));
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      showToast('Masukkan nominal persembahan yang valid.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      let receiptMediaId = '';
      if (receiptFile) {
        receiptMediaId = await uploadPostMedia(receiptFile, user.uid);
      }
      const offId = generateSafeId('off');
      await setDoc(doc(db, 'offerings', offId), {
        donorId: user.uid,
        donorName: isAnonymous
          ? 'Hamba Tuhan'
          : (member?.displayName || user.displayName || 'Jemaat').slice(0, 80),
        isAnonymous,
        fundType,
        amount: numAmount,
        transferDate,
        method,
        receiptMediaId,
        note: note.trim().slice(0, FIELD_LIMITS.offeringNote),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logActivity(
        'OFFERING_SUBMITTED',
        `Konfirmasi persembahan ${fundType} (${formatRupiah(numAmount)})`,
        fundType,
        offId
      );
      setNote('');
      setReceiptFile(null);
      setReceiptPreview(null);
      if (fileRef.current) fileRef.current.value = '';
      showToast('Konfirmasi persembahan terkirim. Tuhan memberkati.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'offerings');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold text-[#9B1C22]">Persembahan Online</p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#191413] mt-1">
          Dukungan &amp; Persembahan Jemaat
        </h1>
        <p className="text-sm text-[#665B55] mt-1 max-w-2xl">
          “Hendaklah masing-masing memberikan menurut kerelaan hatinya, jangan dengan sedih hati
          atau karena paksaan, sebab Allah mengasihi orang yang memberi dengan sukacita.” (2 Korintus 9:7)
        </p>
      </div>

      {/* Bank Accounts & QRIS Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 space-y-3">
          {[
            {
              key: 'primary',
              bank: settings.bankPrimaryName,
              number: settings.bankPrimaryNumber,
              holder: settings.bankPrimaryHolder,
              purpose: 'Persembahan Kebaktian, Persepuluhan & Kas Kategorial',
            },
            {
              key: 'secondary',
              bank: settings.bankSecondaryName,
              number: settings.bankSecondaryNumber,
              holder: settings.bankSecondaryHolder,
              purpose: 'Dana Diakonia, Kunjungan Kasih & Pembangunan',
            },
          ].map((acc) => (
            <div
              key={acc.key}
              className="bg-white border border-[#E5DDD2] rounded-2xl p-5 flex flex-col justify-between gap-3"
            >
              <div>
                <p className="text-xs font-semibold text-[#B08021]">{acc.bank}</p>
                <p className="font-mono text-2xl font-semibold text-[#191413] tabular-nums tracking-tight mt-1">
                  {acc.number}
                </p>
                <p className="text-sm font-medium text-[#191413] mt-1">{acc.holder}</p>
                <p className="text-xs text-[#665B55] mt-0.5">{acc.purpose}</p>
              </div>
              <div className="flex items-center gap-2 pt-2 border-t border-[#E5DDD2]/70">
                <button
                  type="button"
                  onClick={() => handleCopy(acc.number, acc.key)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#191413] text-white text-xs font-semibold hover:bg-[#9B1C22] transition-colors"
                >
                  {copiedKey === acc.key ? (
                    <Check className="w-3.5 h-3.5 text-[#D4A138]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKey === acc.key ? 'Tersalin' : 'Salin Nomor'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-5 bg-[#191413] text-white rounded-2xl p-5 border border-[#E5DDD2] flex flex-col items-center justify-center text-center">
          <div className="w-36 h-36 rounded-xl bg-white p-3 flex items-center justify-center">
            <QrCode className="w-full h-full text-[#191413]" strokeWidth={1.3} />
          </div>
          <p className="font-display text-lg font-bold mt-4 text-[#FAF8F5]">
            QRIS Gereja
          </p>
          <p className="text-xs text-[#C7BDB4] mt-1 max-w-xs leading-relaxed">
            {settings.qrisLabel}
          </p>
          <div className="karo-uis-stripe w-full mt-5 rounded-full overflow-hidden" />
        </div>
      </div>

      {/* Confirmation Form */}
      <div className="bg-white border border-[#E5DDD2] rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-2.5 mb-4">
          <HeartHandshake className="w-5 h-5 text-[#9B1C22]" />
          <h2 className="font-display text-xl font-bold text-[#191413]">
            Konfirmasi Persembahan
          </h2>
        </div>

        {!user ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-3">
            <p className="text-sm text-[#665B55]">
              Masuk dengan akun Google agar konfirmasi persembahan tercatat secara aman dan privat
              pada riwayat aktivitas Anda.
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={signInWithGoogle}
                className="px-4 py-2.5 rounded-lg bg-[#9B1C22] text-white text-sm font-semibold hover:bg-[#7A1419] transition-colors whitespace-nowrap"
              >
                Masuk untuk Konfirmasi
              </button>
              <button
                type="button"
                onClick={() => onNavigate('call')}
                className="px-4 py-2.5 rounded-lg border border-[#E5DDD2] text-[#191413] text-sm font-semibold hover:bg-[#F3EFE9] transition-colors whitespace-nowrap"
              >
                Tanya Bendahara
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#191413] mb-1">
                Jenis Persembahan
              </label>
              <select
                value={fundType}
                onChange={(e) => setFundType(e.target.value as FundType)}
                className="w-full px-3 py-2.5 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#9B1C22]"
              >
                {FUND_OPTIONS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#191413] mb-1">
                Nominal (Rupiah)
              </label>
              <input
                type="number"
                min={1000}
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm font-mono tabular-nums focus:outline-none focus:border-[#9B1C22]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#191413] mb-1">
                Tanggal Transfer
              </label>
              <input
                type="date"
                required
                value={transferDate}
                onChange={(e) => setTransferDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm font-mono focus:outline-none focus:border-[#9B1C22]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#191413] mb-1">
                Metode Pembayaran
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as OfferingMethod)}
                className="w-full px-3 py-2.5 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#9B1C22]"
              >
                <option value="Transfer Bank">Transfer Bank</option>
                <option value="QRIS">QRIS</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#191413] mb-1">
                Catatan / Ucapan Syukur (opsional)
              </label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={FIELD_LIMITS.offeringNote}
                placeholder="Contoh: Syukur keluarga atas kesehatan..."
                className="w-full px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#9B1C22] resize-none"
              />
            </div>

            <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleReceiptPick}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#E5DDD2] bg-white text-xs font-semibold text-[#191413] hover:bg-[#F3EFE9] transition-colors"
                >
                  <ImagePlus className="w-4 h-4 text-[#9B1C22]" />
                  <span>{receiptPreview ? 'Ganti Bukti Transfer' : 'Unggah Bukti Transfer'}</span>
                </button>

                <label className="inline-flex items-center gap-2 text-xs text-[#4A413D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="rounded border-[#C7BDB4] accent-[#9B1C22]"
                  />
                  <span>Tulis sebagai “Hamba Tuhan”</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#9B1C22] text-white text-sm font-semibold hover:bg-[#7A1419] disabled:opacity-50 transition-colors"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{submitting ? 'Mengirim...' : 'Kirim Konfirmasi'}</span>
              </button>
            </div>

            {receiptPreview && (
              <div className="md:col-span-2 max-w-xs rounded-xl overflow-hidden border border-[#E5DDD2]">
                <img src={receiptPreview} alt="Pratinjau bukti transfer" className="w-full h-auto" />
              </div>
            )}
          </form>
        )}
      </div>

      {/* Member's Private Offering History */}
      {user && myOfferings.length > 0 && (
        <div className="bg-white border border-[#E5DDD2] rounded-2xl p-5">
          <h3 className="font-display text-lg font-bold text-[#191413] mb-3">
            Riwayat Konfirmasi Saya
          </h3>
          <div className="divide-y divide-[#E5DDD2]">
            {myOfferings.map((off) => (
              <div key={off.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-semibold text-[#191413]">
                    {off.fundType} · {off.method}
                  </p>
                  <p className="text-xs text-[#665B55] mt-0.5">
                    {off.transferDate} · {STATUS_LABEL[off.status]}
                  </p>
                </div>
                <span className="font-mono font-semibold text-[#191413] tabular-nums shrink-0">
                  {formatRupiah(off.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
