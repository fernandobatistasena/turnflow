import { Trash2 } from 'lucide-react';

interface ResetConfirmModalProps {
  onCancel: () => void;
  onConfirm: () => void;
}

export function ResetConfirmModal({ onCancel, onConfirm }: ResetConfirmModalProps) {
  return (
    <div
      className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
        <div className="flex items-center gap-3 text-amber-600">
          <Trash2 className="w-6 h-6" />
          <h3 className="text-lg font-extrabold text-slate-900">Resetar Dia de Atendimento?</h3>
        </div>
        <p className="text-sm text-slate-600">
          Isso irá limpar a fila atual, encerrar os atendimentos ativos e zerar os indicadores
          de teste de hoje, retornando todos os vendedores para Offline.
        </p>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-5 py-2.5 rounded-xl font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
          >
            Sim, Resetar Tudo
          </button>
        </div>
      </div>
    </div>
  );
}
