import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { AlertCircle, Cloud, Loader2, ShieldCheck } from 'lucide-react';
import { LOGO_URL } from '../constants';
import { auth, googleProvider } from '../firebase';

interface LoginScreenProps {
  authReady: boolean;
}

export function LoginScreen({ authReady }: LoginScreenProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [loginError, setLoginError] = useState('');

  const handleGoogleSignIn = async () => {
    setLoginError('');
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setLoginError('O login foi cancelado antes da conclusão.');
      } else if (code === 'auth/popup-blocked') {
        setLoginError(
          'O navegador bloqueou a janela do Google. Permita pop-ups para este endereço e tente novamente.'
        );
      } else {
        setLoginError('Não foi possível entrar com sua conta Google. Tente novamente.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 flex items-center justify-center p-4 sm:p-6 select-none">
      <div className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200/80 grid grid-cols-1 md:grid-cols-12">
        {/* Painel Visual com o Logotipo Oficial TurnFlow */}
        <div className="md:col-span-6 relative min-h-[230px] md:min-h-[500px] bg-slate-900 overflow-hidden flex flex-col justify-end">
          <img
            src={LOGO_URL}
            alt="TurnFlow - Controle Inteligente de Fluxo de Atendimento"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-slate-950/10" />

          <div className="relative z-10 p-6 sm:p-7 text-white">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 backdrop-blur-md text-emerald-200 text-xs font-bold mb-2.5">
              <Cloud className="w-3.5 h-3.5" />
              <span>Sincronização em Tempo Real na Nuvem</span>
            </div>
            <h1 className="text-3xl font-black tracking-tight leading-none">
              <span className="text-white">Turn</span>
              <span className="text-emerald-400">Flow</span>
            </h1>
            <p className="text-slate-200 text-sm mt-1.5 font-medium">
              Controle Inteligente de Fluxo de Atendimento
            </p>
          </div>
        </div>

        {/* Painel do Acesso Google em Nuvem */}
        <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-center bg-white">
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-11 h-11 rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-gradient-to-br from-blue-600 to-emerald-500 shrink-0">
                <img
                  src={LOGO_URL}
                  alt="Emblema TurnFlow"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 leading-tight">
                  Acesso na Nuvem
                </h2>
                <p className="text-xs text-slate-500">
                  Entre com sua conta Google para sincronizar todos os dispositivos da loja
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Fila, Atendimentos e Relatórios na Nuvem</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Ao entrar com a mesma conta Google em outros tablets ou computadores (ou vincular
                operadores em Configurações), toda movimentação da fila atualiza ao vivo.
              </p>
            </div>

            {loginError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={!authReady || signingIn}
              className="w-full py-4 px-5 bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-700 hover:to-emerald-700 disabled:opacity-60 active:scale-[0.99] text-white font-bold text-base sm:text-lg rounded-xl shadow-lg shadow-blue-600/25 transition-all flex items-center justify-center gap-3 cursor-pointer"
            >
              {!authReady || signingIn ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>{!authReady ? 'Conectando à nuvem...' : 'Autenticando...'}</span>
                </>
              ) : (
                <>
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#FFFFFF"
                      d="M21.35 11.1h-9.17v2.98h5.27c-.23 1.47-1.68 4.31-5.27 4.31-3.17 0-5.76-2.63-5.76-5.89s2.59-5.89 5.76-5.89c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.08 14.68 3.2 12.18 3.2 7.22 3.2 3.2 7.22 3.2 12.2s4.02 9 8.98 9c5.18 0 8.62-3.64 8.62-8.77 0-.59-.06-1.04-.15-1.33z"
                    />
                  </svg>
                  <span>Entrar com Google</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
