package com.ecommerce.catalog.graphql;

import com.ecommerce.catalog.domain.Category;
import com.ecommerce.catalog.domain.Product;
import com.ecommerce.catalog.service.CategoryService;
import com.ecommerce.catalog.service.ProductService;
import graphql.schema.DataFetcher;
import jakarta.inject.Singleton;

import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;

@Singleton
public class ProductDataFetcher {

    private final ProductService productService;
    private final CategoryService categoryService;

    public ProductDataFetcher(ProductService productService, CategoryService categoryService) {
        this.productService = productService;
        this.categoryService = categoryService;
    }

    public DataFetcher<Product> product() {
        return env -> {
            String id = env.getArgument("id");
            return productService.getById(UUID.fromString(id)).orElse(null);
        };
    }

    public DataFetcher<Product> productBySlug() {
        return env -> {
            String slug = env.getArgument("slug");
            return productService.getBySlug(slug).orElse(null);
        };
    }

    public DataFetcher<?> products() {
        return env -> {
            String categoryIdStr = env.getArgument("categoryId");
            UUID categoryId = categoryIdStr != null ? UUID.fromString(categoryIdStr) : null;
            Integer limit = env.getArgument("limit");
            Integer offset = env.getArgument("offset");
            return productService.list(categoryId, limit, offset);
        };
    }

    @SuppressWarnings("unchecked")
    public DataFetcher<Product> createProduct() {
        return env -> {
            Map<String, Object> input = env.getArgument("input");
            String name = (String) input.get("name");
            String description = (String) input.get("description");
            BigDecimal price = BigDecimal.valueOf(((Number) input.get("price")).doubleValue());
            String currency = (String) input.get("currency");
            String categoryIdStr = (String) input.get("categoryId");
            UUID categoryId = categoryIdStr != null ? UUID.fromString(categoryIdStr) : null;
            String imageUrl = (String) input.get("imageUrl");

            return productService.create(name, description, price, currency, categoryId, imageUrl);
        };
    }

    @SuppressWarnings("unchecked")
    public DataFetcher<Product> updateProduct() {
        return env -> {
            String id = env.getArgument("id");
            Map<String, Object> input = env.getArgument("input");
            String name = (String) input.get("name");
            String description = (String) input.get("description");
            Number priceNum = (Number) input.get("price");
            BigDecimal price = priceNum != null ? BigDecimal.valueOf(priceNum.doubleValue()) : null;
            String categoryIdStr = (String) input.get("categoryId");
            UUID categoryId = categoryIdStr != null ? UUID.fromString(categoryIdStr) : null;
            String imageUrl = (String) input.get("imageUrl");
            String status = (String) input.get("status");

            return productService.update(UUID.fromString(id), name, description, price, categoryId, imageUrl, status);
        };
    }

    public DataFetcher<Boolean> deleteProduct() {
        return env -> {
            String id = env.getArgument("id");
            return productService.delete(UUID.fromString(id));
        };
    }

    public DataFetcher<?> searchProducts() {
        return env -> {
            String query = env.getArgument("query");
            Integer limit = env.getArgument("limit");
            return productService.search(query, limit);
        };
    }

    public DataFetcher<Category> categoryForProduct() {
        return env -> {
            Product product = env.getSource();
            if (product.getCategoryId() == null) return null;
            return categoryService.getById(product.getCategoryId()).orElse(null);
        };
    }

    public DataFetcher<Double> priceAsDouble() {
        return env -> {
            Product product = env.getSource();
            return product.getPrice().doubleValue();
        };
    }

    public DataFetcher<String> createdAtAsString() {
        return env -> {
            Product product = env.getSource();
            return product.getCreatedAt() != null ? product.getCreatedAt().toString() : null;
        };
    }
}
