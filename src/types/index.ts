export type UserStatus = 'active' | 'suspended' | 'archived';

export interface User {
  id: string;
  uid: string;
  name: string;
  email: string;
  phone?: string;
  tradingBalance: number;
  fundingBalance: number;
  status: UserStatus;
  isOnline: boolean;
  avatar?: string;
  createdAt: string;
  lastLogin: string;
  referredByUid?: string;
  role?: 'user' | 'admin' | 'superadmin';
  password?: string;
}

export type TradeType = 'BUY' | 'SELL';
export type TradeStatus = 'OPEN' | 'CLOSED';

export interface Trade {
  id: string;
  userId: string;
  userName: string;
  symbol: string;
  type: TradeType;
  leverage: number;
  margin: number;
  positionSize: number;
  entryPrice: number;
  currentPrice: number;
  exitPrice?: number;
  status: TradeStatus;
  durationMinutes: number;
  openedAt: string;
  closedAt?: string;
  expiresAt: string;
  expiresAtMs?: number;
  pnl: number;
  pnlPercent: number;
  fee: number;
  scheduledOutcome?: 'WIN' | 'LOSS' | null;
  scheduledPercent?: number;
}

export type CustomerAgreementStatus = 'pending' | 'running' | 'success' | 'closed';

export interface CustomerAgreementStatusEntry {
  status: CustomerAgreementStatus;
  changedAt: string;
  changedBy: string;
}

export interface CustomerAgreement {
  id: string;
  userId: string;
  userName: string;
  uid: string;
  heading: string;
  details: string;
  status: CustomerAgreementStatus;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
  statusHistory: CustomerAgreementStatusEntry[];
}

export interface AgreementAdminRecord {
  id: string;
  userId: string;
  fullName: string;
  username: string;
  uid: string;
  agreementNumber: string;
  startDate: string;
  durationDays: number;
  endDate: string;
  tradingPurpose: string;
  tradeAmount: number;
  status: 'active' | 'completed' | 'cancelled';
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  statusReason?: string;
}

export interface SupportMessage {
  id: string;
  sender: 'user' | 'admin';
  senderName: string;
  text: string;
  timestamp: string;
  read: boolean;
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentType?: 'image' | 'file';
  isEdited?: boolean;
  isDeleted?: boolean;
  /** True for shared status notifications rendered as centered system events. */
  isSystem?: boolean;
  /** True for admin-only audit entries when a customer opens Support. */
  isVisitEvent?: boolean;
  /** Compact agreement metadata synced through the existing support ticket channel. Sensitive ID/signature/address data is deliberately excluded. */
  isAgreementEvent?: boolean;
  agreementData?: AgreementAdminRecord;
}

export type TicketStatus = 'pending' | 'answered' | 'closed';

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  status: TicketStatus;
  lastMessage: string;
  lastMessageTime: string;
  unreadAdminCount: number;
  unreadUserCount: number;
  isSessionClosed?: boolean;
  sessionNumber?: number;
  messages: SupportMessage[];
}

export type Language = 'en' | 'bn' | 'hi' | 'ja' | 'zh' | 'pt' | 'ar' | 'es';

export type BalanceAdjustmentType = 'deposit' | 'withdrawal' | 'correction' | 'bonus' | 'refund' | 'trade_pnl';

export interface BalanceAdjustment {
  id: string;
  userId: string;
  userName: string;
  amount: number;
  type: BalanceAdjustmentType;
  previousBalance: number;
  newBalance: number;
  reason: string;
  adminId: string;
  adminName: string;
  timestamp: string;
}

export type RequestStatus = 'pending' | 'approved' | 'rejected';

export interface DepositRequest {
  id: string;
  userId: string;
  userName: string;
  amount: number;
  txid: string;
  paymentMethod: string;
  network?: string;
  status: RequestStatus;
  timestamp: string;
  note?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface WithdrawalRequest {
  id: string;
  userId: string;
  userName: string;
  amount: number;
  accountHolderName: string;
  bankOrAddress: string;
  network: string;
  status: RequestStatus;
  timestamp: string;
  rejectReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  withdrawalType?: 'USD' | 'USDT';
  sourceWallet?: 'funding' | 'trading';
  notes?: string;
}

export interface MarketCoin {
  symbol: string;
  name: string;
  price: number;
  basePrice: number;
  change24h: number;
  high24h: number;
  low24h: number;
  spread: number;
  priceOffset: number; // For educational/testing calibration
  maxLeverage: number;
  status: 'active' | 'paused';
}

export interface AuditLog {
  id: string;
  adminName: string;
  adminId: string;
  action: string;
  target: string;
  details: string;
  timestamp: string;
}

export interface SystemSettings {
  platformName: string;
  supportEmail: string;
  telegramSupport: string;
  announcement: string;
  tradingFeePercent: number;
  minDeposit: number;
  minWithdrawal: number;
  maxLeverageLimit: number;
  maintenanceMode: boolean;
  marketDataSource: 'live_stream' | 'simulated';
}

export interface ClientTradingAgreement {
  id: string;
  userId: string;
  agreementNumber: string;
  // 01 Client Information
  fullName: string;
  username: string;
  uid: string;
  country: string;
  city: string;
  address: string;
  phoneCode: string;
  phoneNumber: string;
  // 02 Agreement Details
  startDate: string;
  durationDays: 3 | 5 | 7 | number;
  endDate: string;
  tradingPurpose: string;
  tradeAmount: number;
  // 03 Identity Document
  identityDocName?: string;
  identityDocUrl?: string;
  // 04 Signature
  signatureDataUrl: string;
  // 05 Verification
  ageConfirmed: boolean;
  termsAgreed: boolean;
  // Meta
  status: 'active' | 'completed' | 'pending' | 'cancelled';
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  statusReason?: string;
}

