package com.stockroom.stockroom.repository;

import com.stockroom.stockroom.domain.RecipeEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RecipeRepository extends JpaRepository<RecipeEntity, Long> {

    List<RecipeEntity> findByActiveTrueOrderByNameAsc();
}