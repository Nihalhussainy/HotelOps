import { formatNumber } from '../utils/formatters';
import type { InventoryItem } from '../types';

export function InventoryTable({ items }: { items: InventoryItem[] }) {
  return (
    <div className="panel">
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Ingredient</th>
              <th>Current</th>
              <th>Par Level</th>
              <th>Unit</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.ingredientId}>
                <td>{item.ingredientName}</td>
                <td>
                  <span className={item.lowStock ? 'pill danger' : 'pill'}>{formatNumber(item.currentQuantity)}</span>
                </td>
                <td>{formatNumber(item.parLevel)}</td>
                <td>{item.baseUnit}</td>
                <td>{item.lowStock ? '⚠️ Low Stock' : '✓ Healthy'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
