package com.ecommerce.catalog.service;

import com.ecommerce.catalog.domain.Product;
import com.ecommerce.catalog.repository.ProductRepository;
import com.meilisearch.sdk.Client;
import com.meilisearch.sdk.Index;
import com.meilisearch.sdk.SearchRequest;
import com.meilisearch.sdk.model.Searchable;
import jakarta.annotation.PostConstruct;
import jakarta.inject.Singleton;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.math.BigDecimal;
import java.util.*;

@Singleton
public class ProductService {

    private static final Logger LOG = LoggerFactory.getLogger(ProductService.class);
    private static final String INDEX_NAME = "products";

    private final ProductRepository productRepository;
    private final Client meilisearchClient;

    public ProductService(ProductRepository productRepository, Client meilisearchClient) {
        this.productRepository = productRepository;
        this.meilisearchClient = meilisearchClient;
    }

    @PostConstruct
    void initSearchIndex() {
        try {
            meilisearchClient.createIndex(INDEX_NAME, "id");
            LOG.info("Meilisearch index '{}' initialized", INDEX_NAME);
        } catch (Exception e) {
            LOG.warn("Meilisearch index init: {}", e.getMessage());
        }
    }

    public Optional<Product> getById(UUID id) {
        return productRepository.findById(id);
    }

    public Optional<Product> getBySlug(String slug) {
        return productRepository.findBySlug(slug);
    }

    public List<Product> list(UUID categoryId, Integer limit, Integer offset) {
        List<Product> products;
        if (categoryId != null) {
            products = productRepository.findByCategoryId(categoryId);
        } else {
            products = productRepository.findAllOrderByCreatedAtDesc();
        }

        int start = offset != null ? offset : 0;
        int end = limit != null ? Math.min(start + limit, products.size()) : products.size();

        if (start >= products.size()) {
            return List.of();
        }
        return products.subList(start, end);
    }

    public Product create(String name, String description, BigDecimal price, String currency,
                          UUID categoryId, String imageUrl) {
        String slug = generateSlug(name);
        String curr = currency != null ? currency : "USD";

        Product product = new Product(name, slug, description, price, curr, categoryId, imageUrl, "ACTIVE");
        product = productRepository.save(product);

        indexProduct(product);
        LOG.info("Created product: {} ({})", product.getName(), product.getId());
        return product;
    }

    public Product update(UUID id, String name, String description, BigDecimal price,
                          UUID categoryId, String imageUrl, String status) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Product not found: " + id));

        if (name != null) {
            product.setName(name);
            product.setSlug(generateSlug(name));
        }
        if (description != null) product.setDescription(description);
        if (price != null) product.setPrice(price);
        if (categoryId != null) product.setCategoryId(categoryId);
        if (imageUrl != null) product.setImageUrl(imageUrl);
        if (status != null) product.setStatus(status);

        product = productRepository.update(product);
        indexProduct(product);
        return product;
    }

    public boolean delete(UUID id) {
        if (productRepository.findById(id).isEmpty()) {
            return false;
        }
        productRepository.deleteById(id);
        try {
            meilisearchClient.index(INDEX_NAME).deleteDocument(id.toString());
        } catch (Exception e) {
            LOG.warn("Failed to remove product from search index: {}", e.getMessage());
        }
        return true;
    }

    public SearchResult search(String query, Integer limit) {
        try {
            int searchLimit = limit != null ? limit : 20;
            SearchRequest searchRequest = SearchRequest.builder()
                    .q(query)
                    .limit(searchLimit)
                    .build();

            Searchable result = meilisearchClient.index(INDEX_NAME).search(searchRequest);

            List<Product> products = new ArrayList<>();
            for (var hit : result.getHits()) {
                String idStr = (String) ((Map<?, ?>) hit).get("id");
                if (idStr != null) {
                    productRepository.findById(UUID.fromString(idStr)).ifPresent(products::add);
                }
            }

            return new SearchResult(products, (int) result.getEstimatedTotalHits(), result.getProcessingTimeMs());
        } catch (Exception e) {
            LOG.error("Search failed: {}", e.getMessage());
            return new SearchResult(List.of(), 0, 0);
        }
    }

    private void indexProduct(Product product) {
        try {
            Index index = meilisearchClient.index(INDEX_NAME);
            Map<String, Object> doc = Map.of(
                    "id", product.getId().toString(),
                    "name", product.getName(),
                    "slug", product.getSlug(),
                    "description", product.getDescription() != null ? product.getDescription() : "",
                    "price", product.getPrice().doubleValue(),
                    "status", product.getStatus()
            );
            index.addDocuments("[" + new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(doc) + "]");
        } catch (Exception e) {
            LOG.warn("Failed to index product in Meilisearch: {}", e.getMessage());
        }
    }

    private String generateSlug(String name) {
        return name.toLowerCase()
                .replaceAll("[^a-z0-9\\s-]", "")
                .replaceAll("\\s+", "-")
                .replaceAll("-+", "-")
                .replaceAll("^-|-$", "");
    }

    public record SearchResult(List<Product> products, int totalHits, int processingTimeMs) {}
}
