import { Module } from '@nestjs/common';
import { ArticlesController } from './articles/articles.controller.js';
import { ArticlesRepository } from './articles/articles.repository.js';
import { ArticlesService } from './articles/articles.service.js';

@Module({ controllers: [ArticlesController], providers: [ArticlesService, ArticlesRepository] })
export class AppModule {}
