package com.stockroom.stockroom.controller;

import com.stockroom.stockroom.dto.DashboardResponse;
import com.stockroom.stockroom.dto.IngredientResponse;
import com.stockroom.stockroom.dto.InventoryItemResponse;
import com.stockroom.stockroom.dto.PropertyResponse;
import com.stockroom.stockroom.dto.TransactionRequest;
import com.stockroom.stockroom.dto.TransactionResponse;
import com.stockroom.stockroom.service.StockService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class ApiController {

    private final StockService stockService;

    public ApiController(StockService stockService) {
        this.stockService = stockService;
    }

    @GetMapping("/properties")
    public List<PropertyResponse> properties() {
        return stockService.listProperties();
    }

    @GetMapping("/ingredients")
    public List<IngredientResponse> ingredients() {
        return stockService.listIngredients();
    }

    @GetMapping("/inventory")
    public List<InventoryItemResponse> inventory(@RequestParam(required = false) Long propertyId) {
        return stockService.getInventorySummary(propertyId);
    }

    @GetMapping("/transactions")
    public List<TransactionResponse> transactions(@RequestParam(required = false) Long propertyId) {
        return stockService.listTransactions(propertyId);
    }

    @GetMapping("/dashboard")
    public DashboardResponse dashboard(@RequestParam(required = false) Long propertyId) {
        return stockService.getDashboard(propertyId);
    }

    @PostMapping("/transactions")
    public TransactionResponse recordTransaction(@Valid @RequestBody TransactionRequest request) {
        return stockService.recordTransaction(request);
    }
}
