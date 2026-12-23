import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { auth, db, generateSafeId, googleProvider, handleFirestoreError, OperationType, testConnection } from '../lib/firebase';
import {
  DEFAULT_SETTINGS,
  PREVIEW_CALL_CONTACTS,
  PREVIEW_GALLERY,
  PREVIEW_POSTS,
  PREVIEW_SCHEDULES,
  PREVIEW_TICKER_ITEMS,
} from '../lib/seedData';
import { showBrowserNotification } from '../lib/pushNotifications';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  type CallContact,
  type ChurchSettings,
  type GalleryPhoto,
  type Member,
  type MemberPrivateContact,
  type NotificationItem,
  type Post,
  type Schedule,
  type TickerItem,
} from '../types/gbkp';

interface ChurchContextValue {
  authReady: boolean;
  user: User | null;
  member: Member | null;
  memberLoading: boolean;
  privateContact: MemberPrivateContact | null;
  isAdmin: boolean;
  isApproved: boolean;
  settings: ChurchSettings;
  tickerItems: TickerItem[];
  posts: Post[];
  schedules: Schedule[];
  gallery: GalleryPhoto[];
  callContacts: CallContact[];
  notifications: NotificationItem[];
  hasRealPosts: boolean;
  hasRealSchedules: boolean;
  hasRealGallery: boolean;
  hasRealTicker: boolean;
  hasRealCallContacts: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshMember: () => Promise<void>;
  logActivity: (type: string, summary: string, kategorial: string, refId?: string) => Promise<void>;
  toast: { message: string; kind: 'success' | 'error' | 'info' } | null;
  showToast: (message: string, kind?: 'success' | 'error' | 'info') => void;
}

const ChurchContext = createContext<ChurchContextValue | null>(null);

export const ChurchProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [member, setMember] = useState<Member | null>(null);
  const [memberLoading, setMemberLoading] = useState(false);
  const [privateContact, setPrivateContact] = useState<MemberPrivateContact | null>(null);
  const [isAdminDoc, setIsAdminDoc] = useState(false);

  const [settings, setSettings] = useState<ChurchSettings>(DEFAULT_SETTINGS);
  const [tickerItemsRaw, setTickerItemsRaw] = useState<TickerItem[]>([]);
  const [postsRaw, setPostsRaw] = useState<Post[]>([]);
  const [schedulesRaw, setSchedulesRaw] = useState<Schedule[]>([]);
  const [galleryRaw, setGalleryRaw] = useState<GalleryPhoto[]>([]);
  const [callContactsRaw, setCallContactsRaw] = useState<CallContact[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [toast, setToast] = useState<{ message: string; kind: 'success' | 'error' | 'info' } | null>(null);
  const seenNotifIds = useRef<Set<string>>(new Set());
  const initialNotifLoadDone = useRef(false);

  const showToast = useCallback((message: string, kind: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, kind });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3800);
  }, []);

  // Boot connection check once
  useEffect(() => {
    testConnection();
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const isBootstrappedAdmin = useMemo(() => {
    return (
      !!user &&
      user.emailVerified === true &&
      user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
    );
  }, [user]);

  const isAdmin = isBootstrappedAdmin || isAdminDoc;
  const isApproved = isAdmin || member?.status === 'approved';

  const loadMemberData = useCallback(async (uid: string) => {
    setMemberLoading(true);
    try {
      const [memberSnap, contactSnap, adminSnap] = await Promise.all([
        getDoc(doc(db, 'members', uid)),
        getDoc(doc(db, 'members', uid, 'private', 'contact')).catch(() => null),
        getDoc(doc(db, 'admins', uid)).catch(() => null),
      ]);
      setMember(memberSnap.exists() ? (memberSnap.data() as Member) : null);
      setPrivateContact(contactSnap && contactSnap.exists() ? (contactSnap.data() as MemberPrivateContact) : null);
      setIsAdminDoc(!!(adminSnap && adminSnap.exists()));
    } catch (error) {
      console.warn('Gagal memuat profil anggota:', error);
    } finally {
      setMemberLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setMember(null);
      setPrivateContact(null);
      setIsAdminDoc(false);
      return;
    }
    loadMemberData(user.uid);
  }, [authReady, user, loadMemberData]);

  // Live public ChurchSettings listener
  useEffect(() => {
    if (!authReady) return;
    const unsub = onSnapshot(
      doc(db, 'settings', 'church'),
      (snap) => {
        if (snap.exists()) {
          setSettings({ ...DEFAULT_SETTINGS, ...(snap.data() as ChurchSettings) });
        }
      },
      (err) => console.warn('Settings listener fallback:', err.message)
    );
    return unsub;
  }, [authReady]);

  // Live Ticker listener (public active items)
  useEffect(() => {
    if (!authReady) return;
    const q = query(
      collection(db, 'tickerItems'),
      where('active', '==', true),
      limit(20)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TickerItem, 'id'>) }));
        list.sort((a, b) => (a.order || 0) - (b.order || 0));
        setTickerItemsRaw(list);
      },
      (err) => console.warn('Ticker listener fallback:', err.message)
    );
    return unsub;
  }, [authReady]);

  // Live Public Posts listener
  useEffect(() => {
    if (!authReady) return;
    const q = query(
      collection(db, 'posts'),
      where('visibility', '==', 'public'),
      orderBy('createdAt', 'desc'),
      limit(60)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Post, 'id'>) }));
        list.sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          const ta = a.createdAt?.toMillis?.() || 0;
          const tb = b.createdAt?.toMillis?.() || 0;
          return tb - ta;
        });
        setPostsRaw(list);
      },
      (err) => {
        // Fallback unordered query if composite index is still building
        console.warn('Posts ordered query fallback:', err.message);
        const fallbackQ = query(
          collection(db, 'posts'),
          where('visibility', '==', 'public'),
          limit(60)
        );
        onSnapshot(
          fallbackQ,
          (snap2) => {
            const list = snap2.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Post, 'id'>) }));
            list.sort((a, b) => {
              if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
              return (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0);
            });
            setPostsRaw(list);
          },
          (e2) => console.warn('Posts fallback failed:', e2.message)
        );
      }
    );
    return unsub;
  }, [authReady]);

  // Live Worship Schedules listener
  useEffect(() => {
    if (!authReady) return;
    const q = query(
      collection(db, 'schedules'),
      where('kategorial', 'in', ['UMUM', 'KAKR', 'PERMATA', 'Moria', 'Mamre', 'Saitun']),
      limit(40)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Schedule, 'id'>) }));
        list.sort((a, b) => (a.isoDate || '').localeCompare(b.isoDate || ''));
        setSchedulesRaw(list);
      },
      (err) => console.warn('Schedules listener fallback:', err.message)
    );
    return unsub;
  }, [authReady]);

  // Live Gallery listener
  useEffect(() => {
    if (!authReady) return;
    const q = query(
      collection(db, 'gallery'),
      where('kategorial', 'in', ['UMUM', 'KAKR', 'PERMATA', 'Moria', 'Mamre', 'Saitun']),
      limit(50)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GalleryPhoto, 'id'>) }));
        list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setGalleryRaw(list);
      },
      (err) => console.warn('Gallery listener fallback:', err.message)
    );
    return unsub;
  }, [authReady]);

  // Live Call Contacts listener
  useEffect(() => {
    if (!authReady) return;
    const q = query(
      collection(db, 'callContacts'),
      where('kategorial', 'in', ['UMUM', 'KAKR', 'PERMATA', 'Moria', 'Mamre', 'Saitun']),
      limit(30)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CallContact, 'id'>) }));
        list.sort((a, b) => (a.order || 0) - (b.order || 0));
        setCallContactsRaw(list);
      },
      (err) => console.warn('CallContacts listener fallback:', err.message)
    );
    return unsub;
  }, [authReady]);

  // Live Notifications listener (broadcast ALL + personal when signed in)
  useEffect(() => {
    if (!authReady) return;
    const targets = user ? ['ALL', user.uid] : ['ALL'];
    const q = query(
      collection(db, 'notifications'),
      where('targetUid', 'in', targets),
      limit(25)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationItem, 'id'>) }));
        list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setNotifications(list);

        if (!initialNotifLoadDone.current) {
          list.forEach((n) => seenNotifIds.current.add(n.id));
          initialNotifLoadDone.current = true;
        } else {
          list.forEach((n) => {
            if (!seenNotifIds.current.has(n.id)) {
              seenNotifIds.current.add(n.id);
              showBrowserNotification(n.title, n.body);
            }
          });
        }
      },
      (err) => console.warn('Notifications listener fallback:', err.message)
    );
    return unsub;
  }, [authReady, user?.uid]);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Berhasil masuk dengan akun Google.', 'success');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Gagal masuk.';
      if (!msg.includes('popup-closed-by-user')) {
        showToast('Tidak dapat masuk dengan Google. Coba lagi.', 'error');
      }
    }
  }, [showToast]);

  const logout = useCallback(async () => {
    try {
      await signOut(auth);
      setMember(null);
      setPrivateContact(null);
      setIsAdminDoc(false);
      showToast('Anda telah keluar dari akun.', 'info');
    } catch {
      showToast('Gagal keluar dari akun.', 'error');
    }
  }, [showToast]);

  const refreshMember = useCallback(async () => {
    if (user) {
      await loadMemberData(user.uid);
    }
  }, [user, loadMemberData]);

  const logActivity = useCallback(
    async (type: string, summary: string, kategorial: string, refId = '') => {
      if (!user) return;
      const actId = generateSafeId('act');
      const path = `activities/${actId}`;
      try {
        await setDoc(doc(db, 'activities', actId), {
          userId: user.uid,
          type: type.slice(0, 40),
          summary: summary.slice(0, 180),
          kategorial: kategorial.slice(0, 20),
          refId: refId.slice(0, 128),
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        console.warn('Activity log skipped:', path, error);
      }
    },
    [user]
  );

  // Merge rich preview fallback only when Firestore collection is empty
  const tickerItems = tickerItemsRaw.length > 0 ? tickerItemsRaw : PREVIEW_TICKER_ITEMS;
  const posts = postsRaw.length > 0 ? postsRaw : PREVIEW_POSTS;
  const schedules = schedulesRaw.length > 0 ? schedulesRaw : PREVIEW_SCHEDULES;
  const gallery = galleryRaw.length > 0 ? galleryRaw : PREVIEW_GALLERY;
  const callContacts = callContactsRaw.length > 0 ? callContactsRaw : PREVIEW_CALL_CONTACTS;

  const value: ChurchContextValue = {
    authReady,
    user,
    member,
    memberLoading,
    privateContact,
    isAdmin,
    isApproved,
    settings,
    tickerItems,
    posts,
    schedules,
    gallery,
    callContacts,
    notifications,
    hasRealPosts: postsRaw.length > 0,
    hasRealSchedules: schedulesRaw.length > 0,
    hasRealGallery: galleryRaw.length > 0,
    hasRealTicker: tickerItemsRaw.length > 0,
    hasRealCallContacts: callContactsRaw.length > 0,
    signInWithGoogle,
    logout,
    refreshMember,
    logActivity,
    toast,
    showToast,
  };

  return <ChurchContext.Provider value={value}>{children}</ChurchContext.Provider>;
};

export function useChurch() {
  const ctx = useContext(ChurchContext);
  if (!ctx) {
    throw new Error('useChurch harus dipakai di dalam ChurchProvider');
  }
  return ctx;
}
