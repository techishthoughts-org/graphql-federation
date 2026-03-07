package com.ecommerce.inventory.grpc;

import com.ecommerce.inventory.domain.Inventory;
import com.ecommerce.inventory.service.InventoryService;
import inventory.v1.*;
import io.grpc.stub.StreamObserver;
import jakarta.inject.Singleton;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;

@Singleton
public class InventoryGrpcService extends InventoryServiceGrpc.InventoryServiceImplBase {

    private static final Logger LOG = LoggerFactory.getLogger(InventoryGrpcService.class);

    private final InventoryService inventoryService;

    public InventoryGrpcService(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @Override
    public void getInventory(GetInventoryRequest request, StreamObserver<GetInventoryResponse> responseObserver) {
        LOG.debug("gRPC GetInventory for product: {}", request.getProductId());

        var inventory = inventoryService.getByProductId(request.getProductId());

        GetInventoryResponse.Builder responseBuilder = GetInventoryResponse.newBuilder();
        inventory.ifPresent(inv -> responseBuilder.setInventory(toProto(inv)));

        responseObserver.onNext(responseBuilder.build());
        responseObserver.onCompleted();
    }

    @Override
    public void getInventoryBatch(GetInventoryBatchRequest request,
                                   StreamObserver<GetInventoryBatchResponse> responseObserver) {
        LOG.debug("gRPC GetInventoryBatch for {} products", request.getProductIdsCount());

        List<Inventory> inventories = inventoryService.getByProductIds(request.getProductIdsList());

        GetInventoryBatchResponse.Builder responseBuilder = GetInventoryBatchResponse.newBuilder();
        inventories.forEach(inv -> responseBuilder.addInventories(toProto(inv)));

        responseObserver.onNext(responseBuilder.build());
        responseObserver.onCompleted();
    }

    @Override
    public void reserveStock(ReserveStockRequest request, StreamObserver<ReserveStockResponse> responseObserver) {
        LOG.debug("gRPC ReserveStock: product={}, qty={}, order={}",
                request.getProductId(), request.getQuantity(), request.getOrderId());

        var result = inventoryService.reserveStock(
                request.getProductId(), request.getQuantity(), request.getOrderId());

        ReserveStockResponse.Builder builder = ReserveStockResponse.newBuilder()
                .setSuccess(result.success())
                .setRemainingAvailable(result.remainingAvailable());

        if (result.reservationId() != null) {
            builder.setReservationId(result.reservationId());
        }
        if (result.errorMessage() != null) {
            builder.setErrorMessage(result.errorMessage());
        }

        responseObserver.onNext(builder.build());
        responseObserver.onCompleted();
    }

    @Override
    public void releaseStock(ReleaseStockRequest request, StreamObserver<ReleaseStockResponse> responseObserver) {
        LOG.debug("gRPC ReleaseStock: reservation={}", request.getReservationId());

        var result = inventoryService.releaseStock(request.getReservationId());

        ReleaseStockResponse response = ReleaseStockResponse.newBuilder()
                .setSuccess(result.success())
                .setReleasedQuantity(result.releasedQuantity())
                .build();

        responseObserver.onNext(response);
        responseObserver.onCompleted();
    }

    @Override
    public void updateStock(UpdateStockRequest request, StreamObserver<UpdateStockResponse> responseObserver) {
        LOG.debug("gRPC UpdateStock: product={}, qty={}", request.getProductId(), request.getQuantity());

        Inventory inv = inventoryService.updateStock(
                request.getProductId(), request.getQuantity(), request.getWarehouseLocation());

        UpdateStockResponse response = UpdateStockResponse.newBuilder()
                .setSuccess(true)
                .setInventory(toProto(inv))
                .build();

        responseObserver.onNext(response);
        responseObserver.onCompleted();
    }

    private InventoryItem toProto(Inventory inv) {
        InventoryItem.Builder builder = InventoryItem.newBuilder()
                .setProductId(inv.getProductId())
                .setAvailable(inv.getAvailable())
                .setReserved(inv.getReserved())
                .setInStock(inv.isInStock());

        if (inv.getWarehouseLocation() != null) {
            builder.setWarehouseLocation(inv.getWarehouseLocation());
        }

        return builder.build();
    }
}
