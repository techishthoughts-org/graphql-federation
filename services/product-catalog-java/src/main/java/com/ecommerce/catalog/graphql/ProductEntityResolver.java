package com.ecommerce.catalog.graphql;

import com.ecommerce.catalog.domain.Product;
import com.ecommerce.catalog.service.ProductService;
import graphql.schema.DataFetcher;
import graphql.schema.TypeResolver;
import jakarta.inject.Singleton;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Singleton
public class ProductEntityResolver {

    private final ProductService productService;

    public ProductEntityResolver(ProductService productService) {
        this.productService = productService;
    }

    @SuppressWarnings("unchecked")
    public DataFetcher<?> entityFetcher() {
        return env -> {
            List<Map<String, Object>> representations = env.getArgument("representations");

            return representations.stream().map(ref -> {
                String typeName = (String) ref.get("__typename");

                if ("Product".equals(typeName)) {
                    String id = (String) ref.get("id");
                    return productService.getById(UUID.fromString(id)).orElse(null);
                }

                if ("Category".equals(typeName)) {
                    // Category resolution not needed from external services in this setup
                    return null;
                }

                return null;
            }).toList();
        };
    }

    public TypeResolver entityTypeResolver() {
        return env -> {
            Object src = env.getObject();
            if (src instanceof Product) {
                return env.getSchema().getObjectType("Product");
            }
            if (src instanceof Map) {
                String typename = (String) ((Map<?, ?>) src).get("__typename");
                if (typename != null) {
                    return env.getSchema().getObjectType(typename);
                }
            }
            return null;
        };
    }
}
