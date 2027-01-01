import { Injectable, NotFoundException } from '@nestjs/common';
import type { CreateArticleDto, ListArticlesDto, UpdateArticleDto } from './article.dto.js';
import { ArticlesRepository } from './articles.repository.js';

@Injectable()
export class ArticlesService {
  constructor(private readonly articles: ArticlesRepository) {}

  create(dto: CreateArticleDto) {
    return this.articles.insert(dto);
  }

  async findOne(id: number) {
    const article = await this.articles.findById(id);
    if (!article) {
      throw new NotFoundException(`Article ${id} not found`);
    }
    return article;
  }

  async list({ page, limit }: ListArticlesDto) {
    const [data, total] = await this.articles.findPage((page - 1) * limit, limit);
    return { data, total, page, limit };
  }

  async update(id: number, dto: UpdateArticleDto) {
    const article = await this.findOne(id);
    return this.articles.save({ ...article, ...dto });
  }
}
