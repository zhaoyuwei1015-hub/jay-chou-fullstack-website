FROM maven:3.9.9-eclipse-temurin-17 AS build

WORKDIR /workspace
COPY pom.xml .
RUN mvn -B -ntp dependency:go-offline

COPY src ./src
RUN mvn -B -ntp -DskipTests package

FROM eclipse-temurin:17-jre-alpine

RUN addgroup -S jayforyou \
    && adduser -S -G jayforyou jayforyou

WORKDIR /app
COPY --from=build --chown=jayforyou:jayforyou \
    /workspace/target/jay-foryou-backend-0.0.1-SNAPSHOT.jar \
    /app/backend.jar

USER jayforyou
EXPOSE 8081

ENTRYPOINT ["java", "-XX:MaxRAMPercentage=60", "-jar", "/app/backend.jar"]
