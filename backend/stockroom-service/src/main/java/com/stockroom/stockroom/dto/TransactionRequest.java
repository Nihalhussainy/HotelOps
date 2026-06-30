package com.stockroom.stockroom.dto;

import com.stockroom.stockroom.domain.StockTransactionType;
import com.stockroom.stockroom.domain.StockUnit;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record TransactionRequest(
        @NotNull Long propertyId,
        @NotNull Long ingredientId,
        @NotNull StockTransactionType transactionType,
        @NotNull BigDecimal quantity,
        @NotNull StockUnit unit,
        String referenceType,
        String referenceNumber,
        String note,
        OffsetDateTime occurredAt
) {
}
