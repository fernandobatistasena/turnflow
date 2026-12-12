export interface Seller {
  id: string;
  name: string;
  shortName: string;
  code: string;
  color: string;
  orderIndex?: number;
  goalValue?: number;
}

export interface StoreMember {
  uid: string;
  storeId: string;
  role: 'operator' | 'manager';
  addedBy: string;
}

export interface QueueItem {
  sellerId: string;
  joinedAt: number;
}

export interface AttendingSession {
  sellerId: string;
  startTime: number;
}

export interface PausedSession {
  sellerId: string;
  reason: string;
  startTime: number;
}

export type OutcomeType = 'SALE' | 'LOSS';

export interface AttendanceRecord {
  id: string;
  sellerId: string;
  sellerName: string;
  startTime: number;
  endTime: number;
  durationSec: number;
  sold: boolean;
  value: number;
  items: number;
  lossReason: string | null;
}

export interface PauseRecord {
  id: string;
  sellerId: string;
  sellerName: string;
  reason: string;
  startTime: number;
  endTime: number;
  durationSec: number;
}

export interface AvailableRecord {
  id: string;
  sellerId: string;
  sellerName: string;
  startTime: number;
  endTime: number;
  durationSec: number;
  exitReason: 'OFFLINE' | 'PAUSE' | 'ATTENDANCE';
}

export interface AdminCredentials {
  user: string;
  pass: string;
}

export interface DailyStats {
  total: number;
  totalSalesCount: number;
  totalLossesCount: number;
  totalRevenue: number;
  totalItemsSold: number;
  totalGoal: number;
  goalProgressPct: number;
  conversionRate: number;
  averageTicket: number;
  itemsPerSale: number;
}

export interface LossReasonBreakdown {
  reason: string;
  count: number;
  pct: number;
}

export interface SellerTimerAnalytics {
  seller: Seller;
  currentStatus: string;
  goalValue: number;
  revenue: number;
  goalProgressPct: number;
  attendCount: number;
  salesCount: number;
  lossesCount: number;
  conversionRate: number;
  itemsSold: number;
  averageTicket: number;
  itemsPerSale: number;
  totalAttendSec: number;
  tmaSec: number;
  tmaSalesSec: number;
  tmaLossSec: number;
  totalAvailableSec: number;
  workedFloorSec: number;
  totalPauseSec: number;
  pauseCount: number;
  totalLoggedSec: number;
  attendPct: number;
  availablePct: number;
  pausePct: number;
  shiftEfficiencyPct: number;
  lossReasons: LossReasonBreakdown[];
}

export interface PauseReasonSummary {
  reason: string;
  count: number;
  totalSec: number;
}

export interface TimerAnalytics {
  perSeller: SellerTimerAnalytics[];
  storeTotalAttendSec: number;
  storeTotalAvailableSec: number;
  storeWorkedFloorSec: number;
  storeTotalPauseSec: number;
  storeTotalLoggedSec: number;
  storeEfficiencyPct: number;
  storeTmaSec: number;
  storeTmaSalesSec: number;
  storeTmaLossSec: number;
  pauseByReason: PauseReasonSummary[];
  lossByReason: LossReasonBreakdown[];
}
