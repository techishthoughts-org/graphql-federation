package com.ecommerce.catalog.domain;

import io.micronaut.data.annotation.*;
import io.micronaut.serde.annotation.Serdeable;

import java.time.LocalDateTime;
import java.util.UUID;

@Serdeable
@MappedEntity("categories")
public class Category {

    @Id
    @AutoPopulated
    private UUID id;

    private String name;

    private String slug;

    private String description;

    @MappedProperty("parent_id")
    private UUID parentId;

    @DateCreated
    @MappedProperty("created_at")
    private LocalDateTime createdAt;

    public Category() {}

    public Category(String name, String slug, String description, UUID parentId) {
        this.name = name;
        this.slug = slug;
        this.description = description;
        this.parentId = parentId;
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public UUID getParentId() { return parentId; }
    public void setParentId(UUID parentId) { this.parentId = parentId; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
