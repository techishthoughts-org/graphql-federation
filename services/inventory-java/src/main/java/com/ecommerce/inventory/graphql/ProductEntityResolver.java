package com.ecommerce.inventory.graphql;

import com.ecommerce.inventory.domain.Inventory;
import com.ecommerce.inventory.service.InventoryService;
import graphql.schema.DataFetcher;
import graphql.schema.TypeResolver;
import jakarta.inject.Singleton;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Singleton
public class ProductEntityResolver {

    private final InventoryService inventoryService;

    public ProductEntityResolver(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @SuppressWarnings("unchecked")
    public DataFetcher<?> entityFetcher() {
        return env -> {
            List<Map<String, Object>> representations = env.getArgument("representations");

            return representations.stream().map(ref -> {
                String typeName = (String) ref.get("__typename");

                if ("Product".equals(typeName)) {
                    String productId = (String) ref.get("id");
                    Inventory inventory = inventoryService.getByProductId(productId).orElse(null);

                    Map<String, Object> product = new HashMap<>();
                    product.put("__typename", "Product");
                    product.put("id", productId);
                    product.put("inventory", inventory);
                    return product;
                }
                return null;
            }).toList();
        };
    }

    public TypeResolver entityTypeResolver() {
        return env -> {
            Object src = env.getObject();
            if (src instanceof Map) {
                String typename = (String) ((Map<?, ?>) src).get("__typename");
                return env.getSchema().getObjectType(typename);
            }
            return null;
        };
    }
}
