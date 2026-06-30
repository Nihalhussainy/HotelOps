package com.stockroom.stockroom.controller;

import com.stockroom.stockroom.dto.AuthResponse;
import com.stockroom.stockroom.dto.DashboardResponse;
import com.stockroom.stockroom.dto.IngredientResponse;
import com.stockroom.stockroom.dto.InventoryItemResponse;
import com.stockroom.stockroom.dto.LoginRequest;
import com.stockroom.stockroom.dto.PrepareDishRequest;
import com.stockroom.stockroom.dto.PurchaseOrderResponse;
import com.stockroom.stockroom.dto.PurchaseRequestCreateRequest;
import com.stockroom.stockroom.dto.PurchaseRequestDecisionRequest;
import com.stockroom.stockroom.dto.PurchaseRequestResponse;
import com.stockroom.stockroom.dto.RecipeResponse;
import com.stockroom.stockroom.dto.TransactionResponse;
import com.stockroom.stockroom.dto.UserResponse;
import com.stockroom.stockroom.service.Phase1Service;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import java.math.BigDecimal;

@RestController
@RequestMapping("/api/phase1")
public class Phase1Controller {

    private final Phase1Service phase1Service;

    public Phase1Controller(Phase1Service phase1Service) {
        this.phase1Service = phase1Service;
    }

    @PostMapping("/auth/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return phase1Service.login(request);
    }

    @GetMapping("/auth/me")
    public UserResponse me(@RequestHeader(name = "Authorization") String authorization) {
        return phase1Service.me(authorization);
    }

    @GetMapping("/dashboard")
    public DashboardResponse dashboard(@RequestHeader(name = "Authorization") String authorization) {
        return phase1Service.dashboard(authorization);
    }

    @GetMapping("/ingredients")
    public List<IngredientResponse> ingredients(@RequestHeader(name = "Authorization") String authorization) {
        phase1Service.me(authorization);
        return phase1Service.ingredients();
    }

    @GetMapping("/recipes")
    public List<RecipeResponse> recipes(@RequestHeader(name = "Authorization") String authorization) {
        phase1Service.me(authorization);
        return phase1Service.recipes();
    }

    @GetMapping("/inventory")
    public List<InventoryItemResponse> inventory(@RequestHeader(name = "Authorization") String authorization) {
        phase1Service.me(authorization);
        return phase1Service.inventory();
    }

    @GetMapping("/transactions")
    public List<TransactionResponse> transactions(@RequestHeader(name = "Authorization") String authorization) {
        phase1Service.me(authorization);
        return phase1Service.transactions();
    }

    // FIXED: Changed from @RequestParam to @RequestBody
    @PostMapping("/transactions/receive")
    public TransactionResponse receive(
            @RequestHeader(name = "Authorization") String authorization,
            @Valid @RequestBody TransactionPayload payload) {
        return phase1Service.receiveStock(
                authorization,
                payload.ingredientId,
                payload.quantity,
                com.stockroom.stockroom.domain.StockUnit.valueOf(payload.unit),
                payload.note);
    }

    // FIXED: Changed from @RequestParam to @RequestBody
    @PostMapping("/transactions/issue")
    public TransactionResponse issue(
            @RequestHeader(name = "Authorization") String authorization,
            @Valid @RequestBody TransactionPayload payload) {
        return phase1Service.issueStock(
                authorization,
                payload.ingredientId,
                payload.quantity,
                com.stockroom.stockroom.domain.StockUnit.valueOf(payload.unit),
                payload.note);
    }

    // FIXED: Changed from @RequestParam to @RequestBody
    @PostMapping("/transactions/waste")
    public TransactionResponse waste(
            @RequestHeader(name = "Authorization") String authorization,
            @Valid @RequestBody TransactionPayload payload) {
        return phase1Service.wasteStock(
                authorization,
                payload.ingredientId,
                payload.quantity,
                com.stockroom.stockroom.domain.StockUnit.valueOf(payload.unit),
                payload.note);
    }

    // FIXED: Changed from @RequestParam to @RequestBody
    @PostMapping("/transactions/adjust")
    public TransactionResponse adjust(
            @RequestHeader(name = "Authorization") String authorization,
            @Valid @RequestBody TransactionPayload payload) {
        return phase1Service.adjustStock(
                authorization,
                payload.ingredientId,
                payload.quantity,  // Using quantity instead of actualQuantity
                com.stockroom.stockroom.domain.StockUnit.valueOf(payload.unit),
                payload.note);
    }

    @PostMapping("/recipes/{recipeId}/prepare")
    public List<TransactionResponse> prepareDish(
            @RequestHeader(name = "Authorization") String authorization,
            @PathVariable Long recipeId,
            @Valid @RequestBody PrepareDishRequest request) {
        return phase1Service.prepareDish(authorization, recipeId, request);
    }

    @GetMapping("/purchase-requests")
    public List<PurchaseRequestResponse> purchaseRequests(@RequestHeader(name = "Authorization") String authorization) {
        return phase1Service.purchaseRequests(authorization);
    }

    @PostMapping("/purchase-requests")
    public PurchaseRequestResponse createPurchaseRequest(
            @RequestHeader(name = "Authorization") String authorization,
            @Valid @RequestBody PurchaseRequestCreateRequest request) {
        return phase1Service.createPurchaseRequest(authorization, request);
    }

    @PatchMapping("/purchase-requests/{requestId}/approve")
    public PurchaseRequestResponse approve(
            @RequestHeader(name = "Authorization") String authorization,
            @PathVariable Long requestId,
            @RequestBody(required = false) PurchaseRequestDecisionRequest request) {
        return phase1Service.approvePurchaseRequest(
                authorization,
                requestId,
                request == null ? new PurchaseRequestDecisionRequest(null) : request);
    }

    @PatchMapping("/purchase-requests/{requestId}/reject")
    public PurchaseRequestResponse reject(
            @RequestHeader(name = "Authorization") String authorization,
            @PathVariable Long requestId,
            @RequestBody(required = false) PurchaseRequestDecisionRequest request) {
        return phase1Service.rejectPurchaseRequest(
                authorization,
                requestId,
                request == null ? new PurchaseRequestDecisionRequest(null) : request);
    }

    @PostMapping("/purchase-orders/{requestId}")
    public PurchaseOrderResponse createPurchaseOrder(
            @RequestHeader(name = "Authorization") String authorization,
            @PathVariable Long requestId) {
        return phase1Service.createPurchaseOrder(authorization, requestId);
    }

    @GetMapping("/purchase-orders")
    public List<PurchaseOrderResponse> purchaseOrders(@RequestHeader(name = "Authorization") String authorization) {
        return phase1Service.purchaseOrders(authorization);
    }

    // Inner DTO class for transaction request payload
    public static class TransactionPayload {
        public Long propertyId;
        public Long ingredientId;
        public BigDecimal quantity;
        public String unit;
        public String transactionType;
        public String note;

        public TransactionPayload() {
        }

        public TransactionPayload(Long propertyId, Long ingredientId, BigDecimal quantity, String unit, String transactionType, String note) {
            this.propertyId = propertyId;
            this.ingredientId = ingredientId;
            this.quantity = quantity;
            this.unit = unit;
            this.transactionType = transactionType;
            this.note = note;
        }
    }
}