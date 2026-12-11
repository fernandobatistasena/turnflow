import React, { useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
  Cloud,
  Coffee,
  Copy,
  Pencil,
  Plus,
  ShieldCheck,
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
import { formatCurrency, formatPA, formatSecondsHuman, formatTimeShort } from '../utils/format';
import { BLUEPRINT_LIMITS, isValidEntityId } from '../utils/validation';

type SettingsTab = 'reports' | 'sellers' | 'pauses' | 'lossReasons' | 'security' | 'cloud';
type ReportTab = 'timers' | 'pauses' | 'sales';

interface SettingsModalProps {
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
  onClose: () => void;
  onAddSeller: (name: string) => void;
  onEditSeller: (sellerId: string, newName: string) => void;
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

export function SettingsModal({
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
  onClose,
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
}: SettingsModalProps) {
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('reports');
  const [reportTab, setReportTab] = useState<ReportTab>('timers');

  // Sellers tab state
  const [newSellerName, setNewSellerName] = useState('');
  const [editingSellerId, setEditingSellerId] = useState<string | null>(null);
  const [editingSellerName, setEditingSellerName] = useState('');

  // Pauses & Loss reasons inputs and edit states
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

  const getSellerById = (id: string) => allSellers.find((s) => s.id === id);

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
    onAddSeller(trimmed);
    setNewSellerName('');
  };

  const handleSaveSellerEdit = (sellerId: string) => {
    const trimmed = editingSellerName.trim();
    if (!trimmed) return;
    onEditSeller(sellerId, trimmed);
    setEditingSellerId(null);
    setEditingSellerName('');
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

  return (
    <div
      className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-3xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Cabeçalho */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl overflow-hidden border border-emerald-400/40 bg-gradient-to-br from-blue-600 to-emerald-500 shrink-0 shadow-sm">
              <img
                src={LOGO_URL}
                alt="TurnFlow"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-extrabold leading-tight">
                <span className="text-white">Turn</span>
                <span className="text-emerald-400">Flow</span> • Painel Administrativo &amp; Relatórios
              </h3>
              <p className="text-xs text-slate-400">
                Relatórios de temporizadores, cadastro de equipe, pausas e motivos
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-sm font-bold cursor-pointer"
          >
            Fechar
          </button>
        </div>

        {/* Abas */}
        <div className="flex items-center gap-1.5 px-6 pt-3 bg-slate-100 border-b border-slate-200 overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => setSettingsTab('reports')}
            className={`px-4 py-2.5 rounded-t-xl font-bold text-xs sm:text-sm flex items-center gap-2 border-t border-x transition cursor-pointer shrink-0 ${
              settingsTab === 'reports'
                ? 'bg-white text-blue-700 border-slate-200 shadow-sm'
                : 'bg-transparent text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Relatórios &amp; Tempos</span>
          </button>

          <button
            type="button"
            onClick={() => setSettingsTab('sellers')}
            className={`px-4 py-2.5 rounded-t-xl font-bold text-xs sm:text-sm flex items-center gap-2 border-t border-x transition cursor-pointer shrink-0 ${
              settingsTab === 'sellers'
                ? 'bg-white text-slate-900 border-slate-200 shadow-sm'
                : 'bg-transparent text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Vendedores ({allSellers.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSettingsTab('pauses')}
            className={`px-4 py-2.5 rounded-t-xl font-bold text-xs sm:text-sm flex items-center gap-2 border-t border-x transition cursor-pointer shrink-0 ${
              settingsTab === 'pauses'
                ? 'bg-white text-amber-800 border-slate-200 shadow-sm'
                : 'bg-transparent text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            <Coffee className="w-4 h-4" />
            <span>Tipos de Pausa ({pauseTypes.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSettingsTab('lossReasons')}
            className={`px-4 py-2.5 rounded-t-xl font-bold text-xs sm:text-sm flex items-center gap-2 border-t border-x transition cursor-pointer shrink-0 ${
              settingsTab === 'lossReasons'
                ? 'bg-white text-rose-800 border-slate-200 shadow-sm'
                : 'bg-transparent text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            <XCircle className="w-4 h-4" />
            <span>Motivos Não Venda ({lossReasons.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSettingsTab('security')}
            className={`px-4 py-2.5 rounded-t-xl font-bold text-xs sm:text-sm flex items-center gap-2 border-t border-x transition cursor-pointer shrink-0 ${
              settingsTab === 'security'
                ? 'bg-white text-emerald-800 border-slate-200 shadow-sm'
                : 'bg-transparent text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Acesso Admin</span>
          </button>

          <button
            type="button"
            onClick={() => setSettingsTab('cloud')}
            className={`px-4 py-2.5 rounded-t-xl font-bold text-xs sm:text-sm flex items-center gap-2 border-t border-x transition cursor-pointer shrink-0 ${
              settingsTab === 'cloud'
                ? 'bg-white text-blue-700 border-slate-200 shadow-sm'
                : 'bg-transparent text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            <Cloud className="w-4 h-4" />
            <span>Nuvem &amp; Dispositivos</span>
          </button>
        </div>

        {/* Conteúdo */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6">
          {settingsTab === 'reports' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2 bg-slate-100 p-1.5 rounded-2xl w-fit">
                <button
                  type="button"
                  onClick={() => setReportTab('timers')}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-2 transition cursor-pointer ${
                    reportTab === 'timers'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Clock className="w-4 h-4" />
                  <span>Temporizadores &amp; TMA</span>
                </button>

                <button
                  type="button"
                  onClick={() => setReportTab('pauses')}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-2 transition cursor-pointer ${
                    reportTab === 'pauses'
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Coffee className="w-4 h-4" />
                  <span>Auditoria de Pausas ({pauseHistory.length + pausedList.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setReportTab('sales')}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-2 transition cursor-pointer ${
                    reportTab === 'sales'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <TrendingUp className="w-4 h-4" />
                  <span>Vendas &amp; Conversão ({history.length})</span>
                </button>
              </div>

              {reportTab === 'timers' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl">
                      <span className="text-[11px] font-extrabold text-blue-700 uppercase">
                        TMA Geral da Loja
                      </span>
                      <p className="text-xl sm:text-2xl font-black text-blue-900 font-mono mt-1">
                        {formatSecondsHuman(timerAnalytics.storeTmaSec)}
                      </p>
                      <span className="text-[11px] text-blue-600">
                        Tempo médio por atendimento
                      </span>
                    </div>
                    <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-2xl">
                      <span className="text-[11px] font-extrabold text-indigo-700 uppercase">
                        Tempo Total Atendendo
                      </span>
                      <p className="text-xl sm:text-2xl font-black text-indigo-900 font-mono mt-1">
                        {formatSecondsHuman(timerAnalytics.storeTotalAttendSec)}
                      </p>
                      <span className="text-[11px] text-indigo-600">
                        Soma de todos os vendedores
                      </span>
                    </div>
                    <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl">
                      <span className="text-[11px] font-extrabold text-emerald-700 uppercase">
                        Tempo Disponível (Fila)
                      </span>
                      <p className="text-xl sm:text-2xl font-black text-emerald-900 font-mono mt-1">
                        {formatSecondsHuman(timerAnalytics.storeTotalAvailableSec)}
                      </p>
                      <span className="text-[11px] text-emerald-600">
                        Aguardando clientes no salão
                      </span>
                    </div>
                    <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl">
                      <span className="text-[11px] font-extrabold text-amber-800 uppercase">
                        Tempo Total em Pausa
                      </span>
                      <p className="text-xl sm:text-2xl font-black text-amber-900 font-mono mt-1">
                        {formatSecondsHuman(timerAnalytics.storeTotalPauseSec)}
                      </p>
                      <span className="text-[11px] text-amber-700">
                        Ausências, almoço, estoque, etc.
                      </span>
                    </div>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <h4 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider flex items-center gap-2">
                        <Clock className="w-4 h-4 text-blue-600" />
                        <span>Raio-X de Tempo por Vendedor (Ao Vivo)</span>
                      </h4>
                      <div className="flex items-center gap-3 text-[11px] font-bold">
                        <span className="flex items-center gap-1 text-blue-700">
                          <span className="w-2.5 h-2.5 rounded-sm bg-blue-600"></span> Atendendo
                        </span>
                        <span className="flex items-center gap-1 text-emerald-700">
                          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500"></span> Disponível
                        </span>
                        <span className="flex items-center gap-1 text-amber-700">
                          <span className="w-2.5 h-2.5 rounded-sm bg-amber-400"></span> Em Pausa
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {timerAnalytics.perSeller.map((item) => {
                        let badgeClass = 'bg-slate-200 text-slate-600';
                        if (item.currentStatus === 'Em Atendimento') {
                          badgeClass = 'bg-blue-100 text-blue-800';
                        } else if (item.currentStatus === 'Disponível') {
                          badgeClass = 'bg-emerald-100 text-emerald-800';
                        } else if (item.currentStatus.startsWith('Pausa')) {
                          badgeClass = 'bg-amber-200 text-amber-950';
                        }

                        return (
                          <div
                            key={item.seller.id}
                            className="p-4 bg-slate-50/90 border border-slate-200 rounded-2xl space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                <span
                                  className={`w-9 h-9 rounded-xl ${item.seller.color} text-white font-extrabold text-sm flex items-center justify-center shadow-sm`}
                                >
                                  {item.seller.code}
                                </span>
                                <div>
                                  <h5 className="font-extrabold text-slate-900 text-base leading-tight">
                                    {item.seller.name}
                                  </h5>
                                  <span className="text-xs text-slate-500">
                                    Jornada ativa:{' '}
                                    <strong>{formatSecondsHuman(item.totalLoggedSec)}</strong> •{' '}
                                    {item.attendCount} atendimento(s) concluído(s)
                                  </span>
                                </div>
                              </div>
                              <span
                                className={`px-3 py-1 rounded-full text-xs font-extrabold ${badgeClass}`}
                              >
                                {item.currentStatus}
                              </span>
                            </div>

                            <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden flex">
                              {item.attendPct > 0 && (
                                <div
                                  style={{ width: `${item.attendPct}%` }}
                                  className="bg-blue-600 h-full transition-all"
                                />
                              )}
                              {item.availablePct > 0 && (
                                <div
                                  style={{ width: `${item.availablePct}%` }}
                                  className="bg-emerald-500 h-full transition-all"
                                />
                              )}
                              {item.pausePct > 0 && (
                                <div
                                  style={{ width: `${item.pausePct}%` }}
                                  className="bg-amber-400 h-full transition-all"
                                />
                              )}
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                              <div className="p-2.5 bg-white rounded-xl border border-blue-200">
                                <span className="text-[10px] font-bold uppercase text-blue-600 block">
                                  TMA Geral
                                </span>
                                <span className="font-mono font-black text-sm text-slate-900">
                                  {formatSecondsHuman(item.tmaSec)}
                                </span>
                              </div>
                              <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                                <span className="text-[10px] font-bold uppercase text-emerald-600 block">
                                  TMA c/ Venda
                                </span>
                                <span className="font-mono font-bold text-sm text-emerald-700">
                                  {formatSecondsHuman(item.tmaSalesSec)}
                                </span>
                              </div>
                              <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                                <span className="text-[10px] font-bold uppercase text-rose-600 block">
                                  TMA s/ Venda
                                </span>
                                <span className="font-mono font-bold text-sm text-rose-700">
                                  {formatSecondsHuman(item.tmaLossSec)}
                                </span>
                              </div>
                              <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                                <span className="text-[10px] font-bold uppercase text-indigo-600 block">
                                  Total Atendendo
                                </span>
                                <span className="font-mono font-bold text-sm text-slate-900">
                                  {formatSecondsHuman(item.totalAttendSec)}{' '}
                                  <span className="text-[10px] text-slate-400">
                                    ({item.attendPct}%)
                                  </span>
                                </span>
                              </div>
                              <div className="p-2.5 bg-white rounded-xl border border-emerald-200">
                                <span className="text-[10px] font-bold uppercase text-emerald-700 block">
                                  Disponível p/ Vender
                                </span>
                                <span className="font-mono font-bold text-sm text-emerald-800">
                                  {formatSecondsHuman(item.totalAvailableSec)}{' '}
                                  <span className="text-[10px] text-slate-400">
                                    ({item.availablePct}%)
                                  </span>
                                </span>
                              </div>
                              <div className="p-2.5 bg-white rounded-xl border border-amber-200">
                                <span className="text-[10px] font-bold uppercase text-amber-700 block">
                                  Tempo Ausente ({item.pauseCount}x)
                                </span>
                                <span className="font-mono font-bold text-sm text-amber-900">
                                  {formatSecondsHuman(item.totalPauseSec)}{' '}
                                  <span className="text-[10px] text-slate-400">
                                    ({item.pausePct}%)
                                  </span>
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {reportTab === 'pauses' && (
                <div className="space-y-6">
                  <div>
                    <h4 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider mb-3 flex items-center gap-2">
                      <Coffee className="w-4 h-4 text-amber-600" />
                      <span>Tempo Acumulado por Motivo de Pausa / Ausência</span>
                    </h4>
                    {timerAnalytics.pauseByReason.length === 0 ? (
                      <p className="text-sm text-slate-400 text-center py-6 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                        Nenhuma pausa ou ausência registrada hoje.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {timerAnalytics.pauseByReason.map((g) => (
                          <div
                            key={g.reason}
                            className="p-4 bg-amber-50/80 border border-amber-200 rounded-2xl flex items-center justify-between"
                          >
                            <div>
                              <span className="font-extrabold text-sm text-slate-900 block">
                                {g.reason}
                              </span>
                              <span className="text-xs text-amber-800">
                                {g.count} ocorrência(s)
                              </span>
                            </div>
                            <span className="font-mono font-black text-base text-amber-950 bg-amber-200/80 px-2.5 py-1 rounded-xl">
                              {formatSecondsHuman(g.totalSec)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <h4 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider mb-3">
                      Histórico Completo de Pausas do Dia
                    </h4>
                    {pausedList.length === 0 && pauseHistory.length === 0 ? (
                      <p className="text-sm text-slate-400 text-center py-6 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                        Nenhum registro de pausa encontrado.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {pausedList.map((activeP) => {
                          const seller = getSellerById(activeP.sellerId);
                          const elapsed = Math.max(
                            0,
                            Math.floor((now - activeP.startTime) / 1000)
                          );
                          return (
                            <div
                              key={`active_${activeP.sellerId}`}
                              className="p-3.5 rounded-xl border-2 border-amber-400 bg-amber-50 flex items-center justify-between gap-3 text-sm"
                            >
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-extrabold text-slate-900">
                                    {seller?.name || 'Vendedor'}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold uppercase">
                                    Em andamento
                                  </span>
                                </div>
                                <p className="text-xs text-amber-900 font-semibold mt-0.5">
                                  Motivo: {activeP.reason} • Início às{' '}
                                  {formatTimeShort(activeP.startTime)}
                                </p>
                              </div>
                              <span className="font-mono font-black text-amber-950 bg-amber-300 px-3 py-1 rounded-lg">
                                {formatSecondsHuman(elapsed)}
                              </span>
                            </div>
                          );
                        })}

                        {pauseHistory.map((item) => (
                          <div
                            key={item.id}
                            className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3 text-sm"
                          >
                            <div>
                              <span className="font-bold text-slate-900">{item.sellerName}</span>
                              <p className="text-xs text-slate-600 mt-0.5">
                                Motivo: <strong>{item.reason}</strong> •{' '}
                                {formatTimeShort(item.startTime)} até{' '}
                                {formatTimeShort(item.endTime)}
                              </p>
                            </div>
                            <span className="font-mono font-bold text-slate-800 bg-slate-200/80 px-3 py-1 rounded-lg">
                              {formatSecondsHuman(item.durationSec)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {reportTab === 'sales' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                      <span className="text-xs font-bold text-slate-500 uppercase">
                        Total Atend.
                      </span>
                      <p className="text-2xl font-black text-slate-900 mt-1">{stats.total}</p>
                    </div>
                    <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl">
                      <span className="text-xs font-bold text-emerald-700 uppercase">Vendas</span>
                      <p className="text-2xl font-black text-emerald-700 mt-1">
                        {stats.totalSalesCount}
                      </p>
                    </div>
                    <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl">
                      <span className="text-xs font-bold text-amber-700 uppercase">Conversão</span>
                      <p className="text-2xl font-black text-amber-700 mt-1">
                        {stats.conversionRate}%
                      </p>
                    </div>
                    <div className="p-4 bg-purple-50 border border-purple-200 rounded-2xl">
                      <span className="text-xs font-bold text-purple-700 uppercase">
                        Ticket Médio
                      </span>
                      <p className="text-xl font-black text-purple-700 mt-1 truncate">
                        {formatCurrency(stats.averageTicket)}
                      </p>
                    </div>
                    <div className="p-4 bg-cyan-50 border border-cyan-200 rounded-2xl">
                      <span className="text-xs font-bold text-cyan-800 uppercase">
                        P.A.
                      </span>
                      <p className="text-2xl font-black text-cyan-700 mt-1">
                        {formatPA(stats.itemsPerSale)}
                      </p>
                      <span className="text-[11px] text-cyan-700">
                        {stats.totalItemsSold} pç(s) / venda
                      </span>
                    </div>
                    <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl">
                      <span className="text-xs font-bold text-blue-700 uppercase">Faturamento</span>
                      <p className="text-xl font-black text-blue-700 mt-1 truncate">
                        {formatCurrency(stats.totalRevenue)}
                      </p>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider mb-3 flex items-center gap-2">
                      <Award className="w-4 h-4 text-amber-500" />
                      <span>Desempenho Comercial por Vendedor</span>
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {allSellers.map((seller) => {
                        const sellerHistory = history.filter((h) => h.sellerId === seller.id);
                        const sellerSales = sellerHistory.filter((h) => h.sold);
                        const conv =
                          sellerHistory.length > 0
                            ? Math.round((sellerSales.length / sellerHistory.length) * 100)
                            : 0;
                        const rev = sellerSales.reduce((a, b) => a + (b.value || 0), 0);
                        const sellerAvgTicket =
                          sellerSales.length > 0 ? rev / sellerSales.length : 0;
                        const itemsSold = sellerSales.reduce((a, b) => a + (b.items || 0), 0);
                        const sellerPA =
                          sellerSales.length > 0 ? itemsSold / sellerSales.length : 0;

                        return (
                          <div
                            key={seller.id}
                            className="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-8 h-8 rounded-lg ${seller.color} text-white font-bold text-xs flex items-center justify-center shrink-0`}
                              >
                                {seller.code}
                              </span>
                              <div className="min-w-0">
                                <p className="font-bold text-sm text-slate-800 truncate">
                                  {seller.name}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {sellerHistory.length} atend. • {sellerSales.length} vendas (
                                  {conv}%)
                                </p>
                                <p className="text-[11px] font-semibold text-slate-600 mt-0.5">
                                  Ticket: <span className="text-purple-700">{formatCurrency(sellerAvgTicket)}</span> • P.A.: <span className="text-cyan-700">{formatPA(sellerPA)}</span>
                                </p>
                              </div>
                            </div>
                            <span className="font-bold text-sm text-emerald-700 shrink-0">
                              {formatCurrency(rev)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider mb-3">
                      Últimos Atendimentos Registrados
                    </h4>
                    {history.length === 0 ? (
                      <p className="text-sm text-slate-400 text-center py-6 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                        Nenhum atendimento finalizado hoje ainda.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {history.map((item) => (
                          <div
                            key={item.id}
                            className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3 text-sm"
                          >
                            <div>
                              <span className="font-bold text-slate-900">{item.sellerName}</span>
                              <span className="text-xs text-slate-500 ml-2 font-mono">
                                ({formatSecondsHuman(item.durationSec)})
                              </span>
                              {!item.sold && item.lossReason && (
                                <p className="text-xs text-rose-600 font-medium mt-0.5">
                                  Motivo: {item.lossReason}
                                </p>
                              )}
                            </div>
                            <div className="text-right shrink-0">
                              {item.sold ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-bold text-xs">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Venda
                                  {item.items > 0 ? ` • ${item.items} pç` : ''}
                                  {item.value > 0 ? ` • ${formatCurrency(item.value)}` : ''}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-100 text-rose-800 font-bold text-xs">
                                  <XCircle className="w-3.5 h-3.5" />
                                  Não Vendeu
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {settingsTab === 'sellers' && (
            <div className="space-y-4">
              <form onSubmit={handleAddSellerSubmit} className="flex gap-2">
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.SELLER_NAME_MAX}
                  value={newSellerName}
                  onChange={(e) => setNewSellerName(e.target.value)}
                  placeholder="Nome do novo vendedor..."
                  className="flex-1 px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="submit"
                  className="px-5 py-3 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-5 h-5" />
                  <span>Cadastrar</span>
                </button>
              </form>

              <div className="space-y-2">
                {allSellers.map((seller) => {
                  const isEditing = editingSellerId === seller.id;
                  return (
                    <div
                      key={seller.id}
                      className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <span
                          className={`w-9 h-9 rounded-lg ${seller.color} text-white font-bold text-sm flex items-center justify-center shrink-0`}
                        >
                          {seller.code}
                        </span>
                        {isEditing ? (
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
                              }
                            }}
                            className="flex-1 px-3 py-2 bg-white border-2 border-blue-500 rounded-lg font-bold text-slate-900 focus:outline-none"
                          />
                        ) : (
                          <span className="font-bold text-slate-900 break-words">
                            {seller.name}
                          </span>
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
                              }}
                              title="Alterar nome do vendedor"
                              className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (editingSellerId === seller.id) {
                                  setEditingSellerId(null);
                                  setEditingSellerName('');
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

          {settingsTab === 'pauses' && (
            <div className="space-y-4">
              <form onSubmit={handleAddPauseSubmit} className="flex gap-2">
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.PAUSE_REASON_MAX}
                  value={newPauseTypeInput}
                  onChange={(e) => setNewPauseTypeInput(e.target.value)}
                  placeholder="Ex: Reunião, Treinamento, Estoque..."
                  className="flex-1 px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <button
                  type="submit"
                  disabled={pauseTypes.length >= BLUEPRINT_LIMITS.PAUSE_TYPES_MAX_ITEMS}
                  className="px-5 py-3 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-extrabold rounded-xl flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-5 h-5" />
                  <span>Adicionar Pausa</span>
                </button>
              </form>
              <div className="space-y-2">
                {pauseTypes.map((pauseName) => {
                  const isEditing = editingPauseOriginal === pauseName;
                  return (
                    <div
                      key={pauseName}
                      className="p-3.5 bg-amber-50/50 border border-amber-200 rounded-xl flex items-center justify-between gap-3"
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
                            className="w-full px-3 py-2 bg-white border-2 border-amber-500 rounded-lg font-bold text-slate-900 focus:outline-none"
                          />
                        ) : (
                          <span className="font-bold text-slate-900 break-words">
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
                              title="Salvar alteração"
                              className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg flex items-center gap-1 transition cursor-pointer"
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
                                setEditingPauseOriginal(pauseName);
                                setEditingPauseName(pauseName);
                              }}
                              title="Alterar tipo de pausa"
                              className="p-2 text-slate-500 hover:text-amber-700 hover:bg-amber-100 rounded-lg transition cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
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
                              title="Excluir tipo de pausa"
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

          {settingsTab === 'lossReasons' && (
            <div className="space-y-4">
              <form onSubmit={handleAddLossSubmit} className="flex gap-2">
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.LOSS_REASON_MAX}
                  value={newLossReasonInput}
                  onChange={(e) => setNewLossReasonInput(e.target.value)}
                  placeholder="Novo motivo de não venda..."
                  className="flex-1 px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
                <button
                  type="submit"
                  disabled={lossReasons.length >= BLUEPRINT_LIMITS.LOSS_REASONS_MAX_ITEMS}
                  className="px-5 py-3 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-extrabold rounded-xl flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-5 h-5" />
                  <span>Adicionar Motivo</span>
                </button>
              </form>
              <div className="space-y-2">
                {lossReasons.map((reason) => {
                  const isEditing = editingLossOriginal === reason;
                  return (
                    <div
                      key={reason}
                      className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3"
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
                            className="w-full px-3 py-2 bg-white border-2 border-rose-500 rounded-lg font-bold text-slate-900 focus:outline-none"
                          />
                        ) : (
                          <span className="font-bold text-slate-900 break-words">{reason}</span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleSaveLossEdit(reason)}
                              title="Salvar alteração"
                              className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg flex items-center gap-1 transition cursor-pointer"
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
                                setEditingLossOriginal(reason);
                                setEditingLossName(reason);
                              }}
                              title="Alterar motivo"
                              className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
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
                              title="Excluir motivo"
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

          {settingsTab === 'security' && (
            <form onSubmit={handleAdminCredsSubmit} className="max-w-md space-y-4">
              {!isStoreOwner && (
                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs font-semibold text-amber-900">
                  Apenas o proprietário da loja pode alterar as credenciais de acesso administrativo.
                </div>
              )}
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                  Novo Usuário Administrador
                </label>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.ADMIN_CRED_MAX}
                  disabled={!isStoreOwner}
                  value={editAdminUser}
                  onChange={(e) => setEditAdminUser(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl font-semibold disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                  Nova Senha Administrador
                </label>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.ADMIN_CRED_MAX}
                  disabled={!isStoreOwner}
                  value={editAdminPass}
                  onChange={(e) => setEditAdminPass(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl font-semibold disabled:opacity-60"
                />
              </div>

              {adminSavedFeedback && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-sm font-bold">
                  Credenciais de administrador atualizadas na nuvem!
                </div>
              )}

              <button
                type="submit"
                disabled={!isStoreOwner}
                className="px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold rounded-xl transition cursor-pointer"
              >
                Salvar Nova Senha Admin
              </button>
            </form>
          )}

          {settingsTab === 'cloud' && (
            <div className="space-y-6">
              <div className="p-5 rounded-2xl bg-gradient-to-r from-blue-50 via-emerald-50/70 to-white border border-blue-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Cloud className="w-5 h-5 text-blue-600" />
                    <div>
                      <h4 className="font-extrabold text-slate-900 text-sm">
                        Sincronização na Nuvem Ativa
                      </h4>
                      <p className="text-xs text-slate-600">
                        Conectado como <strong>{userEmail || 'Conta Google'}</strong>
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-xs font-bold">
                    {isStoreOwner ? 'Proprietário da Loja' : 'Operador Vinculado'}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">
                      Código da Loja Sincronizada (Store ID)
                    </span>
                    <div className="flex items-center justify-between gap-2 mt-1">
                      <code className="text-xs font-mono font-bold text-slate-800 truncate">
                        {storeId}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopy(storeId, 'store')}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-bold text-slate-700 flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>{copiedKey === 'store' ? 'Copiado!' : 'Copiar'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">
                      Seu ID de Operador (UID)
                    </span>
                    <div className="flex items-center justify-between gap-2 mt-1">
                      <code className="text-xs font-mono font-bold text-slate-800 truncate">
                        {userUid}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopy(userUid, 'uid')}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-bold text-slate-700 flex items-center gap-1 shrink-0 cursor-pointer"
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
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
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
                      className="flex-1 px-4 py-2.5 bg-white border border-slate-300 rounded-xl font-semibold text-sm"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm rounded-xl cursor-pointer"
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
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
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
                      className="flex-1 px-4 py-2.5 bg-white border border-slate-300 rounded-xl font-mono text-xs"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl cursor-pointer shrink-0"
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
                          className="p-2.5 bg-white border border-slate-200 rounded-xl flex items-center justify-between gap-2"
                        >
                          <code className="text-xs font-mono text-slate-700 truncate">
                            {member.uid}
                          </code>
                          <button
                            type="button"
                            onClick={() => void onRemoveStoreMember(member.uid)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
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

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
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
                    className="flex-1 px-4 py-2.5 bg-white border border-slate-300 rounded-xl font-mono text-xs"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl cursor-pointer shrink-0"
                  >
                    Conectar
                  </button>
                  {storeId !== `store_${userUid}` && (
                    <button
                      type="button"
                      onClick={() => void onSwitchStore(`store_${userUid}`)}
                      className="px-4 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-sm rounded-xl cursor-pointer shrink-0"
                    >
                      Minha Loja
                    </button>
                  )}
                </form>

                {cloudError && (
                  <p className="text-xs font-bold text-rose-600">{cloudError}</p>
                )}
                {cloudFeedback && (
                  <p className="text-xs font-bold text-emerald-700">{cloudFeedback}</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
