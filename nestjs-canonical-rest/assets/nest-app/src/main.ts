import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';

const app = await NestFactory.create(AppModule, { routeConflictPolicy: { duplicate: 'error', shadow: 'warn' } });
configureApp(app);
app.enableShutdownHooks();

// Guards don't protect these routes: keep them out of production, or put them behind the gateway.
if (process.env.NODE_ENV !== 'production') {
  const config = new DocumentBuilder().setTitle('Orders API').setVersion('1.0.0').addBearerAuth().build();
  SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, config));
}

await app.listen(process.env.PORT ?? 3000);
