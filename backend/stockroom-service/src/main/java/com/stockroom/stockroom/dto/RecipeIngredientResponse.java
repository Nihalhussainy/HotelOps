package com.stockroom.stockroom.dto;

import com.stockroom.stockroom.domain.StockUnit;
import java.math.BigDecimal;

public record RecipeIngredientResponse(
        Long ingredientId,
        String ingredientName,
        BigDecimal quantity,
        StockUnit unit
) {
}