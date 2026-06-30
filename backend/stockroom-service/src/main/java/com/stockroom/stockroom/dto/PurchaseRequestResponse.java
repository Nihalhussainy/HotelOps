package com.stockroom.stockroom.dto;

import com.stockroom.stockroom.domain.PurchaseRequestStatus;
import com.stockroom.stockroom.domain.StockUnit;
import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record PurchaseRequestResponse(
        Long id,
        Long ingredientId,
        String ingredientName,
        BigDecimal requestedQuantity,
        StockUnit unit,
        BigDecimal currentStock,
        BigDecimal parLevel,
        PurchaseRequestStatus status,
        String reason,
        String reviewNote,
        String requestedBy,
        String reviewedBy,
        OffsetDateTime requestedAt,
        OffsetDateTime reviewedAt
) {
}