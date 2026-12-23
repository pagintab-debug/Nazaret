import React, { useEffect, useState } from 'react';
import { Phone, MessageCircle, Copy, Check, PhoneCall, Clock, Loader2 } from 'lucide-react';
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
import { useChurch } from '../context/ChurchContext';
import {
  FIELD_LIMITS,
  type CallRequest,
  type CallTopic,
  type ScopeId,
} from '../types/gbkp';

const TOPIC_OPTIONS: CallTopic[] = [
  'Kunjungan Pastoral',
  'Pokok Doa',
  'Konseling',
  'Informasi Ibadah',
  'Administrasi',
];

const STATUS_TEXT: Record<CallRequest['status'], string> = {
  pending: 'Menunggu Panggilan',
  contacted: 'Sedang Dihubungi',
  completed: 'Selesai',
};

export const CallPage: React.FC = () => {
  const { user, member, privateContact, callContacts, signInWithGoogle, logActivity, showToast } =
    useChurch();
  const [filter, setFilter] = useState<'ALL' | ScopeId>('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [myRequests, setMyRequests] = useState<CallRequest[]>([]);

  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState<CallTopic>('Pokok Doa');
  const [preferredTime, setPreferredTime] = useState('Sore · 16:00–20:00 WIB');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (privateContact?.phone && !phone) {
      setPhone(privateContact.phone);
    }
  }, [privateContact?.phone]);

  useEffect(() => {
    if (!user) {
      setMyRequests([]);
      return;
    }
    const q = query(
      collection(db, 'callRequests'),
      where('requesterId', '==', user.uid),
      limit(15)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CallRequest, 'id'>),
        }));
        list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setMyRequests(list);
      },
      (err) => console.warn('CallRequests listener:', err.message)
    );
    return unsub;
  }, [user?.uid]);

  const visibleContacts =
    filter === 'ALL' ? callContacts : callContacts.filter((c) => c.kategorial === filter);

  const handleCopy = async (num: string, id: string) => {
    try {
      await navigator.clipboard.writeText(num);
      setCopiedId(id);
      showToast('Nomor telepon disalin.', 'success');
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      showToast('Salin manual: ' + num, 'info');
    }
  };

  const handleCallbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const cleanPhone = phone.trim();
    if (cleanPhone.length < 5) {
      showToast('Masukkan nomor telepon atau WhatsApp yang valid.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const reqId = generateSafeId('call');
      await setDoc(doc(db, 'callRequests', reqId), {
        requesterId: user.uid,
        requesterName: (member?.displayName || user.displayName || 'Jemaat').slice(0, 80),
        phone: cleanPhone.slice(0, FIELD_LIMITS.phone),
        topic,
        preferredTime: preferredTime.trim().slice(0, 80),
        notes: notes.trim().slice(0, FIELD_LIMITS.callNotes),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logActivity('CALL_REQUESTED', `Meminta panggilan balik: ${topic}`, member?.kategorial || 'UMUM', reqId);
      setNotes('');
      showToast('Permintaan panggilan terkirim kepada pengurus Sektor Nazaret.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'callRequests');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold text-[#9B1C22]">Layanan Panggilan &amp; Pastoral</p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#191413] mt-1">
          Hubungi &amp; Call Sektor Nazaret
        </h1>
        <p className="text-sm text-[#665B55] mt-1 max-w-2xl">
          Hubungi langsung pengurus gereja dan 5 kategorial melalui telepon atau WhatsApp, atau
          kirim permintaan telepon balik untuk kunjungan pastoral dan dukungan doa.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-1 p-1 bg-[#EFECE8] rounded-xl overflow-x-auto no-scrollbar">
        {(['ALL', 'UMUM', 'KAKR', 'PERMATA', 'Moria', 'Mamre', 'Saitun'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilter(s)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              filter === s
                ? 'bg-white text-[#191413] shadow-sm'
                : 'text-[#665B55] hover:text-[#191413]'
            }`}
          >
            {s === 'ALL' ? 'Semua' : s === 'UMUM' ? 'Sektor / Doa' : s}
          </button>
        ))}
      </div>

      {/* Direct Call Directory */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleContacts.map((contact) => {
          const telHref = `tel:${contact.phone.replace(/[^+\d]/g, '')}`;
          const waHref = `https://wa.me/${(contact.whatsapp || contact.phone).replace(/[^\d]/g, '')}`;
          return (
            <div
              key={contact.id}
              className="bg-white border border-[#E5DDD2] rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <p className="text-xs font-semibold text-[#9B1C22]">
                  {contact.kategorial === 'UMUM' ? 'Sektor Nazaret' : contact.kategorial}
                </p>
                <h2 className="font-display text-lg font-bold text-[#191413] mt-0.5">
                  {contact.name}
                </h2>
                <p className="text-xs text-[#665B55]">{contact.role}</p>

                <div className="mt-3 space-y-1 text-xs">
                  <p className="font-mono text-sm font-semibold text-[#191413] tabular-nums">
                    {contact.phone}
                  </p>
                  {contact.hours && (
                    <p className="flex items-center gap-1.5 text-[#665B55]">
                      <Clock className="w-3.5 h-3.5 text-[#B08021]" />
                      <span>{contact.hours}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#E5DDD2]/70">
                <a
                  href={telHref}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#9B1C22] text-white text-xs font-semibold hover:bg-[#7A1419] transition-colors whitespace-nowrap"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Telepon</span>
                </a>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#191413] text-white text-xs font-semibold hover:bg-[#2E2624] transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#D4A138]" />
                  <span>WhatsApp Call</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy(contact.phone, contact.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E5DDD2] text-[#191413] text-xs font-semibold hover:bg-[#F3EFE9] transition-colors whitespace-nowrap"
                  aria-label="Salin nomor"
                >
                  {copiedId === contact.id ? (
                    <Check className="w-3.5 h-3.5 text-[#9B1C22]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedId === contact.id ? 'Disalin' : 'Salin'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Callback Request Form */}
      <div className="bg-white border border-[#E5DDD2] rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-2.5 mb-2">
          <PhoneCall className="w-5 h-5 text-[#9B1C22]" />
          <h2 className="font-display text-xl font-bold text-[#191413]">
            Minta Dihubungi / Panggilan Balik
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-[#665B55] mb-4">
          Sangat cocok saat membuka dari laptop/PC. Kirim nomor Anda agar pengurus atau pendeta
          sektor menghubungi Anda sesuai waktu yang nyaman.
        </p>

        {!user ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2">
            <p className="text-sm text-[#4A413D]">
              Masuk dengan Google agar permintaan panggilan Anda terjaga kerahasiaannya.
            </p>
            <button
              type="button"
              onClick={signInWithGoogle}
              className="px-4 py-2.5 rounded-lg bg-[#9B1C22] text-white text-sm font-semibold hover:bg-[#7A1419] transition-colors whitespace-nowrap"
            >
              Masuk dengan Google
            </button>
          </div>
        ) : (
          <form onSubmit={handleCallbackSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#191413] mb-1">
                Nomor Telepon / WhatsApp
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                maxLength={FIELD_LIMITS.phone}
                placeholder="Contoh: 0812-3456-7890"
                className="w-full px-3 py-2.5 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm font-mono focus:outline-none focus:border-[#9B1C22]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#191413] mb-1">
                Keperluan Panggilan
              </label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value as CallTopic)}
                className="w-full px-3 py-2.5 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#9B1C22]"
              >
                {TOPIC_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#191413] mb-1">
                Waktu Nyaman Dihubungi
              </label>
              <input
                type="text"
                value={preferredTime}
                onChange={(e) => setPreferredTime(e.target.value)}
                maxLength={80}
                placeholder="Contoh: Malam hari pukul 19:00 WIB"
                className="w-full px-3 py-2.5 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#9B1C22]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#191413] mb-1">
                Catatan Singkat (opsional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={FIELD_LIMITS.callNotes}
                placeholder="Ceritakan secara singkat kebutuhan doa/kunjungan..."
                className="w-full px-3 py-2.5 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#9B1C22]"
              />
            </div>

            <div className="md:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#9B1C22] text-white text-sm font-semibold hover:bg-[#7A1419] disabled:opacity-50 transition-colors"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{submitting ? 'Mengirim...' : 'Kirim Permintaan Call'}</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Private History of Callback Requests */}
      {user && myRequests.length > 0 && (
        <div className="bg-white border border-[#E5DDD2] rounded-2xl p-5">
          <h3 className="font-display text-lg font-bold text-[#191413] mb-3">
            Status Permintaan Panggilan Saya
          </h3>
          <div className="divide-y divide-[#E5DDD2]">
            {myRequests.map((req) => (
              <div key={req.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                <div>
                  <p className="font-semibold text-[#191413]">
                    {req.topic} · <span className="font-mono text-xs">{req.phone}</span>
                  </p>
                  <p className="text-xs text-[#665B55] mt-0.5">
                    {req.preferredTime} {req.notes ? `· ${req.notes}` : ''}
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#9B1C22] shrink-0">
                  {STATUS_TEXT[req.status]}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
