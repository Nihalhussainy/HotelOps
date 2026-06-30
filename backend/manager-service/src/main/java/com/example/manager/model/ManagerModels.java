package com.example.manager.model;

import jakarta.persistence.*;
import java.io.Serializable;

public class ManagerModels {

    @Entity
    @Table(name = "approval_requests")
    public static class ApprovalRequest implements Serializable {
        @Id
        private String id;
        private String type; // DISCOUNT, REFUND
        private String orderId;
        private double discountPercent;
        private String description;
        private String status; // PENDING, APPROVED, REJECTED
        private String outletId;

        public String getId() { return id; }
        public void setId(String id) { this.id = id; }
        public String getType() { return type; }
        public void setType(String type) { this.type = type; }
        public String getOrderId() { return orderId; }
        public void setOrderId(String orderId) { this.orderId = orderId; }
        public double getDiscountPercent() { return discountPercent; }
        public void setDiscountPercent(double discountPercent) { this.discountPercent = discountPercent; }
        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
        public String getOutletId() { return outletId; }
        public void setOutletId(String outletId) { this.outletId = outletId; }
    }

    @Entity
    @Table(name = "z_reports")
    public static class ZReport implements Serializable {
        @Id
        private String id;
        private String outletId;
        private int totalOrders;
        private double grossSales;
        private double netSales;
        private double totalDiscount;
        private double totalTax;
        private double cashSales;
        private double cardSales;
        private double upiSales;
        private long createdAt = System.currentTimeMillis();

        public String getId() { return id; }
        public void setId(String id) { this.id = id; }
        public String getOutletId() { return outletId; }
        public void setOutletId(String outletId) { this.outletId = outletId; }
        public int getTotalOrders() { return totalOrders; }
        public void setTotalOrders(int totalOrders) { this.totalOrders = totalOrders; }
        public double getGrossSales() { return grossSales; }
        public void setGrossSales(double grossSales) { this.grossSales = grossSales; }
        public double getNetSales() { return netSales; }
        public void setNetSales(double netSales) { this.netSales = netSales; }
        public double getTotalDiscount() { return totalDiscount; }
        public void setTotalDiscount(double totalDiscount) { this.totalDiscount = totalDiscount; }
        public double getTotalTax() { return totalTax; }
        public void setTotalTax(double totalTax) { this.totalTax = totalTax; }
        public double getCashSales() { return cashSales; }
        public void setCashSales(double cashSales) { this.cashSales = cashSales; }
        public double getCardSales() { return cardSales; }
        public void setCardSales(double cardSales) { this.cardSales = cardSales; }
        public double getUpiSales() { return upiSales; }
        public void setUpiSales(double upiSales) { this.upiSales = upiSales; }
        public long getCreatedAt() { return createdAt; }
        public void setCreatedAt(long createdAt) { this.createdAt = createdAt; }
    }

    @Entity
    @Table(name = "users")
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
