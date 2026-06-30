package com.example.cashier.controller;

import com.example.cashier.model.CashierModels.BillPayment;
import com.example.cashier.service.CashierService;
import com.example.cashier.websocket.PosWebSocketHandler;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;

import java.util.*;

@RestController
@RequestMapping("/api/cashier")
@CrossOrigin(originPatterns = "*")
public class CashierController {

    private final CashierService cashierService;
    private final RestTemplate restTemplate = new RestTemplate();

    public CashierController(CashierService cashierService) {
        this.cashierService = cashierService;
    }

    // 1. Fetch tables list from Waiter Service (Port 8081)
    @GetMapping("/tables")
    public ResponseEntity<?> getTables(@RequestParam String outletId) {
        try {
            String url = "http://localhost:8081/api/outlets/" + outletId + "/tables";
            Object tablesList = restTemplate.getForObject(url, Object.class);
            return ResponseEntity.ok(tablesList);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Failed to reach Waiter Service: " + e.getMessage());
        }
    }

    // 2. Fetch active order for table from Waiter Service (Port 8081)
    @GetMapping("/orders/active-table/{tableId}")
    public ResponseEntity<?> getActiveOrderForTable(@PathVariable String tableId) {
        try {
            String url = "http://localhost:8081/api/orders/active-table/" + tableId;
            Object order = restTemplate.getForObject(url, Object.class);
            return ResponseEntity.ok(order);
        } catch (Exception e) {
            return ResponseEntity.ok(Map.of()); // Return empty map if no order found
        }
    }

    // 3. Process checkout payment
    @PostMapping("/orders/{orderId}/pay")
    public ResponseEntity<?> payOrder(
            @PathVariable String orderId,
            @RequestParam String paymentMethod,
            @RequestParam int splitCount,
            @RequestParam double subtotal,
            @RequestParam double cgst,
            @RequestParam double sgst,
            @RequestParam double discount,
            @RequestParam double grandTotal,
            @RequestParam String tableId,
            @RequestParam String outletId,
            @RequestBody List<Boolean> splitsPaid) {

        try {
            // Forward payment resolution to Waiter Service (Port 8081)
            String url = "http://localhost:8081/api/orders/" + orderId + "/pay?paymentMethod=" + paymentMethod + "&splitCount=" + splitCount;
            Object updatedOrder = restTemplate.postForObject(url, splitsPaid, Object.class);

            boolean allPaid = true;
            for (Boolean paid : splitsPaid) {
                if (!paid) { allPaid = false; break; }
            }

            if (allPaid) {
                // Record the final payment logs locally in cashier database
                BillPayment record = new BillPayment();
                record.setId(orderId);
                record.setTableId(tableId);
                record.setOutletId(outletId);
                record.setSubtotal(subtotal);
                record.setCgst(cgst);
                record.setSgst(sgst);
                record.setDiscount(discount);
                record.setGrandTotal(grandTotal);
                record.setPaymentMethod(paymentMethod);
                record.setSplitCount(splitCount);
                cashierService.savePayment(record);
            }

            // Notify Cashier Web Dashboard clients
            PosWebSocketHandler.broadcast(outletId, Map.of("type", "PAYMENT_PROCESSED", "orderId", orderId, "splitsPaid", splitsPaid));
            
            return ResponseEntity.ok(updatedOrder);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.badRequest().body("Failed to sync payment to Waiter Service: " + e.getMessage());
        }
    }

    // 4. Request Manager Approval (discounts / cancellations)
    @PostMapping("/orders/{orderId}/request-approval")
    public ResponseEntity<?> requestApproval(
            @PathVariable String orderId,
            @RequestParam String type,
            @RequestParam double value,
            @RequestParam String description,
            @RequestParam String outletId) {

        try {
            String url = "http://localhost:8084/api/manager/approvals/request?orderId=" + orderId + "&type=" + type + "&value=" + value + "&description=" + description + "&outletId=" + outletId;
            Object request = restTemplate.postForObject(url, null, Object.class);
            return ResponseEntity.ok(request);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Failed to submit request to Manager Service: " + e.getMessage());
        }
    }

    // 5. Manager resolution listener (called by Manager Service when request is resolved)
    @PostMapping("/approvals/{reqId}/resolve")
    public ResponseEntity<String> resolveApproval(
            @PathVariable String reqId,
            @RequestParam String orderId,
            @RequestParam String status,
            @RequestParam String outletId) {

        PosWebSocketHandler.broadcast(outletId, Map.of(
            "type", "APPROVAL_RESOLVED", 
            "reqId", reqId, 
            "orderId", orderId, 
            "status", status
        ));
        return ResponseEntity.ok("Received");
    }
}
