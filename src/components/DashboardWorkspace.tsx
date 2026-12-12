import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
  Cloud,
  Coffee,
  Copy,
  Layers,
  Package,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Target,
  Trash2,
  TrendingUp,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { LOGO_URL } from '../constants';
import {
  AdminCredentials,
  AttendanceRecord,
  DailyStats,
  PausedSession,
  PauseRecord,
  Seller,
  StoreMember,
  TimerAnalytics,
} from '../types';
import {
  formatClock,
  formatCurrency,
  formatHoursMinutes,
  formatPA,
  formatSecondsHuman,
  formatTimeShort,
} from '../utils/format';
import { BLUEPRINT_LIMITS, isValidEntityId } from '../utils/validation';

export type WorkspaceSection =
  | 'overview'
  | 'shifts'
  | 'sellers'
  | 'pauses'
  | 'lossReasons'
  | 'security'
  | 'cloud';

interface DashboardWorkspaceProps {
  now: number;
  stats: DailyStats;
  timerAnalytics: TimerAnalytics;
  allSellers: Seller[];
  pausedList: PausedSession[];
  pauseHistory: PauseRecord[];
  history: AttendanceRecord[];
  pauseTypes: string[];
  lossReasons: string[];
  adminCreds: AdminCredentials;
  storeId: string;
  storeName: string;
  userUid: string;
  userEmail: string;
  isStoreOwner: boolean;
  storeMembers: StoreMember[];
  onBackToQueue: () => void;
  onAddSeller: (name: string, goalValue: number) => void;
  onEditSeller: (sellerId: string, newName: string, goalValue: number) => void;
  onRemoveSeller: (sellerId: string) => void;
  onAddPauseType: (pauseName: string) => void;
  onEditPauseType: (oldName: string, newName: string) => void;
  onRemovePauseType: (pauseName: string) => void;
  onAddLossReason: (reason: string) => void;
  onEditLossReason: (oldReason: string, newReason: string) => void;
  onRemoveLossReason: (reason: string) => void;
  onUpdateAdminCreds: (creds: AdminCredentials) => void;
  onUpdateStoreName: (name: string) => void;
  onAddStoreMember: (memberUid: string) => Promise<void>;
  onRemoveStoreMember: (memberUid: string) => Promise<void>;
  onSwitchStore: (targetStoreId: string) => Promise<void>;
}

const SECTION_LABELS: Record<WorkspaceSection, string> = {
  overview: 'Painel KPI & Performance',
  shifts: 'Turnos, Pausas & Histórico',
  sellers: 'Equipe & Metas',
  pauses: 'Tipos de Pausa',
  lossReasons: 'Motivos de Não Venda',
  security: 'Acesso Admin',
  cloud: 'Nuvem & Dispositivos',
};

function parseGoalInput(raw: string): number {
  const normalized = raw.replace(/\./g, '').replace(',', '.').replace(/[^0-9.]/g, '');
  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.min(100000000, Math.round(parsed * 100) / 100);
}

export function DashboardWorkspace({
  now,
  stats,
  timerAnalytics,
  allSellers,
  pausedList,
  pauseHistory,
  history,
  pauseTypes,
  lossReasons,
  adminCreds,
  storeId,
  storeName,
  userUid,
  userEmail,
  isStoreOwner,
  storeMembers,
  onBackToQueue,
  onAddSeller,
  onEditSeller,
  onRemoveSeller,
  onAddPauseType,
  onEditPauseType,
  onRemovePauseType,
  onAddLossReason,
  onEditLossReason,
  onRemoveLossReason,
  onUpdateAdminCreds,
  onUpdateStoreName,
  onAddStoreMember,
  onRemoveStoreMember,
  onSwitchStore,
}: DashboardWorkspaceProps) {
  const [activeSection, setActiveSection] = useState<WorkspaceSection>('overview');
  const [selectedSellerId, setSelectedSellerId] = useState<string>('ALL');
  const [historySearch, setHistorySearch] = useState('');
  const [historyOutcomeFilter, setHistoryOutcomeFilter] = useState<'ALL' | 'SALE' | 'LOSS'>('ALL');

  // Sellers & Goals state
  const [newSellerName, setNewSellerName] = useState('');
  const [newSellerGoal, setNewSellerGoal] = useState('2000');
  const [editingSellerId, setEditingSellerId] = useState<string | null>(null);
  const [editingSellerName, setEditingSellerName] = useState('');
  const [editingSellerGoal, setEditingSellerGoal] = useState('');

  // Pauses & Loss reasons CRUD state
  const [newPauseTypeInput, setNewPauseTypeInput] = useState('');
  const [editingPauseOriginal, setEditingPauseOriginal] = useState<string | null>(null);
  const [editingPauseName, setEditingPauseName] = useState('');

  const [newLossReasonInput, setNewLossReasonInput] = useState('');
  const [editingLossOriginal, setEditingLossOriginal] = useState<string | null>(null);
  const [editingLossName, setEditingLossName] = useState('');

  // Admin credentials state
  const [editAdminUser, setEditAdminUser] = useState(adminCreds.user);
  const [editAdminPass, setEditAdminPass] = useState(adminCreds.pass);
  const [adminSavedFeedback, setAdminSavedFeedback] = useState(false);

  // Cloud & devices tab state
  const [editStoreName, setEditStoreName] = useState(storeName);
  const [storeNameSaved, setStoreNameSaved] = useState(false);
  const [newMemberUid, setNewMemberUid] = useState('');
  const [targetStoreInput, setTargetStoreInput] = useState('');
  const [cloudFeedback, setCloudFeedback] = useState('');
  const [cloudError, setCloudError] = useState('');
  const [copiedKey, setCopiedKey] = useState<'store' | 'uid' | null>(null);

  useEffect(() => {
    setEditAdminUser(adminCreds.user);
    setEditAdminPass(adminCreds.pass);
  }, [adminCreds.user, adminCreds.pass]);

  useEffect(() => {
    setEditStoreName(storeName);
  }, [storeName]);

  useEffect(() => {
    if (selectedSellerId !== 'ALL' && !allSellers.some((s) => s.id === selectedSellerId)) {
      setSelectedSellerId('ALL');
    }
  }, [allSellers, selectedSellerId]);

  const getSellerById = (id: string) => allSellers.find((s) => s.id === id);

  const selectedSellerMetrics = useMemo(() => {
    if (selectedSellerId === 'ALL') return null;
    return timerAnalytics.perSeller.find((item) => item.seller.id === selectedSellerId) || null;
  }, [selectedSellerId, timerAnalytics.perSeller]);

  // Active KPI view values (either Store-wide or Selected Seller)
  const kpiScope = useMemo(() => {
    if (selectedSellerMetrics) {
      return {
        label: selectedSellerMetrics.seller.name,
        isSingleSeller: true,
        revenue: selectedSellerMetrics.revenue,
        goal: selectedSellerMetrics.goalValue,
        goalProgressPct: selectedSellerMetrics.goalProgressPct,
        attendCount: selectedSellerMetrics.attendCount,
        salesCount: selectedSellerMetrics.salesCount,
        lossesCount: selectedSellerMetrics.lossesCount,
        itemsSold: selectedSellerMetrics.itemsSold,
        averageTicket: selectedSellerMetrics.averageTicket,
        itemsPerSale: selectedSellerMetrics.itemsPerSale,
        conversionRate: selectedSellerMetrics.conversionRate,
        workedFloorSec: selectedSellerMetrics.workedFloorSec,
        attendSec: selectedSellerMetrics.totalAttendSec,
        availableSec: selectedSellerMetrics.totalAvailableSec,
        pauseSec: selectedSellerMetrics.totalPauseSec,
        loggedSec: selectedSellerMetrics.totalLoggedSec,
        efficiencyPct: selectedSellerMetrics.shiftEfficiencyPct,
        tmaSec: selectedSellerMetrics.tmaSec,
        tmaSalesSec: selectedSellerMetrics.tmaSalesSec,
        tmaLossSec: selectedSellerMetrics.tmaLossSec,
        lossReasons: selectedSellerMetrics.lossReasons,
      };
    }

    return {
      label: 'Geral da Loja',
      isSingleSeller: false,
      revenue: stats.totalRevenue,
      goal: stats.totalGoal,
      goalProgressPct: stats.goalProgressPct,
      attendCount: stats.total,
      salesCount: stats.totalSalesCount,
      lossesCount: stats.totalLossesCount,
      itemsSold: stats.totalItemsSold,
      averageTicket: stats.averageTicket,
      itemsPerSale: stats.itemsPerSale,
      conversionRate: stats.conversionRate,
      workedFloorSec: timerAnalytics.storeWorkedFloorSec,
      attendSec: timerAnalytics.storeTotalAttendSec,
      availableSec: timerAnalytics.storeTotalAvailableSec,
      pauseSec: timerAnalytics.storeTotalPauseSec,
      loggedSec: timerAnalytics.storeTotalLoggedSec,
      efficiencyPct: timerAnalytics.storeEfficiencyPct,
      tmaSec: timerAnalytics.storeTmaSec,
      tmaSalesSec: timerAnalytics.storeTmaSalesSec,
      tmaLossSec: timerAnalytics.storeTmaLossSec,
      lossReasons: timerAnalytics.lossByReason,
    };
  }, [selectedSellerMetrics, stats, timerAnalytics]);

  const maxSellerBarScale = useMemo(() => {
    return timerAnalytics.perSeller.reduce(
      (max, item) => Math.max(max, item.revenue, item.goalValue),
      1
    );
  }, [timerAnalytics.perSeller]);

  const maxPauseReasonSec = useMemo(() => {
    return timerAnalytics.pauseByReason.reduce((max, item) => Math.max(max, item.totalSec), 1);
  }, [timerAnalytics.pauseByReason]);

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return history.filter((item) => {
      if (selectedSellerId !== 'ALL' && item.sellerId !== selectedSellerId) return false;
      if (historyOutcomeFilter === 'SALE' && !item.sold) return false;
      if (historyOutcomeFilter === 'LOSS' && item.sold) return false;
      if (q) {
        const hay = `${item.sellerName} ${item.lossReason || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [history, selectedSellerId, historyOutcomeFilter, historySearch]);

  const handleCopy = async (text: string, key: 'store' | 'uid') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const handleAddSellerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSellerName.trim();
    if (!trimmed) return;
    onAddSeller(trimmed, parseGoalInput(newSellerGoal));
    setNewSellerName('');
    setNewSellerGoal('2000');
  };

  const handleSaveSellerEdit = (sellerId: string) => {
    const trimmed = editingSellerName.trim();
    if (!trimmed) return;
    onEditSeller(sellerId, trimmed, parseGoalInput(editingSellerGoal));
    setEditingSellerId(null);
    setEditingSellerName('');
    setEditingSellerGoal('');
  };

  const handleAddPauseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPauseTypeInput.trim();
    if (!trimmed || pauseTypes.includes(trimmed)) return;
    onAddPauseType(trimmed);
    setNewPauseTypeInput('');
  };

  const handleSavePauseEdit = (oldName: string) => {
    const trimmed = editingPauseName.trim();
    if (!trimmed) return;
    if (trimmed !== oldName && pauseTypes.includes(trimmed)) return;
    onEditPauseType(oldName, trimmed);
    setEditingPauseOriginal(null);
    setEditingPauseName('');
  };

  const handleSaveLossEdit = (oldReason: string) => {
    const trimmed = editingLossName.trim();
    if (!trimmed) return;
    if (trimmed !== oldReason && lossReasons.includes(trimmed)) return;
    onEditLossReason(oldReason, trimmed);
    setEditingLossOriginal(null);
    setEditingLossName('');
  };

  const handleAddLossSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newLossReasonInput.trim();
    if (!trimmed || lossReasons.includes(trimmed)) return;
    onAddLossReason(trimmed);
    setNewLossReasonInput('');
  };

  const handleAdminCredsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editAdminUser.trim() || !editAdminPass.trim()) return;
    onUpdateAdminCreds({
      user: editAdminUser.trim(),
      pass: editAdminPass.trim(),
    });
    setAdminSavedFeedback(true);
    setTimeout(() => {
      setAdminSavedFeedback(false);
    }, 2500);
  };

  const navItems: Array<{
    id: WorkspaceSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number;
  }> = [
    { id: 'overview', label: 'Painel KPI & Metas', icon: BarChart3 },
    {
      id: 'shifts',
      label: 'Turnos, Pausas & Histórico',
      icon: Clock,
      badge: history.length,
    },
    { id: 'sellers', label: 'Equipe & Metas', icon: Users, badge: allSellers.length },
    { id: 'pauses', label: 'Tipos de Pausa', icon: Coffee, badge: pauseTypes.length },
    { id: 'lossReasons', label: 'Motivos Não Venda', icon: XCircle, badge: lossReasons.length },
    { id: 'security', label: 'Acesso Admin', icon: ShieldCheck },
    { id: 'cloud', label: 'Nuvem & Dispositivos', icon: Cloud },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row select-text">
      {/* SIDEBAR LATERAL (DESKTOP) */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-slate-900 text-slate-100 border-r border-slate-800 z-20">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-800 shrink-0">
          <div className="w-9 h-9 rounded-lg overflow-hidden border border-emerald-400/40 bg-slate-800 shrink-0">
            <img
              src={LOGO_URL}
              alt="TurnFlow"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
          </div>
          <div className="min-w-0">
            <h1 className="font-extrabold text-base tracking-tight leading-none">
              <span className="text-white">Turn</span>
              <span className="text-emerald-400">Flow</span>
            </h1>
            <p className="text-[11px] text-slate-400 truncate mt-1">{storeName}</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Gestão &amp; Analytics
          </p>
          {navItems.slice(0, 2).map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`w-full px-3 py-2.5 rounded-lg text-sm font-semibold flex items-center justify-between gap-2 transition cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-bold tabular-nums ${
                      active ? 'bg-emerald-700 text-white' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <p className="px-3 pt-4 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Cadastros &amp; Configurações
          </p>
          {navItems.slice(2).map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`w-full px-3 py-2.5 rounded-lg text-sm font-semibold flex items-center justify-between gap-2 transition cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-bold tabular-nums ${
                      active ? 'bg-emerald-700 text-white' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800">
          <button
            type="button"
            onClick={onBackToQueue}
            className="w-full px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-sm font-bold flex items-center justify-center gap-2 border border-slate-700 transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-emerald-400" />
            <span>Voltar para Fila</span>
          </button>
        </div>
      </aside>

      {/* CONTEÚDO PRINCIPAL */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* TOP BAR */}
        <header className="sticky top-0 z-10 bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden w-8 h-8 rounded-lg overflow-hidden border border-slate-200 shrink-0">
              <img
                src={LOGO_URL}
                alt="TurnFlow"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-slate-700">{storeName}</span>
                <span>/</span>
                <span className="font-semibold text-emerald-700 truncate">
                  {SECTION_LABELS[activeSection]}
                </span>
              </div>
              <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                Ao vivo • {formatClock(now)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveSection('sellers')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-bold transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Target className="w-3.5 h-3.5 text-emerald-600" />
              <span>Ajustar Metas</span>
            </button>
            <button
              type="button"
              onClick={onBackToQueue}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs sm:text-sm font-bold transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-emerald-400" />
              <span>Voltar para Fila da Vez</span>
            </button>
          </div>
        </header>

        {/* NAVEGAÇÃO MOBILE/TABLET */}
        <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-2 flex items-center gap-1.5 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 border transition cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* BODY VIEWPORT */}
        <main className="flex-1 p-4 sm:p-6 space-y-6 max-w-[1440px] w-full mx-auto">
          {activeSection === 'overview' && (
            <div className="space-y-6">
              {/* BARRA DE FILTRO POR VENDEDOR / GERAL DA LOJA */}
              <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight">
                    Desempenho Comercial &amp; Turno — {kpiScope.label}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Acompanhe metas, vendas, peças (P.A.), ticket médio, eficácia de turno e motivos
                    de perda em tempo real.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedSellerId('ALL')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                      selectedSellerId === 'ALL'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Geral da Loja ({allSellers.length})
                  </button>
                  {allSellers.map((seller) => {
                    const active = selectedSellerId === seller.id;
                    return (
                      <button
                        key={seller.id}
                        type="button"
                        onClick={() => setSelectedSellerId(seller.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition cursor-pointer ${
                          active
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded text-[10px] font-extrabold text-white flex items-center justify-center ${
                            active ? 'bg-emerald-800' : seller.color
                          }`}
                        >
                          {seller.code}
                        </span>
                        <span>{seller.shortName || seller.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* EXECUTIVE KPI STRIP */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3.5">
                {/* CARD 1: FATURAMENTO VS META */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Faturamento vs Meta
                    </span>
                    <Target className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="mt-2">
                    <p className="text-xl sm:text-2xl font-extrabold text-slate-900 font-mono tabular-nums">
                      {formatCurrency(kpiScope.revenue)}
                    </p>
                    <div className="flex items-center justify-between text-xs mt-1">
                      <span className="text-slate-500 tabular-nums">
                        Meta: <strong className="text-slate-800">{formatCurrency(kpiScope.goal)}</strong>
                      </span>
                      <span
                        className={`font-mono font-bold tabular-nums ${
                          kpiScope.goalProgressPct >= 100
                            ? 'text-emerald-600'
                            : kpiScope.goalProgressPct >= 60
                              ? 'text-blue-600'
                              : 'text-amber-600'
                        }`}
                      >
                        {kpiScope.goalProgressPct}%
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mt-2.5">
                    <div
                      className={`h-full transition-all ${
                        kpiScope.goalProgressPct >= 100 ? 'bg-emerald-600' : 'bg-blue-600'
                      }`}
                      style={{ width: `${Math.min(100, kpiScope.goalProgressPct)}%` }}
                    />
                  </div>
                </div>

                {/* CARD 2: VENDAS & PRODUTOS VENDIDOS */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Vendas &amp; Peças
                    </span>
                    <ShoppingBag className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-3">
                    <div>
                      <p className="text-2xl font-extrabold text-slate-900 font-mono tabular-nums">
                        {kpiScope.salesCount}
                      </p>
                      <span className="text-[11px] text-slate-500">vendas</span>
                    </div>
                    <div className="h-7 w-px bg-slate-200" />
                    <div>
                      <p className="text-2xl font-extrabold text-cyan-700 font-mono tabular-nums">
                        {kpiScope.itemsSold}
                      </p>
                      <span className="text-[11px] text-slate-500 flex items-center gap-1">
                        <Package className="w-3 h-3" /> peças
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-2 tabular-nums">
                    {kpiScope.attendCount} atendimentos • {kpiScope.lossesCount} não venda(s)
                  </p>
                </div>

                {/* CARD 3: TICKET MÉDIO & P.A. */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Ticket Médio &amp; P.A.
                    </span>
                    <Award className="w-4 h-4 text-purple-600" />
                  </div>
                  <div className="mt-2">
                    <p className="text-xl sm:text-2xl font-extrabold text-slate-900 font-mono tabular-nums truncate">
                      {formatCurrency(kpiScope.averageTicket)}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-50 border border-cyan-200 text-cyan-800 text-xs font-mono font-bold tabular-nums">
                        <Layers className="w-3 h-3" />
                        P.A. {formatPA(kpiScope.itemsPerSale)}
                      </span>
                      <span className="text-[11px] text-slate-500">peças / venda</span>
                    </div>
                  </div>
                </div>

                {/* CARD 4: TAXA DE CONVERSÃO */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Conversão &amp; TMA
                    </span>
                    <TrendingUp className="w-4 h-4 text-amber-600" />
                  </div>
                  <div className="mt-2">
                    <p className="text-2xl font-extrabold text-slate-900 font-mono tabular-nums">
                      {kpiScope.conversionRate}%
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                      TMA Geral:{' '}
                      <strong className="font-mono text-slate-800">
                        {formatSecondsHuman(kpiScope.tmaSec)}
                      </strong>
                    </p>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-2 tabular-nums">
                    c/ venda: <span className="font-mono text-emerald-700 font-semibold">{formatSecondsHuman(kpiScope.tmaSalesSec)}</span> • s/ venda: <span className="font-mono text-rose-700 font-semibold">{formatSecondsHuman(kpiScope.tmaLossSec)}</span>
                  </p>
                </div>

                {/* CARD 5: EFICÁCIA DE TURNO & HORAS */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Eficácia de Turno
                    </span>
                    <Clock className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div className="mt-2">
                    <div className="flex items-baseline justify-between">
                      <p className="text-2xl font-extrabold text-indigo-700 font-mono tabular-nums">
                        {kpiScope.efficiencyPct}%
                      </p>
                      <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                        Total {formatHoursMinutes(kpiScope.loggedSec)}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600 mt-1 space-y-0.5 tabular-nums">
                      <p className="flex justify-between">
                        <span>Horas Trabalhadas:</span>
                        <strong className="font-mono text-emerald-700">
                          {formatHoursMinutes(kpiScope.workedFloorSec)}
                        </strong>
                      </p>
                      <p className="flex justify-between">
                        <span>Horas Ausentes:</span>
                        <strong className="font-mono text-amber-700">
                          {formatHoursMinutes(kpiScope.pauseSec)}
                        </strong>
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* GRÁFICOS DE BARRAS: METAS VS FATURAMENTO & TURNO TRABALHADO */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                {/* GRÁFICO 1: BARRA GRÁFICA DE META VS FATURAMENTO POR VENDEDOR */}
                <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide flex items-center gap-2">
                        <Target className="w-4 h-4 text-emerald-600" />
                        <span>Faturamento vs Meta por Vendedor</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Barra gráfica comparando realizado (R$) em relação à meta definida
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveSection('sellers')}
                      className="text-xs font-bold text-blue-600 hover:text-blue-800 whitespace-nowrap cursor-pointer"
                    >
                      Editar metas
                    </button>
                  </div>

                  {timerAnalytics.perSeller.length === 0 ? (
                    <div className="py-10 text-center text-sm text-slate-400">
                      Nenhum vendedor cadastrado.
                    </div>
                  ) : (
                    <div className="mt-4 space-y-3.5">
                      {timerAnalytics.perSeller.map((item) => {
                        const revenueWidth =
                          maxSellerBarScale > 0
                            ? Math.round((item.revenue / maxSellerBarScale) * 100)
                            : 0;
                        const goalMarkerPos =
                          maxSellerBarScale > 0
                            ? Math.min(100, Math.round((item.goalValue / maxSellerBarScale) * 100))
                            : 0;
                        const isSelected = selectedSellerId === item.seller.id;

                        return (
                          <button
                            key={item.seller.id}
                            type="button"
                            onClick={() =>
                              setSelectedSellerId(isSelected ? 'ALL' : item.seller.id)
                            }
                            className={`w-full text-left p-2.5 rounded-lg border transition cursor-pointer ${
                              isSelected
                                ? 'bg-emerald-50/50 border-emerald-400'
                                : 'bg-white border-transparent hover:bg-slate-50 hover:border-slate-200'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`w-6 h-6 rounded ${item.seller.color} text-white font-bold text-[11px] flex items-center justify-center shrink-0`}
                                >
                                  {item.seller.code}
                                </span>
                                <span className="font-bold text-slate-900 truncate">
                                  {item.seller.name}
                                </span>
                                <span className="text-[11px] text-slate-500 font-mono tabular-nums hidden sm:inline">
                                  ({item.salesCount}v • {item.itemsSold}pç)
                                </span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                                <span className="font-extrabold text-slate-900">
                                  {formatCurrency(item.revenue)}
                                </span>
                                <span className="text-slate-400">/</span>
                                <span className="text-slate-500">
                                  {formatCurrency(item.goalValue)}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[11px] font-bold ${
                                    item.goalProgressPct >= 100
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : item.goalProgressPct >= 50
                                        ? 'bg-blue-100 text-blue-800'
                                        : 'bg-slate-100 text-slate-700'
                                  }`}
                                >
                                  {item.goalProgressPct}%
                                </span>
                              </div>
                            </div>

                            <div className="relative w-full h-3.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/80">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  item.goalProgressPct >= 100 ? 'bg-emerald-600' : 'bg-blue-600'
                                }`}
                                style={{ width: `${revenueWidth}%` }}
                              />
                              {item.goalValue > 0 && (
                                <div
                                  title={`Meta: ${formatCurrency(item.goalValue)}`}
                                  style={{ left: `${goalMarkerPos}%` }}
                                  className="absolute top-0 bottom-0 w-0.5 bg-slate-900/70"
                                />
                              )}
                            </div>
                          </button>
                        );
                      })}
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                        <span>Clique em um vendedor para filtrar o painel inteiro</span>
                        <span className="flex items-center gap-1.5">
                          <span className="w-2.5 h-0.5 bg-slate-900 inline-block" /> Marcador de Meta
                        </span>
                      </div>
                    </div>
                  )}
                </section>

                {/* GRÁFICO 2: TURNO TRABALHADO, HORAS AUSENTES & EFICÁCIA */}
                <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide flex items-center gap-2">
                        <Clock className="w-4 h-4 text-indigo-600" />
                        <span>Turno Trabalhado &amp; Eficácia por Vendedor</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Proporção de horas em atendimento, disponíveis na fila e ausentes (pausas)
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] font-bold">
                      <span className="flex items-center gap-1 text-blue-700">
                        <span className="w-2.5 h-2.5 rounded-sm bg-blue-600" /> Atend.
                      </span>
                      <span className="flex items-center gap-1 text-emerald-700">
                        <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Disp.
                      </span>
                      <span className="flex items-center gap-1 text-amber-700">
                        <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" /> Ausente
                      </span>
                    </div>
                  </div>

                  {timerAnalytics.perSeller.length === 0 ? (
                    <div className="py-10 text-center text-sm text-slate-400">
                      Nenhum vendedor cadastrado.
                    </div>
                  ) : (
                    <div className="mt-4 space-y-3.5">
                      {timerAnalytics.perSeller.map((item) => (
                        <div key={item.seller.id} className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/50">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`w-6 h-6 rounded ${item.seller.color} text-white font-bold text-[11px] flex items-center justify-center shrink-0`}
                              >
                                {item.seller.code}
                              </span>
                              <span className="font-bold text-slate-900 truncate">
                                {item.seller.name}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-semibold text-slate-600">
                                {item.currentStatus}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 font-mono tabular-nums text-[11px]">
                              <span className="text-emerald-700 font-bold">
                                Trab: {formatHoursMinutes(item.workedFloorSec)}
                              </span>
                              <span className="text-amber-700 font-bold">
                                Aus: {formatHoursMinutes(item.totalPauseSec)}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded font-extrabold ${
                                  item.shiftEfficiencyPct >= 85
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : item.shiftEfficiencyPct >= 65
                                      ? 'bg-amber-100 text-amber-900'
                                      : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {item.shiftEfficiencyPct}% efic.
                              </span>
                            </div>
                          </div>

                          <div className="w-full h-3.5 bg-slate-200 rounded-full overflow-hidden flex">
                            {item.attendPct > 0 && (
                              <div
                                title={`Atendendo: ${formatHoursMinutes(item.totalAttendSec)} (${item.attendPct}%)`}
                                style={{ width: `${item.attendPct}%` }}
                                className="bg-blue-600 h-full transition-all"
                              />
                            )}
                            {item.availablePct > 0 && (
                              <div
                                title={`Disponível: ${formatHoursMinutes(item.totalAvailableSec)} (${item.availablePct}%)`}
                                style={{ width: `${item.availablePct}%` }}
                                className="bg-emerald-500 h-full transition-all"
                              />
                            )}
                            {item.pausePct > 0 && (
                              <div
                                title={`Ausente / Pausa: ${formatHoursMinutes(item.totalPauseSec)} (${item.pausePct}%)`}
                                style={{ width: `${item.pausePct}%` }}
                                className="bg-amber-400 h-full transition-all"
                              />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              {/* MOTIVOS DE NÃO VENDA: GERAL & POR VENDEDOR (COM BARRA GRÁFICA) */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                {/* RANKING GERAL (OU DO VENDEDOR SELECIONADO) */}
                <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
                  <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide flex items-center gap-2">
                        <XCircle className="w-4 h-4 text-rose-600" />
                        <span>Motivos de Não Venda ({kpiScope.label})</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Distribuição gráfica das perdas registradas ({kpiScope.lossesCount} total)
                      </p>
                    </div>
                  </div>

                  {kpiScope.lossReasons.length === 0 ? (
                    <div className="py-10 text-center bg-slate-50/70 rounded-lg border border-dashed border-slate-200 mt-4">
                      <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                      <p className="text-sm font-bold text-slate-700">
                        Nenhuma não venda registrada neste escopo
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Assim que houver atendimentos sem venda, as barras aparecerão aqui.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-4 space-y-3.5">
                      {kpiScope.lossReasons.map((entry) => (
                        <div key={entry.reason} className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-slate-800 truncate">
                              {entry.reason}
                            </span>
                            <span className="font-mono font-bold text-rose-700 tabular-nums shrink-0">
                              {entry.count}x ({entry.pct}%)
                            </span>
                          </div>
                          <div className="w-full h-3 bg-rose-50 border border-rose-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-rose-600 rounded-full transition-all"
                              style={{ width: `${entry.pct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* MOTIVOS DE NÃO VENDA POR VENDEDOR (BARRA GRÁFICA POR VENDEDOR) */}
                <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
                  <div className="pb-3 border-b border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-rose-600" />
                        <span>Motivos de Não Venda por Vendedor</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Diagnóstico individual com barra gráfica de objeções por vendedor
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                    {timerAnalytics.perSeller.map((item) => (
                      <div
                        key={item.seller.id}
                        className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/50 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-6 h-6 rounded ${item.seller.color} text-white font-bold text-[11px] flex items-center justify-center shrink-0`}
                            >
                              {item.seller.code}
                            </span>
                            <span className="font-bold text-xs text-slate-900 truncate">
                              {item.seller.name}
                            </span>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-mono font-bold text-[11px] tabular-nums shrink-0">
                            {item.lossesCount} perda(s)
                          </span>
                        </div>

                        {item.lossReasons.length === 0 ? (
                          <p className="text-[11px] text-slate-400 italic py-2">
                            Sem não vendas registradas hoje.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {item.lossReasons.map((lr) => (
                              <div key={lr.reason} className="space-y-1">
                                <div className="flex items-center justify-between gap-2 text-[11px]">
                                  <span className="text-slate-700 font-medium truncate">
                                    {lr.reason}
                                  </span>
                                  <span className="font-mono font-bold text-slate-900 tabular-nums shrink-0">
                                    {lr.count} ({lr.pct}%)
                                  </span>
                                </div>
                                <div className="w-full h-2 bg-white border border-slate-200 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-rose-500 rounded-full transition-all"
                                    style={{ width: `${lr.pct}%` }}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* TABELA COMPLETA DE PERFORMANCE POR VENDEDOR */}
              <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide">
                      Raio-X Completo por Vendedor &amp; Totais da Loja
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Consolidado de vendas, peças, P.A., ticket médio, metas, turno trabalhado e
                      ausências
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                        <th className="py-3 px-4 whitespace-nowrap">Vendedor</th>
                        <th className="py-3 px-3 text-right whitespace-nowrap">Meta</th>
                        <th className="py-3 px-3 text-right whitespace-nowrap">Faturamento</th>
                        <th className="py-3 px-3 text-right whitespace-nowrap">% Meta</th>
                        <th className="py-3 px-3 text-right whitespace-nowrap">Atend.</th>
                        <th className="py-3 px-3 text-right whitespace-nowrap">Vendas</th>
                        <th className="py-3 px-3 text-right whitespace-nowrap">Peças</th>
                        <th className="py-3 px-3 text-right whitespace-nowrap">Ticket Médio</th>
                        <th className="py-3 px-3 text-right whitespace-nowrap">P.A.</th>
                        <th className="py-3 px-3 text-right whitespace-nowrap">Conv.</th>
                        <th className="py-3 px-3 text-right whitespace-nowrap">Trab. Salão</th>
                        <th className="py-3 px-3 text-right whitespace-nowrap">Ausente</th>
                        <th className="py-3 px-3 text-right whitespace-nowrap">Eficácia</th>
                        <th className="py-3 px-3 text-right whitespace-nowrap">TMA</th>
                        <th className="py-3 px-4 whitespace-nowrap">Principal Motivo Perda</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {timerAnalytics.perSeller.map((item) => {
                        const topLoss = item.lossReasons[0];
                        return (
                          <tr
                            key={item.seller.id}
                            onClick={() =>
                              setSelectedSellerId(
                                selectedSellerId === item.seller.id ? 'ALL' : item.seller.id
                              )
                            }
                            className={`hover:bg-slate-50/90 transition cursor-pointer ${
                              selectedSellerId === item.seller.id ? 'bg-emerald-50/50' : ''
                            }`}
                          >
                            <td className="py-2.5 px-4 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`w-6 h-6 rounded ${item.seller.color} text-white font-bold text-[11px] flex items-center justify-center shrink-0`}
                                >
                                  {item.seller.code}
                                </span>
                                <div>
                                  <span className="font-bold text-slate-900 block">
                                    {item.seller.name}
                                  </span>
                                  <span className="text-[10px] text-slate-500">
                                    {item.currentStatus}
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                              {formatCurrency(item.goalValue)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-emerald-700 whitespace-nowrap">
                              {formatCurrency(item.revenue)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums whitespace-nowrap">
                              <span
                                className={
                                  item.goalProgressPct >= 100
                                    ? 'text-emerald-700'
                                    : 'text-slate-700'
                                }
                              >
                                {item.goalProgressPct}%
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                              {item.attendCount}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-slate-900">
                              {item.salesCount}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-cyan-700">
                              {item.itemsSold}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-purple-700 whitespace-nowrap">
                              {formatCurrency(item.averageTicket)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-cyan-800">
                              {formatPA(item.itemsPerSale)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-amber-700">
                              {item.conversionRate}%
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700 whitespace-nowrap">
                              {formatHoursMinutes(item.workedFloorSec)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-amber-700 whitespace-nowrap">
                              {formatHoursMinutes(item.totalPauseSec)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-indigo-700">
                              {item.shiftEfficiencyPct}%
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                              {formatSecondsHuman(item.tmaSec)}
                            </td>
                            <td className="py-2.5 px-4 text-slate-600 max-w-[200px] truncate">
                              {topLoss ? `${topLoss.reason} (${topLoss.count}x)` : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-900 text-white font-bold text-xs">
                        <td className="py-3 px-4 whitespace-nowrap">GERAL DA LOJA</td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                          {formatCurrency(stats.totalGoal)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-400 whitespace-nowrap">
                          {formatCurrency(stats.totalRevenue)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums">
                          {stats.goalProgressPct}%
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums">
                          {stats.total}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums">
                          {stats.totalSalesCount}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-cyan-300">
                          {stats.totalItemsSold}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                          {formatCurrency(stats.averageTicket)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-cyan-300">
                          {formatPA(stats.itemsPerSale)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-amber-300">
                          {stats.conversionRate}%
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                          {formatHoursMinutes(timerAnalytics.storeWorkedFloorSec)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-amber-300 whitespace-nowrap">
                          {formatHoursMinutes(timerAnalytics.storeTotalPauseSec)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-300">
                          {timerAnalytics.storeEfficiencyPct}%
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                          {formatSecondsHuman(timerAnalytics.storeTmaSec)}
                        </td>
                        <td className="py-3 px-4 truncate max-w-[200px]">
                          {timerAnalytics.lossByReason[0]
                            ? `${timerAnalytics.lossByReason[0].reason} (${timerAnalytics.lossByReason[0].count}x)`
                            : '—'}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </section>
            </div>
          )}

          {activeSection === 'shifts' && (
            <div className="space-y-6">
              {/* AUDITORIA DE TEMPOS & PAUSAS */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                {/* PAUSAS ACUMULADAS POR MOTIVO */}
                <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                  <div className="pb-3 border-b border-slate-100">
                    <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide flex items-center gap-2">
                      <Coffee className="w-4 h-4 text-amber-600" />
                      <span>Tempo Ausente por Motivo de Pausa</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Inclui pausas em andamento e finalizadas do turno
                    </p>
                  </div>

                  {timerAnalytics.pauseByReason.length === 0 ? (
                    <p className="text-sm text-slate-400 text-center py-8 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                      Nenhuma pausa ou ausência registrada hoje.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {timerAnalytics.pauseByReason.map((g) => {
                        const pct = Math.round((g.totalSec / maxPauseReasonSec) * 100);
                        return (
                          <div key={g.reason} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-slate-800">{g.reason}</span>
                              <span className="font-mono font-bold text-amber-800 tabular-nums">
                                {g.count}x • {formatSecondsHuman(g.totalSec)}
                              </span>
                            </div>
                            <div className="w-full h-2.5 bg-amber-50 border border-amber-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-amber-500 rounded-full"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* HISTÓRICO DE PAUSAS AO VIVO */}
                <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                  <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide">
                        Registro de Pausas &amp; Ausências ({pausedList.length + pauseHistory.length})
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Acompanhamento cronológico de saídas da fila
                      </p>
                    </div>
                  </div>

                  {pausedList.length === 0 && pauseHistory.length === 0 ? (
                    <p className="text-sm text-slate-400 text-center py-8 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                      Nenhum registro de pausa encontrado.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                      {pausedList.map((activeP) => {
                        const seller = getSellerById(activeP.sellerId);
                        const elapsed = Math.max(0, Math.floor((now - activeP.startTime) / 1000));
                        return (
                          <div
                            key={`active_${activeP.sellerId}`}
                            className="p-3 rounded-lg border border-amber-400 bg-amber-50 flex items-center justify-between gap-3 text-xs"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-extrabold text-slate-900">
                                  {seller?.name || 'Vendedor'}
                                </span>
                                <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-extrabold uppercase">
                                  Em andamento
                                </span>
                              </div>
                              <p className="text-amber-900 font-medium mt-0.5">
                                {activeP.reason} • Início {formatTimeShort(activeP.startTime)}
                              </p>
                            </div>
                            <span className="font-mono font-bold text-amber-950 tabular-nums">
                              {formatSecondsHuman(elapsed)}
                            </span>
                          </div>
                        );
                      })}

                      {pauseHistory.map((item) => (
                        <div
                          key={item.id}
                          className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <span className="font-bold text-slate-900">{item.sellerName}</span>
                            <p className="text-slate-600 mt-0.5">
                              {item.reason} • {formatTimeShort(item.startTime)} às{' '}
                              {formatTimeShort(item.endTime)}
                            </p>
                          </div>
                          <span className="font-mono font-bold text-slate-800 tabular-nums">
                            {formatSecondsHuman(item.durationSec)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              {/* HISTÓRICO COMPLETO DE ATENDIMENTOS COM BUSCA E FILTRO */}
              <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide">
                      Histórico Completo de Atendimentos ({filteredHistory.length})
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Filtre por vendedor, resultado ou motivo de não venda
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={historySearch}
                        onChange={(e) => setHistorySearch(e.target.value)}
                        placeholder="Buscar vendedor ou motivo..."
                        className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                    <select
                      value={selectedSellerId}
                      onChange={(e) => setSelectedSellerId(e.target.value)}
                      className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 focus:outline-none"
                    >
                      <option value="ALL">Todos os vendedores</option>
                      {allSellers.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-xs font-bold">
                      {(['ALL', 'SALE', 'LOSS'] as const).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setHistoryOutcomeFilter(opt)}
                          className={`px-2.5 py-1 rounded-md cursor-pointer ${
                            historyOutcomeFilter === opt
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-500 hover:text-slate-900'
                          }`}
                        >
                          {opt === 'ALL' ? 'Todos' : opt === 'SALE' ? 'Vendas' : 'Não Vendas'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {filteredHistory.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-8 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                    Nenhum atendimento encontrado para o filtro selecionado.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                          <th className="py-2.5 px-3">Horário</th>
                          <th className="py-2.5 px-3">Vendedor</th>
                          <th className="py-2.5 px-3 text-right">Duração</th>
                          <th className="py-2.5 px-3">Resultado</th>
                          <th className="py-2.5 px-3 text-right">Peças</th>
                          <th className="py-2.5 px-3 text-right">Valor</th>
                          <th className="py-2.5 px-3">Motivo Não Venda</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredHistory.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50">
                            <td className="py-2.5 px-3 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                              {formatTimeShort(item.startTime)} – {formatTimeShort(item.endTime)}
                            </td>
                            <td className="py-2.5 px-3 font-bold text-slate-900">
                              {item.sellerName}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                              {formatSecondsHuman(item.durationSec)}
                            </td>
                            <td className="py-2.5 px-3">
                              {item.sold ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                                  <CheckCircle2 className="w-3 h-3" /> Venda
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold text-[11px]">
                                  <XCircle className="w-3 h-3" /> Não Vendeu
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                              {item.sold ? item.items : '—'}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-emerald-700">
                              {item.sold ? formatCurrency(item.value) : '—'}
                            </td>
                            <td className="py-2.5 px-3 text-rose-700 font-medium">
                              {!item.sold && item.lossReason ? item.lossReason : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}

          {activeSection === 'sellers' && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5 max-w-4xl">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    Cadastro de Vendedores &amp; Metas Individuais
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Inclua, altere o nome ou ajuste a meta (R$) de cada vendedor
                  </p>
                </div>
                <div className="px-3.5 py-2 bg-emerald-50 border border-emerald-200 rounded-lg text-xs">
                  <span className="text-emerald-700 font-semibold">Meta Total da Loja: </span>
                  <strong className="font-mono font-extrabold text-emerald-900 tabular-nums">
                    {formatCurrency(stats.totalGoal)}
                  </strong>
                </div>
              </div>

              <form onSubmit={handleAddSellerSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-6">
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                    Nome do Vendedor
                  </label>
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.SELLER_NAME_MAX}
                    value={newSellerName}
                    onChange={(e) => setNewSellerName(e.target.value)}
                    placeholder="Ex: Fernanda Lima"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                    Meta (R$)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    value={newSellerGoal}
                    onChange={(e) => setNewSellerGoal(e.target.value)}
                    placeholder="2000"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm font-mono font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div className="sm:col-span-3 flex items-end">
                  <button
                    type="submit"
                    className="w-full px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-sm rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Incluir Vendedor</span>
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                {allSellers.map((seller) => {
                  const isEditing = editingSellerId === seller.id;
                  return (
                    <div
                      key={seller.id}
                      className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <span
                          className={`w-9 h-9 rounded-lg ${seller.color} text-white font-bold text-sm flex items-center justify-center shrink-0`}
                        >
                          {seller.code}
                        </span>
                        {isEditing ? (
                          <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-2">
                            <input
                              type="text"
                              maxLength={BLUEPRINT_LIMITS.SELLER_NAME_MAX}
                              autoFocus
                              value={editingSellerName}
                              onChange={(e) => setEditingSellerName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveSellerEdit(seller.id);
                                if (e.key === 'Escape') {
                                  setEditingSellerId(null);
                                  setEditingSellerName('');
                                  setEditingSellerGoal('');
                                }
                              }}
                              className="sm:col-span-7 px-3 py-2 bg-white border-2 border-blue-500 rounded-lg text-sm font-bold text-slate-900 focus:outline-none"
                            />
                            <div className="sm:col-span-5 relative">
                              <span className="text-[10px] font-bold text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2">
                                R$
                              </span>
                              <input
                                type="number"
                                min="0"
                                step="50"
                                value={editingSellerGoal}
                                onChange={(e) => setEditingSellerGoal(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleSaveSellerEdit(seller.id);
                                  if (e.key === 'Escape') {
                                    setEditingSellerId(null);
                                    setEditingSellerName('');
                                    setEditingSellerGoal('');
                                  }
                                }}
                                placeholder="Meta"
                                className="w-full pl-8 pr-3 py-2 bg-white border-2 border-emerald-500 rounded-lg text-sm font-mono font-bold text-slate-900 tabular-nums focus:outline-none"
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="min-w-0 flex-1 flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-slate-900 break-words">
                              {seller.name}
                            </span>
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-slate-200 text-xs font-mono font-bold text-emerald-700 tabular-nums">
                              <Target className="w-3.5 h-3.5" />
                              Meta: {formatCurrency(seller.goalValue || 0)}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleSaveSellerEdit(seller.id)}
                              title="Salvar alteração"
                              className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg flex items-center gap-1 transition cursor-pointer"
                            >
                              <Check className="w-4 h-4" />
                              <span>Salvar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSellerId(null);
                                setEditingSellerName('');
                                setEditingSellerGoal('');
                              }}
                              title="Cancelar edição"
                              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-200 rounded-lg transition cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSellerId(seller.id);
                                setEditingSellerName(seller.name);
                                setEditingSellerGoal(String(seller.goalValue ?? 0));
                              }}
                              title="Alterar vendedor e meta"
                              className="px-2.5 py-1.5 text-slate-600 hover:text-blue-700 hover:bg-blue-50 border border-slate-200 bg-white rounded-lg text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Alterar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (editingSellerId === seller.id) {
                                  setEditingSellerId(null);
                                  setEditingSellerName('');
                                  setEditingSellerGoal('');
                                }
                                onRemoveSeller(seller.id);
                              }}
                              title="Excluir vendedor"
                              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeSection === 'pauses' && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 max-w-3xl">
              <div className="pb-3 border-b border-slate-100">
                <h2 className="text-base font-extrabold text-slate-900">Tipos de Pausa &amp; Ausência</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Inclua, altere ou exclua os motivos exibidos ao pausar um vendedor
                </p>
              </div>

              <form onSubmit={handleAddPauseSubmit} className="flex gap-2">
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.PAUSE_REASON_MAX}
                  value={newPauseTypeInput}
                  onChange={(e) => setNewPauseTypeInput(e.target.value)}
                  placeholder="Ex: Reunião, Treinamento, Estoque..."
                  className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <button
                  type="submit"
                  disabled={pauseTypes.length >= BLUEPRINT_LIMITS.PAUSE_TYPES_MAX_ITEMS}
                  className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-extrabold text-sm rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Adicionar Pausa</span>
                </button>
              </form>

              <div className="space-y-2">
                {pauseTypes.map((pauseName) => {
                  const isEditing = editingPauseOriginal === pauseName;
                  return (
                    <div
                      key={pauseName}
                      className="p-3 bg-amber-50/40 border border-amber-200 rounded-xl flex items-center justify-between gap-3"
                    >
                      <div className="flex-1 min-w-0">
                        {isEditing ? (
                          <input
                            type="text"
                            maxLength={BLUEPRINT_LIMITS.PAUSE_REASON_MAX}
                            autoFocus
                            value={editingPauseName}
                            onChange={(e) => setEditingPauseName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSavePauseEdit(pauseName);
                              if (e.key === 'Escape') {
                                setEditingPauseOriginal(null);
                                setEditingPauseName('');
                              }
                            }}
                            className="w-full px-3 py-2 bg-white border-2 border-amber-500 rounded-lg text-sm font-bold text-slate-900 focus:outline-none"
                          />
                        ) : (
                          <span className="font-bold text-sm text-slate-900 break-words">
                            {pauseName}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleSavePauseEdit(pauseName)}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg flex items-center gap-1 transition cursor-pointer"
                            >
                              <Check className="w-4 h-4" />
                              <span>Salvar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPauseOriginal(null);
                                setEditingPauseName('');
                              }}
                              className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-200 rounded-lg transition cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPauseOriginal(pauseName);
                                setEditingPauseName(pauseName);
                              }}
                              className="px-2.5 py-1.5 text-slate-600 hover:text-amber-800 hover:bg-amber-100 border border-amber-200 bg-white rounded-lg text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Alterar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (editingPauseOriginal === pauseName) {
                                  setEditingPauseOriginal(null);
                                  setEditingPauseName('');
                                }
                                onRemovePauseType(pauseName);
                              }}
                              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeSection === 'lossReasons' && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 max-w-3xl">
              <div className="pb-3 border-b border-slate-100">
                <h2 className="text-base font-extrabold text-slate-900">Motivos de Não Venda</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Inclua, altere ou exclua os motivos exibidos ao finalizar um atendimento sem venda
                </p>
              </div>

              <form onSubmit={handleAddLossSubmit} className="flex gap-2">
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.LOSS_REASON_MAX}
                  value={newLossReasonInput}
                  onChange={(e) => setNewLossReasonInput(e.target.value)}
                  placeholder="Novo motivo de não venda..."
                  className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
                <button
                  type="submit"
                  disabled={lossReasons.length >= BLUEPRINT_LIMITS.LOSS_REASONS_MAX_ITEMS}
                  className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-extrabold text-sm rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Adicionar Motivo</span>
                </button>
              </form>

              <div className="space-y-2">
                {lossReasons.map((reason) => {
                  const isEditing = editingLossOriginal === reason;
                  return (
                    <div
                      key={reason}
                      className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3"
                    >
                      <div className="flex-1 min-w-0">
                        {isEditing ? (
                          <input
                            type="text"
                            maxLength={BLUEPRINT_LIMITS.LOSS_REASON_MAX}
                            autoFocus
                            value={editingLossName}
                            onChange={(e) => setEditingLossName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveLossEdit(reason);
                              if (e.key === 'Escape') {
                                setEditingLossOriginal(null);
                                setEditingLossName('');
                              }
                            }}
                            className="w-full px-3 py-2 bg-white border-2 border-rose-500 rounded-lg text-sm font-bold text-slate-900 focus:outline-none"
                          />
                        ) : (
                          <span className="font-bold text-sm text-slate-900 break-words">
                            {reason}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleSaveLossEdit(reason)}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg flex items-center gap-1 transition cursor-pointer"
                            >
                              <Check className="w-4 h-4" />
                              <span>Salvar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingLossOriginal(null);
                                setEditingLossName('');
                              }}
                              className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-200 rounded-lg transition cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingLossOriginal(reason);
                                setEditingLossName(reason);
                              }}
                              className="px-2.5 py-1.5 text-slate-600 hover:text-rose-700 hover:bg-rose-50 border border-slate-200 bg-white rounded-lg text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Alterar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (editingLossOriginal === reason) {
                                  setEditingLossOriginal(null);
                                  setEditingLossName('');
                                }
                                onRemoveLossReason(reason);
                              }}
                              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeSection === 'security' && (
            <form
              onSubmit={handleAdminCredsSubmit}
              className="bg-white border border-slate-200 rounded-xl p-5 max-w-lg space-y-4"
            >
              <div className="pb-3 border-b border-slate-100">
                <h2 className="text-base font-extrabold text-slate-900">Acesso Administrativo</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Credenciais exigidas ao abrir o painel pelo terminal da loja
                </p>
              </div>
              {!isStoreOwner && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs font-semibold text-amber-900">
                  Apenas o proprietário da loja pode alterar as credenciais de acesso administrativo.
                </div>
              )}
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                  Usuário Administrador
                </label>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.ADMIN_CRED_MAX}
                  disabled={!isStoreOwner}
                  value={editAdminUser}
                  onChange={(e) => setEditAdminUser(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm font-semibold disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                  Senha Administrador
                </label>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.ADMIN_CRED_MAX}
                  disabled={!isStoreOwner}
                  value={editAdminPass}
                  onChange={(e) => setEditAdminPass(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm font-semibold disabled:opacity-60"
                />
              </div>

              {adminSavedFeedback && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-bold">
                  Credenciais de administrador atualizadas na nuvem!
                </div>
              )}

              <button
                type="submit"
                disabled={!isStoreOwner}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-sm rounded-lg transition cursor-pointer"
              >
                Salvar Nova Senha Admin
              </button>
            </form>
          )}

          {activeSection === 'cloud' && (
            <div className="space-y-5 max-w-4xl">
              <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <Cloud className="w-5 h-5 text-blue-600" />
                    <div>
                      <h4 className="font-extrabold text-slate-900 text-sm">
                        Sincronização na Nuvem Ativa
                      </h4>
                      <p className="text-xs text-slate-500">
                        Conectado como <strong>{userEmail || 'Conta Google'}</strong>
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                    {isStoreOwner ? 'Proprietário da Loja' : 'Operador Vinculado'}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="text-[10px] font-bold uppercase text-slate-500 block">
                      Código da Loja Sincronizada (Store ID)
                    </span>
                    <div className="flex items-center justify-between gap-2 mt-1">
                      <code className="text-xs font-mono font-bold text-slate-800 truncate">
                        {storeId}
                      </code>
                      <button
                        type="button"
                        onClick={() => void handleCopy(storeId, 'store')}
                        className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded text-xs font-bold text-slate-700 flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>{copiedKey === 'store' ? 'Copiado!' : 'Copiar'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="text-[10px] font-bold uppercase text-slate-500 block">
                      Seu ID de Operador (UID)
                    </span>
                    <div className="flex items-center justify-between gap-2 mt-1">
                      <code className="text-xs font-mono font-bold text-slate-800 truncate">
                        {userUid}
                      </code>
                      <button
                        type="button"
                        onClick={() => void handleCopy(userUid, 'uid')}
                        className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded text-xs font-bold text-slate-700 flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>{copiedKey === 'uid' ? 'Copiado!' : 'Copiar'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {isStoreOwner && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const trimmed = editStoreName.trim();
                    if (!trimmed) return;
                    onUpdateStoreName(trimmed);
                    setStoreNameSaved(true);
                    setTimeout(() => setStoreNameSaved(false), 2500);
                  }}
                  className="p-5 rounded-xl bg-white border border-slate-200 space-y-3"
                >
                  <label className="block text-xs font-bold uppercase text-slate-600">
                    Nome da Loja no Cabeçalho
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      maxLength={BLUEPRINT_LIMITS.STORE_NAME_MAX}
                      value={editStoreName}
                      onChange={(e) => setEditStoreName(e.target.value)}
                      placeholder="Ex: Loja Matriz"
                      className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg font-semibold text-sm"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm rounded-lg cursor-pointer"
                    >
                      Salvar Nome
                    </button>
                  </div>
                  {storeNameSaved && (
                    <p className="text-xs font-bold text-emerald-700">
                      Nome da loja atualizado em todos os dispositivos!
                    </p>
                  )}
                </form>
              )}

              {isStoreOwner && (
                <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-3">
                  <div>
                    <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                      <UserPlus className="w-4 h-4 text-emerald-600" />
                      <span>Autorizar Outro Tablet / Conta Google</span>
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Para usar a mesma conta Google em vários tablets, basta entrar com ela. Se
                      outro dispositivo usar uma conta Google diferente, cole o UID dele abaixo:
                    </p>
                  </div>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setCloudError('');
                      setCloudFeedback('');
                      const trimmed = newMemberUid.trim();
                      if (!isValidEntityId(trimmed)) {
                        setCloudError('UID inválido. Copie o UID exibido no outro dispositivo.');
                        return;
                      }
                      try {
                        await onAddStoreMember(trimmed);
                        setNewMemberUid('');
                        setCloudFeedback('Dispositivo autorizado com sucesso!');
                      } catch {
                        setCloudError('Não foi possível autorizar este UID.');
                      }
                    }}
                    className="flex flex-col sm:flex-row gap-2"
                  >
                    <input
                      type="text"
                      maxLength={BLUEPRINT_LIMITS.ID_MAX_LEN}
                      value={newMemberUid}
                      onChange={(e) => setNewMemberUid(e.target.value)}
                      placeholder="Cole o UID do outro dispositivo..."
                      className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg font-mono text-xs"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-lg cursor-pointer shrink-0"
                    >
                      Autorizar Acesso
                    </button>
                  </form>

                  {storeMembers.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[11px] font-bold uppercase text-slate-500 block">
                        Operadores Autorizados ({storeMembers.length})
                      </span>
                      {storeMembers.map((member) => (
                        <div
                          key={member.uid}
                          className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between gap-2"
                        >
                          <code className="text-xs font-mono text-slate-700 truncate">
                            {member.uid}
                          </code>
                          <button
                            type="button"
                            onClick={() => void onRemoveStoreMember(member.uid)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                            title="Revogar acesso"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-3">
                <div>
                  <h4 className="font-extrabold text-slate-900 text-sm">
                    Conectar a Outra Loja Existente
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Depois que o proprietário autorizar seu UID, informe o Código da Loja (Store
                    ID) abaixo para sincronizar com ela:
                  </p>
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setCloudError('');
                    setCloudFeedback('');
                    const trimmed = targetStoreInput.trim();
                    if (!isValidEntityId(trimmed)) {
                      setCloudError('Código da Loja inválido.');
                      return;
                    }
                    try {
                      await onSwitchStore(trimmed);
                      setTargetStoreInput('');
                      setCloudFeedback('Conectado à nova loja na nuvem!');
                    } catch {
                      setCloudError(
                        'Sem permissão para acessar este Código de Loja. Peça ao proprietário para autorizar seu UID primeiro.'
                      );
                    }
                  }}
                  className="flex flex-col sm:flex-row gap-2"
                >
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.ID_MAX_LEN}
                    value={targetStoreInput}
                    onChange={(e) => setTargetStoreInput(e.target.value)}
                    placeholder="Cole o Código da Loja (Store ID)..."
                    className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg font-mono text-xs"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-lg cursor-pointer shrink-0"
                  >
                    Conectar
                  </button>
                  {storeId !== `store_${userUid}` && (
                    <button
                      type="button"
                      onClick={() => void onSwitchStore(`store_${userUid}`)}
                      className="px-4 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-sm rounded-lg cursor-pointer shrink-0"
                    >
                      Minha Loja
                    </button>
                  )}
                </form>

                {cloudError && <p className="text-xs font-bold text-rose-600">{cloudError}</p>}
                {cloudFeedback && (
                  <p className="text-xs font-bold text-emerald-700">{cloudFeedback}</p>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
