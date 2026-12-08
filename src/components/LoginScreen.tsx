import React, { useState } from 'react';
import { AlertCircle, ArrowRight, Lock, User } from 'lucide-react';

interface LoginScreenProps {
  onSuccess: () => void;
}

const LOGO_URL = '/assets/aistudio/05_b2f866d7.jpeg';

export function LoginScreen({ onSuccess }: LoginScreenProps) {
  const [loginUser, setLoginUser] = useState('vendas');
  const [loginPass, setLoginPass] = useState('123');
  const [loginError, setLoginError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginUser.trim().toLowerCase() === 'vendas' && loginPass.trim() === '123') {
      setLoginError('');
      onSuccess();
    } else {
      setLoginError('Usuário ou senha inválidos. Utilize vendas / 123.');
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
              <span>Loja Matriz · Terminal de Piso</span>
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

        {/* Painel do Formulário de Acesso */}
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
                  Acesso ao Terminal
                </h2>
                <p className="text-xs text-slate-500">
                  Entre para gerenciar a fila da vez e atendimentos
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-user"
                className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2"
              >
                Usuário do Terminal
              </label>
              <div className="relative">
                <User className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  id="login-user"
                  type="text"
                  value={loginUser}
                  onChange={(e) => setLoginUser(e.target.value)}
                  className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-semibold text-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                  placeholder="vendas"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-pass"
                className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2"
              >
                Senha de Acesso
              </label>
              <div className="relative">
                <Lock className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  id="login-pass"
                  type="password"
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-semibold text-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                  placeholder="•••"
                />
              </div>
            </div>

            {loginError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-4 bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-700 hover:to-emerald-700 active:scale-[0.99] text-white font-bold text-lg rounded-xl shadow-lg shadow-blue-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Entrar no Sistema</span>
              <ArrowRight className="w-5 h-5" />
            </button>

            <div className="pt-2 text-center">
              <span className="inline-block px-3 py-1.5 bg-slate-100 text-slate-500 rounded-lg text-xs font-medium">
                Acesso padrão do tablet: <strong className="text-slate-700">vendas</strong> • Senha:{' '}
                <strong className="text-slate-700">123</strong>
              </span>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
