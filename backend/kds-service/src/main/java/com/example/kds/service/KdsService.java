package com.example.kds.service;

import com.example.kds.model.KdsModels.KitchenTicket;
import com.example.kds.repository.KitchenTicketRepository;
import org.springframework.stereotype.Service;

import java.util.Collection;
import java.util.stream.Collectors;

@Service
public class KdsService {

    private final KitchenTicketRepository repository;

    public KdsService(KitchenTicketRepository repository) {
        this.repository = repository;
    }

    public Collection<KitchenTicket> getTicketsByOutlet(String outletId) {
        return repository.findAll().stream()
                .filter(t -> t.getOutletId().equals(outletId))
                .collect(Collectors.toList());
    }

    public KitchenTicket getTicket(String id) {
        return repository.findById(id).orElse(null);
    }

    public void saveTicket(KitchenTicket ticket) {
        repository.save(ticket);
    }
}
