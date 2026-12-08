import React, { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { AdminCredentials } from '../types';

interface AdminLoginModalProps {
  adminCreds: AdminCredentials;
  onClose: () => void;
  onSuccess: () => void;
}

export function AdminLoginModal({
  adminCreds,
  onClose,
  onSuccess,
}: AdminLoginModalProps) {
  const [userInput, setUserInput] = useState('');
  const [passInput, setPassInput] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      userInput.trim().toLowerCase() === adminCreds.user.trim().toLowerCase() &&
      passInput.trim() === adminCreds.pass.trim()
    ) {
      setError('');
      onSuccess();
    } else {
      setError('Usuário ou senha de administrador incorretos.');
    }
  };

  return (
    <div
      className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-amber-400" />
            <div>
              <h3 className="font-extrabold text-lg leading-tight">Acesso Restrito</h3>
              <p className="text-xs text-slate-400">Configurações &amp; Relatórios Gerenciais</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 rounded-xl cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
              Usuário Administrador
            </label>
            <input
              type="text"
              autoFocus
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              placeholder="admin"
              className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
              Senha Administrador
            </label>
            <input
              type="password"
              value={passInput}
              onChange={(e) => setPassInput(e.target.value)}
              placeholder="••••••"
              className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {error && (
            <p className="text-xs font-bold text-rose-600 bg-rose-50 p-2.5 rounded-xl border border-rose-200">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-extrabold rounded-xl transition cursor-pointer"
          >
            Acessar Configurações
          </button>

          <p className="text-center text-[11px] text-slate-400">
            Padrão inicial: <strong>admin</strong> / <strong>admin123</strong>
          </p>
        </form>
      </div>
    </div>
  );
}
