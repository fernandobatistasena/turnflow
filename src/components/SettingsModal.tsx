import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
  Coffee,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  TrendingUp,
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
  TimerAnalytics,
} from '../types';
import { formatCurrency, formatSecondsHuman, formatTimeShort } from '../utils/format';

type SettingsTab = 'reports' | 'sellers' | 'pauses' | 'lossReasons' | 'security';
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
  onClose: () => void;
  onAddSeller: (name: string) => void;
  onEditSeller: (sellerId: string, newName: string) => void;
  onRemoveSeller: (sellerId: string) => void;
  onAddPauseType: (pauseName: string) => void;
  onRemovePauseType: (pauseName: string) => void;
  onAddLossReason: (reason: string) => void;
  onRemoveLossReason: (reason: string) => void;
  onUpdateAdminCreds: (creds: AdminCredentials) => void;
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
  onClose,
  onAddSeller,
  onEditSeller,
  onRemoveSeller,
  onAddPauseType,
  onRemovePauseType,
  onAddLossReason,
  onRemoveLossReason,
  onUpdateAdminCreds,
}: SettingsModalProps) {
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('reports');
  const [reportTab, setReportTab] = useState<ReportTab>('timers');

  // Sellers tab state
  const [newSellerName, setNewSellerName] = useState('');
  const [editingSellerId, setEditingSellerId] = useState<string | null>(null);
  const [editingSellerName, setEditingSellerName] = useState('');

  // Pauses & Loss reasons inputs
  const [newPauseTypeInput, setNewPauseTypeInput] = useState('');
  const [newLossReasonInput, setNewLossReasonInput] = useState('');

  // Admin credentials state
  const [editAdminUser, setEditAdminUser] = useState(adminCreds.user);
  const [editAdminPass, setEditAdminPass] = useState(adminCreds.pass);
  const [adminSavedFeedback, setAdminSavedFeedback] = useState(false);

  const getSellerById = (id: string) => allSellers.find((s) => s.id === id);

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
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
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

                        return (
                          <div
                            key={seller.id}
                            className="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between"
                          >
                            <div className="flex items-center gap-2.5">
                              <span
                                className={`w-8 h-8 rounded-lg ${seller.color} text-white font-bold text-xs flex items-center justify-center`}
                              >
                                {seller.code}
                              </span>
                              <div>
                                <p className="font-bold text-sm text-slate-800">{seller.name}</p>
                                <p className="text-xs text-slate-500">
                                  {sellerHistory.length} atend. • {sellerSales.length} vendas (
                                  {conv}%)
                                </p>
                              </div>
                            </div>
                            <span className="font-bold text-sm text-emerald-700">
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
                                  Venda {item.value > 0 ? `• ${formatCurrency(item.value)}` : ''}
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
                  value={newPauseTypeInput}
                  onChange={(e) => setNewPauseTypeInput(e.target.value)}
                  placeholder="Ex: Reunião, Treinamento, Estoque..."
                  className="flex-1 px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <button
                  type="submit"
                  className="px-5 py-3 bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold rounded-xl flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-5 h-5" />
                  <span>Adicionar Pausa</span>
                </button>
              </form>
              <div className="space-y-2">
                {pauseTypes.map((pauseName) => (
                  <div
                    key={pauseName}
                    className="p-3.5 bg-amber-50/50 border border-amber-200 rounded-xl flex items-center justify-between"
                  >
                    <span className="font-bold text-slate-900">{pauseName}</span>
                    <button
                      type="button"
                      onClick={() => onRemovePauseType(pauseName)}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {settingsTab === 'lossReasons' && (
            <div className="space-y-4">
              <form onSubmit={handleAddLossSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={newLossReasonInput}
                  onChange={(e) => setNewLossReasonInput(e.target.value)}
                  placeholder="Novo motivo de não venda..."
                  className="flex-1 px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
                <button
                  type="submit"
                  className="px-5 py-3 bg-rose-600 hover:bg-rose-700 text-white font-extrabold rounded-xl flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-5 h-5" />
                  <span>Adicionar Motivo</span>
                </button>
              </form>
              <div className="space-y-2">
                {lossReasons.map((reason) => (
                  <div
                    key={reason}
                    className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between"
                  >
                    <span className="font-bold text-slate-900">{reason}</span>
                    <button
                      type="button"
                      onClick={() => onRemoveLossReason(reason)}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {settingsTab === 'security' && (
            <form onSubmit={handleAdminCredsSubmit} className="max-w-md space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                  Novo Usuário Administrador
                </label>
                <input
                  type="text"
                  value={editAdminUser}
                  onChange={(e) => setEditAdminUser(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                  Nova Senha Administrador
                </label>
                <input
                  type="text"
                  value={editAdminPass}
                  onChange={(e) => setEditAdminPass(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                />
              </div>

              {adminSavedFeedback && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-sm font-bold">
                  Credenciais de administrador atualizadas com sucesso!
                </div>
              )}

              <button
                type="submit"
                className="px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl transition cursor-pointer"
              >
                Salvar Nova Senha Admin
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
