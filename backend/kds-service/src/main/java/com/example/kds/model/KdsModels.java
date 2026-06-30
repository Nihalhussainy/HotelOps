package com.example.kds.model;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.*;
import java.io.Serializable;
import java.util.ArrayList;
import java.util.List;

public class KdsModels {

    @Entity
    @Table(name = "kitchen_tickets")
    public static class KitchenTicket implements Serializable {
        @Id
        private String id; // Matches orderId
        private String tableId;
        private String tableName;
        private String outletId;
        private long createdAt;

        @Convert(converter = KitchenItemConverter.class)
        @Column(columnDefinition = "LONGTEXT")
        private List<KitchenItem> items = new ArrayList<>();

        public String getId() { return id; }
        public void setId(String id) { this.id = id; }
        public String getTableId() { return tableId; }
        public void setTableId(String tableId) { this.tableId = tableId; }
        public String getTableName() { return tableName; }
        public void setTableName(String tableName) { this.tableName = tableName; }
        public String getOutletId() { return outletId; }
        public void setOutletId(String outletId) { this.outletId = outletId; }
        public long getCreatedAt() { return createdAt; }
        public void setCreatedAt(long createdAt) { this.createdAt = createdAt; }
        public List<KitchenItem> getItems() { return items; }
        public void setItems(List<KitchenItem> items) { this.items = items; }
    }

    public static class KitchenItem implements Serializable {
        private String id;
        private String name;
        private int quantity;
        private String status; // NEW, PREPARING, READY, COMPLETED
        private List<Modifier> modifiers = new ArrayList<>();

        public String getId() { return id; }
        public void setId(String id) { this.id = id; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public int getQuantity() { return quantity; }
        public void setQuantity(int quantity) { this.quantity = quantity; }
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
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

    @Converter
    public static class KitchenItemConverter implements AttributeConverter<List<KitchenItem>, String> {
        private final ObjectMapper mapper = new ObjectMapper();

        @Override
        public String convertToDatabaseColumn(List<KitchenItem> list) {
            try {
                return mapper.writeValueAsString(list);
            } catch (Exception e) {
                return "[]";
            }
        }

        @Override
        public List<KitchenItem> convertToEntityAttribute(String json) {
            try {
                if (json == null || json.isEmpty()) return new ArrayList<>();
                return mapper.readValue(json, new TypeReference<List<KitchenItem>>() {});
            } catch (Exception e) {
                return new ArrayList<>();
            }
        }
    }

    @Entity
    @jakarta.persistence.Table(name = "users")
    public static class User implements java.io.Serializable {
        @Id
        private String username;
        private String password;
        private String role;

        public User() {}
        public User(String username, String password, String role) {
            this.username = username;
            this.password = password;
            this.role = role;
        }
        public String getUsername() { return username; }
        public void setUsername(String username) { this.username = username; }
        public String getPassword() { return password; }
        public void setPassword(String password) { this.password = password; }
        public String getRole() { return role; }
        public void setRole(String role) { this.role = role; }
    }
}
