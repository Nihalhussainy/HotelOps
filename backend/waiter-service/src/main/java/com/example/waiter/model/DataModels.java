package com.example.waiter.model;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.*;
import java.io.Serializable;
import java.util.ArrayList;
import java.util.List;

public class DataModels {

    @Entity
    @jakarta.persistence.Table(name = "properties")
    public static class Property implements Serializable {
        @Id
        private String id;
        private String name;

        public Property() {}
        public Property(String id, String name) {
            this.id = id;
            this.name = name;
        }
        public String getId() { return id; }
        public void setId(String id) { this.id = id; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
    }

    @Entity
    @jakarta.persistence.Table(name = "outlets")
    public static class Outlet implements Serializable {
        @Id
        private String id;
        private String propertyId;
        private String name;

        public Outlet() {}
        public Outlet(String id, String propertyId, String name) {
            this.id = id;
            this.propertyId = propertyId;
            this.name = name;
        }
        public String getId() { return id; }
        public void setId(String id) { this.id = id; }
        public String getPropertyId() { return propertyId; }
        public void setPropertyId(String propertyId) { this.propertyId = propertyId; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
    }

    @Entity
    @jakarta.persistence.Table(name = "dining_tables")
    public static class Table implements Serializable {
        @Id
        private String id;
        private String outletId;
        private String number;
        private String status; // FREE, ORDERED, BILL_REQUESTED, PAID

        public Table() {}
        public Table(String id, String outletId, String number, String status) {
            this.id = id;
            this.outletId = outletId;
            this.number = number;
            this.status = status;
        }
        public String getId() { return id; }
        public void setId(String id) { this.id = id; }
        public String getOutletId() { return outletId; }
        public void setOutletId(String outletId) { this.outletId = outletId; }
        public String getNumber() { return number; }
        public void setNumber(String number) { this.number = number; }
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
    }

    @Entity
    @jakarta.persistence.Table(name = "users")
    public static class User implements Serializable {

        @Id
        private String username;

        private String password;

        private String role;

        public User() {}

        public String getUsername() {
            return username;
        }

        public void setUsername(String username) {
            this.username = username;
        }

        public String getPassword() {
            return password;
        }

        public void setPassword(String password) {
            this.password = password;
        }

        public String getRole() {
            return role;
        }

        public void setRole(String role) {
            this.role = role;
        }
    }
    @Entity
    @jakarta.persistence.Table(name = "menu_items")
    public static class MenuItem implements Serializable {
        @Id
        private String id;
        private String name;
        private double price;
        private String category;
        private String outletId;
        private boolean outOfStock;

        public MenuItem() {}
        public MenuItem(String id, String name, double price, String category, String outletId, boolean outOfStock) {
            this.id = id;
            this.name = name;
            this.price = price;
            this.category = category;
            this.outletId = outletId;
            this.outOfStock = outOfStock;
        }
        public String getId() { return id; }
        public void setId(String id) { this.id = id; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public double getPrice() { return price; }
        public void setPrice(double price) { this.price = price; }
        public String getCategory() { return category; }
        public void setCategory(String category) { this.category = category; }
        public String getOutletId() { return outletId; }
        public void setOutletId(String outletId) { this.outletId = outletId; }
        public boolean isOutOfStock() { return outOfStock; }
        public void setOutOfStock(boolean outOfStock) { this.outOfStock = outOfStock; }
    }

    @Entity
    @jakarta.persistence.Table(name = "orders")
    public static class Order implements Serializable {
        @Id
        private String id;
        private String tableId;
        private String outletId;
        private String status; // ACTIVE, PAID, CANCELLED, ARCHIVED
        private long createdAt = System.currentTimeMillis();
        
        // Billing fields
        private String paymentMethod; // CASH, CARD, UPI
        private int splitCount = 1;
        private Double discount = 0.0;
        private Boolean discountApproved = false;

        @Convert(converter = OrderItemConverter.class)
        @Column(columnDefinition = "LONGTEXT")
        private List<OrderItem> items = new ArrayList<>();

        @Convert(converter = SplitsPaidConverter.class)
        @Column(columnDefinition = "TEXT")
        private List<Boolean> splitsPaid = new ArrayList<>();

        public String getId() { return id; }
        public void setId(String id) { this.id = id; }
        public String getTableId() { return tableId; }
        public void setTableId(String tableId) { this.tableId = tableId; }
        public String getOutletId() { return outletId; }
        public void setOutletId(String outletId) { this.outletId = outletId; }
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
        public long getCreatedAt() { return createdAt; }
        public void setCreatedAt(long createdAt) { this.createdAt = createdAt; }
        public String getPaymentMethod() { return paymentMethod; }
        public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
        public int getSplitCount() { return splitCount; }
        public void setSplitCount(int splitCount) { this.splitCount = splitCount; }
        public double getDiscount() { return discount != null ? discount : 0.0; }
        public void setDiscount(Double discount) { this.discount = discount; }
        public boolean isDiscountApproved() { return discountApproved != null && discountApproved; }
        public void setDiscountApproved(Boolean discountApproved) { this.discountApproved = discountApproved; }
        public List<OrderItem> getItems() { return items; }
        public void setItems(List<OrderItem> items) { this.items = items; }
        public List<Boolean> getSplitsPaid() { return splitsPaid; }
        public void setSplitsPaid(List<Boolean> splitsPaid) { this.splitsPaid = splitsPaid; }
    }

    public static class OrderItem implements Serializable {
        private String id;
        private String menuItemId;
        private String name;
        private double price;
        private int quantity;
        private String status; // NEW, PREPARING, READY, COMPLETED
        private long orderTime;
        private List<Modifier> modifiers = new ArrayList<>();

        public String getId() { return id; }
        public void setId(String id) { this.id = id; }
        public String getMenuItemId() { return menuItemId; }
        public void setMenuItemId(String menuItemId) { this.menuItemId = menuItemId; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public double getPrice() { return price; }
        public void setPrice(double price) { this.price = price; }
        public int getQuantity() { return quantity; }
        public void setQuantity(int quantity) { this.quantity = quantity; }
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
        public long getOrderTime() { return orderTime; }
        public void setOrderTime(long orderTime) { this.orderTime = orderTime; }
        public List<Modifier> getModifiers() { return modifiers; }
        public void setModifiers(List<Modifier> modifiers) { this.modifiers = modifiers; }
    }

    public static class Modifier implements Serializable {
        private String name;
        private double price;

        public Modifier() {}
        public Modifier(String name, double price) {
            this.name = name;
            this.price = price;
        }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public double getPrice() { return price; }
        public void setPrice(double price) { this.price = price; }
    }

    // JSON converters for JPA mapping to MySQL text columns
    @Converter
    public static class OrderItemConverter implements AttributeConverter<List<OrderItem>, String> {
        private final ObjectMapper mapper = new ObjectMapper();

        @Override
        public String convertToDatabaseColumn(List<OrderItem> list) {
            try {
                return mapper.writeValueAsString(list);
            } catch (Exception e) {
                return "[]";
            }
        }

        @Override
        public List<OrderItem> convertToEntityAttribute(String json) {
            try {
                if (json == null || json.isEmpty()) return new ArrayList<>();
                return mapper.readValue(json, new TypeReference<List<OrderItem>>() {});
            } catch (Exception e) {
                return new ArrayList<>();
            }
        }
    }

    @Converter
    public static class SplitsPaidConverter implements AttributeConverter<List<Boolean>, String> {
        private final ObjectMapper mapper = new ObjectMapper();

        @Override
        public String convertToDatabaseColumn(List<Boolean> list) {
            try {
                return mapper.writeValueAsString(list);
            } catch (Exception e) {
                return "[]";
            }
        }

        @Override
        public List<Boolean> convertToEntityAttribute(String json) {
            try {
                if (json == null || json.isEmpty()) return new ArrayList<>();
                return mapper.readValue(json, new TypeReference<List<Boolean>>() {});
            } catch (Exception e) {
                return new ArrayList<>();
            }
        }
    }
}
