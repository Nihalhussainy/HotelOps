package com.stockroom.stockroom.dto;

import java.util.List;

public record RecipeResponse(
        Long id,
        String name,
        List<RecipeIngredientResponse> ingredients
) {
}