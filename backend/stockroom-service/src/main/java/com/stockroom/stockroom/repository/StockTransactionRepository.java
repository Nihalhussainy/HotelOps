package com.stockroom.stockroom.repository;

import com.stockroom.stockroom.domain.StockTransactionEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StockTransactionRepository extends JpaRepository<StockTransactionEntity, Long> {

    List<StockTransactionEntity> findByProperty_IdOrderByOccurredAtDescIdDesc(Long propertyId);

    List<StockTransactionEntity> findAllByOrderByOccurredAtDescIdDesc();
}
