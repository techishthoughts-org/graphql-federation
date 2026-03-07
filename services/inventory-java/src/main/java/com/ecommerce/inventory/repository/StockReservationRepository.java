package com.ecommerce.inventory.repository;

import com.ecommerce.inventory.domain.StockReservation;
import io.micronaut.data.jdbc.annotation.JdbcRepository;
import io.micronaut.data.model.query.builder.sql.Dialect;
import io.micronaut.data.repository.CrudRepository;

import java.util.UUID;

@JdbcRepository(dialect = Dialect.POSTGRES)
public interface StockReservationRepository extends CrudRepository<StockReservation, UUID> {
}
