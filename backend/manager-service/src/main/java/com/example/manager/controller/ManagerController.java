package com.example.manager.controller;

import com.example.manager.model.ManagerModels.*;
import com.example.manager.service.ManagerService;
import com.example.manager.websocket.PosWebSocketHandler;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;

import java.util.*;

@RestController
@RequestMapping("/api/manager")
@CrossOrigin(originPatterns = "*")
public class ManagerController {

    private final ManagerService managerService;
    private final RestTemplate restTemplate = new RestTemplate();

    public ManagerController(ManagerService managerService) {
        this.managerService = managerService;
    }

    // 1. Submit approval request (called by Cashier Service)
    @PostMapping("/approvals/request")
    public ResponseEntity<ApprovalRequest> createApproval(
            @RequestParam String orderId,
            @RequestParam String type,
            @RequestParam double value,
            @RequestParam String description,
            @RequestParam String outletId) {

        ApprovalRequest req = new ApprovalRequest();
        req.setId("REQ-" + UUID.randomUUID().toString().substring(0, 8));
        req.setOrderId(orderId);
        req.setType(type);
        req.setDiscountPercent(value);
        req.setDescription(description);
        req.setOutletId(outletId);
        req.setStatus("PENDING");

        managerService.saveRequest(req);

        // Broadcast to manager websocket
        PosWebSocketHandler.broadcast(outletId, Map.of("type", "APPROVAL_REQUESTED", "data", req));
        return ResponseEntity.ok(req);
    }

    // 2. Fetch pending approvals
    @GetMapping("/approvals/pending")
    public ResponseEntity<Collection<ApprovalRequest>> getPendingApprovals() {
        return ResponseEntity.ok(managerService.getPendingRequests());
    }

    // 3. Resolve approval (APPROVE/REJECT)
    @PostMapping("/approvals/{reqId}/resolve")
    public ResponseEntity<ApprovalRequest> resolveApproval(
            @PathVariable String reqId,
            @RequestParam String action) {

        ApprovalRequest req = managerService.getRequest(reqId);
        if (req == null) return ResponseEntity.notFound().build();

        String status = "APPROVE".equalsIgnoreCase(action) ? "APPROVED" : "REJECTED";
        req.setStatus(status);
        managerService.saveRequest(req);

        // Update order details in Waiter Service (Port 8081) if approved
        if ("APPROVED".equals(status)) {
            try {
                if ("DISCOUNT".equalsIgnoreCase(req.getType())) {
                    String url = "http://localhost:8081/api/orders/" + req.getOrderId() + "/discount?discount=" + req.getDiscountPercent() + "&approved=true";
                    restTemplate.postForEntity(url, null, String.class);
                } else if ("REFUND".equalsIgnoreCase(req.getType())) {
                    String url = "http://localhost:8081/api/orders/" + req.getOrderId() + "/refund";
                    restTemplate.postForEntity(url, null, String.class);
                }
            } catch (Exception e) {
                System.out.println("Failed to update order state in Waiter Service: " + e.getMessage());
            }
        }

        // Forward resolution details to Cashier Service (Port 8083)
        syncResolutionToCashier(req);

        PosWebSocketHandler.broadcast(req.getOutletId(), Map.of("type", "APPROVAL_RESOLVED", "data", req));
        return ResponseEntity.ok(req);
    }

    private void syncResolutionToCashier(ApprovalRequest req) {
        try {
            String url = "http://localhost:8083/api/cashier/approvals/" + req.getId() + "/resolve?orderId=" + req.getOrderId() + "&status=" + req.getStatus() + "&outletId=" + req.getOutletId();
            restTemplate.postForEntity(url, null, String.class);
        } catch (Exception e) {
            System.out.println("Failed to sync resolution to Cashier Service: " + e.getMessage());
        }
    }

    // 4. Toggle stock lock (called by Manager UI, forwards lock to Waiter Service Port 8081)
    @PostMapping("/menu/{itemId}/stock")
    public ResponseEntity<String> toggleStock(
            @PathVariable String itemId,
            @RequestParam boolean outOfStock) {

        try {
            String url = "http://localhost:8081/api/waiter/menu/" + itemId + "/stock?outOfStock=" + outOfStock;
            restTemplate.postForEntity(url, null, String.class);
            return ResponseEntity.ok("Stock updated in Waiter Service");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Failed to reach Waiter Service: " + e.getMessage());
        }
    }

    // 5. Run Z-Report close out (called by Manager UI, forwards order archiver to Waiter Service Port 8081)
    @PostMapping("/outlets/{outletId}/z-report")
    public ResponseEntity<ZReport> runZReport(
            @PathVariable String outletId,
            @RequestParam double grossSales,
            @RequestParam double netSales,
            @RequestParam double totalDiscount,
            @RequestParam double totalTax,
            @RequestParam int totalOrders,
            @RequestParam double cashSales,
            @RequestParam double cardSales,
            @RequestParam double upiSales) {

        ZReport report = new ZReport();
        report.setId("ZR-" + UUID.randomUUID().toString().substring(0, 8));
        report.setOutletId(outletId);
        report.setTotalOrders(totalOrders);
        report.setGrossSales(grossSales);
        report.setNetSales(netSales);
        report.setTotalDiscount(totalDiscount);
        report.setTotalTax(totalTax);
        report.setCashSales(cashSales);
        report.setCardSales(cardSales);
        report.setUpiSales(upiSales);

        managerService.saveZReport(report);

        // Tell Waiter Service (Port 8081) to clear/archive paid orders and free tables
        try {
            String url = "http://localhost:8081/api/waiter/outlets/" + outletId + "/clear-orders";
            restTemplate.postForEntity(url, null, String.class);
        } catch (Exception e) {
            System.out.println("Failed to clear shift orders in Waiter Service: " + e.getMessage());
        }

        PosWebSocketHandler.broadcast(outletId, Map.of("type", "Z_REPORT_RUN", "data", report));
        return ResponseEntity.ok(report);
    }
}
