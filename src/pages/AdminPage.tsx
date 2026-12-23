import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  ScrollText,
  Calendar,
  HeartHandshake,
  Bell,
  Phone,
  Check,
  X,
  Trash2,
  Plus,
  Loader2,
  Database,
  Eye,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, generateSafeId, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  formatRupiah,
  KATEGORIAL_LIST,
  seedInitialChurchData,
} from '../lib/seedData';
import { useChurch } from '../context/ChurchContext';
import { MediaImage } from '../components/MediaImage';
import {
  FIELD_LIMITS,
  type CallContact,
  type CallRequest,
  type Member,
  type Offering,
  type ScopeId,
  type TickerItem,
  type TickerSpeed,
  type TickerTag,
} from '../types/gbkp';

type AdminTab =
  | 'overview'
  | 'members'
  | 'ticker'
  | 'schedules'
  | 'offerings'
  | 'call'
  | 'push';

export const AdminPage: React.FC = () => {
  const {
    user,
    member,
    isAdmin,
    settings,
    posts,
    schedules,
    callContacts,
    showToast,
  } = useChurch();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [members, setMembers] = useState<Member[]>([]);
  const [allTicker, setAllTicker] = useState<TickerItem[]>([]);
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [callRequests, setCallRequests] = useState<CallRequest[]>([]);
  const [seeding, setSeeding] = useState(false);
  const [receiptModal, setReceiptModal] = useState<Offering | null>(null);

  // Ticker form
  const [tickerText, setTickerText] = useState('');
  const [tickerTag, setTickerTag] = useState<TickerTag>('Warta');
  const [tickerSpeed, setTickerSpeed] = useState<TickerSpeed>(settings.tickerSpeed);
  const [dailyVerse, setDailyVerse] = useState(settings.dailyVerse);
  const [dailyVerseRef, setDailyVerseRef] = useState(settings.dailyVerseRef);

  // Bank settings form
  const [bank1Name, setBank1Name] = useState(settings.bankPrimaryName);
  const [bank1Num, setBank1Num] = useState(settings.bankPrimaryNumber);
  const [bank1Holder, setBank1Holder] = useState(settings.bankPrimaryHolder);
  const [bank2Name, setBank2Name] = useState(settings.bankSecondaryName);
  const [bank2Num, setBank2Num] = useState(settings.bankSecondaryNumber);
  const [bank2Holder, setBank2Holder] = useState(settings.bankSecondaryHolder);
  const [qrisLabel, setQrisLabel] = useState(settings.qrisLabel);

  // Schedule form
  const [schTitle, setSchTitle] = useState('');
  const [schKat, setSchKat] = useState<ScopeId>('UMUM');
  const [schDateLabel, setSchDateLabel] = useState('');
  const [schIsoDate, setSchIsoDate] = useState(new Date().toISOString().slice(0, 10));
  const [schTime, setSchTime] = useState('09:00 WIB');
  const [schLocation, setSchLocation] = useState('');
  const [schHost, setSchHost] = useState('');
  const [schPreacher, setSchPreacher] = useState('');
  const [schLiturgist, setSchLiturgist] = useState('');
  const [schReading, setSchReading] = useState('');
  const [schNotes, setSchNotes] = useState('');

  // Call Contact form
  const [ctName, setCtName] = useState('');
  const [ctRole, setCtRole] = useState('');
  const [ctKat, setCtKat] = useState<ScopeId>('UMUM');
  const [ctPhone, setCtPhone] = useState('');
  const [ctWa, setCtWa] = useState('');
  const [ctHours, setCtHours] = useState('Setiap hari · 08:00–21:00 WIB');

  // Push broadcast form
  const [pushTitle, setPushTitle] = useState('');
  const [pushBody, setPushBody] = useState('');
  const [pushKat, setPushKat] = useState<ScopeId>('UMUM');

  useEffect(() => {
    setTickerSpeed(settings.tickerSpeed);
    setDailyVerse(settings.dailyVerse);
    setDailyVerseRef(settings.dailyVerseRef);
    setBank1Name(settings.bankPrimaryName);
    setBank1Num(settings.bankPrimaryNumber);
    setBank1Holder(settings.bankPrimaryHolder);
    setBank2Name(settings.bankSecondaryName);
    setBank2Num(settings.bankSecondaryNumber);
    setBank2Holder(settings.bankSecondaryHolder);
    setQrisLabel(settings.qrisLabel);
  }, [settings]);

  useEffect(() => {
    if (!isAdmin) return;
    const unsubMembers = onSnapshot(
      query(collection(db, 'members'), limit(120)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Member);
        list.sort((a, b) => {
          if (a.status === 'pending' && b.status !== 'pending') return -1;
          if (a.status !== 'pending' && b.status === 'pending') return 1;
          return (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0);
        });
        setMembers(list);
      },
      (err) => console.warn('Admin members listener:', err.message)
    );

    const unsubTicker = onSnapshot(
      query(collection(db, 'tickerItems'), limit(30)),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TickerItem, 'id'>) }));
        list.sort((a, b) => (a.order || 0) - (b.order || 0));
        setAllTicker(list);
      },
      (err) => console.warn('Admin ticker listener:', err.message)
    );

    const unsubOfferings = onSnapshot(
      query(collection(db, 'offerings'), limit(80)),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Offering, 'id'>) }));
        list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setOfferings(list);
      },
      (err) => console.warn('Admin offerings listener:', err.message)
    );

    const unsubCalls = onSnapshot(
      query(collection(db, 'callRequests'), limit(80)),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CallRequest, 'id'>) }));
        list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setCallRequests(list);
      },
      (err) => console.warn('Admin callRequests listener:', err.message)
    );

    return () => {
      unsubMembers();
      unsubTicker();
      unsubOfferings();
      unsubCalls();
    };
  }, [isAdmin]);

  if (!isAdmin || !user) {
    return (
      <div className="max-w-lg mx-auto bg-white border border-[#E5DDD2] rounded-2xl p-8 text-center">
        <h1 className="font-display text-2xl font-bold text-[#191413]">
          Akses Khusus Admin
        </h1>
        <p className="text-sm text-[#665B55] mt-2">
          Halaman Dashboard Admin hanya dapat diakses oleh pengurus terdaftar GBKP Sektor Nazaret.
        </p>
      </div>
    );
  }

  const pendingMembers = members.filter((m) => m.status === 'pending');
  const realPosts = posts.filter((p) => !p.isDemo);
  const totalEngagement = realPosts.reduce(
    (sum, p) => sum + (p.likesCount || 0) + (p.commentsCount || 0),
    0
  );
  const verifiedOfferingSum = offerings
    .filter((o) => o.status === 'verified')
    .reduce((sum, o) => sum + (o.amount || 0), 0);
  const pendingCallsCount = callRequests.filter((r) => r.status === 'pending').length;

  const kategorialStats = KATEGORIAL_LIST.map((kat) => {
    const mCount = members.filter((m) => m.kategorial === kat.id && m.status === 'approved').length;
    const pCount = realPosts.filter((p) => p.kategorial === kat.id).length;
    return { ...kat, mCount, pCount, score: mCount + pCount };
  });
  const maxScore = Math.max(1, ...kategorialStats.map((k) => k.score));

  const handleSeedData = async () => {
    setSeeding(true);
    try {
      await seedInitialChurchData(user.uid, member?.displayName || user.displayName || 'Admin Nazaret');
      showToast('Data awal GBKP Sektor Nazaret berhasil dimuat.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengisi data awal.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleMemberStatus = async (m: Member, status: 'approved' | 'rejected') => {
    try {
      await updateDoc(doc(db, 'members', m.uid), {
        status,
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'notifications', generateSafeId('ntf')), {
        title: status === 'approved' ? 'Pendaftaran Disetujui' : 'Pembaruan Pendaftaran',
        body:
          status === 'approved'
            ? `Mejuah-juah ${m.displayName}! Akun jemaat Anda telah disetujui Admin Sektor Nazaret.`
            : `Halo ${m.displayName}, silakan hubungi pengurus sektor untuk peninjauan ulang pendaftaran.`,
        kategorial: m.kategorial,
        targetUid: m.uid,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
      });
      showToast(
        status === 'approved' ? `${m.displayName} disetujui.` : `${m.displayName} ditolak.`,
        'success'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `members/${m.uid}`);
    }
  };

  const handleAddTicker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (tickerText.trim().length < 2) return;
    try {
      const id = generateSafeId('tkr');
      await setDoc(doc(db, 'tickerItems', id), {
        text: tickerText.trim().slice(0, FIELD_LIMITS.tickerText),
        tag: tickerTag,
        order: allTicker.length + 1,
        active: true,
        updatedBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setTickerText('');
      showToast('Teks berjalan ditambahkan.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'tickerItems');
    }
  };

  const handleToggleTicker = async (item: TickerItem) => {
    try {
      await updateDoc(doc(db, 'tickerItems', item.id), {
        active: !item.active,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `tickerItems/${item.id}`);
    }
  };

  const handleDeleteTicker = async (item: TickerItem) => {
    try {
      await deleteDoc(doc(db, 'tickerItems', item.id));
      showToast('Item running text dihapus.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `tickerItems/${item.id}`);
    }
  };

  const handleSaveSettings = async () => {
    try {
      await setDoc(doc(db, 'settings', 'church'), {
        tickerSpeed,
        dailyVerse: dailyVerse.trim().slice(0, 280),
        dailyVerseRef: dailyVerseRef.trim().slice(0, 60),
        bankPrimaryName: bank1Name.trim().slice(0, 60),
        bankPrimaryNumber: bank1Num.trim().slice(0, 40),
        bankPrimaryHolder: bank1Holder.trim().slice(0, 80),
        bankSecondaryName: bank2Name.trim().slice(0, 60),
        bankSecondaryNumber: bank2Num.trim().slice(0, 40),
        bankSecondaryHolder: bank2Holder.trim().slice(0, 80),
        qrisLabel: qrisLabel.trim().slice(0, 100),
        churchSubtitle: settings.churchSubtitle,
        seeded: settings.seeded,
        updatedAt: serverTimestamp(),
      });
      showToast('Pengaturan gereja berhasil disimpan.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings/church');
    }
  };

  const handleAddSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (schTitle.trim().length < 2) return;
    try {
      const id = generateSafeId('sch');
      await setDoc(doc(db, 'schedules', id), {
        title: schTitle.trim().slice(0, FIELD_LIMITS.scheduleTitle),
        kategorial: schKat,
        dateLabel: schDateLabel.trim() || schIsoDate,
        isoDate: schIsoDate,
        timeLabel: schTime.trim().slice(0, 30),
        location: schLocation.trim().slice(0, FIELD_LIMITS.scheduleLocation),
        hostFamily: schHost.trim().slice(0, 100),
        preacher: schPreacher.trim().slice(0, 100),
        liturgist: schLiturgist.trim().slice(0, 100),
        bibleReading: schReading.trim().slice(0, 120),
        notes: schNotes.trim().slice(0, FIELD_LIMITS.scheduleNotes),
        rsvpCount: 0,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSchTitle('');
      setSchDateLabel('');
      setSchLocation('');
      setSchHost('');
      setSchPreacher('');
      setSchLiturgist('');
      setSchReading('');
      setSchNotes('');
      showToast('Jadwal ibadah baru ditambahkan.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'schedules');
    }
  };

  const handleOfferingStatus = async (off: Offering, status: 'verified' | 'rejected') => {
    try {
      await updateDoc(doc(db, 'offerings', off.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      showToast(
        status === 'verified' ? 'Persembahan diverifikasi.' : 'Persembahan ditandai perlu dicek.',
        'success'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `offerings/${off.id}`);
    }
  };

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (ctName.trim().length < 2 || ctPhone.trim().length < 5) return;
    try {
      const id = generateSafeId('ct');
      await setDoc(doc(db, 'callContacts', id), {
        name: ctName.trim().slice(0, 80),
        role: ctRole.trim().slice(0, 80) || 'Pengurus Sektor',
        kategorial: ctKat,
        phone: ctPhone.trim().slice(0, 30),
        whatsapp: (ctWa || ctPhone).replace(/[^\d]/g, '').slice(0, 30),
        hours: ctHours.trim().slice(0, 80),
        order: callContacts.length + 1,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setCtName('');
      setCtRole('');
      setCtPhone('');
      setCtWa('');
      showToast('Kontak call ditambahkan.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'callContacts');
    }
  };

  const handleDeleteContact = async (ct: CallContact) => {
    if (ct.isDemo) return;
    try {
      await deleteDoc(doc(db, 'callContacts', ct.id));
      showToast('Kontak dihapus.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `callContacts/${ct.id}`);
    }
  };

  const handleCallRequestStatus = async (req: CallRequest, status: CallRequest['status']) => {
    try {
      await updateDoc(doc(db, 'callRequests', req.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      showToast('Status panggilan diperbarui.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `callRequests/${req.id}`);
    }
  };

  const handleBroadcastPush = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pushTitle.trim() || !pushBody.trim()) return;
    try {
      await setDoc(doc(db, 'notifications', generateSafeId('ntf')), {
        title: pushTitle.trim().slice(0, FIELD_LIMITS.notifTitle),
        body: pushBody.trim().slice(0, FIELD_LIMITS.notifBody),
        kategorial: pushKat,
        targetUid: 'ALL',
        createdBy: user.uid,
        createdAt: serverTimestamp(),
      });
      setPushTitle('');
      setPushBody('');
      showToast('Notifikasi push dikirim ke seluruh jemaat.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'notifications');
    }
  };

  const TABS: { id: AdminTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'overview', label: 'Ringkasan', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'members', label: 'Jemaat', icon: <Users className="w-4 h-4" />, count: pendingMembers.length },
    { id: 'ticker', label: 'Running Text', icon: <ScrollText className="w-4 h-4" /> },
    { id: 'schedules', label: 'Jadwal', icon: <Calendar className="w-4 h-4" /> },
    { id: 'offerings', label: 'Persembahan', icon: <HeartHandshake className="w-4 h-4" /> },
    { id: 'call', label: 'Call & Kontak', icon: <Phone className="w-4 h-4" />, count: pendingCallsCount },
    { id: 'push', label: 'Kirim Notifikasi', icon: <Bell className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#9B1C22]">Manajemen Harian</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#191413] mt-1">
            Dashboard Admin Sektor Nazaret
          </h1>
        </div>
        {!settings.seeded && (
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeedData}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FAF3E3] border border-[#D4A138] text-[#191413] text-xs font-semibold hover:bg-[#D4A138]/25 transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4 text-[#B08021]" />}
            <span>{seeding ? 'Mengisi Data...' : 'Muat Data Awal GBKP'}</span>
          </button>
        )}
      </div>

      {/* Segmented Admin Tabs */}
      <div className="flex items-center gap-1 p-1 bg-[#EFECE8] rounded-xl overflow-x-auto no-scrollbar">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              tab === t.id
                ? 'bg-white text-[#191413] shadow-sm'
                : 'text-[#665B55] hover:text-[#191413]'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
            {t.count && t.count > 0 ? (
              <span className="font-mono text-[11px] font-bold text-[#9B1C22]">({t.count})</span>
            ) : null}
          </button>
        ))}
      </div>

      {/* TAB 1: Overview */}
      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[
              { label: 'Total Jemaat', value: members.length, sub: `${pendingMembers.length} menunggu` },
              { label: 'Postingan Aktif', value: realPosts.length, sub: `${schedules.length} jadwal` },
              { label: 'Suka & Komentar', value: totalEngagement, sub: 'Interaksi jemaat' },
              { label: 'Persembahan Sah', value: formatRupiah(verifiedOfferingSum), sub: `${offerings.length} konfirmasi` },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white border border-[#E5DDD2] rounded-2xl p-4">
                <p className="text-xs text-[#665B55]">{kpi.label}</p>
                <p className="font-mono text-xl sm:text-2xl font-semibold text-[#191413] tabular-nums mt-1 truncate">
                  {kpi.value}
                </p>
                <p className="text-[11px] text-[#8E827A] mt-0.5 tabular-nums">{kpi.sub}</p>
              </div>
            ))}
          </div>

          <div className="bg-white border border-[#E5DDD2] rounded-2xl p-5">
            <h2 className="font-display text-lg font-bold text-[#191413] mb-4">
              Partisipasi per Kategorial GBKP
            </h2>
            <div className="space-y-3.5">
              {kategorialStats.map((k) => {
                const pct = Math.max(4, Math.round((k.score / maxScore) * 100));
                return (
                  <div key={k.id}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-[#191413]">
                        {k.name} · <span className="font-normal text-[#665B55]">{k.fullName}</span>
                      </span>
                      <span className="font-mono tabular-nums text-[#665B55]">
                        {k.mCount} jemaat · {k.pCount} pos
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-[#F3EFE9] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: k.accentHex }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Members Approval */}
      {tab === 'members' && (
        <div className="bg-white border border-[#E5DDD2] rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-[#E5DDD2]">
            <h2 className="font-display text-lg font-bold text-[#191413]">
              Persetujuan &amp; Direktori Jemaat
            </h2>
            <p className="text-xs text-[#665B55] mt-0.5">
              Setujui pendaftaran jemaat baru agar dapat membuat postingan, komentar, dan mengunggah foto.
            </p>
          </div>
          {members.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#665B55]">
              Belum ada pendaftar jemaat.
            </p>
          ) : (
            <div className="divide-y divide-[#E5DDD2]">
              {members.map((m) => (
                <div
                  key={m.uid}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-full bg-[#F7ECEC] border border-[#E5DDD2] overflow-hidden shrink-0 flex items-center justify-center font-semibold text-[#9B1C22]">
                      {m.avatarData ? (
                        <img src={m.avatarData} alt={m.displayName} className="w-full h-full object-cover" />
                      ) : (
                        m.displayName.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-[#191413] truncate">
                        {m.displayName}
                      </p>
                      <p className="text-xs text-[#665B55]">
                        {m.kategorial} · {m.sectorBlock || 'Sektor Nazaret'} ·{' '}
                        <span
                          className={
                            m.status === 'approved'
                              ? 'text-[#166534] font-semibold'
                              : m.status === 'pending'
                              ? 'text-[#B08021] font-semibold'
                              : 'text-[#9B1C22] font-semibold'
                          }
                        >
                          {m.status === 'approved'
                            ? 'Disetujui'
                            : m.status === 'pending'
                            ? 'Menunggu'
                            : 'Ditolak'}
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {m.status !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => handleMemberStatus(m, 'approved')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#191413] text-white text-xs font-semibold hover:bg-[#166534] transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Setujui</span>
                      </button>
                    )}
                    {m.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => handleMemberStatus(m, 'rejected')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E5DDD2] text-[#9B1C22] text-xs font-semibold hover:bg-[#F7ECEC] transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Tolak</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Running Text & Daily Verse */}
      {tab === 'ticker' && (
        <div className="space-y-5">
          <form onSubmit={handleAddTicker} className="bg-white border border-[#E5DDD2] rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#191413]">
              Tambah Pesan Running Text
            </h2>
            <div className="flex flex-col sm:flex-row gap-2">
              <select
                value={tickerTag}
                onChange={(e) => setTickerTag(e.target.value as TickerTag)}
                className="px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-xs font-semibold"
              >
                <option value="Warta">Warta</option>
                <option value="Jadwal">Jadwal</option>
                <option value="Doa">Doa</option>
                <option value="Ayat">Ayat</option>
                <option value="Penting">Penting</option>
              </select>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.tickerText}
                value={tickerText}
                onChange={(e) => setTickerText(e.target.value)}
                placeholder="Tulis informasi panjang yang akan berjalan perlahan di bagian atas..."
                className="flex-1 px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#9B1C22] text-white text-xs font-semibold hover:bg-[#7A1419] whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah</span>
              </button>
            </div>
            <div className="divide-y divide-[#E5DDD2] pt-2">
              {allTicker.map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-[#9B1C22] mr-2">{item.tag}</span>
                    <span className={item.active ? 'text-[#191413]' : 'text-[#8E827A] line-through'}>
                      {item.text}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleTicker(item)}
                      className="px-2.5 py-1 rounded-md border border-[#E5DDD2] text-xs font-medium hover:bg-[#F3EFE9]"
                    >
                      {item.active ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTicker(item)}
                      className="p-1.5 rounded-md text-[#665B55] hover:text-[#9B1C22]"
                      aria-label="Hapus"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </form>

          <div className="bg-white border border-[#E5DDD2] rounded-2xl p-5 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#191413]">
              Kecepatan Running Text &amp; Ayat Harian
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#191413] mb-1">
                  Kecepatan Gulir Teks
                </label>
                <select
                  value={tickerSpeed}
                  onChange={(e) => setTickerSpeed(e.target.value as TickerSpeed)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm"
                >
                  <option value="very-slow">Sangat Pelan (Nyaman Dibaca)</option>
                  <option value="slow">Pelan</option>
                  <option value="medium">Sedang</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#191413] mb-1">
                  Referensi Ayat
                </label>
                <input
                  type="text"
                  value={dailyVerseRef}
                  onChange={(e) => setDailyVerseRef(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#191413] mb-1">
                  Nats / Ayat Harian
                </label>
                <textarea
                  rows={2}
                  value={dailyVerse}
                  onChange={(e) => setDailyVerse(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm resize-none"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={handleSaveSettings}
              className="px-4 py-2 rounded-lg bg-[#191413] text-white text-xs font-semibold hover:bg-[#9B1C22] transition-colors"
            >
              Simpan Pengaturan Teks &amp; Ayat
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: Schedules */}
      {tab === 'schedules' && (
        <form onSubmit={handleAddSchedule} className="bg-white border border-[#E5DDD2] rounded-2xl p-5 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#191413]">
            Tambah Jadwal Ibadah / PA
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={schTitle}
              onChange={(e) => setSchTitle(e.target.value)}
              placeholder="Nama ibadah (cth: PJJ Sektor Nazaret)"
              className="px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm"
            />
            <select
              value={schKat}
              onChange={(e) => setSchKat(e.target.value as ScopeId)}
              className="px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm"
            >
              <option value="UMUM">Umum / Sektor</option>
              <option value="KAKR">KAKR</option>
              <option value="PERMATA">PERMATA</option>
              <option value="Moria">Moria</option>
              <option value="Mamre">Mamre</option>
              <option value="Saitun">Saitun</option>
            </select>
            <input
              type="date"
              required
              value={schIsoDate}
              onChange={(e) => setSchIsoDate(e.target.value)}
              className="px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm font-mono"
            />
            <input
              type="text"
              value={schDateLabel}
              onChange={(e) => setSchDateLabel(e.target.value)}
              placeholder="Label tanggal (cth: Selasa, 29 Des 2026)"
              className="px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm"
            />
            <input
              type="text"
              value={schTime}
              onChange={(e) => setSchTime(e.target.value)}
              placeholder="Jam (cth: 19:30 WIB)"
              className="px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm font-mono"
            />
            <input
              type="text"
              value={schLocation}
              onChange={(e) => setSchLocation(e.target.value)}
              placeholder="Lokasi / Gedung Gereja / Alamat"
              className="px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm"
            />
            <input
              type="text"
              value={schHost}
              onChange={(e) => setSchHost(e.target.value)}
              placeholder="Tuan rumah / Penyelenggara"
              className="px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm"
            />
            <input
              type="text"
              value={schPreacher}
              onChange={(e) => setSchPreacher(e.target.value)}
              placeholder="Pelayan firman"
              className="px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm"
            />
            <input
              type="text"
              value={schLiturgist}
              onChange={(e) => setSchLiturgist(e.target.value)}
              placeholder="Liturgis"
              className="px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm"
            />
            <input
              type="text"
              value={schReading}
              onChange={(e) => setSchReading(e.target.value)}
              placeholder="Bahan bacaan Alkitab"
              className="px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm"
            />
            <input
              type="text"
              value={schNotes}
              onChange={(e) => setSchNotes(e.target.value)}
              placeholder="Catatan tambahan (opsional)"
              className="sm:col-span-2 px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-[#9B1C22] text-white text-sm font-semibold hover:bg-[#7A1419]"
          >
            Simpan Jadwal Baru
          </button>
        </form>
      )}

      {/* TAB 5: Offerings & Bank Settings */}
      {tab === 'offerings' && (
        <div className="space-y-5">
          <div className="bg-white border border-[#E5DDD2] rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-[#E5DDD2]">
              <h2 className="font-display text-lg font-bold text-[#191413]">
                Konfirmasi Persembahan Masuk
              </h2>
            </div>
            {offerings.length === 0 ? (
              <p className="p-6 text-center text-sm text-[#665B55]">
                Belum ada konfirmasi persembahan masuk.
              </p>
            ) : (
              <div className="divide-y divide-[#E5DDD2]">
                {offerings.map((off) => (
                  <div key={off.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-sm text-[#191413]">
                        {off.donorName} · {off.fundType}{' '}
                        <span className="font-mono text-[#9B1C22] tabular-nums">
                          {formatRupiah(off.amount)}
                        </span>
                      </p>
                      <p className="text-xs text-[#665B55]">
                        {off.transferDate} · {off.method} · Status: <strong>{off.status}</strong>
                        {off.note ? ` · ${off.note}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {off.receiptMediaId && (
                        <button
                          type="button"
                          onClick={() => setReceiptModal(off)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5DDD2] text-xs font-medium hover:bg-[#F3EFE9]"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Bukti</span>
                        </button>
                      )}
                      {off.status !== 'verified' && (
                        <button
                          type="button"
                          onClick={() => handleOfferingStatus(off, 'verified')}
                          className="px-3 py-1.5 rounded-lg bg-[#191413] text-white text-xs font-semibold hover:bg-[#166534]"
                        >
                          Verifikasi
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-[#E5DDD2] rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#191413]">
              Rekening Gereja &amp; QRIS
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input value={bank1Name} onChange={(e) => setBank1Name(e.target.value)} placeholder="Bank 1" className="px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm" />
              <input value={bank1Num} onChange={(e) => setBank1Num(e.target.value)} placeholder="No. Rekening 1" className="px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm font-mono" />
              <input value={bank1Holder} onChange={(e) => setBank1Holder(e.target.value)} placeholder="Atas Nama 1" className="px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm" />
              <input value={bank2Name} onChange={(e) => setBank2Name(e.target.value)} placeholder="Bank 2" className="px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm" />
              <input value={bank2Num} onChange={(e) => setBank2Num(e.target.value)} placeholder="No. Rekening 2" className="px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm font-mono" />
              <input value={bank2Holder} onChange={(e) => setBank2Holder(e.target.value)} placeholder="Atas Nama 2" className="px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm" />
              <input value={qrisLabel} onChange={(e) => setQrisLabel(e.target.value)} placeholder="Label QRIS" className="sm:col-span-3 px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm" />
            </div>
            <button
              type="button"
              onClick={handleSaveSettings}
              className="px-4 py-2 rounded-lg bg-[#9B1C22] text-white text-xs font-semibold hover:bg-[#7A1419]"
            >
              Simpan Info Rekening
            </button>
          </div>
        </div>
      )}

      {/* TAB 6: Call Directory & Callback Requests */}
      {tab === 'call' && (
        <div className="space-y-5">
          <div className="bg-white border border-[#E5DDD2] rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-[#E5DDD2]">
              <h2 className="font-display text-lg font-bold text-[#191413]">
                Permintaan Panggilan Balik (Call Requests)
              </h2>
            </div>
            {callRequests.length === 0 ? (
              <p className="p-6 text-center text-sm text-[#665B55]">
                Belum ada permintaan telepon balik dari jemaat.
              </p>
            ) : (
              <div className="divide-y divide-[#E5DDD2]">
                {callRequests.map((req) => (
                  <div key={req.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-sm text-[#191413]">
                        {req.requesterName} · {req.topic}
                      </p>
                      <p className="text-xs text-[#665B55] mt-0.5">
                        <span className="font-mono">{req.phone}</span> · {req.preferredTime}
                        {req.notes ? ` · ${req.notes}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <a
                        href={`tel:${req.phone.replace(/[^+\d]/g, '')}`}
                        className="px-3 py-1.5 rounded-lg bg-[#9B1C22] text-white text-xs font-semibold"
                      >
                        Call
                      </a>
                      <select
                        value={req.status}
                        onChange={(e) => handleCallRequestStatus(req, e.target.value as CallRequest['status'])}
                        className="px-2.5 py-1.5 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-xs font-medium"
                      >
                        <option value="pending">Menunggu</option>
                        <option value="contacted">Sedang Dihubungi</option>
                        <option value="completed">Selesai</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={handleAddContact} className="bg-white border border-[#E5DDD2] rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#191413]">
              Tambah Kontak Direktori Call
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input value={ctName} onChange={(e) => setCtName(e.target.value)} required placeholder="Nama / Jabatan" className="px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm" />
              <input value={ctRole} onChange={(e) => setCtRole(e.target.value)} placeholder="Peran pelayanan" className="px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm" />
              <select value={ctKat} onChange={(e) => setCtKat(e.target.value as ScopeId)} className="px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm">
                <option value="UMUM">Umum / Sektor</option>
                <option value="KAKR">KAKR</option>
                <option value="PERMATA">PERMATA</option>
                <option value="Moria">Moria</option>
                <option value="Mamre">Mamre</option>
                <option value="Saitun">Saitun</option>
              </select>
              <input value={ctPhone} onChange={(e) => setCtPhone(e.target.value)} required placeholder="Nomor Telepon" className="px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm font-mono" />
              <input value={ctWa} onChange={(e) => setCtWa(e.target.value)} placeholder="No. WA (628...)" className="px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm font-mono" />
              <input value={ctHours} onChange={(e) => setCtHours(e.target.value)} placeholder="Jam layanan" className="px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm" />
            </div>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#191413] text-white text-xs font-semibold hover:bg-[#9B1C22]">
              Tambah Kontak Call
            </button>

            <div className="divide-y divide-[#E5DDD2] pt-2">
              {callContacts.filter((c) => !c.isDemo).map((ct) => (
                <div key={ct.id} className="py-2 flex items-center justify-between text-xs">
                  <span>
                    <strong>{ct.name}</strong> ({ct.kategorial}) · <span className="font-mono">{ct.phone}</span>
                  </span>
                  <button type="button" onClick={() => handleDeleteContact(ct)} className="text-[#665B55] hover:text-[#9B1C22]">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </form>
        </div>
      )}

      {/* TAB 7: Push Notification Broadcast */}
      {tab === 'push' && (
        <form onSubmit={handleBroadcastPush} className="bg-white border border-[#E5DDD2] rounded-2xl p-5 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#191413]">
            Kirim Notifikasi Push ke Seluruh Jemaat
          </h2>
          <p className="text-xs text-[#665B55]">
            Pesan akan tampil di lonceng notifikasi aplikasi dan memicu notifikasi browser pada
            perangkat jemaat yang telah mengaktifkan izin notifikasi.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.notifTitle}
              value={pushTitle}
              onChange={(e) => setPushTitle(e.target.value)}
              placeholder="Judul notifikasi (cth: Perubahan Jam PJJ)"
              className="px-3 py-2.5 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm"
            />
            <select
              value={pushKat}
              onChange={(e) => setPushKat(e.target.value as ScopeId)}
              className="px-3 py-2.5 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm"
            >
              <option value="UMUM">Semua Sektor</option>
              <option value="KAKR">KAKR</option>
              <option value="PERMATA">PERMATA</option>
              <option value="Moria">Moria</option>
              <option value="Mamre">Mamre</option>
              <option value="Saitun">Saitun</option>
            </select>
            <textarea
              required
              rows={3}
              maxLength={FIELD_LIMITS.notifBody}
              value={pushBody}
              onChange={(e) => setPushBody(e.target.value)}
              placeholder="Isi pesan singkat dan jelas untuk seluruh jemaat..."
              className="sm:col-span-2 px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm resize-none"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#9B1C22] text-white text-sm font-semibold hover:bg-[#7A1419]"
          >
            <Bell className="w-4 h-4" />
            <span>Kirim Broadcast Notifikasi</span>
          </button>
        </form>
      )}

      {/* Offering Receipt Preview Modal */}
      {receiptModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setReceiptModal(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full overflow-hidden border border-[#E5DDD2]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 flex items-center justify-between border-b border-[#E5DDD2]">
              <p className="font-semibold text-sm text-[#191413]">
                Bukti Transfer — {receiptModal.donorName}
              </p>
              <button type="button" onClick={() => setReceiptModal(null)} className="p-1">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-[#FAF8F5] p-4">
              <MediaImage
                mediaId={receiptModal.receiptMediaId}
                alt="Bukti transfer persembahan"
                className="w-full max-h-96 object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
