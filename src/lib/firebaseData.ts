import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  deleteDoc,
  runTransaction,
} from 'firebase/firestore';
import { firestore } from './firebase';
import type { Trade } from '../types';

const removeUndefinedValues = (value: any): any => {
  if (Array.isArray(value)) {
    return value.map((item) => item === undefined ? null : removeUndefinedValues(item));
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, item]) => item !== undefined)
        .map(([key, item]) => [key, removeUndefinedValues(item)])
    );
  }
  return value;
};

const withDocumentId = <T,>(id: string, value: unknown): T => {
  if (value && typeof value === 'object') {
    const data = value as Record<string, unknown>;
    return { ...data, id: data.id ?? id } as T;
  }
  return value as T;
};

const getDatabase = () => {
  if (!firestore) {
    throw new Error('Firebase Firestore is not configured.');
  }
  return firestore;
};

export const saveFirebaseDocument = async <T extends object>(
  collectionName: string,
  documentId: string,
  data: T
): Promise<void> => {
  await setDoc(
    doc(getDatabase(), collectionName, documentId),
    removeUndefinedValues(data),
    { merge: true }
  );
};

export const fetchFirebaseCollection = async <T>(
  collectionName: string
): Promise<T[]> => {
  const snapshot = await getDocs(
    collection(getDatabase(), collectionName)
  );
  return snapshot.docs.map((item) => withDocumentId<T>(item.id, item.data()));
};

export const subscribeFirebaseCollection = <T>(
  collectionName: string,
  callback: (items: T[]) => void,
  onError?: (error: Error) => void
) => {
  return onSnapshot(
    collection(getDatabase(), collectionName),
    (snapshot) => {
      callback(snapshot.docs.map((item) => withDocumentId<T>(item.id, item.data())));
    },
    (error) => {
      console.error('[Firebase Realtime]', error);
      onError?.(error);
    }
  );
};

export const deleteFirebaseDocument = async (
  collectionName: string,
  documentId: string
): Promise<void> => {
  await deleteDoc(doc(getDatabase(), collectionName, documentId));
};

export interface AtomicTradeSettlementOptions {
  outcome?: 'WIN' | 'LOSS' | null;
  percent?: number;
  marketPrice?: number;
  respectScheduledOutcome?: boolean;
  closedAt?: string;
}

export interface AtomicTradeSettlementResult {
  settled: boolean;
  trade: Trade;
  userId: string;
  tradingBalance: number;
}

/**
 * Atomically closes a trade and credits its margin plus realized P/L to its owner.
 * The transaction reads the current cloud state, so simultaneous Admin/customer
 * settlement attempts cannot pay twice or overwrite an already-closed outcome.
 */
export const settleFirebaseTradeAtomically = async (
  tradeId: string,
  options: AtomicTradeSettlementOptions = {}
): Promise<AtomicTradeSettlementResult> => {
  const database = getDatabase();
  return runTransaction(database, async (transaction) => {
    const tradeRef = doc(database, 'trades', tradeId);
    const tradeSnapshot = await transaction.get(tradeRef);
    if (!tradeSnapshot.exists()) {
      throw new Error(`Trade ${tradeId} was not found in Firebase.`);
    }

    const trade = withDocumentId<Trade>(tradeId, tradeSnapshot.data());
    if (!trade.userId) {
      throw new Error(`Trade ${tradeId} has no customer owner.`);
    }

    const userRef = doc(database, 'users', trade.userId);
    const userSnapshot = await transaction.get(userRef);
    if (!userSnapshot.exists()) {
      throw new Error(`Customer account for trade ${tradeId} was not found.`);
    }
    const userData = userSnapshot.data();
    const currentBalance = Number(userData.tradingBalance || 0);

    if (trade.status !== 'OPEN') {
      return {
        settled: false,
        trade,
        userId: trade.userId,
        tradingBalance: currentBalance,
      };
    }

    const scheduledOutcome = trade.scheduledOutcome === 'WIN' || trade.scheduledOutcome === 'LOSS'
      ? trade.scheduledOutcome
      : null;
    const effectiveOutcome = options.outcome === 'WIN' || options.outcome === 'LOSS'
      ? options.outcome
      : options.respectScheduledOutcome === false
        ? null
        : scheduledOutcome;

    const rawPercent = Number(
      options.percent ?? trade.scheduledPercent ?? (effectiveOutcome === 'WIN' ? 35 : 100)
    );
    const percent = Number.isFinite(rawPercent) ? Math.max(0, rawPercent) : 0;
    const margin = Math.max(0, Number(trade.margin || 0));
    const leverage = Math.max(1, Number(trade.leverage || 1));
    const precision = Number(trade.entryPrice) > 100 ? 2 : 4;
    let finalExitPrice = Number(options.marketPrice ?? trade.currentPrice ?? trade.entryPrice);
    let finalPnl = 0;
    let finalPnlPercent = 0;

    if (effectiveOutcome === 'WIN') {
      finalPnl = Number((margin * (percent / 100)).toFixed(2));
      finalPnlPercent = percent;
      const move = (percent / 100) / leverage;
      finalExitPrice = Number((
        Number(trade.entryPrice) * (trade.type === 'BUY' ? 1 + move : 1 - move)
      ).toFixed(precision));
    } else if (effectiveOutcome === 'LOSS') {
      finalPnl = -Number((margin * (percent / 100)).toFixed(2));
      finalPnlPercent = -percent;
      const move = (percent / 100) / leverage;
      finalExitPrice = Number((
        Number(trade.entryPrice) * (trade.type === 'BUY' ? 1 - move : 1 + move)
      ).toFixed(precision));
    } else {
      const entry = Number(trade.entryPrice || 0);
      const size = Number(trade.positionSize || margin * leverage);
      if (entry > 0) {
        finalPnl = trade.type === 'BUY'
          ? ((finalExitPrice - entry) / entry) * size
          : ((entry - finalExitPrice) / entry) * size;
      }
      finalPnl = Number(finalPnl.toFixed(2));
      finalPnlPercent = margin > 0 ? Number(((finalPnl / margin) * 100).toFixed(2)) : 0;
    }

    if (!Number.isFinite(finalExitPrice) || finalExitPrice <= 0) {
      finalExitPrice = Number(trade.currentPrice || trade.entryPrice || 0);
    }

    const finalReturn = Math.max(0, Number((margin + finalPnl).toFixed(2)));
    const updatedBalance = Number((currentBalance + finalReturn).toFixed(2));
    const closedTrade: Trade = {
      ...trade,
      status: 'CLOSED',
      currentPrice: finalExitPrice,
      exitPrice: finalExitPrice,
      pnl: finalPnl,
      pnlPercent: Number(finalPnlPercent.toFixed(2)),
      closedAt: options.closedAt || new Date().toISOString().replace('T', ' ').slice(0, 19),
    };

    transaction.update(tradeRef, removeUndefinedValues(closedTrade));
    transaction.update(userRef, { tradingBalance: updatedBalance });

    return {
      settled: true,
      trade: closedTrade,
      userId: trade.userId,
      tradingBalance: updatedBalance,
    };
  });
};

/** Update a live price snapshot only while the Firestore trade is still OPEN. */
export const updateOpenFirebaseTradeSnapshot = async (
  tradeId: string,
  snapshot: { currentPrice: number; pnl: number; pnlPercent: number }
): Promise<boolean> => {
  const database = getDatabase();
  return runTransaction(database, async (transaction) => {
    const tradeRef = doc(database, 'trades', tradeId);
    const tradeSnapshot = await transaction.get(tradeRef);
    if (!tradeSnapshot.exists()) return false;
    if (tradeSnapshot.data().status !== 'OPEN') return false;
    transaction.update(tradeRef, snapshot);
    return true;
  });
};

/** Save an Admin-scheduled outcome without rewriting other live trade fields. */
export const scheduleFirebaseTradeOutcome = async (
  tradeId: string,
  outcome: 'WIN' | 'LOSS' | null,
  percent: number
): Promise<void> => {
  const database = getDatabase();
  await runTransaction(database, async (transaction) => {
    const tradeRef = doc(database, 'trades', tradeId);
    const snapshot = await transaction.get(tradeRef);
    if (!snapshot.exists()) throw new Error(`Trade ${tradeId} was not found in Firebase.`);
    const trade = snapshot.data() as Partial<Trade>;
    if (trade.status !== 'OPEN') throw new Error('This trade is already closed.');
    transaction.update(tradeRef, {
      scheduledOutcome: outcome,
      scheduledPercent: percent,
    });
  });
};
