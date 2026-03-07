package com.ecommerce.inventory.graphql;

import com.ecommerce.inventory.domain.Inventory;
import com.ecommerce.inventory.service.InventoryService;
import graphql.schema.DataFetcher;
import jakarta.inject.Singleton;

@Singleton
public class InventoryDataFetcher {

    private final InventoryService inventoryService;

    public InventoryDataFetcher(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    public DataFetcher<Inventory> inventoryByProductId() {
        return env -> {
            String productId = env.getArgument("productId");
            return inventoryService.getByProductId(productId).orElse(null);
        };
    }

    public DataFetcher<Inventory> updateStock() {
        return env -> {
            String productId = env.getArgument("productId");
            int quantity = env.getArgument("quantity");
            String warehouseLocation = env.getArgument("warehouseLocation");
            return inventoryService.updateStock(productId, quantity, warehouseLocation);
        };
    }

    public DataFetcher<Boolean> reserveStock() {
        return env -> {
            String productId = env.getArgument("productId");
            int quantity = env.getArgument("quantity");
            String orderId = env.getArgument("orderId");
            var result = inventoryService.reserveStock(productId, quantity, orderId);
            return result.success();
        };
    }

    public DataFetcher<Boolean> releaseStock() {
        return env -> {
            String reservationId = env.getArgument("reservationId");
            var result = inventoryService.releaseStock(reservationId);
            return result.success();
        };
    }
}
