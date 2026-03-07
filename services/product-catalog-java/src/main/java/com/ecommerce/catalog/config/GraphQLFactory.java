package com.ecommerce.catalog.config;

import com.apollographql.federation.graphqljava.Federation;
import com.apollographql.federation.graphqljava.tracing.FederatedTracingInstrumentation;
import com.ecommerce.catalog.graphql.CategoryDataFetcher;
import com.ecommerce.catalog.graphql.ProductDataFetcher;
import com.ecommerce.catalog.graphql.ProductEntityResolver;
import graphql.GraphQL;
import graphql.schema.GraphQLSchema;
import graphql.schema.idl.RuntimeWiring;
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
                           ProductDataFetcher productDataFetcher,
                           CategoryDataFetcher categoryDataFetcher,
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
                        .dataFetcher("product", productDataFetcher.product())
                        .dataFetcher("productBySlug", productDataFetcher.productBySlug())
                        .dataFetcher("products", productDataFetcher.products())
                        .dataFetcher("categories", categoryDataFetcher.categories())
                        .dataFetcher("category", categoryDataFetcher.category())
                        .dataFetcher("searchProducts", productDataFetcher.searchProducts()))
                .type("Mutation", builder -> builder
                        .dataFetcher("createProduct", productDataFetcher.createProduct())
                        .dataFetcher("updateProduct", productDataFetcher.updateProduct())
                        .dataFetcher("deleteProduct", productDataFetcher.deleteProduct())
                        .dataFetcher("createCategory", categoryDataFetcher.createCategory()))
                .type("Product", builder -> builder
                        .dataFetcher("category", productDataFetcher.categoryForProduct())
                        .dataFetcher("price", productDataFetcher.priceAsDouble())
                        .dataFetcher("createdAt", productDataFetcher.createdAtAsString()))
                .type("Category", builder -> builder
                        .dataFetcher("products", categoryDataFetcher.productsForCategory()))
                .type("SearchResult", builder -> builder
                        .dataFetcher("products", env -> {
                            var result = (com.ecommerce.catalog.service.ProductService.SearchResult) env.getSource();
                            return result.products();
                        })
                        .dataFetcher("totalHits", env -> {
                            var result = (com.ecommerce.catalog.service.ProductService.SearchResult) env.getSource();
                            return result.totalHits();
                        })
                        .dataFetcher("processingTimeMs", env -> {
                            var result = (com.ecommerce.catalog.service.ProductService.SearchResult) env.getSource();
                            return result.processingTimeMs();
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
