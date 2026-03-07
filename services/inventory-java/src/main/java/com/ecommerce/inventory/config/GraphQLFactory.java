package com.ecommerce.inventory.config;

import com.apollographql.federation.graphqljava.Federation;
import com.apollographql.federation.graphqljava.tracing.FederatedTracingInstrumentation;
import com.ecommerce.inventory.graphql.InventoryDataFetcher;
import com.ecommerce.inventory.graphql.ProductEntityResolver;
import graphql.GraphQL;
import graphql.schema.GraphQLSchema;
import graphql.schema.idl.RuntimeWiring;
import graphql.schema.idl.SchemaGenerator;
import graphql.schema.idl.SchemaParser;
import graphql.schema.idl.TypeDefinitionRegistry;
import io.micronaut.context.annotation.Bean;
import io.micronaut.context.annotation.Factory;
import io.micronaut.core.io.ResourceResolver;
import jakarta.inject.Singleton;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.stream.Collectors;

@Factory
public class GraphQLFactory {

    private static final Logger LOG = LoggerFactory.getLogger(GraphQLFactory.class);

    @Bean
    @Singleton
    public GraphQL graphQL(ResourceResolver resourceResolver,
                           InventoryDataFetcher inventoryDataFetcher,
                           ProductEntityResolver productEntityResolver) {

        var schemaInput = resourceResolver.getResourceAsStream("classpath:schema/schema.graphqls")
                .orElseThrow(() -> new IllegalStateException("GraphQL schema not found"));

        String sdl;
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(schemaInput, StandardCharsets.UTF_8))) {
            sdl = reader.lines().collect(Collectors.joining("\n"));
        } catch (Exception e) {
            throw new IllegalStateException("Failed to read GraphQL schema", e);
        }

        TypeDefinitionRegistry typeRegistry = new SchemaParser().parse(sdl);

        RuntimeWiring runtimeWiring = RuntimeWiring.newRuntimeWiring()
                .type("Query", builder -> builder
                        .dataFetcher("inventoryByProductId", inventoryDataFetcher.inventoryByProductId()))
                .type("Mutation", builder -> builder
                        .dataFetcher("updateStock", inventoryDataFetcher.updateStock())
                        .dataFetcher("reserveStock", inventoryDataFetcher.reserveStock())
                        .dataFetcher("releaseStock", inventoryDataFetcher.releaseStock()))
                .type("Inventory", builder -> builder
                        .dataFetcher("inStock", env -> {
                            var inv = (com.ecommerce.inventory.domain.Inventory) env.getSource();
                            return inv.isInStock();
                        }))
                .build();

        GraphQLSchema schema = Federation.transform(typeRegistry, runtimeWiring)
                .fetchEntities(productEntityResolver.entityFetcher())
                .resolveEntityType(productEntityResolver.entityTypeResolver())
                .build();

        LOG.info("Federated GraphQL schema built successfully");

        return GraphQL.newGraphQL(schema)
                .instrumentation(new FederatedTracingInstrumentation())
                .build();
    }
}
