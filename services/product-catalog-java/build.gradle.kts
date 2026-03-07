plugins {
    id("io.micronaut.application") version "4.4.4"
    id("com.google.protobuf") version "0.9.4"
    id("com.gradleup.shadow") version "8.3.6"
}

version = "0.1.0"
group = "com.ecommerce.catalog"

repositories {
    mavenCentral()
}

val micronautVersion = "4.7.6"

micronaut {
    version(micronautVersion)
    runtime("netty")
    processing {
        incremental(true)
        annotations("com.ecommerce.catalog.*")
    }
}

dependencies {
    // Micronaut core
    annotationProcessor("io.micronaut:micronaut-http-validation")
    annotationProcessor("io.micronaut.data:micronaut-data-processor")
    annotationProcessor("io.micronaut.serde:micronaut-serde-processor")

    implementation("io.micronaut:micronaut-http-server-netty")
    implementation("io.micronaut.serde:micronaut-serde-jackson")

    // Data / JDBC
    implementation("io.micronaut.data:micronaut-data-jdbc")
    implementation("io.micronaut.sql:micronaut-jdbc-hikari")
    runtimeOnly("org.postgresql:postgresql")

    // Flyway
    implementation("io.micronaut.flyway:micronaut-flyway")
    runtimeOnly("org.flywaydb:flyway-database-postgresql")

    // GraphQL
    implementation("io.micronaut.graphql:micronaut-graphql")
    implementation("com.graphql-java:graphql-java:22.3")
    implementation("com.apollographql.federation:federation-graphql-java-support:5.2.0")

    // gRPC client (to call Inventory service)
    implementation("io.micronaut.grpc:micronaut-grpc-client-runtime")
    implementation("io.grpc:grpc-protobuf:1.68.2")
    implementation("io.grpc:grpc-stub:1.68.2")
    implementation("javax.annotation:javax.annotation-api:1.3.2")

    // Meilisearch
    implementation("com.meilisearch.sdk:meilisearch-java:0.14.2")

    // MinIO
    implementation("io.minio:minio:8.5.14")

    // Observability
    implementation("io.micronaut.tracing:micronaut-tracing-opentelemetry-http")
    runtimeOnly("io.opentelemetry:opentelemetry-exporter-otlp")

    // Logging
    runtimeOnly("ch.qos.logback:logback-classic")

    // Test
    testImplementation("io.micronaut.test:micronaut-test-junit5")
    testRuntimeOnly("org.junit.jupiter:junit-jupiter-engine")
}

application {
    mainClass.set("com.ecommerce.catalog.Application")
}

java {
    sourceCompatibility = JavaVersion.VERSION_21
    targetCompatibility = JavaVersion.VERSION_21
}

protobuf {
    protoc {
        artifact = "com.google.protobuf:protoc:4.29.3"
    }
    plugins {
        create("grpc") {
            artifact = "io.grpc:protoc-gen-grpc-java:1.68.2"
        }
    }
    generateProtoTasks {
        all().forEach { task ->
            task.plugins {
                create("grpc")
            }
        }
    }
}

sourceSets {
    main {
        proto {
            srcDir("../../proto")
        }
    }
}

tasks.withType<Test> {
    useJUnitPlatform()
}
