import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable Global Validation Pipe
  // This tells NestJS to automatically validate all incoming DTOs
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Strip properties that don't have decorators in DTO
      forbidNonWhitelisted: true, // Throw error if extra properties are sent
      transform: true, // Automatically transform payloads to DTO instances
    }),
  );

  // Setup Swagger
  const config = new DocumentBuilder()
    .setTitle('SkyBooker API')
    .setDescription('The Airline Reservation System API documentation')
    .setVersion('1.0')
    .addBearerAuth() // We will use JWT later, this adds the Authorize button in Swagger
    .build();
  const document = SwaggerModule.createDocument(app, config);
  
  // This creates the Swagger UI at http://localhost:3000/api
  SwaggerModule.setup('api', app, document);

  // Start the server
  await app.listen(process.env.PORT ?? 3000);
  console.log(` Application is running on: http://localhost:${process.env.PORT ?? 3000}`);
  console.log(` Swagger docs available at: http://localhost:${process.env.PORT ?? 3000}/api`);
}
bootstrap();