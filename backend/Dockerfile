FROM eclipse-temurin:17-jdk-jammy AS build
WORKDIR /app

COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN sed -i 's/\r$//' mvnw && chmod +x mvnw && ./mvnw -q -DskipTests dependency:go-offline

COPY src src
RUN ./mvnw -q -DskipTests package

FROM eclipse-temurin:17-jre-jammy
WORKDIR /app

COPY --from=build /app/target/backend-0.0.1-SNAPSHOT.jar /app/app.jar
COPY uploads /app/uploads
RUN mkdir -p /app/uploads/reading-images /app/uploads/installation-bills

ENV READING_IMAGES_DIR=/app/uploads/reading-images
ENV INSTALLATION_BILLS_DIR=/app/uploads/installation-bills

EXPOSE 8080
ENTRYPOINT ["sh", "-c", "java -Xmx320m -XX:+UseSerialGC -Dserver.port=${PORT:-8080} -jar /app/app.jar"]
