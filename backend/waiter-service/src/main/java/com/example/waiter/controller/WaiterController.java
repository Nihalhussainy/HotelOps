package com.example.waiter.controller;

import com.example.waiter.model.DataModels.*;
import com.example.waiter.service.WaiterService;
import com.example.waiter.websocket.PosWebSocketHandler;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;

import java.util.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(originPatterns = "*")
public class WaiterController {

    private final WaiterService waiterService;
    private final RestTemplate restTemplate = new RestTemplate();

    public WaiterController(WaiterService waiterService) {
        this.waiterService = waiterService;
    }

    @GetMapping("/properties")
    public ResponseEntity<Collection<Property>> getProperties() {
        return ResponseEntity.ok(waiterService.getAllProperties());
    }

    @GetMapping("/outlets")
    public ResponseEntity<Collection<Outlet>> getOutlets() {
        return ResponseEntity.ok(waiterService.getAllOutlets());
    }

    @GetMapping("/outlets/{outletId}/tables")
    public ResponseEntity<Collection<Table>> getTables(@PathVariable String outletId) {
        return ResponseEntity.ok(waiterService.getTablesByOutlet(outletId));
    }

    @GetMapping("/outlets/{outletId}/orders")
    public ResponseEntity<Collection<Order>> getOrders(@PathVariable String outletId) {
        return ResponseEntity.ok(waiterService.getOrdersByOutlet(outletId));
    }

    @GetMapping("/outlets/{outletId}/menu")
    public ResponseEntity<Collection<MenuItem>> getMenu(@PathVariable String outletId) {
        return ResponseEntity.ok(waiterService.getMenuByOutlet(outletId));
    }

    @GetMapping("/orders/{orderId}")
    public ResponseEntity<Order> getOrder(@PathVariable String orderId) {
        Order order = waiterService.getOrder(orderId);
        return order != null ? ResponseEntity.ok(order) : ResponseEntity.notFound().build();
    }

    @GetMapping("/orders/active-table/{tableId}")
    public ResponseEntity<Order> getActiveOrderForTable(@PathVariable String tableId) {
        Order order = waiterService.getActiveOrderForTable(tableId);
        return order != null ? ResponseEntity.ok(order) : ResponseEntity.notFound().build();
    }

    // Firing a new/updated order
    @PostMapping("/orders")
    public ResponseEntity<Order> createOrUpdateOrder(@RequestBody Order order) {
        String outletId = order.getOutletId();
        String tableId = order.getTableId();
        
        Order existing = waiterService.getActiveOrderForTable(tableId);
        if (existing == null) {
            existing = new Order();
            existing.setId("ORD-" + UUID.randomUUID().toString().substring(0, 8));
            existing.setTableId(tableId);
            existing.setOutletId(outletId);
            existing.setStatus("ACTIVE");
        }
        
        for (OrderItem item : order.getItems()) {
            if (item.getId() == null) {
                item.setId("OI-" + UUID.randomUUID().toString().substring(0, 8));
            }
            if (item.getOrderTime() == 0) {
                item.setOrderTime(System.currentTimeMillis());
            }
            
            Optional<OrderItem> found = existing.getItems().stream()
                    .filter(i -> i.getId().equals(item.getId()))
                    .findFirst();
            if (found.isPresent()) {
                OrderItem oi = found.get();
                oi.setQuantity(item.getQuantity());
                oi.setStatus(item.getStatus());
            } else {
                existing.getItems().add(item);
            }
        }
        
        waiterService.saveOrder(existing);
        waiterService.updateTableStatus(tableId, "ORDERED");
        
        // Notify KDS Service (Port 8082) about the fired kitchen ticket
        syncToKdsService(existing);

        PosWebSocketHandler.broadcast(outletId, Map.of("type", "ORDER_UPDATED", "data", existing));
        broadcastTableUpdate(outletId, tableId);
        
        return ResponseEntity.ok(existing);
    }

    // Syncing multiple orders (Offline batch sync)
    @PostMapping("/orders/sync")
    public ResponseEntity<List<Order>> syncOrders(@RequestBody List<Order> syncedOrders) {
        List<Order> reconciled = new ArrayList<>();
        
        for (Order clientOrder : syncedOrders) {
            String tableId = clientOrder.getTableId();
            String outletId = clientOrder.getOutletId();
            
            Order serverOrder = waiterService.getActiveOrderForTable(tableId);
            if (serverOrder != null) {
                for (OrderItem clientItem : clientOrder.getItems()) {
                    Optional<OrderItem> matched = serverOrder.getItems().stream()
                            .filter(i -> i.getId().equals(clientItem.getId()) || 
                                         (i.getMenuItemId().equals(clientItem.getMenuItemId()) && 
                                          isModifiersEqual(i.getModifiers(), clientItem.getModifiers()) &&
                                          i.getStatus().equals(clientItem.getStatus())))
                            .findFirst();
                    if (matched.isPresent()) {
                        OrderItem item = matched.get();
                        item.setQuantity(item.getQuantity() + clientItem.getQuantity());
                    } else {
                        clientItem.setOrderTime(System.currentTimeMillis());
                        serverOrder.getItems().add(clientItem);
                    }
                }
                waiterService.saveOrder(serverOrder);
                reconciled.add(serverOrder);
                syncToKdsService(serverOrder);
                
                PosWebSocketHandler.broadcast(outletId, Map.of("type", "ORDER_UPDATED", "data", serverOrder));
            } else {
                Order newOrder = new Order();
                newOrder.setId("ORD-" + UUID.randomUUID().toString().substring(0, 8));
                newOrder.setTableId(tableId);
                newOrder.setOutletId(outletId);
                newOrder.setStatus("ACTIVE");
                
                for (OrderItem item : clientOrder.getItems()) {
                    if (item.getId() == null) {
                        item.setId("OI-" + UUID.randomUUID().toString().substring(0, 8));
                    }
                    item.setOrderTime(System.currentTimeMillis());
                    newOrder.getItems().add(item);
                }
                
                waiterService.saveOrder(newOrder);
                waiterService.updateTableStatus(tableId, "ORDERED");
                reconciled.add(newOrder);
                syncToKdsService(newOrder);
                
                PosWebSocketHandler.broadcast(outletId, Map.of("type", "ORDER_UPDATED", "data", newOrder));
                broadcastTableUpdate(outletId, tableId);
            }
        }
        return ResponseEntity.ok(reconciled);
    }

    private boolean isModifiersEqual(List<Modifier> list1, List<Modifier> list2) {
        if (list1 == null && list2 == null) return true;
        if (list1 == null || list2 == null) return false;
        if (list1.size() != list2.size()) return false;
        List<String> names1 = list1.stream().map(Modifier::getName).sorted().toList();
        List<String> names2 = list2.stream().map(Modifier::getName).sorted().toList();
        return names1.equals(names2);
    }

    private void syncToKdsService(Order order) {
        try {
            String url = "http://localhost:8082/api/kds/tickets";
            restTemplate.postForEntity(url, order, String.class);
            System.out.println("Sync KDS Ticket success for order: " + order.getId());
        } catch (Exception e) {
            System.out.println("Failed to reach KDS Service for order: " + order.getId() + " - " + e.getMessage());
        }
    }

    // Status change (called by KDS Service when ticket bumps)
    @PostMapping("/orders/{orderId}/items/{itemId}/status")
    public ResponseEntity<Order> updateItemStatus(
            @PathVariable String orderId,
            @PathVariable String itemId,
            @RequestParam String status) {
        
        Order order = waiterService.getOrder(orderId);
        if (order != null) {
            for (OrderItem item : order.getItems()) {
                if (item.getId().equals(itemId)) {
                    String oldStatus = item.getStatus();
                    item.setStatus(status);
                    if (("READY".equals(status) || "COMPLETED".equals(status)) && 
                        !("READY".equals(oldStatus) || "COMPLETED".equals(oldStatus))) {
                        deductStockForPosItem(item.getName(), item.getQuantity());
                    }
                }
            }
            waiterService.saveOrder(order);
            PosWebSocketHandler.broadcast(order.getOutletId(), Map.of("type", "ORDER_UPDATED", "data", order));
            return ResponseEntity.ok(order);
        }
        return ResponseEntity.notFound().build();
    }

    @PostMapping("/orders/{orderId}/bump")
    public ResponseEntity<Order> bumpOrder(@PathVariable String orderId) {
        Order order = waiterService.getOrder(orderId);
        if (order != null) {
            for (OrderItem item : order.getItems()) {
                String oldStatus = item.getStatus();
                item.setStatus("COMPLETED");
                if (!"READY".equals(oldStatus) && !"COMPLETED".equals(oldStatus)) {
                    deductStockForPosItem(item.getName(), item.getQuantity());
                }
            }
            waiterService.saveOrder(order);
            PosWebSocketHandler.broadcast(order.getOutletId(), Map.of("type", "ORDER_UPDATED", "data", order));
            return ResponseEntity.ok(order);
        }
        return ResponseEntity.notFound().build();
    }

    private void deductStockForPosItem(String dishName, int quantity) {
        try {
            String url = "http://localhost:8080/api/recipes/prepare-by-name?recipeName=" + java.net.URLEncoder.encode(dishName, "UTF-8") + "&quantity=" + quantity;
            restTemplate.postForEntity(url, null, String.class);
            System.out.println("Auto stock deduction succeeded for POS dish: " + dishName + " x" + quantity);
        } catch (Exception e) {
            System.out.println("Auto stock deduction failed for POS dish: " + dishName + " - " + e.getMessage());
        }
    }


    // Set check payment details (called by Cashier Service)
    @PostMapping("/orders/{orderId}/pay")
    public ResponseEntity<Order> payOrder(
            @PathVariable String orderId,
            @RequestParam String paymentMethod,
            @RequestParam int splitCount,
            @RequestBody List<Boolean> splitsPaid) {
            
        Order order = waiterService.getOrder(orderId);
        if (order == null) return ResponseEntity.notFound().build();
        
        order.setPaymentMethod(paymentMethod);
        order.setSplitCount(splitCount);
        order.setSplitsPaid(splitsPaid);
        
        boolean allPaid = true;
        for (Boolean paid : splitsPaid) {
            if (!paid) { allPaid = false; break; }
        }
        
        if (allPaid) {
            order.setStatus("PAID");
            waiterService.updateTableStatus(order.getTableId(), "FREE");
            broadcastTableUpdate(order.getOutletId(), order.getTableId());
        } else {
            waiterService.updateTableStatus(order.getTableId(), "BILL_REQUESTED");
            broadcastTableUpdate(order.getOutletId(), order.getTableId());
        }
        
        waiterService.saveOrder(order);
        PosWebSocketHandler.broadcast(order.getOutletId(), Map.of("type", "ORDER_UPDATED", "data", order));
        
        return ResponseEntity.ok(order);
    }

    // Update Table status (called by Cashier Service during check request)
    @PostMapping("/waiter/tables/{tableId}/status")
    public ResponseEntity<Table> updateTableStatus(@PathVariable String tableId, @RequestParam String status) {
        waiterService.updateTableStatus(tableId, status);
        Table table = waiterService.getTable(tableId);
        PosWebSocketHandler.broadcast(table.getOutletId(), Map.of("type", "TABLE_UPDATED", "data", table));
        return ResponseEntity.ok(table);
    }

    // Toggle stock lock (called by Manager Service)
    @PostMapping("/waiter/menu/{itemId}/stock")
    public ResponseEntity<MenuItem> toggleStock(@PathVariable String itemId, @RequestParam boolean outOfStock) {
        waiterService.toggleStock(itemId, outOfStock);
        MenuItem item = waiterService.getMenuItem(itemId);
        PosWebSocketHandler.broadcast(item.getOutletId(), Map.of("type", "STOCK_UPDATED", "data", item));
        return ResponseEntity.ok(item);
    }

    // Apply discount details to order (called by Manager Service upon approval)
    @PostMapping("/orders/{orderId}/discount")
    public ResponseEntity<Order> applyDiscount(
            @PathVariable String orderId,
            @RequestParam double discount,
            @RequestParam boolean approved) {
        Order order = waiterService.getOrder(orderId);
        if (order == null) return ResponseEntity.notFound().build();
        
        order.setDiscount(discount);
        order.setDiscountApproved(approved);
        waiterService.saveOrder(order);
        
        PosWebSocketHandler.broadcast(order.getOutletId(), Map.of("type", "ORDER_UPDATED", "data", order));
        return ResponseEntity.ok(order);
    }

    // Process refund / cancellation (called by Manager Service upon approval)
    @PostMapping("/orders/{orderId}/refund")
    public ResponseEntity<Order> refundOrder(@PathVariable String orderId) {
        Order order = waiterService.getOrder(orderId);
        if (order == null) return ResponseEntity.notFound().build();
        
        order.setStatus("REFUNDED");
        waiterService.saveOrder(order);
        
        waiterService.updateTableStatus(order.getTableId(), "FREE");
        
        PosWebSocketHandler.broadcast(order.getOutletId(), Map.of("type", "ORDER_UPDATED", "data", order));
        broadcastTableUpdate(order.getOutletId(), order.getTableId());
        
        return ResponseEntity.ok(order);
    }

    // Shift close: clear shift (called by Manager Service during Z-Report close)
    @PostMapping("/waiter/outlets/{outletId}/clear-orders")
    public ResponseEntity<String> clearShift(@PathVariable String outletId) {
        Collection<Order> outletOrders = waiterService.getOrdersByOutlet(outletId);
        for (Order o : outletOrders) {
            if ("PAID".equals(o.getStatus())) {
                o.setStatus("ARCHIVED");
                waiterService.saveOrder(o);
            }
        }
        
        waiterService.getTablesByOutlet(outletId).forEach(t -> {
            if (!"FREE".equals(t.getStatus())) {
                t.setStatus("FREE");
                waiterService.updateTableStatus(t.getId(), "FREE");
                PosWebSocketHandler.broadcast(outletId, Map.of("type", "TABLE_UPDATED", "data", t));
            }
        });
        
        return ResponseEntity.ok("Cleared");
    }

    private void broadcastTableUpdate(String outletId, String tableId) {
        if (tableId == null) return;
        Table table = waiterService.getTable(tableId);
        if (table != null) {
            Map<String, Object> payload = new HashMap<>();
            payload.put("type", "TABLE_UPDATED");
            payload.put("data", table);
            PosWebSocketHandler.broadcast(outletId, payload);
        }
    }
}
