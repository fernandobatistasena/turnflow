import { ArrowRight, Coffee, X } from 'lucide-react';
import { Seller } from '../types';

interface PauseModalProps {
  seller: Seller | undefined;
  pauseTypes: string[];
  onClose: () => void;
  onSelectReason: (reason: string) => void;
}

export function PauseModal({
  seller,
  pauseTypes,
  onClose,
  onSelectReason,
}: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden">
        <div className="bg-amber-500 text-slate-950 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Coffee className="w-6 h-6" />
            <div>
              <h3 className="font-extrabold text-lg leading-tight">Iniciar Pausa</h3>
              <p className="text-xs font-semibold text-amber-950">{seller?.name || ''}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-amber-950/10 hover:bg-amber-950/20 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-2.5 max-h-[65vh] overflow-y-auto">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            Selecione o motivo da ausência:
          </p>
          {pauseTypes.map((reason) => (
            <button
              key={reason}
              type="button"
              onClick={() => onSelectReason(reason)}
              className="w-full p-3.5 text-left rounded-xl border-2 border-slate-200 hover:border-amber-500 hover:bg-amber-50 font-bold text-slate-800 flex items-center justify-between transition cursor-pointer"
            >
              <span>{reason}</span>
              <ArrowRight className="w-4 h-4 text-amber-600" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
