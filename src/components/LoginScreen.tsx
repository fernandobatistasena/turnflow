import React, { useState } from 'react';
import { AlertCircle, ArrowRight, Lock, Store, User } from 'lucide-react';

interface LoginScreenProps {
  onSuccess: () => void;
}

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
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 sm:p-6 select-none">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200">
        <div className="bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 p-8 text-center text-white">
          <div className="w-16 h-16 bg-blue-500/20 border border-blue-400/30 backdrop-blur-sm rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-inner">
            <Store className="w-9 h-9 text-blue-300" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">TurnFlow</h1>
          <p className="text-blue-200 text-sm mt-1">
            Controle Inteligente de Fluxo de Atendimento
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-5">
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
            className="w-full py-4 bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-bold text-lg rounded-xl shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer"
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
  );
}
