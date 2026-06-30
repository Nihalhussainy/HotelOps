package com.stockroom.stockroom.dto;

import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record PrepareDishRequest(
        @NotNull BigDecimal quantity
) {
}