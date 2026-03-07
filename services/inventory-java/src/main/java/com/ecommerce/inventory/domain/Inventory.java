package com.ecommerce.inventory.domain;

import io.micronaut.data.annotation.*;
import io.micronaut.serde.annotation.Serdeable;

import java.time.LocalDateTime;
import java.util.UUID;

@Serdeable
@MappedEntity("inventory")
public class Inventory {

    @Id
    @AutoPopulated
    private UUID id;

    @MappedProperty("product_id")
    private String productId;

    private int available;

    private int reserved;

    @MappedProperty("warehouse_location")
    private String warehouseLocation;

    @DateCreated
    @MappedProperty("created_at")
    private LocalDateTime createdAt;

    @DateUpdated
    @MappedProperty("updated_at")
    private LocalDateTime updatedAt;

    public Inventory() {}

    public Inventory(String productId, int available, int reserved, String warehouseLocation) {
        this.productId = productId;
        this.available = available;
        this.reserved = reserved;
        this.warehouseLocation = warehouseLocation;
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public String getProductId() { return productId; }
    public void setProductId(String productId) { this.productId = productId; }

    public int getAvailable() { return available; }
    public void setAvailable(int available) { this.available = available; }

    public int getReserved() { return reserved; }
    public void setReserved(int reserved) { this.reserved = reserved; }

    public String getWarehouseLocation() { return warehouseLocation; }
    public void setWarehouseLocation(String warehouseLocation) { this.warehouseLocation = warehouseLocation; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }

    public boolean isInStock() {
        return available > 0;
    }
}
