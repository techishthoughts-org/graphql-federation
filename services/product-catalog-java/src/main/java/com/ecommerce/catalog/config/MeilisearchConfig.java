package com.ecommerce.catalog.config;

import com.meilisearch.sdk.Client;
import com.meilisearch.sdk.Config;
import io.micronaut.context.annotation.Bean;
import io.micronaut.context.annotation.Factory;
import io.micronaut.context.annotation.Value;
import jakarta.inject.Singleton;

@Factory
public class MeilisearchConfig {

    @Bean
    @Singleton
    public Client meilisearchClient(
            @Value("${meilisearch.url}") String url,
            @Value("${meilisearch.api-key}") String apiKey) {
        return new Client(new Config(url, apiKey));
    }
}
