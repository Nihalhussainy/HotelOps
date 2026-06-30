export function formatNumber(value: number) {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 }).format(value);
}

export function computeTopIngredients(purchaseRequests: any[]) {
  const counts = purchaseRequests.reduce((acc, request) => {
    acc[request.ingredientName] = (acc[request.ingredientName] ?? 0) + request.requestedQuantity;
    return acc;
  }, {} as Record<string, number>);

  const sorted = Object.entries(counts)
    .map(([ingredientName, count]) => ({ ingredientName, count }))
    .sort((a, b) => (b.count as number) - (a.count as number))
    .slice(0, 5);

  const max = (sorted[0]?.count as number) ?? 1;
  return sorted.map((item) => ({
    ...item,
    percentage: max > 0 ? Math.round(((item.count as number) / max) * 100) : 0,
  }));
}

export function countOrderStatus(purchaseOrders: any[]) {
  const counts = purchaseOrders.reduce(
    (acc, order) => {
      acc[order.status] = (acc[order.status] ?? 0) + 1;
      return acc;
    },
    { CREATED: 0, SENT: 0, total: 0 } as Record<string, number>
  );
  counts.total = purchaseOrders.length;
  return counts;
}

export function aggregateIngredientUsage(transactions: any[]) {
  const usage = transactions
    .filter((txn) => txn.transactionType === 'CONSUME')
    .reduce((acc, txn) => {
      acc[txn.ingredientName] = (acc[txn.ingredientName] ?? 0) + Math.abs(txn.baseQuantity);
      return acc;
    }, {} as Record<string, number>);

  const sorted = Object.entries(usage)
    .map(([ingredientName, total]) => ({ ingredientName, total }))
    .sort((a, b) => (b.total as number) - (a.total as number))
    .slice(0, 5);

  const max = (sorted[0]?.total as number) ?? 1;
  return sorted.map((item) => ({
    ...item,
    percentage: max > 0 ? Math.round(((item.total as number) / max) * 100) : 0,
  }));
}

export function computeRecipeUsage(transactions: any[], recipes: any[]) {
  const recipeCounts = transactions
    .filter((txn) => txn.transactionType === 'CONSUME' && txn.referenceNumber)
    .reduce((acc, txn) => {
      const recipeName = txn.referenceNumber as string;
      if (!recipes.some((recipe) => recipe.name === recipeName)) return acc;
      acc[recipeName] = (acc[recipeName] ?? 0) + 1;
      return acc;
    }, {} as Record<string, number>);

  const sorted = Object.entries(recipeCounts)
    .map(([recipeName, count]) => ({ recipeName, count }))
    .sort((a, b) => (b.count as number) - (a.count as number))
    .slice(0, 5);

  const max = (sorted[0]?.count as number) ?? 1;
  return sorted.map((item) => ({
    ...item,
    percentage: max > 0 ? Math.round(((item.count as number) / max) * 100) : 0,
  }));
}

export function computeAverageApprovalTime(approvedRequests: any[]) {
  if (approvedRequests.length === 0) return 'N/A';
  const totalHours = approvedRequests.reduce((sum, request) => {
    if (!request.reviewedAt) return sum;
    const requestedAt = new Date(request.requestedAt).getTime();
    const reviewedAt = new Date(request.reviewedAt).getTime();
    return sum + Math.max(0, reviewedAt - requestedAt) / 3600000;
  }, 0);
  const avg = totalHours / approvedRequests.length;
  if (avg < 24) return `${Math.round(avg)}h`;
  return `${(avg / 24).toFixed(1)}d`;
}

export function countPendingRequestAgeBuckets(pendingRequests: any[]) {
  const buckets = { 'Under 24h': 0, '1-3 days': 0, '3+ days': 0 } as Record<string, number>;
  const now = Date.now();
  pendingRequests.forEach((request) => {
    const ageMs = now - new Date(request.requestedAt).getTime();
    const ageDays = ageMs / 86400000;
    if (ageDays < 1) buckets['Under 24h'] += 1;
    else if (ageDays < 3) buckets['1-3 days'] += 1;
    else buckets['3+ days'] += 1;
  });
  return buckets;
}
