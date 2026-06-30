package com.example.manager.service;

import com.example.manager.model.ManagerModels.*;
import com.example.manager.repository.*;
import org.springframework.stereotype.Service;

import java.util.Collection;
import java.util.stream.Collectors;

@Service
public class ManagerService {

    private final ApprovalRequestRepository approvalRepository;
    private final ZReportRepository zReportRepository;

    public ManagerService(
            ApprovalRequestRepository approvalRepository,
            ZReportRepository zReportRepository) {
        this.approvalRepository = approvalRepository;
        this.zReportRepository = zReportRepository;
    }

    public Collection<ApprovalRequest> getPendingRequests() {
        return approvalRepository.findAll().stream()
                .filter(r -> "PENDING".equals(r.getStatus()))
                .collect(Collectors.toList());
    }

    public ApprovalRequest getRequest(String id) {
        return approvalRepository.findById(id).orElse(null);
    }

    public void saveRequest(ApprovalRequest req) {
        approvalRepository.save(req);
    }

    public Collection<ZReport> getZReports() {
        return zReportRepository.findAll();
    }

    public void saveZReport(ZReport report) {
        zReportRepository.save(report);
    }
}
