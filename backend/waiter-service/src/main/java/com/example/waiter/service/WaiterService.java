package com.example.waiter.service;

import com.example.waiter.model.DataModels.*;
import com.example.waiter.repository.*;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class WaiterService {

    private final PropertyRepository propertyRepository;
    private final OutletRepository outletRepository;
    private final TableRepository tableRepository;
    private final MenuItemRepository menuItemRepository;
    private final OrderRepository orderRepository;

    public WaiterService(
            PropertyRepository propertyRepository,
            OutletRepository outletRepository,
            TableRepository tableRepository,
            MenuItemRepository menuItemRepository,
            OrderRepository orderRepository) {
        
        this.propertyRepository = propertyRepository;
        this.outletRepository = outletRepository;
        this.tableRepository = tableRepository;
        this.menuItemRepository = menuItemRepository;
        this.orderRepository = orderRepository;

        if (propertyRepository.count() == 0) {
            seedData();
        }
    }

    private void seedData() {
        Property hyderabad = new Property("P1", "Grand Plaza Hyderabad");
        Property bengaluru = new Property("P2", "Grand Plaza Bengaluru");
        propertyRepository.saveAll(List.of(hyderabad, bengaluru));

        Outlet deccanSpice = new Outlet("O1", "P1", "Deccan Spice (Indian Bistro)");
        Outlet skylineBar = new Outlet("O2", "P1", "SkyLine Rooftop Bar");
        Outlet gardenCafe = new Outlet("O3", "P2", "The Garden Café");
        outletRepository.saveAll(List.of(deccanSpice, skylineBar, gardenCafe));

        // Deccan Spice tables (1 to 6)
        for (int i = 1; i <= 6; i++) {
            tableRepository.save(new Table("T" + i, "O1", "Table " + i, "FREE"));
        }

        // SkyLine Bar tables (11 to 16)
        for (int i = 7; i <= 12; i++) {
            int num = 10 + (i - 6);
            tableRepository.save(new Table("T" + i, "O2", "Table " + num, "FREE"));
        }

        // Garden Cafe tables (21 to 26)
        for (int i = 13; i <= 18; i++) {
            int num = 20 + (i - 12);
            tableRepository.save(new Table("T" + i, "O3", "Table " + num, "FREE"));
        }

        // Menu Deccan Spice
        menuItemRepository.save(new MenuItem("M1", "Chicken Biryani", 320.00, "Main Course", "O1", false));
        menuItemRepository.save(new MenuItem("M2", "Paneer Butter Masala", 280.00, "Main Course", "O1", false));
        menuItemRepository.save(new MenuItem("M3", "Butter Naan", 60.00, "Breads", "O1", false));
        menuItemRepository.save(new MenuItem("M4", "Tomato Soup", 120.00, "Starters", "O1", false));
        menuItemRepository.save(new MenuItem("M5", "Gulab Jamun", 90.00, "Desserts", "O1", false));

        // Menu SkyLine Bar
        menuItemRepository.save(new MenuItem("M6", "Craft Beer Pint", 250.00, "Beverages", "O2", false));
        menuItemRepository.save(new MenuItem("M7", "Classic Mojito", 300.00, "Cocktails", "O2", false));
        menuItemRepository.save(new MenuItem("M8", "Spicy Chicken Wings", 320.00, "Starters", "O2", false));
        menuItemRepository.save(new MenuItem("M9", "Loaded Nachos", 220.00, "Starters", "O2", false));
        menuItemRepository.save(new MenuItem("M10", "LIIT", 450.00, "Cocktails", "O2", false));

        // Menu Garden Cafe
        menuItemRepository.save(new MenuItem("M11", "Espresso", 120.00, "Coffee", "O3", false));
        menuItemRepository.save(new MenuItem("M12", "Cappuccino", 160.00, "Coffee", "O3", false));
        menuItemRepository.save(new MenuItem("M13", "Club Sandwich", 220.00, "Snacks", "O3", false));
        menuItemRepository.save(new MenuItem("M14", "Blueberry Cheesecake", 250.00, "Desserts", "O3", false));
        menuItemRepository.save(new MenuItem("M15", "French Fries", 140.00, "Snacks", "O3", false));
    }

    public Collection<Property> getAllProperties() { return propertyRepository.findAll(); }
    public Collection<Outlet> getAllOutlets() { return outletRepository.findAll(); }

    public Collection<Table> getTablesByOutlet(String outletId) {
        return tableRepository.findAll().stream()
                .filter(t -> t.getOutletId().equals(outletId))
                .collect(Collectors.toList());
    }

    public Table getTable(String id) { return tableRepository.findById(id).orElse(null); }

    public void updateTableStatus(String id, String status) {
        Table table = getTable(id);
        if (table != null) {
            table.setStatus(status);
            tableRepository.save(table);
        }
    }

    public Collection<MenuItem> getMenuByOutlet(String outletId) {
        return menuItemRepository.findAll().stream()
                .filter(m -> m.getOutletId().equals(outletId))
                .collect(Collectors.toList());
    }

    public MenuItem getMenuItem(String id) { return menuItemRepository.findById(id).orElse(null); }

    public void toggleStock(String itemId, boolean outOfStock) {
        MenuItem item = getMenuItem(itemId);
        if (item != null) {
            item.setOutOfStock(outOfStock);
            menuItemRepository.save(item);
        }
    }

    public Collection<Order> getOrdersByOutlet(String outletId) {
        return orderRepository.findAll().stream()
                .filter(o -> o.getOutletId().equals(outletId))
                .collect(Collectors.toList());
    }

    public Order getOrder(String id) { return orderRepository.findById(id).orElse(null); }

    public Order getActiveOrderForTable(String tableId) {
        return orderRepository.findAll().stream()
                .filter(o -> o.getTableId().equals(tableId) && "ACTIVE".equals(o.getStatus()))
                .findFirst()
                .orElse(null);
    }

    public void saveOrder(Order order) {
        orderRepository.save(order);
    }
}
