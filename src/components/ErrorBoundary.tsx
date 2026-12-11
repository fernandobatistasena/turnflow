import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Erro inesperado ao sincronizar com a nuvem.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('TurnFlow ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage =
        'Ocorreu uma falha de sincronização ou permissão com o banco na nuvem.';
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; operationType?: string };
        if (parsed?.error) {
          if (parsed.error.toLowerCase().includes('quota')) {
            friendlyMessage =
              'O limite diário gratuito de operações na nuvem foi atingido. Tente novamente após a renovação diária ou verifique o plano do projeto.';
          } else if (parsed.error.toLowerCase().includes('permission')) {
            friendlyMessage =
              'Sua conta atual não possui permissão para acessar esta loja na nuvem. Verifique se entrou com a conta correta.';
          } else {
            friendlyMessage = parsed.error;
          }
        }
      } catch {
        friendlyMessage = this.state.message || friendlyMessage;
      }

      return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
          <div className="w-full max-w-lg bg-white rounded-3xl p-8 shadow-2xl border border-slate-200 text-center space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                Atenção na Sincronização em Nuvem
              </h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">{friendlyMessage}</p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Recarregar Sistema</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
