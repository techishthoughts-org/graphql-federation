package com.ecommerce.catalog.domain;

import io.micronaut.data.annotation.*;
import io.micronaut.serde.annotation.Serdeable;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Serdeable
@MappedEntity("products")
public class Product {

    @Id
    @AutoPopulated
    private UUID id;

    private String name;

    private String slug;

    private String description;

    private BigDecimal price;

    private String currency;

    @MappedProperty("category_id")
    @Relation(value = Relation.Kind.MANY_TO_ONE)
    private UUID categoryId;

    @MappedProperty("image_url")
    private String imageUrl;

    private String status;

    @DateCreated
    @MappedProperty("created_at")
    private LocalDateTime createdAt;

    @DateUpdated
    @MappedProperty("updated_at")
    private LocalDateTime updatedAt;

    public Product() {}

    public Product(String name, String slug, String description, BigDecimal price,
                   String currency, UUID categoryId, String imageUrl, String status) {
        this.name = name;
        this.slug = slug;
        this.description = description;
        this.price = price;
        this.currency = currency;
        this.categoryId = categoryId;
        this.imageUrl = imageUrl;
        this.status = status;
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }

    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }

    public UUID getCategoryId() { return categoryId; }
    public void setCategoryId(UUID categoryId) { this.categoryId = categoryId; }

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
