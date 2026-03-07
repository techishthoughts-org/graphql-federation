package com.ecommerce.catalog.repository;

import com.ecommerce.catalog.domain.Product;
import io.micronaut.data.jdbc.annotation.JdbcRepository;
import io.micronaut.data.model.query.builder.sql.Dialect;
import io.micronaut.data.repository.CrudRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@JdbcRepository(dialect = Dialect.POSTGRES)
public interface ProductRepository extends CrudRepository<Product, UUID> {

    Optional<Product> findBySlug(String slug);

    List<Product> findByCategoryId(UUID categoryId);

    List<Product> findByStatusOrderByCreatedAtDesc(String status);

    List<Product> findAllOrderByCreatedAtDesc();
}
