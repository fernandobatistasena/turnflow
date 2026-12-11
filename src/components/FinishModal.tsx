import { useState } from 'react';
import { CheckCircle2, X, XCircle } from 'lucide-react';
import { AttendingSession, OutcomeType, Seller } from '../types';
import { formatDuration } from '../utils/format';

interface FinishModalProps {
  session: AttendingSession;
  seller: Seller | undefined;
  lossReasons: string[];
  now: number;
  onCancel: () => void;
  onConfirm: (payload: {
    outcomeType: OutcomeType;
    saleValue: number;
    saleItems: number;
    lossReason: string | null;
  }) => void;
}

export function FinishModal({
  session,
  seller,
  lossReasons,
  now,
  onCancel,
  onConfirm,
}: FinishModalProps) {
  const [outcomeType, setOutcomeType] = useState<OutcomeType | null>(null);
  const [saleValue, setSaleValue] = useState('');
  const [saleItems, setSaleItems] = useState('1');
  const [selectedLossReason, setSelectedLossReason] = useState('');
  const [customLossNote, setCustomLossNote] = useState('');

  const isDisabled = !outcomeType || (outcomeType === 'LOSS' && !selectedLossReason);

  const handleConfirm = () => {
    if (!outcomeType || isDisabled) return;

    const rawValue =
      outcomeType === 'SALE' ? parseFloat(saleValue.replace(',', '.')) || 0 : 0;
    const parsedValue = Number.isFinite(rawValue) ? Math.max(0, rawValue) : 0;
    const rawItems = outcomeType === 'SALE' ? parseInt(saleItems, 10) || 1 : 0;
    const parsedItems = Number.isFinite(rawItems) ? Math.max(0, rawItems) : 0;
    const lossReason =
      outcomeType === 'LOSS'
        ? selectedLossReason === 'Outro motivo' && customLossNote.trim()
          ? `Outro: ${customLossNote.trim()}`.slice(0, 120)
          : (selectedLossReason || 'Não informado').slice(0, 120)
        : null;

    onConfirm({
      outcomeType,
      saleValue: parsedValue,
      saleItems: parsedItems,
      lossReason,
    });
  };

  return (
    <div
      className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-extrabold">Finalizar Atendimento</h3>
            <p className="text-xs text-slate-400">
              {seller?.name || ''} • Duração:{' '}
              <strong className="text-white font-mono">
                {formatDuration(session.startTime, now)}
              </strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 rounded-xl cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setOutcomeType('SALE')}
              className={`p-4 rounded-2xl border-2 font-extrabold text-base flex flex-col items-center gap-2 transition cursor-pointer ${
                outcomeType === 'SALE'
                  ? 'bg-emerald-50 border-emerald-600 text-emerald-800 shadow-md'
                  : 'bg-white border-slate-200 text-slate-600 hover:border-emerald-300'
              }`}
            >
              <CheckCircle2 className="w-8 h-8 text-emerald-600" />
              <span>VENDEU</span>
            </button>

            <button
              type="button"
              onClick={() => setOutcomeType('LOSS')}
              className={`p-4 rounded-2xl border-2 font-extrabold text-base flex flex-col items-center gap-2 transition cursor-pointer ${
                outcomeType === 'LOSS'
                  ? 'bg-rose-50 border-rose-600 text-rose-800 shadow-md'
                  : 'bg-white border-slate-200 text-slate-600 hover:border-rose-300'
              }`}
            >
              <XCircle className="w-8 h-8 text-rose-600" />
              <span>NÃO VENDEU</span>
            </button>
          </div>

          {outcomeType === 'SALE' && (
            <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-emerald-900 mb-1">
                    Valor da Venda (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={saleValue}
                    onChange={(e) => setSaleValue(e.target.value)}
                    placeholder="0,00"
                    className="w-full px-3.5 py-2.5 bg-white border border-emerald-300 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-emerald-900 mb-1">
                    Qtd. Peças
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={saleItems}
                    onChange={(e) => setSaleItems(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-emerald-300 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>
            </div>
          )}

          {outcomeType === 'LOSS' && (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              <label className="block text-xs font-bold uppercase text-slate-500">
                Selecione o motivo da não venda:
              </label>
              {[...lossReasons, 'Outro motivo'].map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => setSelectedLossReason(reason)}
                  className={`w-full p-3 text-left rounded-xl border-2 text-sm font-bold transition cursor-pointer ${
                    selectedLossReason === reason
                      ? 'bg-rose-50 border-rose-600 text-rose-900'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  {reason}
                </button>
              ))}
              {selectedLossReason === 'Outro motivo' && (
                <input
                  type="text"
                  maxLength={110}
                  value={customLossNote}
                  onChange={(e) => setCustomLossNote(e.target.value)}
                  placeholder="Descreva o motivo..."
                  className="w-full px-3.5 py-2.5 border border-rose-300 rounded-xl text-sm font-medium mt-2"
                />
              )}
            </div>
          )}

          <button
            type="button"
            disabled={isDisabled}
            onClick={handleConfirm}
            className="w-full py-4 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-extrabold text-base rounded-2xl shadow-lg transition cursor-pointer"
          >
            Confirmar e Voltar para o Final da Fila
          </button>
        </div>
      </div>
    </div>
  );
}
