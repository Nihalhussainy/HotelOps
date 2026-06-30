package com.stockroom.stockroom.dto;

import com.stockroom.stockroom.domain.StockUnit;
import java.math.BigDecimal;

public record InventoryItemResponse(
        Long propertyId,
        String propertyName,
        Long ingredientId,
        String ingredientName,
        String category,
        StockUnit baseUnit,
        BigDecimal currentQuantity,
        BigDecimal parLevel,
        BigDecimal reorderLevel,
        boolean lowStock
) {
}
