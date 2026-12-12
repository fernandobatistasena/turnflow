import { useCallback, useEffect, useMemo, useState } from 'react';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Award,
  Clock,
  Cloud,
  Coffee,
  Layers,
  Loader2,
  LogOut,
  Play,
  Plus,
  RotateCcw,
  Settings,
  ShoppingBag,
  Sparkles,
  Square,
  TrendingUp,
  UserCheck,
  UserMinus,
  Users,
} from 'lucide-react';
import { AdminLoginModal } from './components/AdminLoginModal';
import { DashboardWorkspace } from './components/DashboardWorkspace';
import { FinishModal } from './components/FinishModal';
import { LoginScreen } from './components/LoginScreen';
import { PauseModal } from './components/PauseModal';
import { ResetConfirmModal } from './components/ResetConfirmModal';
import {
  DEFAULT_ADMIN_CREDS,
  INITIAL_LOSS_REASONS,
  INITIAL_PAUSE_TYPES,
  INITIAL_SELLERS,
  LOGO_URL,
  SELLER_BADGE_COLORS,
  STORAGE_KEY,
} from './constants';
import { OperationType, auth, db, handleFirestoreError } from './firebase';
import {
  AdminCredentials,
  AttendanceRecord,
  AttendingSession,
  AvailableRecord,
  DailyStats,
  LossReasonBreakdown,
  OutcomeType,
  PausedSession,
  PauseReasonSummary,
  PauseRecord,
  QueueItem,
  Seller,
  StoreMember,
  TimerAnalytics,
} from './types';
import { formatClock, formatCurrency, formatDuration, formatPA, formatTimeShort } from './utils/format';
import {
  BLUEPRINT_LIMITS,
  clampString,
  isValidEntityId,
  sanitizeEntityId,
  sanitizeStringArray,
} from './utils/validation';

interface LocalMigrationPayload {
  allSellers?: Seller[];
  lossReasons?: string[];
  pauseTypes?: string[];
  adminCreds?: AdminCredentials;
}

function readLocalMigrationSeed(): LocalMigrationPayload | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalMigrationPayload;
    if (parsed && typeof parsed === 'object') {
      return parsed;
    }
  } catch {
    // Ignore malformed localStorage cache
  }
  return null;
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [activeStoreId, setActiveStoreId] = useState<string>('');
  const [storeReady, setStoreReady] = useState(false);

  const [storeOwnerId, setStoreOwnerId] = useState<string>('');
  const [storeName, setStoreName] = useState<string>('Loja Matriz');
  const [storeMembers, setStoreMembers] = useState<StoreMember[]>([]);

  const [now, setNow] = useState(() => Date.now());

  const [allSellers, setAllSellers] = useState<Seller[]>([]);
  const [lossReasons, setLossReasons] = useState<string[]>(INITIAL_LOSS_REASONS);
  const [pauseTypes, setPauseTypes] = useState<string[]>(INITIAL_PAUSE_TYPES);
  const [adminCreds, setAdminCreds] = useState<AdminCredentials>(DEFAULT_ADMIN_CREDS);

  const [availableQueue, setAvailableQueue] = useState<QueueItem[]>([]);
  const [attendingList, setAttendingList] = useState<AttendingSession[]>([]);
  const [pausedList, setPausedList] = useState<PausedSession[]>([]);
  const [history, setHistory] = useState<AttendanceRecord[]>([]);
  const [pauseHistory, setPauseHistory] = useState<PauseRecord[]>([]);
  const [availableHistory, setAvailableHistory] = useState<AvailableRecord[]>([]);

  // Navegação e Modais
  const [activeView, setActiveView] = useState<'queue' | 'dashboard'>('queue');
  const [pausingSellerId, setPausingSellerId] = useState<string | null>(null);
  const [finishingSession, setFinishingSession] = useState<AttendingSession | null>(null);
  const [showAdminLoginModal, setShowAdminLoginModal] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Relógio ao vivo local a cada 1 segundo (sem escrita em nuvem)
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const ensurePersonalStoreExists = useCallback(
    async (currentUser: User, personalStoreId: string) => {
      const storePath = `stores/${personalStoreId}`;
      const storeRef = doc(db, 'stores', personalStoreId);
      let storeSnap;
      try {
        storeSnap = await getDoc(storeRef);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, storePath);
      }

      if (!storeSnap.exists()) {
        const localSeed = readLocalMigrationSeed();
        const seededPauseTypes = sanitizeStringArray(
          Array.isArray(localSeed?.pauseTypes) && localSeed.pauseTypes.length > 0
            ? localSeed.pauseTypes
            : INITIAL_PAUSE_TYPES,
          BLUEPRINT_LIMITS.PAUSE_TYPES_MAX_ITEMS,
          BLUEPRINT_LIMITS.PAUSE_REASON_MAX
        );
        const seededLossReasons = sanitizeStringArray(
          Array.isArray(localSeed?.lossReasons) && localSeed.lossReasons.length > 0
            ? localSeed.lossReasons
            : INITIAL_LOSS_REASONS,
          BLUEPRINT_LIMITS.LOSS_REASONS_MAX_ITEMS,
          BLUEPRINT_LIMITS.LOSS_REASON_MAX
        );
        const seededAdminUser = clampString(
          localSeed?.adminCreds?.user || DEFAULT_ADMIN_CREDS.user,
          BLUEPRINT_LIMITS.ADMIN_CRED_MAX,
          DEFAULT_ADMIN_CREDS.user
        );
        const seededAdminPass = clampString(
          localSeed?.adminCreds?.pass || DEFAULT_ADMIN_CREDS.pass,
          BLUEPRINT_LIMITS.ADMIN_CRED_MAX,
          DEFAULT_ADMIN_CREDS.pass
        );

        try {
          await setDoc(storeRef, {
            ownerId: currentUser.uid,
            name: 'Loja Matriz',
            pauseTypes: seededPauseTypes,
            lossReasons: seededLossReasons,
            adminUser: seededAdminUser,
            adminPass: seededAdminPass,
            initialized: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, storePath);
        }

        const rawSellers =
          Array.isArray(localSeed?.allSellers) && localSeed.allSellers.length > 0
            ? localSeed.allSellers.slice(0, 50)
            : INITIAL_SELLERS;

        const batch = writeBatch(db);
        rawSellers.forEach((seller, index) => {
          const sellerId = sanitizeEntityId(seller.id || `v_${index + 1}`, 'v');
          const safeName = clampString(
            seller.name,
            BLUEPRINT_LIMITS.SELLER_NAME_MAX,
            `Vendedor ${index + 1}`
          );
          const safeShort = clampString(
            seller.shortName || safeName.split(' ')[0],
            BLUEPRINT_LIMITS.SELLER_SHORT_NAME_MAX,
            safeName.slice(0, 12)
          );
          const safeCode = clampString(
            seller.code || String.fromCharCode(65 + (index % 26)),
            BLUEPRINT_LIMITS.SELLER_CODE_MAX,
            'V'
          );
          const safeColor = clampString(
            seller.color || SELLER_BADGE_COLORS[index % SELLER_BADGE_COLORS.length],
            BLUEPRINT_LIMITS.SELLER_COLOR_MAX,
            'bg-blue-600'
          );

          batch.set(doc(db, 'stores', personalStoreId, 'sellers', sellerId), {
            id: sellerId,
            storeId: personalStoreId,
            name: safeName,
            shortName: safeShort,
            code: safeCode,
            color: safeColor,
            orderIndex: index,
            goalValue:
              typeof seller.goalValue === 'number' && seller.goalValue >= 0
                ? seller.goalValue
                : 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });

        try {
          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `${storePath}/sellers`);
        }
      }
    },
    []
  );

  // Bootstrap User Profile & Active Cloud Store
  useEffect(() => {
    if (!authReady || !user) {
      setStoreReady(false);
      setActiveStoreId('');
      setStoreOwnerId('');
      setStoreMembers([]);
      setAllSellers([]);
      setAvailableQueue([]);
      setAttendingList([]);
      setPausedList([]);
      setHistory([]);
      setPauseHistory([]);
      setAvailableHistory([]);
      return;
    }

    let cancelled = false;
    const bootstrapCloudStore = async () => {
      setStoreReady(false);
      const defaultStoreId = sanitizeEntityId(`store_${user.uid}`, 'store');
      const profilePath = `users/${user.uid}/private/profile`;
      const profileRef = doc(db, 'users', user.uid, 'private', 'profile');

      let targetStoreId = defaultStoreId;
      const safeEmail = clampString(
        user.email || 'usuario@turnflow.app',
        BLUEPRINT_LIMITS.EMAIL_MAX,
        'usuario@turnflow.app'
      );
      const safeDisplayName = clampString(
        user.displayName || safeEmail.split('@')[0] || 'Operador',
        BLUEPRINT_LIMITS.DISPLAY_NAME_MAX,
        'Operador'
      );

      let profileSnap;
      try {
        profileSnap = await getDoc(profileRef);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, profilePath);
      }

      if (!profileSnap.exists()) {
        try {
          await setDoc(profileRef, {
            uid: user.uid,
            email: safeEmail,
            displayName: safeDisplayName,
            activeStoreId: defaultStoreId,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, profilePath);
        }
      } else {
        const data = profileSnap.data();
        if (typeof data.activeStoreId === 'string' && isValidEntityId(data.activeStoreId)) {
          targetStoreId = data.activeStoreId;
        }
      }

      if (targetStoreId !== defaultStoreId) {
        try {
          const targetStoreSnap = await getDoc(doc(db, 'stores', targetStoreId));
          if (!targetStoreSnap.exists()) {
            targetStoreId = defaultStoreId;
          }
        } catch {
          targetStoreId = defaultStoreId;
        }

        if (targetStoreId === defaultStoreId && profileSnap.exists()) {
          try {
            await updateDoc(profileRef, {
              activeStoreId: defaultStoreId,
              updatedAt: serverTimestamp(),
            });
          } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, profilePath);
          }
        }
      }

      if (targetStoreId === defaultStoreId) {
        await ensurePersonalStoreExists(user, defaultStoreId);
      }

      if (!cancelled) {
        setActiveStoreId(targetStoreId);
        setStoreReady(true);
      }
    };

    void bootstrapCloudStore();

    return () => {
      cancelled = true;
    };
  }, [authReady, user, ensurePersonalStoreExists]);

  // Real-time Firestore Subscriptions for the Active Store
  useEffect(() => {
    if (!authReady || !user || !activeStoreId || !storeReady) return;

    const storePath = `stores/${activeStoreId}`;
    const unsubStore = onSnapshot(
      doc(db, 'stores', activeStoreId),
      (snapshot) => {
        if (!snapshot.exists()) return;
        const data = snapshot.data();
        setStoreOwnerId(typeof data.ownerId === 'string' ? data.ownerId : '');
        setStoreName(typeof data.name === 'string' && data.name ? data.name : 'Loja Matriz');
        setPauseTypes(
          Array.isArray(data.pauseTypes) ? (data.pauseTypes as string[]) : INITIAL_PAUSE_TYPES
        );
        setLossReasons(
          Array.isArray(data.lossReasons) ? (data.lossReasons as string[]) : INITIAL_LOSS_REASONS
        );
        setAdminCreds({
          user: typeof data.adminUser === 'string' ? data.adminUser : DEFAULT_ADMIN_CREDS.user,
          pass: typeof data.adminPass === 'string' ? data.adminPass : DEFAULT_ADMIN_CREDS.pass,
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, storePath);
      }
    );

    const sellersPath = `${storePath}/sellers`;
    const unsubSellers = onSnapshot(
      query(collection(db, 'stores', activeStoreId, 'sellers'), where('storeId', '==', activeStoreId), limit(100)),
      (snapshot) => {
        const list: Seller[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id || d.id),
            name: String(data.name || ''),
            shortName: String(data.shortName || ''),
            code: String(data.code || 'V'),
            color: String(data.color || 'bg-blue-600'),
            orderIndex: typeof data.orderIndex === 'number' ? data.orderIndex : 0,
            goalValue:
              typeof data.goalValue === 'number' && data.goalValue >= 0 ? data.goalValue : 0,
          };
        });
        list.sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0));
        setAllSellers(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, sellersPath);
      }
    );

    const queuePath = `${storePath}/queue`;
    const unsubQueue = onSnapshot(
      query(collection(db, 'stores', activeStoreId, 'queue'), where('storeId', '==', activeStoreId), limit(100)),
      (snapshot) => {
        const list: QueueItem[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            sellerId: String(data.sellerId || d.id),
            joinedAt: typeof data.joinedAt === 'number' ? data.joinedAt : Date.now(),
          };
        });
        list.sort((a, b) => a.joinedAt - b.joinedAt);
        setAvailableQueue(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, queuePath);
      }
    );

    const attendingPath = `${storePath}/attending`;
    const unsubAttending = onSnapshot(
      query(collection(db, 'stores', activeStoreId, 'attending'), where('storeId', '==', activeStoreId), limit(100)),
      (snapshot) => {
        const list: AttendingSession[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            sellerId: String(data.sellerId || d.id),
            startTime: typeof data.startTime === 'number' ? data.startTime : Date.now(),
          };
        });
        list.sort((a, b) => a.startTime - b.startTime);
        setAttendingList(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, attendingPath);
      }
    );

    const pausedPath = `${storePath}/paused`;
    const unsubPaused = onSnapshot(
      query(collection(db, 'stores', activeStoreId, 'paused'), where('storeId', '==', activeStoreId), limit(100)),
      (snapshot) => {
        const list: PausedSession[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            sellerId: String(data.sellerId || d.id),
            reason: String(data.reason || ''),
            startTime: typeof data.startTime === 'number' ? data.startTime : Date.now(),
          };
        });
        list.sort((a, b) => a.startTime - b.startTime);
        setPausedList(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, pausedPath);
      }
    );

    const historyPath = `${storePath}/history`;
    const unsubHistory = onSnapshot(
      query(collection(db, 'stores', activeStoreId, 'history'), where('storeId', '==', activeStoreId), limit(500)),
      (snapshot) => {
        const list: AttendanceRecord[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id || d.id),
            sellerId: String(data.sellerId || ''),
            sellerName: String(data.sellerName || 'Vendedor'),
            startTime: typeof data.startTime === 'number' ? data.startTime : 0,
            endTime: typeof data.endTime === 'number' ? data.endTime : 0,
            durationSec: typeof data.durationSec === 'number' ? data.durationSec : 0,
            sold: Boolean(data.sold),
            value: typeof data.value === 'number' ? data.value : 0,
            items: typeof data.items === 'number' ? data.items : 0,
            lossReason: typeof data.lossReason === 'string' ? data.lossReason : null,
          };
        });
        list.sort((a, b) => b.endTime - a.endTime);
        setHistory(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, historyPath);
      }
    );

    const pauseHistoryPath = `${storePath}/pauseHistory`;
    const unsubPauseHistory = onSnapshot(
      query(collection(db, 'stores', activeStoreId, 'pauseHistory'), where('storeId', '==', activeStoreId), limit(500)),
      (snapshot) => {
        const list: PauseRecord[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id || d.id),
            sellerId: String(data.sellerId || ''),
            sellerName: String(data.sellerName || 'Vendedor'),
            reason: String(data.reason || ''),
            startTime: typeof data.startTime === 'number' ? data.startTime : 0,
            endTime: typeof data.endTime === 'number' ? data.endTime : 0,
            durationSec: typeof data.durationSec === 'number' ? data.durationSec : 0,
          };
        });
        list.sort((a, b) => b.endTime - a.endTime);
        setPauseHistory(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, pauseHistoryPath);
      }
    );

    const availableHistoryPath = `${storePath}/availableHistory`;
    const unsubAvailableHistory = onSnapshot(
      query(
        collection(db, 'stores', activeStoreId, 'availableHistory'),
        where('storeId', '==', activeStoreId),
        limit(500)
      ),
      (snapshot) => {
        const list: AvailableRecord[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id || d.id),
            sellerId: String(data.sellerId || ''),
            sellerName: String(data.sellerName || 'Vendedor'),
            startTime: typeof data.startTime === 'number' ? data.startTime : 0,
            endTime: typeof data.endTime === 'number' ? data.endTime : 0,
            durationSec: typeof data.durationSec === 'number' ? data.durationSec : 0,
            exitReason:
              data.exitReason === 'OFFLINE' ||
              data.exitReason === 'PAUSE' ||
              data.exitReason === 'ATTENDANCE'
                ? data.exitReason
                : 'OFFLINE',
          };
        });
        list.sort((a, b) => b.endTime - a.endTime);
        setAvailableHistory(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, availableHistoryPath);
      }
    );

    return () => {
      unsubStore();
      unsubSellers();
      unsubQueue();
      unsubAttending();
      unsubPaused();
      unsubHistory();
      unsubPauseHistory();
      unsubAvailableHistory();
    };
  }, [authReady, user, activeStoreId, storeReady]);

  // Load Store Members when Settings modal opens (quota-efficient on-demand read)
  const isStoreOwner = Boolean(user && storeOwnerId && user.uid === storeOwnerId);

  const loadStoreMembers = useCallback(async () => {
    if (!activeStoreId || !isStoreOwner) {
      setStoreMembers([]);
      return;
    }
    const membersPath = `stores/${activeStoreId}/members`;
    try {
      const snap = await getDocs(
        query(
          collection(db, 'stores', activeStoreId, 'members'),
          where('storeId', '==', activeStoreId),
          limit(50)
        )
      );
      setStoreMembers(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            uid: String(data.uid || d.id),
            storeId: String(data.storeId || activeStoreId),
            role: data.role === 'manager' ? 'manager' : 'operator',
            addedBy: String(data.addedBy || ''),
          };
        })
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, membersPath);
    }
  }, [activeStoreId, isStoreOwner]);

  useEffect(() => {
    if (activeView === 'dashboard' && isStoreOwner) {
      void loadStoreMembers();
    }
  }, [activeView, isStoreOwner, loadStoreMembers]);

  const getSellerById = (id: string) => allSellers.find((s) => s.id === id);

  const offlineSellers = useMemo(() => {
    const attendingIds = new Set(attendingList.map((a) => a.sellerId));
    const availableIds = new Set(availableQueue.map((q) => q.sellerId));
    const pausedIds = new Set(pausedList.map((p) => p.sellerId));
    return allSellers.filter(
      (s) => !attendingIds.has(s.id) && !availableIds.has(s.id) && !pausedIds.has(s.id)
    );
  }, [allSellers, availableQueue, attendingList, pausedList]);

  const stats: DailyStats = useMemo(() => {
    const total = history.length;
    const sales = history.filter((h) => h.sold);
    const totalSalesCount = sales.length;
    const totalRevenue = sales.reduce((acc, curr) => acc + (curr.value || 0), 0);
    const totalItemsSold = sales.reduce((acc, curr) => acc + (curr.items || 0), 0);
    const totalGoal = allSellers.reduce(
      (acc, seller) => acc + (typeof seller.goalValue === 'number' ? seller.goalValue : 0),
      0
    );
    const goalProgressPct = totalGoal > 0 ? Math.round((totalRevenue / totalGoal) * 100) : 0;
    const conversionRate = total > 0 ? Math.round((totalSalesCount / total) * 100) : 0;
    const averageTicket = totalSalesCount > 0 ? totalRevenue / totalSalesCount : 0;
    const itemsPerSale = totalSalesCount > 0 ? totalItemsSold / totalSalesCount : 0;

    return {
      total,
      totalSalesCount,
      totalLossesCount: total - totalSalesCount,
      totalRevenue,
      totalItemsSold,
      totalGoal,
      goalProgressPct,
      conversionRate,
      averageTicket,
      itemsPerSale,
    };
  }, [history, allSellers]);

  const timerAnalytics: TimerAnalytics = useMemo(() => {
    const perSeller = allSellers.map((seller) => {
      const sellerAttends = history.filter((h) => h.sellerId === seller.id);
      const completedAttendSec = sellerAttends.reduce((acc, h) => acc + (h.durationSec || 0), 0);

      const activeAttend = attendingList.find((a) => a.sellerId === seller.id);
      const activeAttendSec = activeAttend
        ? Math.max(0, Math.floor((now - activeAttend.startTime) / 1000))
        : 0;

      const totalAttendSec = completedAttendSec + activeAttendSec;

      const tmaSec =
        sellerAttends.length > 0
          ? Math.round(completedAttendSec / sellerAttends.length)
          : activeAttendSec;

      const salesAttends = sellerAttends.filter((h) => h.sold);
      const lossAttends = sellerAttends.filter((h) => !h.sold);
      const salesCount = salesAttends.length;
      const lossesCount = lossAttends.length;
      const conversionRate =
        sellerAttends.length > 0 ? Math.round((salesCount / sellerAttends.length) * 100) : 0;
      const revenue = salesAttends.reduce((acc, h) => acc + (h.value || 0), 0);
      const itemsSold = salesAttends.reduce((acc, h) => acc + (h.items || 0), 0);
      const averageTicket = salesCount > 0 ? revenue / salesCount : 0;
      const itemsPerSale = salesCount > 0 ? itemsSold / salesCount : 0;
      const goalValue = typeof seller.goalValue === 'number' ? seller.goalValue : 0;
      const goalProgressPct = goalValue > 0 ? Math.round((revenue / goalValue) * 100) : 0;

      const tmaSalesSec =
        salesAttends.length > 0
          ? Math.round(
              salesAttends.reduce((acc, h) => acc + (h.durationSec || 0), 0) / salesAttends.length
            )
          : 0;
      const tmaLossSec =
        lossAttends.length > 0
          ? Math.round(
              lossAttends.reduce((acc, h) => acc + (h.durationSec || 0), 0) / lossAttends.length
            )
          : 0;

      const sellerLossMap: Record<string, number> = {};
      lossAttends.forEach((h) => {
        const key = (h.lossReason || 'Não especificado').trim() || 'Não especificado';
        sellerLossMap[key] = (sellerLossMap[key] || 0) + 1;
      });
      const sellerLossReasons: LossReasonBreakdown[] = Object.entries(sellerLossMap)
        .map(([reason, count]) => ({
          reason,
          count,
          pct: lossesCount > 0 ? Math.round((count / lossesCount) * 100) : 0,
        }))
        .sort((a, b) => b.count - a.count);

      const sellerAvailRecords = availableHistory.filter((a) => a.sellerId === seller.id);
      const completedAvailSec = sellerAvailRecords.reduce((acc, a) => acc + (a.durationSec || 0), 0);
      const activeAvail = availableQueue.find((q) => q.sellerId === seller.id);
      const activeAvailSec = activeAvail
        ? Math.max(0, Math.floor((now - activeAvail.joinedAt) / 1000))
        : 0;
      const totalAvailableSec = completedAvailSec + activeAvailSec;
      const workedFloorSec = totalAttendSec + totalAvailableSec;

      const sellerPauseRecords = pauseHistory.filter((p) => p.sellerId === seller.id);
      const completedPauseSec = sellerPauseRecords.reduce((acc, p) => acc + (p.durationSec || 0), 0);
      const activePause = pausedList.find((p) => p.sellerId === seller.id);
      const activePauseSec = activePause
        ? Math.max(0, Math.floor((now - activePause.startTime) / 1000))
        : 0;
      const totalPauseSec = completedPauseSec + activePauseSec;
      const pauseCount = sellerPauseRecords.length + (activePause ? 1 : 0);

      const totalLoggedSec = totalAttendSec + totalAvailableSec + totalPauseSec;

      const attendPct = totalLoggedSec > 0 ? Math.round((totalAttendSec / totalLoggedSec) * 100) : 0;
      const availablePct =
        totalLoggedSec > 0 ? Math.round((totalAvailableSec / totalLoggedSec) * 100) : 0;
      const pausePct = totalLoggedSec > 0 ? Math.round((totalPauseSec / totalLoggedSec) * 100) : 0;
      const shiftEfficiencyPct =
        totalLoggedSec > 0 ? Math.round((workedFloorSec / totalLoggedSec) * 100) : 0;

      let currentStatus = 'Offline';
      if (activeAttend) currentStatus = 'Em Atendimento';
      else if (activePause) currentStatus = `Pausa: ${activePause.reason}`;
      else if (activeAvail) currentStatus = 'Disponível';

      return {
        seller,
        currentStatus,
        goalValue,
        revenue,
        goalProgressPct,
        attendCount: sellerAttends.length,
        salesCount,
        lossesCount,
        conversionRate,
        itemsSold,
        averageTicket,
        itemsPerSale,
        totalAttendSec,
        tmaSec,
        tmaSalesSec,
        tmaLossSec,
        totalAvailableSec,
        workedFloorSec,
        totalPauseSec,
        pauseCount,
        totalLoggedSec,
        attendPct,
        availablePct,
        pausePct,
        shiftEfficiencyPct,
        lossReasons: sellerLossReasons,
      };
    });

    const storeTotalAttendSec = perSeller.reduce((acc, s) => acc + s.totalAttendSec, 0);
    const storeTotalAvailableSec = perSeller.reduce((acc, s) => acc + s.totalAvailableSec, 0);
    const storeWorkedFloorSec = storeTotalAttendSec + storeTotalAvailableSec;
    const storeTotalPauseSec = perSeller.reduce((acc, s) => acc + s.totalPauseSec, 0);
    const storeTotalLoggedSec = storeWorkedFloorSec + storeTotalPauseSec;
    const storeEfficiencyPct =
      storeTotalLoggedSec > 0 ? Math.round((storeWorkedFloorSec / storeTotalLoggedSec) * 100) : 0;

    const completedHistoryTotalSec = history.reduce((acc, h) => acc + (h.durationSec || 0), 0);
    const storeTmaSec =
      history.length > 0 ? Math.round(completedHistoryTotalSec / history.length) : 0;
    const storeSales = history.filter((h) => h.sold);
    const storeLosses = history.filter((h) => !h.sold);
    const storeTmaSalesSec =
      storeSales.length > 0
        ? Math.round(storeSales.reduce((acc, h) => acc + (h.durationSec || 0), 0) / storeSales.length)
        : 0;
    const storeTmaLossSec =
      storeLosses.length > 0
        ? Math.round(storeLosses.reduce((acc, h) => acc + (h.durationSec || 0), 0) / storeLosses.length)
        : 0;

    const pauseByReasonMap: Record<string, PauseReasonSummary> = {};
    pauseHistory.forEach((p) => {
      if (!pauseByReasonMap[p.reason]) {
        pauseByReasonMap[p.reason] = { reason: p.reason, count: 0, totalSec: 0 };
      }
      pauseByReasonMap[p.reason].count += 1;
      pauseByReasonMap[p.reason].totalSec += p.durationSec || 0;
    });
    pausedList.forEach((p) => {
      const elapsed = Math.max(0, Math.floor((now - p.startTime) / 1000));
      if (!pauseByReasonMap[p.reason]) {
        pauseByReasonMap[p.reason] = { reason: p.reason, count: 0, totalSec: 0 };
      }
      pauseByReasonMap[p.reason].count += 1;
      pauseByReasonMap[p.reason].totalSec += elapsed;
    });

    const pauseByReason = Object.values(pauseByReasonMap).sort((a, b) => b.totalSec - a.totalSec);

    const storeLossMap: Record<string, number> = {};
    storeLosses.forEach((h) => {
      const key = (h.lossReason || 'Não especificado').trim() || 'Não especificado';
      storeLossMap[key] = (storeLossMap[key] || 0) + 1;
    });
    const lossByReason: LossReasonBreakdown[] = Object.entries(storeLossMap)
      .map(([reason, count]) => ({
        reason,
        count,
        pct: storeLosses.length > 0 ? Math.round((count / storeLosses.length) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    return {
      perSeller,
      storeTotalAttendSec,
      storeTotalAvailableSec,
      storeWorkedFloorSec,
      storeTotalPauseSec,
      storeTotalLoggedSec,
      storeEfficiencyPct,
      storeTmaSec,
      storeTmaSalesSec,
      storeTmaLossSec,
      pauseByReason,
      lossByReason,
    };
  }, [allSellers, history, attendingList, availableHistory, availableQueue, pauseHistory, pausedList, now]);

  // Helper para criar registro de saída da fila de disponíveis em um WriteBatch
  const addAvailableExitToBatch = (
    batch: ReturnType<typeof writeBatch>,
    sellerId: string,
    exitReason: AvailableRecord['exitReason'],
    timestamp: number
  ) => {
    if (!activeStoreId) return;
    const queueEntry = availableQueue.find((q) => q.sellerId === sellerId);
    if (!queueEntry) return;

    const safeEnd = Math.max(queueEntry.joinedAt, timestamp);
    const durationSec = Math.max(1, Math.floor((safeEnd - queueEntry.joinedAt) / 1000));
    const seller = getSellerById(sellerId);
    const recordId = sanitizeEntityId(`avail_${safeEnd}_${sellerId}`, 'avail');

    batch.set(doc(db, 'stores', activeStoreId, 'availableHistory', recordId), {
      id: recordId,
      storeId: activeStoreId,
      sellerId,
      sellerName: clampString(
        seller ? seller.name : 'Vendedor',
        BLUEPRINT_LIMITS.SELLER_NAME_MAX,
        'Vendedor'
      ),
      startTime: queueEntry.joinedAt,
      endTime: safeEnd,
      durationSec,
      exitReason,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  };

  // Helper para criar registro de saída de pausa em um WriteBatch
  const addPauseExitToBatch = (
    batch: ReturnType<typeof writeBatch>,
    sellerId: string,
    timestamp: number
  ) => {
    if (!activeStoreId) return;
    const pauseEntry = pausedList.find((p) => p.sellerId === sellerId);
    if (!pauseEntry) return;

    const safeEnd = Math.max(pauseEntry.startTime, timestamp);
    const durationSec = Math.max(1, Math.floor((safeEnd - pauseEntry.startTime) / 1000));
    const seller = getSellerById(sellerId);
    const recordId = sanitizeEntityId(`pause_${safeEnd}_${sellerId}`, 'pause');

    batch.set(doc(db, 'stores', activeStoreId, 'pauseHistory', recordId), {
      id: recordId,
      storeId: activeStoreId,
      sellerId,
      sellerName: clampString(
        seller ? seller.name : 'Vendedor',
        BLUEPRINT_LIMITS.SELLER_NAME_MAX,
        'Vendedor'
      ),
      reason: clampString(pauseEntry.reason, BLUEPRINT_LIMITS.PAUSE_REASON_MAX, 'Pausa'),
      startTime: pauseEntry.startTime,
      endTime: safeEnd,
      durationSec,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  };

  const handleEnterQueue = async (sellerId: string) => {
    if (!activeStoreId || availableQueue.some((q) => q.sellerId === sellerId)) return;
    const queuePath = `stores/${activeStoreId}/queue/${sellerId}`;
    try {
      await setDoc(doc(db, 'stores', activeStoreId, 'queue', sellerId), {
        sellerId,
        storeId: activeStoreId,
        joinedAt: Date.now(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, queuePath);
    }
  };

  const handleGoOffline = async (sellerId: string) => {
    if (!activeStoreId) return;
    const timestamp = Date.now();
    const batch = writeBatch(db);
    addAvailableExitToBatch(batch, sellerId, 'OFFLINE', timestamp);
    batch.delete(doc(db, 'stores', activeStoreId, 'queue', sellerId));
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `stores/${activeStoreId}/queue/${sellerId}`);
    }
  };

  const handleStartPause = async (sellerId: string, reason: string) => {
    if (!activeStoreId) return;
    const timestamp = Date.now();
    const safeReason = clampString(reason, BLUEPRINT_LIMITS.PAUSE_REASON_MAX, 'Pausa');
    const batch = writeBatch(db);
    addAvailableExitToBatch(batch, sellerId, 'PAUSE', timestamp);
    batch.delete(doc(db, 'stores', activeStoreId, 'queue', sellerId));
    batch.set(doc(db, 'stores', activeStoreId, 'paused', sellerId), {
      sellerId,
      storeId: activeStoreId,
      reason: safeReason,
      startTime: timestamp,
      updatedAt: serverTimestamp(),
    });
    setPausingSellerId(null);
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `stores/${activeStoreId}/paused/${sellerId}`);
    }
  };

  const handleResumeFromPause = async (sellerId: string) => {
    if (!activeStoreId) return;
    const timestamp = Date.now();
    const batch = writeBatch(db);
    addPauseExitToBatch(batch, sellerId, timestamp);
    batch.delete(doc(db, 'stores', activeStoreId, 'paused', sellerId));
    batch.set(doc(db, 'stores', activeStoreId, 'queue', sellerId), {
      sellerId,
      storeId: activeStoreId,
      joinedAt: timestamp,
      updatedAt: serverTimestamp(),
    });
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `stores/${activeStoreId}/queue/${sellerId}`);
    }
  };

  const handlePauseToOffline = async (sellerId: string) => {
    if (!activeStoreId) return;
    const timestamp = Date.now();
    const batch = writeBatch(db);
    addPauseExitToBatch(batch, sellerId, timestamp);
    batch.delete(doc(db, 'stores', activeStoreId, 'paused', sellerId));
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `stores/${activeStoreId}/paused/${sellerId}`);
    }
  };

  const handleStartAttendance = async (sellerId: string) => {
    if (!activeStoreId || attendingList.some((a) => a.sellerId === sellerId)) return;
    const timestamp = Date.now();
    const batch = writeBatch(db);
    addAvailableExitToBatch(batch, sellerId, 'ATTENDANCE', timestamp);
    batch.delete(doc(db, 'stores', activeStoreId, 'queue', sellerId));
    batch.set(doc(db, 'stores', activeStoreId, 'attending', sellerId), {
      sellerId,
      storeId: activeStoreId,
      startTime: timestamp,
      updatedAt: serverTimestamp(),
    });
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.WRITE,
        `stores/${activeStoreId}/attending/${sellerId}`
      );
    }
  };

  const handleConfirmFinish = async (payload: {
    outcomeType: OutcomeType;
    saleValue: number;
    saleItems: number;
    lossReason: string | null;
  }) => {
    if (!finishingSession || !activeStoreId) return;

    const session = finishingSession;
    const endTime = Math.max(session.startTime, Date.now());
    const durationSec = Math.max(1, Math.floor((endTime - session.startTime) / 1000));
    const seller = getSellerById(session.sellerId);
    const recordId = sanitizeEntityId(`att_${endTime}_${session.sellerId}`, 'att');

    const batch = writeBatch(db);
    batch.set(doc(db, 'stores', activeStoreId, 'history', recordId), {
      id: recordId,
      storeId: activeStoreId,
      sellerId: session.sellerId,
      sellerName: clampString(
        seller ? seller.name : 'Vendedor',
        BLUEPRINT_LIMITS.SELLER_NAME_MAX,
        'Vendedor'
      ),
      startTime: session.startTime,
      endTime,
      durationSec,
      sold: payload.outcomeType === 'SALE',
      value: Math.max(0, Number.isFinite(payload.saleValue) ? payload.saleValue : 0),
      items: Math.max(0, Number.isFinite(payload.saleItems) ? payload.saleItems : 0),
      lossReason: payload.lossReason
        ? clampString(payload.lossReason, BLUEPRINT_LIMITS.LOSS_REASON_MAX)
        : null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.delete(doc(db, 'stores', activeStoreId, 'attending', session.sellerId));
    batch.set(doc(db, 'stores', activeStoreId, 'queue', session.sellerId), {
      sellerId: session.sellerId,
      storeId: activeStoreId,
      joinedAt: endTime,
      updatedAt: serverTimestamp(),
    });

    setFinishingSession(null);
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `stores/${activeStoreId}/history/${recordId}`);
    }
  };

  const handleAddSeller = async (trimmedName: string, goalValue = 0) => {
    if (!activeStoreId) return;
    const safeName = clampString(trimmedName, BLUEPRINT_LIMITS.SELLER_NAME_MAX);
    if (!safeName) return;

    const safeGoal =
      Number.isFinite(goalValue) && goalValue >= 0
        ? Math.min(100000000, Math.round(goalValue * 100) / 100)
        : 0;
    const nextLetter = String.fromCharCode(65 + (allSellers.length % 26));
    const maxOrder = allSellers.reduce((max, s) => Math.max(max, s.orderIndex ?? 0), -1);
    const sellerId = sanitizeEntityId(`v_${Date.now()}`, 'v');

    try {
      await setDoc(doc(db, 'stores', activeStoreId, 'sellers', sellerId), {
        id: sellerId,
        storeId: activeStoreId,
        name: safeName,
        shortName: clampString(
          safeName.split(' ')[0] || safeName,
          BLUEPRINT_LIMITS.SELLER_SHORT_NAME_MAX,
          safeName
        ),
        code: nextLetter,
        color: SELLER_BADGE_COLORS[allSellers.length % SELLER_BADGE_COLORS.length],
        orderIndex: maxOrder + 1,
        goalValue: safeGoal,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `stores/${activeStoreId}/sellers/${sellerId}`);
    }
  };

  const handleEditSeller = async (sellerId: string, trimmedName: string, goalValue = 0) => {
    if (!activeStoreId) return;
    const safeName = clampString(trimmedName, BLUEPRINT_LIMITS.SELLER_NAME_MAX);
    if (!safeName) return;

    const safeGoal =
      Number.isFinite(goalValue) && goalValue >= 0
        ? Math.min(100000000, Math.round(goalValue * 100) / 100)
        : 0;
    const existingSeller = getSellerById(sellerId);
    const nameChanged = !existingSeller || existingSeller.name !== safeName;

    const safeShort = clampString(
      safeName.split(' ')[0] || safeName,
      BLUEPRINT_LIMITS.SELLER_SHORT_NAME_MAX,
      safeName
    );

    const refsToUpdate: Array<{ col: 'history' | 'pauseHistory' | 'availableHistory'; id: string }> =
      [];

    if (nameChanged) {
      history.forEach((h) => {
        if (h.sellerId === sellerId) refsToUpdate.push({ col: 'history', id: h.id });
      });
      pauseHistory.forEach((p) => {
        if (p.sellerId === sellerId) refsToUpdate.push({ col: 'pauseHistory', id: p.id });
      });
      availableHistory.forEach((a) => {
        if (a.sellerId === sellerId) refsToUpdate.push({ col: 'availableHistory', id: a.id });
      });
    }

    let batch = writeBatch(db);
    let opCount = 0;

    batch.update(doc(db, 'stores', activeStoreId, 'sellers', sellerId), {
      name: safeName,
      shortName: safeShort,
      goalValue: safeGoal,
      updatedAt: serverTimestamp(),
    });
    opCount += 1;

    const batches: Array<ReturnType<typeof writeBatch>> = [batch];
    for (const item of refsToUpdate) {
      if (opCount >= 400) {
        batch = writeBatch(db);
        batches.push(batch);
        opCount = 0;
      }
      batch.update(doc(db, 'stores', activeStoreId, item.col, item.id), {
        sellerName: safeName,
        updatedAt: serverTimestamp(),
      });
      opCount += 1;
    }

    try {
      for (const b of batches) {
        await b.commit();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `stores/${activeStoreId}/sellers/${sellerId}`);
    }
  };

  const handleRemoveSeller = async (sellerId: string) => {
    if (!activeStoreId) return;
    const batch = writeBatch(db);
    batch.delete(doc(db, 'stores', activeStoreId, 'sellers', sellerId));
    batch.delete(doc(db, 'stores', activeStoreId, 'queue', sellerId));
    batch.delete(doc(db, 'stores', activeStoreId, 'attending', sellerId));
    batch.delete(doc(db, 'stores', activeStoreId, 'paused', sellerId));
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `stores/${activeStoreId}/sellers/${sellerId}`);
    }
  };

  const handleAddPauseType = async (pauseName: string) => {
    if (!activeStoreId) return;
    const cleaned = clampString(pauseName, BLUEPRINT_LIMITS.PAUSE_REASON_MAX);
    if (!cleaned || pauseTypes.includes(cleaned)) return;
    const nextList = sanitizeStringArray(
      [...pauseTypes, cleaned],
      BLUEPRINT_LIMITS.PAUSE_TYPES_MAX_ITEMS,
      BLUEPRINT_LIMITS.PAUSE_REASON_MAX
    );
    try {
      await updateDoc(doc(db, 'stores', activeStoreId), {
        pauseTypes: nextList,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `stores/${activeStoreId}`);
    }
  };

  const handleEditPauseType = async (oldName: string, newName: string) => {
    if (!activeStoreId) return;
    const cleaned = clampString(newName, BLUEPRINT_LIMITS.PAUSE_REASON_MAX);
    if (!cleaned || cleaned === oldName) return;
    const mapped = pauseTypes.map((p) => (p === oldName ? cleaned : p));
    const nextList = sanitizeStringArray(
      mapped,
      BLUEPRINT_LIMITS.PAUSE_TYPES_MAX_ITEMS,
      BLUEPRINT_LIMITS.PAUSE_REASON_MAX
    );
    const batch = writeBatch(db);
    batch.update(doc(db, 'stores', activeStoreId), {
      pauseTypes: nextList,
      updatedAt: serverTimestamp(),
    });
    pausedList.forEach((p) => {
      if (p.reason === oldName) {
        batch.update(doc(db, 'stores', activeStoreId, 'paused', p.sellerId), {
          reason: cleaned,
          updatedAt: serverTimestamp(),
        });
      }
    });
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `stores/${activeStoreId}`);
    }
  };

  const handleRemovePauseType = async (pauseName: string) => {
    if (!activeStoreId) return;
    const nextList = pauseTypes.filter((p) => p !== pauseName);
    try {
      await updateDoc(doc(db, 'stores', activeStoreId), {
        pauseTypes: nextList,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `stores/${activeStoreId}`);
    }
  };

  const handleAddLossReason = async (reason: string) => {
    if (!activeStoreId) return;
    const cleaned = clampString(reason, BLUEPRINT_LIMITS.LOSS_REASON_MAX);
    if (!cleaned || lossReasons.includes(cleaned)) return;
    const nextList = sanitizeStringArray(
      [...lossReasons, cleaned],
      BLUEPRINT_LIMITS.LOSS_REASONS_MAX_ITEMS,
      BLUEPRINT_LIMITS.LOSS_REASON_MAX
    );
    try {
      await updateDoc(doc(db, 'stores', activeStoreId), {
        lossReasons: nextList,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `stores/${activeStoreId}`);
    }
  };

  const handleEditLossReason = async (oldReason: string, newReason: string) => {
    if (!activeStoreId) return;
    const cleaned = clampString(newReason, BLUEPRINT_LIMITS.LOSS_REASON_MAX);
    if (!cleaned || cleaned === oldReason) return;
    const mapped = lossReasons.map((r) => (r === oldReason ? cleaned : r));
    const nextList = sanitizeStringArray(
      mapped,
      BLUEPRINT_LIMITS.LOSS_REASONS_MAX_ITEMS,
      BLUEPRINT_LIMITS.LOSS_REASON_MAX
    );
    try {
      await updateDoc(doc(db, 'stores', activeStoreId), {
        lossReasons: nextList,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `stores/${activeStoreId}`);
    }
  };

  const handleRemoveLossReason = async (reason: string) => {
    if (!activeStoreId) return;
    const nextList = lossReasons.filter((r) => r !== reason);
    try {
      await updateDoc(doc(db, 'stores', activeStoreId), {
        lossReasons: nextList,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `stores/${activeStoreId}`);
    }
  };

  const handleUpdateAdminCreds = async (creds: AdminCredentials) => {
    if (!activeStoreId || !isStoreOwner) return;
    const adminUser = clampString(creds.user, BLUEPRINT_LIMITS.ADMIN_CRED_MAX);
    const adminPass = clampString(creds.pass, BLUEPRINT_LIMITS.ADMIN_CRED_MAX);
    if (!adminUser || !adminPass) return;

    try {
      await updateDoc(doc(db, 'stores', activeStoreId), {
        adminUser,
        adminPass,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `stores/${activeStoreId}`);
    }
  };

  const handleUpdateStoreName = async (name: string) => {
    if (!activeStoreId || !isStoreOwner) return;
    const safeName = clampString(name, BLUEPRINT_LIMITS.STORE_NAME_MAX);
    if (!safeName) return;

    try {
      await updateDoc(doc(db, 'stores', activeStoreId), {
        name: safeName,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `stores/${activeStoreId}`);
    }
  };

  const handleAddStoreMember = async (memberUid: string) => {
    if (!activeStoreId || !user || !isStoreOwner || !isValidEntityId(memberUid)) return;
    const memberPath = `stores/${activeStoreId}/members/${memberUid}`;
    try {
      await setDoc(doc(db, 'stores', activeStoreId, 'members', memberUid), {
        uid: memberUid,
        storeId: activeStoreId,
        role: 'operator',
        addedBy: user.uid,
        createdAt: serverTimestamp(),
      });
      await loadStoreMembers();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, memberPath);
    }
  };

  const handleRemoveStoreMember = async (memberUid: string) => {
    if (!activeStoreId || !isStoreOwner || !isValidEntityId(memberUid)) return;
    const memberPath = `stores/${activeStoreId}/members/${memberUid}`;
    try {
      await deleteDoc(doc(db, 'stores', activeStoreId, 'members', memberUid));
      await loadStoreMembers();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, memberPath);
    }
  };

  const handleSwitchStore = async (targetStoreId: string) => {
    if (!user || !isValidEntityId(targetStoreId)) {
      throw new Error('Código da loja inválido.');
    }
    const personalStoreId = sanitizeEntityId(`store_${user.uid}`, 'store');
    if (targetStoreId === personalStoreId) {
      await ensurePersonalStoreExists(user, personalStoreId);
    } else {
      const targetSnap = await getDoc(doc(db, 'stores', targetStoreId));
      if (!targetSnap.exists()) {
        throw new Error('Loja não encontrada.');
      }
    }

    const profilePath = `users/${user.uid}/private/profile`;
    try {
      await updateDoc(doc(db, 'users', user.uid, 'private', 'profile'), {
        activeStoreId: targetStoreId,
        updatedAt: serverTimestamp(),
      });
      setActiveStoreId(targetStoreId);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, profilePath);
    }
  };

  const handleResetDay = async () => {
    if (!activeStoreId) return;
    const refsToDelete = [
      ...availableQueue.map((q) => doc(db, 'stores', activeStoreId, 'queue', q.sellerId)),
      ...attendingList.map((a) => doc(db, 'stores', activeStoreId, 'attending', a.sellerId)),
      ...pausedList.map((p) => doc(db, 'stores', activeStoreId, 'paused', p.sellerId)),
      ...history.map((h) => doc(db, 'stores', activeStoreId, 'history', h.id)),
      ...pauseHistory.map((p) => doc(db, 'stores', activeStoreId, 'pauseHistory', p.id)),
      ...availableHistory.map((a) => doc(db, 'stores', activeStoreId, 'availableHistory', a.id)),
    ];

    setShowResetConfirm(false);
    if (refsToDelete.length === 0) return;

    try {
      for (let i = 0; i < refsToDelete.length; i += 400) {
        const chunk = refsToDelete.slice(i, i + 400);
        const batch = writeBatch(db);
        chunk.forEach((ref) => batch.delete(ref));
        await batch.commit();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `stores/${activeStoreId}`);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  if (!authReady || !user) {
    return <LoginScreen authReady={authReady} />;
  }

  if (!storeReady) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 gap-4 select-none">
        <div className="w-16 h-16 rounded-2xl overflow-hidden border border-emerald-400/40 shadow-lg">
          <img
            src={LOGO_URL}
            alt="TurnFlow"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-top"
          />
        </div>
        <div className="flex items-center gap-2.5 text-emerald-400 font-bold text-base">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Sincronizando TurnFlow na nuvem...</span>
        </div>
      </div>
    );
  }

  if (activeView === 'dashboard') {
    return (
      <DashboardWorkspace
        now={now}
        stats={stats}
        timerAnalytics={timerAnalytics}
        allSellers={allSellers}
        pausedList={pausedList}
        pauseHistory={pauseHistory}
        history={history}
        pauseTypes={pauseTypes}
        lossReasons={lossReasons}
        adminCreds={adminCreds}
        storeId={activeStoreId}
        storeName={storeName}
        userUid={user.uid}
        userEmail={user.email || ''}
        isStoreOwner={isStoreOwner}
        storeMembers={storeMembers}
        onBackToQueue={() => setActiveView('queue')}
        onAddSeller={(name, goalValue) => void handleAddSeller(name, goalValue)}
        onEditSeller={(id, name, goalValue) => void handleEditSeller(id, name, goalValue)}
        onRemoveSeller={(id) => void handleRemoveSeller(id)}
        onAddPauseType={(p) => void handleAddPauseType(p)}
        onEditPauseType={(oldP, newP) => void handleEditPauseType(oldP, newP)}
        onRemovePauseType={(p) => void handleRemovePauseType(p)}
        onAddLossReason={(r) => void handleAddLossReason(r)}
        onEditLossReason={(oldR, newR) => void handleEditLossReason(oldR, newR)}
        onRemoveLossReason={(r) => void handleRemoveLossReason(r)}
        onUpdateAdminCreds={(creds) => void handleUpdateAdminCreds(creds)}
        onUpdateStoreName={(name) => void handleUpdateStoreName(name)}
        onAddStoreMember={handleAddStoreMember}
        onRemoveStoreMember={handleRemoveStoreMember}
        onSwitchStore={handleSwitchStore}
      />
    );
  }

  return (
    <div className="h-screen flex flex-col bg-slate-100 text-slate-900 overflow-hidden select-none">
      {/* CABEÇALHO SUPERIOR */}
      <header className="bg-slate-900 text-white px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-md z-10">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl overflow-hidden border border-emerald-400/40 bg-gradient-to-br from-blue-600 to-emerald-500 shadow-md shrink-0">
            <img
              src={LOGO_URL}
              alt="TurnFlow"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-extrabold text-base sm:text-lg tracking-tight leading-none">
                <span className="text-white">Turn</span>
                <span className="text-emerald-400">Flow</span>
              </h1>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-blue-500/20 text-blue-300 border border-blue-500/30 rounded-full">
                <Cloud className="w-3 h-3 text-emerald-400" />
                <span>{storeName}</span>
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5 font-mono">{formatClock(now)}</p>
          </div>
        </div>

        {/* INDICADORES RÁPIDOS DO DIA */}
        <div className="hidden md:flex items-center gap-3 lg:gap-4 bg-slate-800/90 px-4 py-1.5 rounded-2xl border border-slate-700/80">
          <div className="flex items-center gap-2 pr-3 lg:pr-4 border-r border-slate-700">
            <Users className="w-4 h-4 text-blue-400" />
            <div>
              <span className="text-[10px] uppercase text-slate-400 block leading-none">
                Atendimentos
              </span>
              <span className="font-bold text-sm">{stats.total}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 pr-3 lg:pr-4 border-r border-slate-700">
            <ShoppingBag className="w-4 h-4 text-emerald-400" />
            <div>
              <span className="text-[10px] uppercase text-slate-400 block leading-none">
                Vendas
              </span>
              <span className="font-bold text-sm text-emerald-400">{stats.totalSalesCount}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 pr-3 lg:pr-4 border-r border-slate-700">
            <TrendingUp className="w-4 h-4 text-amber-400" />
            <div>
              <span className="text-[10px] uppercase text-slate-400 block leading-none">
                Conversão
              </span>
              <span className="font-bold text-sm text-amber-300">{stats.conversionRate}%</span>
            </div>
          </div>
          <div className="flex items-center gap-2 pr-3 lg:pr-4 border-r border-slate-700">
            <Award className="w-4 h-4 text-purple-400" />
            <div>
              <span className="text-[10px] uppercase text-slate-400 block leading-none">
                Ticket Médio
              </span>
              <span className="font-bold text-sm text-purple-300">
                {formatCurrency(stats.averageTicket)}
              </span>
            </div>
          </div>
          <div
            className="flex items-center gap-2"
            title="P.A. — Peças por Atendimento (média de peças por venda)"
          >
            <Layers className="w-4 h-4 text-cyan-400" />
            <div>
              <span className="text-[10px] uppercase text-slate-400 block leading-none">
                P.A.
              </span>
              <span className="font-bold text-sm text-cyan-300">
                {formatPA(stats.itemsPerSale)}
              </span>
            </div>
          </div>
        </div>

        {/* AÇÕES DO CABEÇALHO */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAdminLoginModal(true)}
            title="Configurações e Relatórios (Acesso Admin)"
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 border border-slate-700 transition cursor-pointer"
          >
            <Settings className="w-4 h-4 text-amber-400" />
            <span>Configurações</span>
          </button>

          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            title="Resetar fila e dados do dia"
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-xl border border-slate-700 transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => void handleSignOut()}
            title="Sair da conta Google"
            className="p-2 bg-slate-800 hover:bg-red-950/60 text-slate-300 hover:text-red-300 rounded-xl border border-slate-700 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* ÁREA CENTRAL DIVIDIDA NA VERTICAL */}
      <main className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 p-3 sm:p-4 overflow-hidden">
        {/* COLUNA ESQUERDA: DISPONÍVEIS */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200/90 flex flex-col overflow-hidden">
          <div className="px-4 py-3 bg-gradient-to-r from-emerald-50 via-teal-50/60 to-white border-b border-emerald-100 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
                <UserCheck className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-extrabold text-slate-800 text-sm sm:text-base leading-tight">
                  Disponíveis (Fila da Vez)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Ordem de chegada para atender o próximo cliente
                </p>
              </div>
            </div>
            <span className="px-2.5 py-0.5 bg-emerald-600 text-white font-extrabold text-xs sm:text-sm rounded-full shadow-sm">
              {availableQueue.length}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 sm:p-3 space-y-2">
            {availableQueue.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                <Users className="w-11 h-11 text-slate-300 mb-2.5" />
                <p className="font-bold text-slate-600 text-sm sm:text-base">
                  Nenhum vendedor disponível
                </p>
                <p className="text-xs text-slate-400 max-w-xs mt-1">
                  Toque em um vendedor no rodapé abaixo assim que ele chegar na loja.
                </p>
              </div>
            ) : (
              availableQueue.map((queueItem, index) => {
                const seller = getSellerById(queueItem.sellerId);
                if (!seller) return null;
                const isFirst = index === 0;
                const joinedHour = queueItem.joinedAt ? formatTimeShort(queueItem.joinedAt) : '';

                return (
                  <div
                    key={seller.id}
                    className={`group relative rounded-xl p-2.5 sm:p-3 transition-all border ${
                      isFirst
                        ? 'bg-gradient-to-r from-emerald-50/90 via-emerald-50/40 to-white border-emerald-400 ring-1 ring-emerald-400/40 shadow-sm'
                        : 'bg-white border-slate-200/90 hover:border-slate-300 hover:shadow-xs'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div
                          className={`w-9 h-9 rounded-xl font-black text-sm flex items-center justify-center shrink-0 shadow-xs ${
                            isFirst
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-100 text-slate-700 border border-slate-200'
                          }`}
                        >
                          {index + 1}º
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="font-extrabold text-slate-900 text-sm sm:text-[15px] leading-snug break-words">
                              {seller.name}
                            </h3>
                            {isFirst && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-extrabold uppercase tracking-wider shrink-0">
                                <Sparkles className="w-2.5 h-2.5" /> Vez
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            {joinedHour && (
                              <span className="text-[11px] font-mono text-slate-400">
                                Fila {joinedHour}
                              </span>
                            )}
                            <span className="text-slate-300 text-[10px]">•</span>
                            <button
                              type="button"
                              onClick={() => setPausingSellerId(seller.id)}
                              title="Colocar vendedor em pausa / ausência"
                              className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-amber-100/90 hover:bg-amber-200 text-amber-900 border border-amber-300/80 text-[11px] font-bold transition cursor-pointer"
                            >
                              <Plus className="w-3 h-3 stroke-[2.5]" />
                              <span>Pausa</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => void handleGoOffline(seller.id)}
                              className="inline-flex items-center gap-0.5 text-[11px] text-slate-400 hover:text-rose-600 font-medium px-1 py-0.5 rounded transition cursor-pointer"
                            >
                              <UserMinus className="w-3 h-3" />
                              <span>Sair</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleStartAttendance(seller.id)}
                        className={`px-3 sm:px-3.5 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm flex items-center gap-1.5 shrink-0 transition active:scale-95 cursor-pointer ${
                          isFirst
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/25'
                            : 'bg-slate-800 hover:bg-slate-900 text-white'
                        }`}
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Atender</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* COLUNA DIREITA: EM ATENDIMENTO */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200/90 flex flex-col overflow-hidden">
          <div className="px-4 py-3 bg-gradient-to-r from-blue-50 via-indigo-50/60 to-white border-b border-blue-100 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-extrabold text-slate-800 text-sm sm:text-base leading-tight">
                    Em Atendimento
                  </h2>
                  {attendingList.length > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[9px] font-extrabold uppercase tracking-wider">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse" />
                      Ao vivo
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  Vendedores atendendo clientes neste momento
                </p>
              </div>
            </div>
            <span className="px-2.5 py-0.5 bg-blue-600 text-white font-extrabold text-xs sm:text-sm rounded-full shadow-sm">
              {attendingList.length}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 sm:p-3 space-y-2">
            {attendingList.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                <Clock className="w-11 h-11 text-slate-300 mb-2.5" />
                <p className="font-bold text-slate-600 text-sm sm:text-base">
                  Nenhum atendimento ativo
                </p>
                <p className="text-xs text-slate-400 max-w-xs mt-1">
                  Quando um cliente entrar na loja, toque em &ldquo;Atender&rdquo; na coluna da
                  esquerda.
                </p>
              </div>
            ) : (
              attendingList.map((session) => {
                const seller = getSellerById(session.sellerId);
                if (!seller) return null;
                const elapsed = formatDuration(session.startTime, now);
                const startHour = formatTimeShort(session.startTime);

                return (
                  <div
                    key={session.sellerId}
                    className="rounded-xl p-2.5 sm:p-3 bg-gradient-to-r from-blue-50/80 via-blue-50/30 to-white border border-blue-200 flex items-center justify-between gap-2.5 shadow-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div
                        className={`w-9 h-9 rounded-xl ${seller.color} text-white font-extrabold text-sm flex items-center justify-center shrink-0 shadow-xs`}
                      >
                        {seller.code}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="font-extrabold text-slate-900 text-sm sm:text-[15px] leading-snug break-words">
                          {seller.name}
                        </h3>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-600 text-white font-mono font-bold text-[11px]">
                            <Clock className="w-3 h-3" />
                            <span>{elapsed}</span>
                          </span>
                          <span className="text-[11px] text-slate-500">Início {startHour}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setFinishingSession(session)}
                      className="px-3 sm:px-3.5 py-2.5 bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 font-extrabold text-xs sm:text-sm rounded-xl shadow-xs flex items-center gap-1.5 shrink-0 transition cursor-pointer"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>Finalizar</span>
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </main>

      {/* FAIXA DE PAUSADOS */}
      {pausedList.length > 0 && (
        <section className="bg-amber-100/95 border-t-2 border-amber-300 px-4 sm:px-6 py-2.5 shrink-0">
          <div className="flex items-center gap-2 mb-2">
            <Coffee className="w-4 h-4 text-amber-800" />
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-900">
              Em Pausa / Ausentes ({pausedList.length})
            </span>
          </div>
          <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
            {pausedList.map((pauseItem) => {
              const seller = getSellerById(pauseItem.sellerId);
              if (!seller) return null;
              const pauseElapsed = formatDuration(pauseItem.startTime, now);

              return (
                <div
                  key={pauseItem.sellerId}
                  className="flex items-center gap-3 px-3.5 py-2 bg-gradient-to-r from-amber-300 to-orange-300 border-2 border-amber-500 rounded-xl shadow-sm shrink-0"
                >
                  <span
                    className={`w-8 h-8 rounded-lg ${seller.color} text-white font-extrabold text-xs flex items-center justify-center shadow-sm`}
                  >
                    {seller.code}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-slate-950 leading-none">
                        {seller.name}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-amber-950/15 text-amber-950 font-mono font-bold text-xs">
                        {pauseElapsed}
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-amber-950 block mt-0.5">
                      {pauseItem.reason}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 pl-2 border-l border-amber-500/50">
                    <button
                      type="button"
                      onClick={() => void handleResumeFromPause(pauseItem.sellerId)}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-lg shadow-sm transition cursor-pointer"
                    >
                      Voltar p/ Fila
                    </button>
                    <button
                      type="button"
                      onClick={() => void handlePauseToOffline(pauseItem.sellerId)}
                      title="Sair para Offline"
                      className="p-1.5 bg-amber-950/10 hover:bg-red-600 hover:text-white text-amber-950 rounded-lg transition cursor-pointer"
                    >
                      <UserMinus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* RODAPÉ OFFLINE */}
      <footer className="bg-slate-900 text-white border-t border-slate-800 px-4 sm:px-6 py-3 shrink-0">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <UserMinus className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
              Vendedores Offline ({offlineSellers.length})
            </span>
          </div>
          <span className="text-[11px] text-slate-400">
            Toque no nome para entrar na fila da vez
          </span>
        </div>

        <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
          {offlineSellers.length === 0 ? (
            <span className="text-xs text-slate-500 italic py-1.5">
              Todos os vendedores cadastrados já estão ativos no turno.
            </span>
          ) : (
            offlineSellers.map((seller) => (
              <button
                key={seller.id}
                type="button"
                onClick={() => void handleEnterQueue(seller.id)}
                className="flex items-center gap-2.5 px-3.5 py-2.5 bg-slate-800 hover:bg-emerald-600/20 hover:border-emerald-500/60 border border-slate-700 rounded-xl transition active:scale-95 shrink-0 cursor-pointer group"
              >
                <span
                  className={`w-7 h-7 rounded-lg ${seller.color} text-white font-bold text-xs flex items-center justify-center`}
                >
                  {seller.code}
                </span>
                <span className="font-bold text-sm text-slate-200 group-hover:text-white">
                  {seller.name}
                </span>
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-700 group-hover:bg-emerald-600 text-slate-300 group-hover:text-white transition">
                  + Entrar
                </span>
              </button>
            ))
          )}
        </div>
      </footer>

      {/* MODAIS */}
      {pausingSellerId && (
        <PauseModal
          seller={getSellerById(pausingSellerId)}
          pauseTypes={pauseTypes}
          onClose={() => setPausingSellerId(null)}
          onSelectReason={(reason) => void handleStartPause(pausingSellerId, reason)}
        />
      )}

      {finishingSession && (
        <FinishModal
          session={finishingSession}
          seller={getSellerById(finishingSession.sellerId)}
          lossReasons={lossReasons}
          now={now}
          onCancel={() => setFinishingSession(null)}
          onConfirm={(payload) => void handleConfirmFinish(payload)}
        />
      )}

      {showAdminLoginModal && (
        <AdminLoginModal
          adminCreds={adminCreds}
          onClose={() => setShowAdminLoginModal(false)}
          onSuccess={() => {
            setShowAdminLoginModal(false);
            setActiveView('dashboard');
          }}
        />
      )}

      {showResetConfirm && (
        <ResetConfirmModal
          onCancel={() => setShowResetConfirm(false)}
          onConfirm={() => void handleResetDay()}
        />
      )}
    </div>
  );
}
