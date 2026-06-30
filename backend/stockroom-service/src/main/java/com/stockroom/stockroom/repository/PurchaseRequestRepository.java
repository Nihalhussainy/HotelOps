package com.stockroom.stockroom.repository;

import com.stockroom.stockroom.domain.PurchaseRequestEntity;
import com.stockroom.stockroom.domain.PurchaseRequestStatus;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PurchaseRequestRepository extends JpaRepository<PurchaseRequestEntity, Long> {

    List<PurchaseRequestEntity> findByStatusOrderByRequestedAtDesc(PurchaseRequestStatus status);

    List<PurchaseRequestEntity> findByProperty_IdOrderByRequestedAtDesc(Long propertyId);
}