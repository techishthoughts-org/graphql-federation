package com.ecommerce.inventory.domain;

import io.micronaut.data.annotation.*;
import io.micronaut.serde.annotation.Serdeable;

import java.time.LocalDateTime;
import java.util.UUID;

@Serdeable
@MappedEntity("stock_reservations")
public class StockReservation {

    @Id
    @AutoPopulated
    private UUID id;

    @MappedProperty("product_id")
    private String productId;

    @MappedProperty("order_id")
    private String orderId;

    private int quantity;

    private String status;

    @DateCreated
    @MappedProperty("created_at")
    private LocalDateTime createdAt;

    public StockReservation() {}

    public StockReservation(String productId, String orderId, int quantity, String status) {
        this.productId = productId;
        this.orderId = orderId;
        this.quantity = quantity;
        this.status = status;
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public String getProductId() { return productId; }
    public void setProductId(String productId) { this.productId = productId; }

    public String getOrderId() { return orderId; }
    public void setOrderId(String orderId) { this.orderId = orderId; }

    public int getQuantity() { return quantity; }
    public void setQuantity(int quantity) { this.quantity = quantity; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
