package com.stockroom.stockroom.service;

import com.stockroom.stockroom.domain.IngredientEntity;
import com.stockroom.stockroom.domain.StockUnit;
import java.math.BigDecimal;
import java.math.RoundingMode;
import org.springframework.stereotype.Component;

@Component
public class UnitConversionService {

    public BigDecimal toBaseQuantity(IngredientEntity ingredient, BigDecimal quantity, StockUnit unit) {
        if (ingredient.getBaseUnit() == unit) {
            return quantity;
        }

        return switch (ingredient.getBaseUnit()) {
            case KG -> convertMassToKilograms(quantity, unit);
            case G -> convertMassToGrams(quantity, unit);
            case L -> convertVolumeToLitres(quantity, unit);
            case ML -> convertVolumeToMillilitres(quantity, unit);
            case PIECE -> convertCountToPieces(ingredient, quantity, unit);
            case CASE, PACK -> throw new IllegalArgumentException("Base unit CASE and PACK are not supported as stock bases");
        };
    }

    private BigDecimal convertMassToKilograms(BigDecimal quantity, StockUnit unit) {
        return switch (unit) {
            case KG -> quantity;
            case G -> quantity.divide(BigDecimal.valueOf(1000), 3, RoundingMode.HALF_UP);
            default -> throw unsupported(unit, StockUnit.KG);
        };
    }

    private BigDecimal convertMassToGrams(BigDecimal quantity, StockUnit unit) {
        return switch (unit) {
            case G -> quantity;
            case KG -> quantity.multiply(BigDecimal.valueOf(1000));
            default -> throw unsupported(unit, StockUnit.G);
        };
    }

    private BigDecimal convertVolumeToLitres(BigDecimal quantity, StockUnit unit) {
        return switch (unit) {
            case L -> quantity;
            case ML -> quantity.divide(BigDecimal.valueOf(1000), 3, RoundingMode.HALF_UP);
            default -> throw unsupported(unit, StockUnit.L);
        };
    }

    private BigDecimal convertVolumeToMillilitres(BigDecimal quantity, StockUnit unit) {
        return switch (unit) {
            case ML -> quantity;
            case L -> quantity.multiply(BigDecimal.valueOf(1000));
            default -> throw unsupported(unit, StockUnit.ML);
        };
    }

    private BigDecimal convertCountToPieces(IngredientEntity ingredient, BigDecimal quantity, StockUnit unit) {
        if (unit == StockUnit.PIECE) {
            return quantity;
        }
        if ((unit == StockUnit.CASE || unit == StockUnit.PACK) && ingredient.getPackSize() != null) {
            return quantity.multiply(ingredient.getPackSize());
        }
        throw unsupported(unit, StockUnit.PIECE);
    }

    private IllegalArgumentException unsupported(StockUnit sourceUnit, StockUnit targetUnit) {
        return new IllegalArgumentException("Cannot convert from " + sourceUnit + " to base unit " + targetUnit);
    }
}
