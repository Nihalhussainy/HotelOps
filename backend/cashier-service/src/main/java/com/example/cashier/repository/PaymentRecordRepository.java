package com.example.cashier.repository;

import com.example.cashier.model.CashierModels.BillPayment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PaymentRecordRepository extends JpaRepository<BillPayment, String> {
}
