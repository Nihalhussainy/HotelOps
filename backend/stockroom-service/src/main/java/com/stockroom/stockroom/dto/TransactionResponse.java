package com.stockroom.stockroom.dto;

import com.stockroom.stockroom.domain.StockTransactionType;
import com.stockroom.stockroom.domain.StockUnit;
import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record TransactionResponse(
        Long id,
        Long propertyId,
        String propertyName,
        Long ingredientId,
        String ingredientName,
        StockTransactionType transactionType,
        BigDecimal quantity,
        StockUnit unit,
        BigDecimal baseQuantity,
        BigDecimal signedBaseQuantity,
        String referenceType,
        String referenceNumber,
        String note,
        OffsetDateTime occurredAt
) {
}
