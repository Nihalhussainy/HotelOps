package com.example.cashier.model;

import jakarta.persistence.*;
import java.io.Serializable;

public class CashierModels {

    @Entity
    @Table(name = "cashier_payments")
    public static class BillPayment implements Serializable {
        @Id
        private String id; // Matches orderId
        private String tableId;
        private String outletId;
        private double subtotal;
        private double cgst;
        private double sgst;
        private double discount;
        private double grandTotal;
        private String paymentMethod; // CASH, CARD, UPI
        private int splitCount;
        private long paidTime = System.currentTimeMillis();

        public String getId() { return id; }
        public void setId(String id) { this.id = id; }
        public String getTableId() { return tableId; }
        public void setTableId(String tableId) { this.tableId = tableId; }
        public String getOutletId() { return outletId; }
        public void setOutletId(String outletId) { this.outletId = outletId; }
        public double getSubtotal() { return subtotal; }
        public void setSubtotal(double subtotal) { this.subtotal = subtotal; }
        public double getCgst() { return cgst; }
        public void setCgst(double cgst) { this.cgst = cgst; }
        public double getSgst() { return sgst; }
        public void setSgst(double sgst) { this.sgst = sgst; }
        public double getDiscount() { return discount; }
        public void setDiscount(double discount) { this.discount = discount; }
        public double getGrandTotal() { return grandTotal; }
        public void setGrandTotal(double grandTotal) { this.grandTotal = grandTotal; }
        public String getPaymentMethod() { return paymentMethod; }
        public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
        public int getSplitCount() { return splitCount; }
        public void setSplitCount(int splitCount) { this.splitCount = splitCount; }
        public long getPaidTime() { return paidTime; }
        public void setPaidTime(long paidTime) { this.paidTime = paidTime; }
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
