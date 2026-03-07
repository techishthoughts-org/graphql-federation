package com.ecommerce.catalog.service;

import com.ecommerce.catalog.domain.Category;
import com.ecommerce.catalog.repository.CategoryRepository;
import jakarta.inject.Singleton;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Singleton
public class CategoryService {

    private static final Logger LOG = LoggerFactory.getLogger(CategoryService.class);

    private final CategoryRepository categoryRepository;

    public CategoryService(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    public List<Category> listAll() {
        return (List<Category>) categoryRepository.findAll();
    }

    public Optional<Category> getById(UUID id) {
        return categoryRepository.findById(id);
    }

    public Category create(String name, String description, UUID parentId) {
        String slug = generateSlug(name);
        Category category = new Category(name, slug, description, parentId);
        category = categoryRepository.save(category);
        LOG.info("Created category: {} ({})", category.getName(), category.getId());
        return category;
    }

    private String generateSlug(String name) {
        return name.toLowerCase()
                .replaceAll("[^a-z0-9\\s-]", "")
                .replaceAll("\\s+", "-")
                .replaceAll("-+", "-")
                .replaceAll("^-|-$", "");
    }
}
