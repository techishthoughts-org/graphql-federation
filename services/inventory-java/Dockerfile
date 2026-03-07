FROM gradle:8-jdk21 AS build
WORKDIR /app

COPY build.gradle.kts settings.gradle.kts gradle.properties ./
COPY src ./src
COPY ../../proto /proto

RUN mkdir -p src/main/proto && \
    cp -r /proto/* src/main/proto/

RUN gradle shadowJar --no-daemon

FROM eclipse-temurin:21-jre-alpine AS runtime
WORKDIR /app

RUN addgroup -S appgroup && adduser -S appuser -G appgroup

COPY --from=build /app/build/libs/*-all.jar app.jar

RUN chown -R appuser:appgroup /app
USER appuser

EXPOSE 4004 50051

ENTRYPOINT ["java", "-jar", "app.jar"]
