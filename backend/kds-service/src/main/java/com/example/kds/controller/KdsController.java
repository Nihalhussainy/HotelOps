package com.example.kds.controller;

import com.example.kds.model.KdsModels.*;
import com.example.kds.service.KdsService;
import com.example.kds.websocket.PosWebSocketHandler;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;

import java.util.*;

@RestController
@RequestMapping("/api/kds")
@CrossOrigin(originPatterns = "*")
public class KdsController {

    private final KdsService kdsService;
    private final RestTemplate restTemplate = new RestTemplate();

    public KdsController(KdsService kdsService) {
        this.kdsService = kdsService;
    }

    // 1. Create or update kitchen ticket (called by Waiter Service)
    @PostMapping("/tickets")
    public ResponseEntity<String> saveTicket(@RequestBody Map<String, Object> orderPayload) {
        try {
            String orderId = (String) orderPayload.get("id");
            String tableId = (String) orderPayload.get("tableId");
            String outletId = (String) orderPayload.get("outletId");
            long createdAt = orderPayload.containsKey("createdAt") ? ((Number) orderPayload.get("createdAt")).longValue() : System.currentTimeMillis();

            KitchenTicket ticket = kdsService.getTicket(orderId);
            if (ticket == null) {
                ticket = new KitchenTicket();
                ticket.setId(orderId);
                ticket.setTableId(tableId);
                ticket.setTableName("Table " + tableId.replace("T", ""));
                ticket.setOutletId(outletId);
                ticket.setCreatedAt(createdAt);
            }

            List<?> itemsList = (List<?>) orderPayload.get("items");
            List<KitchenItem> ticketItems = new ArrayList<>();
            
            for (Object obj : itemsList) {
                Map<?, ?> map = (Map<?, ?>) obj;
                KitchenItem item = new KitchenItem();
                item.setId((String) map.get("id"));
                item.setName((String) map.get("name"));
                item.setQuantity(((Number) map.get("quantity")).intValue());
                item.setStatus((String) map.get("status"));
                
                List<?> modsList = (List<?>) map.get("modifiers");
                if (modsList != null) {
                    List<Modifier> mods = new ArrayList<>();
                    for (Object mObj : modsList) {
                        Map<?, ?> mMap = (Map<?, ?>) mObj;
                        mods.add(new Modifier((String) mMap.get("name"), ((Number) mMap.get("price")).doubleValue()));
                    }
                    item.setModifiers(mods);
                }
                
                ticketItems.add(item);
            }
            
            ticket.setItems(ticketItems);
            kdsService.saveTicket(ticket);
            
            // Broadcast to KDS web clients
            PosWebSocketHandler.broadcast(outletId, Map.of("type", "TICKET_UPDATED", "data", ticket));
            return ResponseEntity.ok("Ticket Created/Updated");
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.badRequest().body("Error parsing payload: " + e.getMessage());
        }
    }

    // 2. Fetch tickets for an outlet
    @GetMapping("/tickets")
    public ResponseEntity<Collection<KitchenTicket>> getTickets(@RequestParam String outletId) {
        return ResponseEntity.ok(kdsService.getTicketsByOutlet(outletId));
    }

    // 3. Update status of specific item (called by chef bumping item)
    @PostMapping("/tickets/{ticketId}/items/{itemId}/status")
    public ResponseEntity<KitchenTicket> updateItemStatus(
            @PathVariable String ticketId,
            @PathVariable String itemId,
            @RequestParam String status) {
        
        KitchenTicket ticket = kdsService.getTicket(ticketId);
        if (ticket == null) return ResponseEntity.notFound().build();

        boolean found = false;
        for (KitchenItem item : ticket.getItems()) {
            if (item.getId().equals(itemId)) {
                item.setStatus(status);
                found = true;
            }
        }

        if (found) {
            kdsService.saveTicket(ticket);
            // Notify master Waiter Service (Port 8081)
            syncStatusToWaiterService(ticketId, itemId, status);
            // Broadcast to local KDS web clients
            PosWebSocketHandler.broadcast(ticket.getOutletId(), Map.of("type", "TICKET_UPDATED", "data", ticket));
        }

        return ResponseEntity.ok(ticket);
    }

    // 4. Bump ticket
    @PostMapping("/tickets/{ticketId}/bump")
    public ResponseEntity<KitchenTicket> bumpTicket(@PathVariable String ticketId) {
        KitchenTicket ticket = kdsService.getTicket(ticketId);
        if (ticket == null) return ResponseEntity.notFound().build();

        for (KitchenItem item : ticket.getItems()) {
            item.setStatus("COMPLETED");
        }
        
        kdsService.saveTicket(ticket);
        
        // Notify master Waiter Service (Port 8081)
        syncBumpToWaiterService(ticketId);

        PosWebSocketHandler.broadcast(ticket.getOutletId(), Map.of("type", "TICKET_UPDATED", "data", ticket));
        return ResponseEntity.ok(ticket);
    }

    private void syncStatusToWaiterService(String ticketId, String itemId, String status) {
        try {
            String url = "http://localhost:8081/api/orders/" + ticketId + "/items/" + itemId + "/status?status=" + status;
            restTemplate.postForEntity(url, null, String.class);
        } catch (Exception e) {
            System.out.println("KDS fail to sync status to Waiter Service: " + e.getMessage());
        }
    }

    private void syncBumpToWaiterService(String ticketId) {
        try {
            String url = "http://localhost:8081/api/orders/" + ticketId + "/bump";
            restTemplate.postForEntity(url, null, String.class);
        } catch (Exception e) {
            System.out.println("KDS fail to sync bump to Waiter Service: " + e.getMessage());
        }
    }
}
