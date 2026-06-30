package com.stockroom.stockroom.repository;

import com.stockroom.stockroom.domain.PurchaseOrderEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrderEntity, Long> {

    List<PurchaseOrderEntity> findByProperty_IdOrderByCreatedAtDesc(Long propertyId);
}