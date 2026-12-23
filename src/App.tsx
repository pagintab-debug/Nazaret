import React, { useState } from 'react';
import {
  Home,
  Users,
  Calendar,
  Image as ImageIcon,
  HeartHandshake,
  Phone,
  Bell,
  UserCircle2,
  ShieldCheck,
  UserPlus,
  X,
  MessageCircle,
  Menu,
} from 'lucide-react';
import { ChurchProvider, useChurch } from './context/ChurchContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GbkpEmblem, KaroPatternBand } from './components/KaroOrnaments';
import { RunningTextTicker } from './components/RunningTextTicker';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { Footer } from './components/Footer';
import { KategorialIcon } from './components/KategorialIcon';
import { formatRelativeDate, KATEGORIAL_LIST } from './lib/seedData';
import { getPushPermission, requestPushPermission } from './lib/pushNotifications';
import { HomePage } from './pages/HomePage';
import { KategorialPage } from './pages/KategorialPage';
import { JadwalPage } from './pages/JadwalPage';
import { GaleriPage } from './pages/GaleriPage';
import { PersembahanPage } from './pages/PersembahanPage';
import { CallPage } from './pages/CallPage';
import { DaftarPage } from './pages/DaftarPage';
import { ProfilPage } from './pages/ProfilPage';
import { AdminPage } from './pages/AdminPage';
import type { AppPage, KategorialId } from './types/gbkp';

const AppShell: React.FC = () => {
  const {
    user,
    member,
    isAdmin,
    settings,
    tickerItems,
    schedules,
    callContacts,
    notifications,
    toast,
    showToast,
  } = useChurch();

  const [page, setPage] = useState<AppPage>('home');
  const [activeKategorial, setActiveKategorial] = useState<KategorialId>('KAKR');
  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const [showMobileSheet, setShowMobileSheet] = useState(false);
  const [pushPerm, setPushPerm] = useState<string>(() => getPushPermission());

  const navigate = (nextPage: AppPage, kategorial?: KategorialId) => {
    setPage(nextPage);
    if (kategorial) setActiveKategorial(kategorial);
    setShowMobileSheet(false);
    setShowNotifPanel(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEnablePush = async () => {
    const res = await requestPushPermission();
    setPushPerm(res);
    if (res === 'granted') {
      showToast('Notifikasi push berhasil diaktifkan.', 'success');
    } else if (res === 'denied') {
      showToast('Izin notifikasi diblokir pada pengaturan browser.', 'error');
    } else {
      showToast('Browser tidak mendukung notifikasi push.', 'info');
    }
  };

  const primaryCall = callContacts[0];
  const nextSchedule = schedules[0];

  const renderPage = () => {
    switch (page) {
      case 'home':
        return <HomePage onNavigate={navigate} />;
      case 'kategorial':
        return (
          <KategorialPage
            activeKategorial={activeKategorial}
            onSelectKategorial={setActiveKategorial}
            onNavigate={navigate}
          />
        );
      case 'jadwal':
        return <JadwalPage onNavigate={navigate} />;
      case 'galeri':
        return <GaleriPage />;
      case 'persembahan':
        return <PersembahanPage onNavigate={navigate} />;
      case 'call':
        return <CallPage />;
      case 'daftar':
        return <DaftarPage onNavigate={navigate} />;
      case 'profil':
        return <ProfilPage onNavigate={navigate} />;
      case 'admin':
        return <AdminPage />;
      default:
        return <HomePage onNavigate={navigate} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#1C1716]">
      {/* Karo Woven Accent Top Line */}
      <div className="karo-uis-stripe" />

      {/* Top Navigation Bar — Clean 3-Zone Contract on Desktop */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E5DDD2]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-14 lg:h-16 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            <GbkpEmblem className="w-8 h-8 shrink-0" />
            <span className="font-display text-lg font-bold tracking-tight text-[#191413]">
              GBKP Sektor Nazaret
            </span>
          </button>

          {/* Zone 2: 5 Concise Single-line Nav Links (Desktop) */}
          <nav
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#5E544F]"
            aria-label="Navigasi utama"
          >
            {(
              [
                { id: 'home', label: 'Beranda' },
                { id: 'jadwal', label: 'Jadwal' },
                { id: 'galeri', label: 'Galeri' },
                { id: 'persembahan', label: 'Persembahan' },
                { id: 'call', label: 'Call' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                  page === item.id
                    ? 'text-[#9B1C22] font-semibold border-[#9B1C22]'
                    : 'border-transparent hover:text-[#191413]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowNotifPanel(true)}
              className="lg:hidden min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-[#191413] hover:bg-[#F3EFE9]"
              aria-label="Notifikasi"
            >
              <Bell className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => navigate(user ? 'profil' : 'daftar')}
              className="px-4 py-2 rounded-lg bg-[#9B1C22] text-white text-xs sm:text-sm font-semibold hover:bg-[#7A1419] transition-colors whitespace-nowrap shrink-0"
            >
              {user ? (member?.displayName?.split(' ')[0] || 'Profil') : 'Daftar / Masuk'}
            </button>
          </div>
        </div>
      </header>

      {/* Long Comfortable Slow Running Text */}
      <RunningTextTicker items={tickerItems} speed={settings.tickerSpeed} />

      {/* Main Responsive Workspace */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:py-7">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Desktop Left Rail: 5 Kategorial GBKP & Workspace Links */}
          <aside className="hidden lg:block lg:col-span-3 xl:col-span-2 sticky top-24 space-y-5">
            <div>
              <p className="text-xs font-semibold text-[#665B55] px-2 mb-2">
                5 Kategorial GBKP
              </p>
              <div className="space-y-1">
                {KATEGORIAL_LIST.map((kat) => {
                  const active = page === 'kategorial' && activeKategorial === kat.id;
                  return (
                    <button
                      key={kat.id}
                      type="button"
                      onClick={() => navigate('kategorial', kat.id)}
                      title={kat.fullName}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors text-left ${
                        active
                          ? 'bg-[#F7ECEC] text-[#9B1C22] font-semibold'
                          : 'text-[#352E2B] hover:bg-[#F2EEE8]'
                      }`}
                    >
                      <span
                        className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                        style={{ backgroundColor: kat.softBgHex, color: kat.accentHex }}
                      >
                        <KategorialIcon id={kat.id} className="w-3.5 h-3.5" />
                      </span>
                      <span>{kat.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-[#E5DDD2] space-y-1">
              <button
                type="button"
                onClick={() => setShowNotifPanel(true)}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm text-[#352E2B] hover:bg-[#F2EEE8] transition-colors"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Bell className="w-4 h-4 text-[#9B1C22]" />
                  <span>Notifikasi</span>
                </span>
                {notifications.length > 0 && (
                  <span className="text-xs font-mono text-[#665B55] tabular-nums">
                    {notifications.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => navigate('profil')}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                  page === 'profil'
                    ? 'bg-[#F7ECEC] text-[#9B1C22] font-semibold'
                    : 'text-[#352E2B] hover:bg-[#F2EEE8]'
                }`}
              >
                <UserCircle2 className="w-4 h-4 text-[#665B55]" />
                <span>Profil &amp; Riwayat</span>
              </button>

              {!member && (
                <button
                  type="button"
                  onClick={() => navigate('daftar')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                    page === 'daftar'
                      ? 'bg-[#F7ECEC] text-[#9B1C22] font-semibold'
                      : 'text-[#352E2B] hover:bg-[#F2EEE8]'
                  }`}
                >
                  <UserPlus className="w-4 h-4 text-[#B08021]" />
                  <span>Daftar Jemaat</span>
                </button>
              )}

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => navigate('admin')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                    page === 'admin'
                      ? 'bg-[#191413] text-white font-semibold'
                      : 'text-[#191413] font-semibold hover:bg-[#F2EEE8]'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 text-[#D4A138]" />
                  <span>Dashboard Admin</span>
                </button>
              )}
            </div>

            <div className="pt-2">
              <PWAInstallButton />
            </div>
          </aside>

          {/* Main Content Column */}
          <main className="lg:col-span-9 xl:col-span-7 min-w-0">{renderPage()}</main>

          {/* Desktop Right Utility Rail */}
          <aside className="hidden xl:block xl:col-span-3 sticky top-24 space-y-4">
            {/* Quick Call & Pastoral Card */}
            {primaryCall && (
              <div className="bg-white border border-[#E5DDD2] rounded-2xl p-5">
                <p className="text-xs font-semibold text-[#9B1C22]">Layanan Call &amp; Doa</p>
                <p className="font-display text-lg font-bold text-[#191413] mt-1">
                  {primaryCall.name}
                </p>
                <p className="text-xs text-[#665B55]">{primaryCall.role}</p>
                <p className="font-mono text-sm font-semibold text-[#191413] tabular-nums mt-2">
                  {primaryCall.phone}
                </p>
                <div className="grid grid-cols-2 gap-2 mt-3">
                  <a
                    href={`tel:${primaryCall.phone.replace(/[^+\d]/g, '')}`}
                    className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#9B1C22] text-white text-xs font-semibold hover:bg-[#7A1419] transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call</span>
                  </a>
                  <a
                    href={`https://wa.me/${primaryCall.whatsapp.replace(/[^\d]/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#191413] text-white text-xs font-semibold hover:bg-[#2E2624] transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#D4A138]" />
                    <span>WhatsApp</span>
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('call')}
                  className="w-full mt-2 py-2 rounded-lg border border-[#E5DDD2] text-xs font-semibold text-[#191413] hover:bg-[#F3EFE9] transition-colors"
                >
                  Semua Kontak &amp; Minta Call
                </button>
              </div>
            )}

            {/* Next Worship Summary */}
            {nextSchedule && (
              <div className="bg-white border border-[#E5DDD2] rounded-2xl p-5">
                <p className="text-xs font-semibold text-[#B08021]">Ibadah Terdekat</p>
                <p className="font-display text-base font-bold text-[#191413] mt-1">
                  {nextSchedule.title}
                </p>
                <p className="font-mono text-xs tabular-nums text-[#9B1C22] mt-1">
                  {nextSchedule.dateLabel} · {nextSchedule.timeLabel}
                </p>
                <p className="text-xs text-[#665B55] mt-1">{nextSchedule.location}</p>
                <button
                  type="button"
                  onClick={() => navigate('jadwal')}
                  className="mt-3 text-xs font-semibold text-[#9B1C22] hover:underline"
                >
                  Lihat seluruh jadwal
                </button>
              </div>
            )}

            {/* Push Notifications Card */}
            <div className="bg-white border border-[#E5DDD2] rounded-2xl p-5">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold text-[#191413]">Warta &amp; Notifikasi</p>
                {pushPerm !== 'granted' && pushPerm !== 'unsupported' && (
                  <button
                    type="button"
                    onClick={handleEnablePush}
                    className="text-[11px] font-semibold text-[#9B1C22] hover:underline"
                  >
                    Aktifkan Push
                  </button>
                )}
              </div>
              {notifications.length === 0 ? (
                <p className="text-xs text-[#665B55]">
                  Belum ada siaran notifikasi terbaru dari pengurus.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {notifications.slice(0, 3).map((n) => (
                    <div key={n.id} className="pb-2 border-b border-[#E5DDD2]/70 last:border-0 last:pb-0">
                      <p className="text-xs font-semibold text-[#191413]">{n.title}</p>
                      <p className="text-[11px] text-[#665B55] mt-0.5 line-clamp-2">{n.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <KaroPatternBand className="rounded-lg opacity-80" />
          </aside>
        </div>
      </div>

      {/* Footer with Blinking Credit: Create by: PaGinta & Co */}
      <Footer onNavigate={navigate} />

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E5DDD2] pb-safe"
        aria-label="Navigasi seluler"
      >
        <div className="grid grid-cols-5 h-15">
          {[
            { id: 'home' as const, label: 'Beranda', icon: Home, onClick: () => navigate('home') },
            {
              id: 'kategorial' as const,
              label: 'Kategorial',
              icon: Users,
              onClick: () => navigate('kategorial', activeKategorial),
            },
            { id: 'jadwal' as const, label: 'Jadwal', icon: Calendar, onClick: () => navigate('jadwal') },
            { id: 'call' as const, label: 'Call', icon: Phone, onClick: () => navigate('call') },
            {
              id: 'menu' as const,
              label: 'Menu',
              icon: Menu,
              onClick: () => setShowMobileSheet(true),
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = item.id !== 'menu' && page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 transition-colors ${
                  active ? 'text-[#9B1C22]' : 'text-[#665B55]'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.25 : 1.75} />
                <span className="text-[10px] font-semibold tracking-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile Menu Bottom Sheet */}
      {showMobileSheet && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end"
          onClick={() => setShowMobileSheet(false)}
        >
          <div
            className="w-full bg-white rounded-t-3xl p-5 pb-8 border-t border-[#E5DDD2] max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-[#D7CEC2] rounded-full mx-auto mb-4" />
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-bold text-[#191413]">Menu Sektor Nazaret</h2>
              <button
                type="button"
                onClick={() => setShowMobileSheet(false)}
                className="p-1.5 rounded-lg text-[#665B55]"
                aria-label="Tutup menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-4">
              <button
                type="button"
                onClick={() => navigate('galeri')}
                className="flex items-center gap-2.5 p-3 rounded-xl border border-[#E5DDD2] text-sm font-semibold text-[#191413]"
              >
                <ImageIcon className="w-4 h-4 text-[#B08021]" />
                <span>Galeri</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('persembahan')}
                className="flex items-center gap-2.5 p-3 rounded-xl border border-[#E5DDD2] text-sm font-semibold text-[#191413]"
              >
                <HeartHandshake className="w-4 h-4 text-[#9B1C22]" />
                <span>Persembahan</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('profil')}
                className="flex items-center gap-2.5 p-3 rounded-xl border border-[#E5DDD2] text-sm font-semibold text-[#191413]"
              >
                <UserCircle2 className="w-4 h-4 text-[#191413]" />
                <span>Profil</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('daftar')}
                className="flex items-center gap-2.5 p-3 rounded-xl border border-[#E5DDD2] text-sm font-semibold text-[#191413]"
              >
                <UserPlus className="w-4 h-4 text-[#9B1C22]" />
                <span>Daftar Jemaat</span>
              </button>
            </div>

            <p className="text-xs font-semibold text-[#665B55] mb-2">5 Kategorial GBKP</p>
            <div className="grid grid-cols-5 gap-1.5 mb-5">
              {KATEGORIAL_LIST.map((kat) => (
                <button
                  key={kat.id}
                  type="button"
                  onClick={() => navigate('kategorial', kat.id)}
                  title={kat.fullName}
                  className="flex flex-col items-center gap-1 py-2 rounded-xl hover:bg-[#FAF8F5]"
                >
                  <span
                    className="w-10 h-10 rounded-full flex items-center justify-center border border-[#E5DDD2]"
                    style={{ backgroundColor: kat.softBgHex, color: kat.accentHex }}
                  >
                    <KategorialIcon id={kat.id} className="w-4.5 h-4.5" />
                  </span>
                  <span className="text-[10px] font-semibold text-[#191413] whitespace-nowrap">
                    {kat.name}
                  </span>
                </button>
              ))}
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={() => navigate('admin')}
                className="w-full mb-3 flex items-center justify-center gap-2 py-3 rounded-xl bg-[#191413] text-white text-sm font-semibold"
              >
                <ShieldCheck className="w-4 h-4 text-[#D4A138]" />
                <span>Dashboard Admin</span>
              </button>
            )}

            <PWAInstallButton />
          </div>
        </div>
      )}

      {/* Notifications Modal / Drawer */}
      {showNotifPanel && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowNotifPanel(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl border border-[#E5DDD2] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-[#E5DDD2] flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#191413]">
                Notifikasi Jemaat
              </h2>
              <button
                type="button"
                onClick={() => setShowNotifPanel(false)}
                className="p-1.5 rounded-lg text-[#665B55] hover:bg-[#F3EFE9]"
                aria-label="Tutup notifikasi"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 max-h-[60vh] overflow-y-auto space-y-3">
              {pushPerm !== 'granted' && pushPerm !== 'unsupported' && (
                <div className="p-3.5 rounded-xl bg-[#FAF3E3] border border-[#D4A138]/50 flex items-center justify-between gap-3">
                  <p className="text-xs text-[#4A3B1B]">
                    Aktifkan notifikasi push agar info penting langsung muncul di HP/PC Anda.
                  </p>
                  <button
                    type="button"
                    onClick={handleEnablePush}
                    className="px-3 py-1.5 rounded-lg bg-[#9B1C22] text-white text-xs font-semibold shrink-0"
                  >
                    Aktifkan
                  </button>
                </div>
              )}

              {notifications.length === 0 ? (
                <p className="text-sm text-[#665B55] text-center py-6">
                  Belum ada notifikasi baru saat ini.
                </p>
              ) : (
                notifications.map((n) => (
                  <div key={n.id} className="pb-3 border-b border-[#E5DDD2] last:border-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#191413]">{n.title}</p>
                      <span className="text-[11px] text-[#8E827A] tabular-nums shrink-0">
                        {formatRelativeDate(n.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-[#4A413D] mt-1 leading-relaxed">{n.body}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 lg:bottom-6 right-4 z-50 max-w-sm px-4 py-3 rounded-xl text-xs sm:text-sm font-medium shadow-lg border ${
            toast.kind === 'success'
              ? 'bg-[#191413] text-white border-[#D4A138]/60'
              : toast.kind === 'error'
              ? 'bg-[#9B1C22] text-white border-[#7A1419]'
              : 'bg-white text-[#191413] border-[#E5DDD2]'
          }`}
        >
          {toast.message}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <ChurchProvider>
        <AppShell />
      </ChurchProvider>
    </ErrorBoundary>
  );
}
