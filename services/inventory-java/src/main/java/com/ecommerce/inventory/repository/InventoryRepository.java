package com.ecommerce.inventory.repository;

import com.ecommerce.inventory.domain.Inventory;
import io.micronaut.data.jdbc.annotation.JdbcRepository;
import io.micronaut.data.model.query.builder.sql.Dialect;
import io.micronaut.data.repository.CrudRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@JdbcRepository(dialect = Dialect.POSTGRES)
public interface InventoryRepository extends CrudRepository<Inventory, UUID> {

    Optional<Inventory> findByProductId(String productId);

    List<Inventory> findByProductIdIn(List<String> productIds);
}
