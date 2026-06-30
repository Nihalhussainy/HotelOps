package com.example.cashier.service;

import com.example.cashier.model.CashierModels.BillPayment;
import com.example.cashier.repository.PaymentRecordRepository;
import org.springframework.stereotype.Service;

import java.util.Collection;
import java.util.stream.Collectors;

@Service
public class CashierService {

    private final PaymentRecordRepository repository;

    public CashierService(PaymentRecordRepository repository) {
        this.repository = repository;
    }

    public Collection<BillPayment> getPaymentsByOutlet(String outletId) {
        return repository.findAll().stream()
                .filter(p -> p.getOutletId().equals(outletId))
                .collect(Collectors.toList());
    }

    public void savePayment(BillPayment payment) {
        repository.save(payment);
    }
}
