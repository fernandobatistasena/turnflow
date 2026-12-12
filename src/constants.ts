import { AdminCredentials, Seller } from './types';

export const INITIAL_SELLERS: Seller[] = [
  { id: 'v1', name: 'Ana (Vendedora A)', shortName: 'Ana', code: 'A', color: 'bg-blue-600', goalValue: 2000 },
  { id: 'v2', name: 'Bruno (Vendedor B)', shortName: 'Bruno', code: 'B', color: 'bg-emerald-600', goalValue: 2000 },
  { id: 'v3', name: 'Carla (Vendedora C)', shortName: 'Carla', code: 'C', color: 'bg-purple-600', goalValue: 2000 },
  { id: 'v4', name: 'Diego (Vendedor D)', shortName: 'Diego', code: 'D', color: 'bg-amber-600', goalValue: 2000 },
  { id: 'v5', name: 'Elena (Vendedora E)', shortName: 'Elena', code: 'E', color: 'bg-rose-600', goalValue: 2000 },
];

export const SELLER_BADGE_COLORS = [
  'bg-indigo-600',
  'bg-teal-600',
  'bg-cyan-600',
  'bg-fuchsia-600',
  'bg-orange-600',
  'bg-blue-600',
  'bg-emerald-600',
];

export const INITIAL_LOSS_REASONS = [
  'Preço / Condição de Pagamento',
  'Sem numeração / Falta no Estoque',
  'Só pesquisando / Olhando',
  'Não gostou do modelo / Estilo',
  'Troca / Devolução / Ajuste',
];

export const INITIAL_PAUSE_TYPES = [
  'Almoço',
  'Café / Lanche',
  'Arrumando Estoque',
  'Arrumando Seção',
  'Banheiro',
  'Atestado / Médico',
  'Férias',
];

export const DEFAULT_ADMIN_CREDS: AdminCredentials = {
  user: 'admin',
  pass: 'admin123',
};

export const STORAGE_KEY = 'turnflow_pro_html_v1';

export const LOGO_URL = `${import.meta.env.BASE_URL}assets/aistudio/05_b2f866d7.jpeg`;
