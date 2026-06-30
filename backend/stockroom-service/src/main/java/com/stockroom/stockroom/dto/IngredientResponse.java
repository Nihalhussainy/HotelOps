package com.stockroom.stockroom.dto;

import com.stockroom.stockroom.domain.StockUnit;
import java.math.BigDecimal;

public record IngredientResponse(
        Long id,
        String name,
        String category,
        StockUnit baseUnit,
        BigDecimal parLevel,
        BigDecimal reorderLevel,
        BigDecimal packSize,
        boolean active
) {
}
