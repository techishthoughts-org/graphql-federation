package com.ecommerce.catalog.config;

import inventory.v1.InventoryServiceGrpc;
import io.grpc.ManagedChannel;
import io.micronaut.context.annotation.Bean;
import io.micronaut.context.annotation.Factory;
import io.micronaut.grpc.annotation.GrpcChannel;
import jakarta.inject.Singleton;

@Factory
public class GrpcChannelConfig {

    @Bean
    @Singleton
    public InventoryServiceGrpc.InventoryServiceBlockingStub inventoryStub(
            @GrpcChannel("inventory") ManagedChannel channel) {
        return InventoryServiceGrpc.newBlockingStub(channel);
    }
}
