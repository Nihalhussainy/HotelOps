package com.stockroom.stockroom.dto;

import com.stockroom.stockroom.domain.StockUnit;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record PurchaseRequestCreateRequest(
        @NotNull Long ingredientId,
        @NotNull BigDecimal quantity,
        @NotNull StockUnit unit,
        String reason
) {
}