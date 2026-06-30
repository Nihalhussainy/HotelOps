package com.stockroom.stockroom.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;

@Entity
@Table(name = "ingredients")
public class IngredientEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 120)
    private String name;

    @Column(nullable = false, length = 80)
    private String category;

    @Enumerated(EnumType.STRING)
    @Column(name = "base_unit", nullable = false, length = 20)
    private StockUnit baseUnit;

    @Column(name = "par_level", nullable = false, precision = 19, scale = 3)
    private BigDecimal parLevel;

    @Column(name = "reorder_level", nullable = false, precision = 19, scale = 3)
    private BigDecimal reorderLevel;

    @Column(name = "pack_size", precision = 19, scale = 3)
    private BigDecimal packSize;

    @Column(nullable = false)
    private boolean active;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public StockUnit getBaseUnit() {
        return baseUnit;
    }

    public void setBaseUnit(StockUnit baseUnit) {
        this.baseUnit = baseUnit;
    }

    public BigDecimal getParLevel() {
        return parLevel;
    }

    public void setParLevel(BigDecimal parLevel) {
        this.parLevel = parLevel;
    }

    public BigDecimal getReorderLevel() {
        return reorderLevel;
    }

    public void setReorderLevel(BigDecimal reorderLevel) {
        this.reorderLevel = reorderLevel;
    }

    public BigDecimal getPackSize() {
        return packSize;
    }

    public void setPackSize(BigDecimal packSize) {
        this.packSize = packSize;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }
}
