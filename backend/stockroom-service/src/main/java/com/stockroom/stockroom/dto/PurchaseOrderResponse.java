package com.stockroom.stockroom.dto;

import com.stockroom.stockroom.domain.PurchaseOrderStatus;
import java.time.OffsetDateTime;

public record PurchaseOrderResponse(
        Long id,
        String orderNumber,
        Long purchaseRequestId,
        String ingredientName,
        PurchaseOrderStatus status,
        String createdBy,
        OffsetDateTime createdAt
) {
}