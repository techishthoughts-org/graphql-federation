package com.ecommerce.catalog.service;

import inventory.v1.*;
import jakarta.inject.Singleton;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;
import java.util.Optional;

@Singleton
public class InventoryGrpcClient {

    private static final Logger LOG = LoggerFactory.getLogger(InventoryGrpcClient.class);

    private final InventoryServiceGrpc.InventoryServiceBlockingStub inventoryStub;

    public InventoryGrpcClient(InventoryServiceGrpc.InventoryServiceBlockingStub inventoryStub) {
        this.inventoryStub = inventoryStub;
    }

    public Optional<InventoryItem> getInventory(String productId) {
        try {
            GetInventoryRequest request = GetInventoryRequest.newBuilder()
                    .setProductId(productId)
                    .build();
            GetInventoryResponse response = inventoryStub.getInventory(request);
            if (response.hasInventory()) {
                return Optional.of(response.getInventory());
            }
            return Optional.empty();
        } catch (Exception e) {
            LOG.error("Failed to fetch inventory for product {}: {}", productId, e.getMessage());
            return Optional.empty();
        }
    }

    public List<InventoryItem> getInventoryBatch(List<String> productIds) {
        try {
            GetInventoryBatchRequest request = GetInventoryBatchRequest.newBuilder()
                    .addAllProductIds(productIds)
                    .build();
            GetInventoryBatchResponse response = inventoryStub.getInventoryBatch(request);
            return response.getInventoriesList();
        } catch (Exception e) {
            LOG.error("Failed to fetch inventory batch: {}", e.getMessage());
            return List.of();
        }
    }
}
