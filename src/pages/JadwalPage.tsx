import React, { useEffect, useState } from 'react';
import { Calendar, Clock, MapPin, BookOpen, Check, Users, Trash2 } from 'lucide-react';
import {
  deleteDoc,
  doc,
  getDoc,
  increment,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useChurch } from '../context/ChurchContext';
import type { AppPage, Schedule, ScopeId } from '../types/gbkp';

interface JadwalPageProps {
  onNavigate: (page: AppPage) => void;
}

export const JadwalPage: React.FC<JadwalPageProps> = ({ onNavigate }) => {
  const { user, member, schedules, isAdmin, isApproved, logActivity, showToast } = useChurch();
  const [filter, setFilter] = useState<'ALL' | ScopeId>('ALL');
  const [rsvpedIds, setRsvpedIds] = useState<Set<string>>(new Set());
  const [busyId, setBusyId] = useState<string | null>(null);

  const visible =
    filter === 'ALL' ? schedules : schedules.filter((s) => s.kategorial === filter);

  useEffect(() => {
    if (!user) {
      setRsvpedIds(new Set());
      return;
    }
    const realSchedules = schedules.filter((s) => !s.isDemo);
    if (realSchedules.length === 0) return;
    let mounted = true;
    Promise.all(
      realSchedules.map(async (s) => {
        const snap = await getDoc(doc(db, 'schedules', s.id, 'rsvps', user.uid)).catch(() => null);
        return snap && snap.exists() ? s.id : null;
      })
    ).then((ids) => {
      if (mounted) {
        setRsvpedIds(new Set(ids.filter((x): x is string => Boolean(x))));
      }
    });
    return () => {
      mounted = false;
    };
  }, [user?.uid, schedules]);

  const handleRsvp = async (sch: Schedule) => {
    if (sch.isDemo) {
      showToast('Ini jadwal contoh. Admin dapat menambahkan jadwal resmi di Dashboard Admin.', 'info');
      return;
    }
    if (!user || !isApproved) {
      showToast('Masuk sebagai jemaat yang disetujui untuk mengonfirmasi kehadiran.', 'info');
      return;
    }
    setBusyId(sch.id);
    const ref = doc(db, 'schedules', sch.id, 'rsvps', user.uid);
    const schRef = doc(db, 'schedules', sch.id);
    const already = rsvpedIds.has(sch.id);
    try {
      if (already) {
        await deleteDoc(ref);
        await updateDoc(schRef, { rsvpCount: increment(-1), updatedAt: serverTimestamp() });
        setRsvpedIds((prev) => {
          const next = new Set(prev);
          next.delete(sch.id);
          return next;
        });
        showToast('Konfirmasi kehadiran dibatalkan.', 'info');
      } else {
        await setDoc(ref, {
          userId: user.uid,
          userName: (member?.displayName || user.displayName || 'Jemaat').slice(0, 80),
          kategorial: member?.kategorial || 'Mamre',
          createdAt: serverTimestamp(),
        });
        await updateDoc(schRef, { rsvpCount: increment(1), updatedAt: serverTimestamp() });
        setRsvpedIds((prev) => new Set(prev).add(sch.id));
        await logActivity('SCHEDULE_RSVP', `Konfirmasi hadir: ${sch.title}`, sch.kategorial, sch.id);
        showToast('Terima kasih! Kehadiran Anda tercatat.', 'success');
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `schedules/${sch.id}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (sch: Schedule) => {
    if (!isAdmin || sch.isDemo || !window.confirm(`Hapus jadwal "${sch.title}"?`)) return;
    try {
      await deleteDoc(doc(db, 'schedules', sch.id));
      showToast('Jadwal berhasil dihapus.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `schedules/${sch.id}`);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#9B1C22]">GBKP Sektor Nazaret</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#191413] mt-1">
            Jadwal Ibadah &amp; PJJ
          </h1>
          <p className="text-sm text-[#665B55] mt-1">
            Kebaktian Minggu, PJJ Sektor, serta pendalaman Alkitab 5 kategorial.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="px-4 py-2 rounded-lg bg-[#191413] text-white text-xs sm:text-sm font-semibold hover:bg-[#9B1C22] transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            Kelola Jadwal
          </button>
        )}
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
            {s === 'ALL' ? 'Semua' : s === 'UMUM' ? 'Sektor / Umum' : s}
          </button>
        ))}
      </div>

      {/* Schedule List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visible.length === 0 ? (
          <div className="md:col-span-2 bg-white border border-[#E5DDD2] rounded-2xl p-8 text-center">
            <Calendar className="w-8 h-8 mx-auto text-[#8E827A] mb-2" strokeWidth={1.5} />
            <p className="font-semibold text-sm text-[#191413]">Belum ada jadwal untuk filter ini</p>
          </div>
        ) : (
          visible.map((sch) => {
            const attending = rsvpedIds.has(sch.id);
            return (
              <div
                key={sch.id}
                className="bg-white border border-[#E5DDD2] rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-[#9B1C22]">
                        {sch.kategorial === 'UMUM' ? 'Umum / Sektor' : sch.kategorial}
                      </p>
                      <h2 className="font-display text-lg font-bold text-[#191413] mt-0.5 leading-snug">
                        {sch.title}
                      </h2>
                    </div>
                    {isAdmin && !sch.isDemo && (
                      <button
                        type="button"
                        onClick={() => handleDelete(sch)}
                        className="p-1.5 rounded-lg text-[#665B55] hover:text-[#9B1C22] hover:bg-[#F7ECEC]"
                        aria-label="Hapus jadwal"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="mt-3 space-y-1.5 text-sm text-[#352E2B]">
                    <p className="flex items-center gap-2 font-mono text-xs tabular-nums text-[#191413]">
                      <Clock className="w-4 h-4 text-[#B08021] shrink-0" />
                      <span>
                        {sch.dateLabel} · {sch.timeLabel}
                      </span>
                    </p>
                    <p className="flex items-center gap-2 text-xs sm:text-sm">
                      <MapPin className="w-4 h-4 text-[#9B1C22] shrink-0" />
                      <span>{sch.location}</span>
                    </p>
                    {sch.bibleReading && (
                      <p className="flex items-center gap-2 text-xs sm:text-sm">
                        <BookOpen className="w-4 h-4 text-[#665B55] shrink-0" />
                        <span>Bahan: {sch.bibleReading}</span>
                      </p>
                    )}
                  </div>

                  <dl className="mt-3 pt-3 border-t border-[#E5DDD2]/70 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
                    {sch.preacher && (
                      <div>
                        <dt className="text-[#8E827A]">Pelayan Firman</dt>
                        <dd className="font-medium text-[#191413]">{sch.preacher}</dd>
                      </div>
                    )}
                    {sch.liturgist && (
                      <div>
                        <dt className="text-[#8E827A]">Liturgis</dt>
                        <dd className="font-medium text-[#191413]">{sch.liturgist}</dd>
                      </div>
                    )}
                    {sch.hostFamily && (
                      <div className="col-span-2">
                        <dt className="text-[#8E827A]">Tuan Rumah / Penyelenggara</dt>
                        <dd className="font-medium text-[#191413]">{sch.hostFamily}</dd>
                      </div>
                    )}
                  </dl>

                  {sch.notes && (
                    <p className="mt-2.5 text-xs text-[#665B55] italic">{sch.notes}</p>
                  )}
                </div>

                <div className="pt-3 border-t border-[#E5DDD2] flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#665B55] tabular-nums">
                    <Users className="w-3.5 h-3.5" />
                    <span>{sch.rsvpCount || 0} jemaat hadir</span>
                  </span>
                  <button
                    type="button"
                    disabled={busyId === sch.id}
                    onClick={() => handleRsvp(sch)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      attending
                        ? 'bg-[#191413] text-white'
                        : 'bg-[#F7ECEC] text-[#9B1C22] hover:bg-[#9B1C22] hover:text-white'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{attending ? 'Sudah Konfirmasi' : 'Saya Hadir'}</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
