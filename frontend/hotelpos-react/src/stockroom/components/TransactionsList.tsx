import { formatNumber } from '../utils/formatters';
import type { StockTransaction } from '../types';

export function TransactionsList({ transactions }: { transactions: StockTransaction[] }) {
  return (
    <div className="activity-list">
      {transactions.map((txn) => (
        <article key={txn.id} className="activity-item">
          <div>
            <strong>{txn.ingredientName}</strong>
            <span>{txn.transactionType}</span>
          </div>
          <div className="activity-meta">
            <span className={`pill ${txn.signedBaseQuantity < 0 ? 'danger' : ''}`}>
              {txn.signedBaseQuantity < 0 ? '−' : '+'}
              {formatNumber(Math.abs(txn.signedBaseQuantity))} {txn.unit}
            </span>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              {new Date(txn.occurredAt).toLocaleDateString()}
            </span>
          </div>
        </article>
      ))}
    </div>
  );
}
