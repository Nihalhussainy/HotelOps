package com.stockroom.stockroom.dto;

import java.math.BigDecimal;
import java.util.List;

public record DashboardResponse(
        Long propertyId,
        String propertyName,
        BigDecimal totalCurrentStock,
        long totalIngredients,
        long lowStockCount,
        List<InventoryItemResponse> lowStockItems,
        List<TransactionResponse> recentTransactions
) {
}
