package com.stockroom.stockroom.repository;

import com.stockroom.stockroom.domain.PropertyEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PropertyRepository extends JpaRepository<PropertyEntity, Long> {

    List<PropertyEntity> findByActiveTrueOrderByDisplayNameAsc();
}
