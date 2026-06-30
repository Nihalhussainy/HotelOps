package com.stockroom.stockroom.repository;

import com.stockroom.stockroom.domain.RecipeIngredientEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RecipeIngredientRepository extends JpaRepository<RecipeIngredientEntity, Long> {

    List<RecipeIngredientEntity> findByRecipe_IdOrderByIdAsc(Long recipeId);
}