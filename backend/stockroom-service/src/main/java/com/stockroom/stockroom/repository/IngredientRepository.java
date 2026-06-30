package com.stockroom.stockroom.repository;

import com.stockroom.stockroom.domain.IngredientEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface IngredientRepository extends JpaRepository<IngredientEntity, Long> {

    List<IngredientEntity> findByActiveTrueOrderByNameAsc();
}
