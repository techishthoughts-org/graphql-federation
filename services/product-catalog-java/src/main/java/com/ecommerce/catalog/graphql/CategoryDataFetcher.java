package com.ecommerce.catalog.graphql;

import com.ecommerce.catalog.domain.Category;
import com.ecommerce.catalog.domain.Product;
import com.ecommerce.catalog.service.CategoryService;
import com.ecommerce.catalog.service.ProductService;
import graphql.schema.DataFetcher;
import jakarta.inject.Singleton;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Singleton
public class CategoryDataFetcher {

    private final CategoryService categoryService;
    private final ProductService productService;

    public CategoryDataFetcher(CategoryService categoryService, ProductService productService) {
        this.categoryService = categoryService;
        this.productService = productService;
    }

    public DataFetcher<List<Category>> categories() {
        return env -> categoryService.listAll();
    }

    public DataFetcher<Category> category() {
        return env -> {
            String id = env.getArgument("id");
            return categoryService.getById(UUID.fromString(id)).orElse(null);
        };
    }

    @SuppressWarnings("unchecked")
    public DataFetcher<Category> createCategory() {
        return env -> {
            Map<String, Object> input = env.getArgument("input");
            String name = (String) input.get("name");
            String description = (String) input.get("description");
            String parentIdStr = (String) input.get("parentId");
            UUID parentId = parentIdStr != null ? UUID.fromString(parentIdStr) : null;
            return categoryService.create(name, description, parentId);
        };
    }

    public DataFetcher<List<Product>> productsForCategory() {
        return env -> {
            Category category = env.getSource();
            return productService.list(category.getId(), null, null);
        };
    }
}
