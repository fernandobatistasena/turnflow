import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Clock,
  Coffee,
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
import { FinishModal } from './components/FinishModal';
import { LoginScreen } from './components/LoginScreen';
import { PauseModal } from './components/PauseModal';
import { ResetConfirmModal } from './components/ResetConfirmModal';
import { SettingsModal } from './components/SettingsModal';
import {
  DEFAULT_ADMIN_CREDS,
  INITIAL_LOSS_REASONS,
  INITIAL_PAUSE_TYPES,
  INITIAL_SELLERS,
  SELLER_BADGE_COLORS,
  STORAGE_KEY,
} from './constants';
import {
  AdminCredentials,
  AttendanceRecord,
  AttendingSession,
  AvailableRecord,
  DailyStats,
  OutcomeType,
  PausedSession,
  PauseReasonSummary,
  PauseRecord,
  QueueItem,
  Seller,
  TimerAnalytics,
} from './types';
import { formatClock, formatCurrency, formatDuration, formatTimeShort } from './utils/format';

interface PersistedState {
  allSellers: Seller[];
  lossReasons: string[];
  pauseTypes: string[];
  adminCreds: AdminCredentials;
  availableQueue: QueueItem[];
  attendingList: AttendingSession[];
  pausedList: PausedSession[];
  history: AttendanceRecord[];
  pauseHistory: PauseRecord[];
  availableHistory: AvailableRecord[];
}

function loadInitialState(): PersistedState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<PersistedState>;
      return {
        allSellers: Array.isArray(parsed.allSellers) ? parsed.allSellers : INITIAL_SELLERS,
        lossReasons: Array.isArray(parsed.lossReasons) ? parsed.lossReasons : INITIAL_LOSS_REASONS,
        pauseTypes: Array.isArray(parsed.pauseTypes) ? parsed.pauseTypes : INITIAL_PAUSE_TYPES,
        adminCreds:
          parsed.adminCreds && parsed.adminCreds.user && parsed.adminCreds.pass
            ? parsed.adminCreds
            : DEFAULT_ADMIN_CREDS,
        availableQueue: Array.isArray(parsed.availableQueue) ? parsed.availableQueue : [],
        attendingList: Array.isArray(parsed.attendingList) ? parsed.attendingList : [],
        pausedList: Array.isArray(parsed.pausedList) ? parsed.pausedList : [],
        history: Array.isArray(parsed.history) ? parsed.history : [],
        pauseHistory: Array.isArray(parsed.pauseHistory) ? parsed.pauseHistory : [],
        availableHistory: Array.isArray(parsed.availableHistory) ? parsed.availableHistory : [],
      };
    }
  } catch (error) {
    console.error('Erro ao carregar dados salvos:', error);
  }

  return {
    allSellers: INITIAL_SELLERS,
    lossReasons: INITIAL_LOSS_REASONS,
    pauseTypes: INITIAL_PAUSE_TYPES,
    adminCreds: DEFAULT_ADMIN_CREDS,
    availableQueue: [],
    attendingList: [],
    pausedList: [],
    history: [],
    pauseHistory: [],
    availableHistory: [],
  };
}

export default function App() {
  const initialState = useMemo(() => loadInitialState(), []);

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const [allSellers, setAllSellers] = useState<Seller[]>(initialState.allSellers);
  const [lossReasons, setLossReasons] = useState<string[]>(initialState.lossReasons);
  const [pauseTypes, setPauseTypes] = useState<string[]>(initialState.pauseTypes);
  const [adminCreds, setAdminCreds] = useState<AdminCredentials>(initialState.adminCreds);

  const [availableQueue, setAvailableQueue] = useState<QueueItem[]>(initialState.availableQueue);
  const [attendingList, setAttendingList] = useState<AttendingSession[]>(initialState.attendingList);
  const [pausedList, setPausedList] = useState<PausedSession[]>(initialState.pausedList);
  const [history, setHistory] = useState<AttendanceRecord[]>(initialState.history);
  const [pauseHistory, setPauseHistory] = useState<PauseRecord[]>(initialState.pauseHistory);
  const [availableHistory, setAvailableHistory] = useState<AvailableRecord[]>(
    initialState.availableHistory
  );

  // Modais
  const [pausingSellerId, setPausingSellerId] = useState<string | null>(null);
  const [finishingSession, setFinishingSession] = useState<AttendingSession | null>(null);
  const [showAdminLoginModal, setShowAdminLoginModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // Persistência local
  useEffect(() => {
    try {
      const payload: PersistedState = {
        allSellers,
        lossReasons,
        pauseTypes,
        adminCreds,
        availableQueue,
        attendingList,
        pausedList,
        history,
        pauseHistory,
        availableHistory,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (error) {
      console.error('Erro ao salvar dados:', error);
    }
  }, [
    allSellers,
    lossReasons,
    pauseTypes,
    adminCreds,
    availableQueue,
    attendingList,
    pausedList,
    history,
    pauseHistory,
    availableHistory,
  ]);

  // Relógio ao vivo a cada 1 segundo
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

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
    const conversionRate = total > 0 ? Math.round((totalSalesCount / total) * 100) : 0;
    const averageTicket = totalSalesCount > 0 ? totalRevenue / totalSalesCount : 0;

    return {
      total,
      totalSalesCount,
      totalLossesCount: total - totalSalesCount,
      totalRevenue,
      conversionRate,
      averageTicket,
    };
  }, [history]);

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

      const sellerAvailRecords = availableHistory.filter((a) => a.sellerId === seller.id);
      const completedAvailSec = sellerAvailRecords.reduce((acc, a) => acc + (a.durationSec || 0), 0);
      const activeAvail = availableQueue.find((q) => q.sellerId === seller.id);
      const activeAvailSec = activeAvail
        ? Math.max(0, Math.floor((now - activeAvail.joinedAt) / 1000))
        : 0;
      const totalAvailableSec = completedAvailSec + activeAvailSec;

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

      let currentStatus = 'Offline';
      if (activeAttend) currentStatus = 'Em Atendimento';
      else if (activePause) currentStatus = `Pausa: ${activePause.reason}`;
      else if (activeAvail) currentStatus = 'Disponível';

      return {
        seller,
        currentStatus,
        attendCount: sellerAttends.length,
        totalAttendSec,
        tmaSec,
        tmaSalesSec,
        tmaLossSec,
        totalAvailableSec,
        totalPauseSec,
        pauseCount,
        totalLoggedSec,
        attendPct,
        availablePct,
        pausePct,
      };
    });

    const storeTotalAttendSec = perSeller.reduce((acc, s) => acc + s.totalAttendSec, 0);
    const storeTotalAvailableSec = perSeller.reduce((acc, s) => acc + s.totalAvailableSec, 0);
    const storeTotalPauseSec = perSeller.reduce((acc, s) => acc + s.totalPauseSec, 0);
    const completedHistoryTotalSec = history.reduce((acc, h) => acc + (h.durationSec || 0), 0);
    const storeTmaSec =
      history.length > 0 ? Math.round(completedHistoryTotalSec / history.length) : 0;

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

    return {
      perSeller,
      storeTotalAttendSec,
      storeTotalAvailableSec,
      storeTotalPauseSec,
      storeTmaSec,
      pauseByReason,
    };
  }, [allSellers, history, attendingList, availableHistory, availableQueue, pauseHistory, pausedList, now]);

  // Registro de saída da fila de disponíveis
  const recordAvailableExit = (
    sellerId: string,
    exitReason: AvailableRecord['exitReason'],
    timestamp = Date.now()
  ) => {
    const queueEntry = availableQueue.find((q) => q.sellerId === sellerId);
    if (queueEntry) {
      const durationSec = Math.max(1, Math.floor((timestamp - queueEntry.joinedAt) / 1000));
      const seller = getSellerById(sellerId);
      const record: AvailableRecord = {
        id: `avail_${timestamp}_${sellerId}`,
        sellerId,
        sellerName: seller ? seller.name : 'Vendedor',
        startTime: queueEntry.joinedAt,
        endTime: timestamp,
        durationSec,
        exitReason,
      };
      setAvailableHistory((prev) => [record, ...prev]);
    }
  };

  // Registro de saída de pausa
  const recordPauseExit = (sellerId: string, timestamp = Date.now()) => {
    const pauseEntry = pausedList.find((p) => p.sellerId === sellerId);
    if (pauseEntry) {
      const durationSec = Math.max(1, Math.floor((timestamp - pauseEntry.startTime) / 1000));
      const seller = getSellerById(sellerId);
      const record: PauseRecord = {
        id: `pause_${timestamp}_${sellerId}`,
        sellerId,
        sellerName: seller ? seller.name : 'Vendedor',
        reason: pauseEntry.reason,
        startTime: pauseEntry.startTime,
        endTime: timestamp,
        durationSec,
      };
      setPauseHistory((prev) => [record, ...prev]);
    }
  };

  const handleEnterQueue = (sellerId: string) => {
    setAvailableQueue((prev) => {
      if (prev.some((q) => q.sellerId === sellerId)) return prev;
      return [...prev, { sellerId, joinedAt: Date.now() }];
    });
  };

  const handleGoOffline = (sellerId: string) => {
    recordAvailableExit(sellerId, 'OFFLINE');
    setAvailableQueue((prev) => prev.filter((q) => q.sellerId !== sellerId));
  };

  const handleStartPause = (sellerId: string, reason: string) => {
    const timestamp = Date.now();
    recordAvailableExit(sellerId, 'PAUSE', timestamp);
    setAvailableQueue((prev) => prev.filter((q) => q.sellerId !== sellerId));
    setPausedList((prev) => [
      ...prev.filter((p) => p.sellerId !== sellerId),
      { sellerId, reason, startTime: timestamp },
    ]);
    setPausingSellerId(null);
  };

  const handleResumeFromPause = (sellerId: string) => {
    const timestamp = Date.now();
    recordPauseExit(sellerId, timestamp);
    setPausedList((prev) => prev.filter((p) => p.sellerId !== sellerId));
    setAvailableQueue((prev) => [...prev, { sellerId, joinedAt: timestamp }]);
  };

  const handlePauseToOffline = (sellerId: string) => {
    recordPauseExit(sellerId, Date.now());
    setPausedList((prev) => prev.filter((p) => p.sellerId !== sellerId));
  };

  const handleStartAttendance = (sellerId: string) => {
    const timestamp = Date.now();
    recordAvailableExit(sellerId, 'ATTENDANCE', timestamp);
    setAvailableQueue((prev) => prev.filter((q) => q.sellerId !== sellerId));
    setAttendingList((prev) => {
      if (prev.some((a) => a.sellerId === sellerId)) return prev;
      return [...prev, { sellerId, startTime: timestamp }];
    });
  };

  const handleConfirmFinish = (payload: {
    outcomeType: OutcomeType;
    saleValue: number;
    saleItems: number;
    lossReason: string | null;
  }) => {
    if (!finishingSession) return;

    const endTime = Date.now();
    const durationSec = Math.max(1, Math.floor((endTime - finishingSession.startTime) / 1000));
    const seller = getSellerById(finishingSession.sellerId);

    const record: AttendanceRecord = {
      id: `att_${endTime}`,
      sellerId: finishingSession.sellerId,
      sellerName: seller ? seller.name : 'Vendedor',
      startTime: finishingSession.startTime,
      endTime,
      durationSec,
      sold: payload.outcomeType === 'SALE',
      value: payload.saleValue,
      items: payload.saleItems,
      lossReason: payload.lossReason,
    };

    setHistory((prev) => [record, ...prev]);
    setAttendingList((prev) => prev.filter((item) => item.sellerId !== finishingSession.sellerId));
    setAvailableQueue((prev) => [
      ...prev,
      { sellerId: finishingSession.sellerId, joinedAt: endTime },
    ]);
    setFinishingSession(null);
  };

  const handleAddSeller = (trimmedName: string) => {
    const nextLetter = String.fromCharCode(65 + (allSellers.length % 26));
    const newSeller: Seller = {
      id: `v_${Date.now()}`,
      name: trimmedName,
      shortName: trimmedName.split(' ')[0] || trimmedName,
      code: nextLetter,
      color: SELLER_BADGE_COLORS[allSellers.length % SELLER_BADGE_COLORS.length],
    };

    setAllSellers((prev) => [...prev, newSeller]);
  };

  const handleEditSeller = (sellerId: string, trimmedName: string) => {
    setAllSellers((prev) =>
      prev.map((s) =>
        s.id === sellerId
          ? {
              ...s,
              name: trimmedName,
              shortName: trimmedName.split(' ')[0] || trimmedName,
            }
          : s
      )
    );
    setHistory((prev) =>
      prev.map((h) => (h.sellerId === sellerId ? { ...h, sellerName: trimmedName } : h))
    );
    setPauseHistory((prev) =>
      prev.map((p) => (p.sellerId === sellerId ? { ...p, sellerName: trimmedName } : p))
    );
    setAvailableHistory((prev) =>
      prev.map((a) => (a.sellerId === sellerId ? { ...a, sellerName: trimmedName } : a))
    );
  };

  const handleRemoveSeller = (sellerId: string) => {
    setAllSellers((prev) => prev.filter((s) => s.id !== sellerId));
    setAvailableQueue((prev) => prev.filter((q) => q.sellerId !== sellerId));
    setAttendingList((prev) => prev.filter((a) => a.sellerId !== sellerId));
    setPausedList((prev) => prev.filter((p) => p.sellerId !== sellerId));
  };

  const handleAddPauseType = (pauseName: string) => {
    setPauseTypes((prev) => (prev.includes(pauseName) ? prev : [...prev, pauseName]));
  };

  const handleRemovePauseType = (pauseName: string) => {
    setPauseTypes((prev) => prev.filter((p) => p !== pauseName));
  };

  const handleAddLossReason = (reason: string) => {
    setLossReasons((prev) => (prev.includes(reason) ? prev : [...prev, reason]));
  };

  const handleRemoveLossReason = (reason: string) => {
    setLossReasons((prev) => prev.filter((r) => r !== reason));
  };

  const handleResetDay = () => {
    setAvailableQueue([]);
    setAttendingList([]);
    setPausedList([]);
    setHistory([]);
    setPauseHistory([]);
    setAvailableHistory([]);
    setShowResetConfirm(false);
  };

  if (!isAuthenticated) {
    return <LoginScreen onSuccess={() => setIsAuthenticated(true)} />;
  }

  return (
    <div className="h-screen flex flex-col bg-slate-100 text-slate-900 overflow-hidden select-none">
      {/* CABEÇALHO SUPERIOR */}
      <header className="bg-slate-900 text-white px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-md z-10">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl overflow-hidden border border-emerald-400/40 bg-gradient-to-br from-blue-600 to-emerald-500 shadow-md shrink-0">
            <img
              src="/assets/aistudio/05_b2f866d7.jpeg"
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
              <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-blue-500/20 text-blue-300 border border-blue-500/30 rounded-full">
                Loja Matriz
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5 font-mono">{formatClock(now)}</p>
          </div>
        </div>

        {/* INDICADORES RÁPIDOS DO DIA */}
        <div className="hidden md:flex items-center gap-4 bg-slate-800/90 px-4 py-1.5 rounded-2xl border border-slate-700/80">
          <div className="flex items-center gap-2 pr-4 border-r border-slate-700">
            <Users className="w-4 h-4 text-blue-400" />
            <div>
              <span className="text-[10px] uppercase text-slate-400 block leading-none">
                Atendimentos
              </span>
              <span className="font-bold text-sm">{stats.total}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 pr-4 border-r border-slate-700">
            <ShoppingBag className="w-4 h-4 text-emerald-400" />
            <div>
              <span className="text-[10px] uppercase text-slate-400 block leading-none">
                Vendas
              </span>
              <span className="font-bold text-sm text-emerald-400">{stats.totalSalesCount}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 pr-4 border-r border-slate-700">
            <TrendingUp className="w-4 h-4 text-amber-400" />
            <div>
              <span className="text-[10px] uppercase text-slate-400 block leading-none">
                Conversão
              </span>
              <span className="font-bold text-sm text-amber-300">{stats.conversionRate}%</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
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
            onClick={() => setIsAuthenticated(false)}
            title="Bloquear tela / Sair"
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
                              onClick={() => handleGoOffline(seller.id)}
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
                        onClick={() => handleStartAttendance(seller.id)}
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
                      onClick={() => handleResumeFromPause(pauseItem.sellerId)}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-lg shadow-sm transition cursor-pointer"
                    >
                      Voltar p/ Fila
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePauseToOffline(pauseItem.sellerId)}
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
                onClick={() => handleEnterQueue(seller.id)}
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
          onSelectReason={(reason) => handleStartPause(pausingSellerId, reason)}
        />
      )}

      {finishingSession && (
        <FinishModal
          session={finishingSession}
          seller={getSellerById(finishingSession.sellerId)}
          lossReasons={lossReasons}
          now={now}
          onCancel={() => setFinishingSession(null)}
          onConfirm={handleConfirmFinish}
        />
      )}

      {showAdminLoginModal && (
        <AdminLoginModal
          adminCreds={adminCreds}
          onClose={() => setShowAdminLoginModal(false)}
          onSuccess={() => {
            setShowAdminLoginModal(false);
            setShowSettingsModal(true);
          }}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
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
          onClose={() => setShowSettingsModal(false)}
          onAddSeller={handleAddSeller}
          onEditSeller={handleEditSeller}
          onRemoveSeller={handleRemoveSeller}
          onAddPauseType={handleAddPauseType}
          onRemovePauseType={handleRemovePauseType}
          onAddLossReason={handleAddLossReason}
          onRemoveLossReason={handleRemoveLossReason}
          onUpdateAdminCreds={setAdminCreds}
        />
      )}

      {showResetConfirm && (
        <ResetConfirmModal
          onCancel={() => setShowResetConfirm(false)}
          onConfirm={handleResetDay}
        />
      )}
    </div>
  );
}
