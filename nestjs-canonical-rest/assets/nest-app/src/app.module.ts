import { Module, StandardSchemaSerializerInterceptor } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { EntityTagInterceptor } from './common/http-resource.js';
import { ProblemDetailsFilter } from './common/problem-details.filter.js';
import { PROBLEM_TYPE_BASE } from './common/problem-details.js';
import { ProblemValidationPipe } from './common/problem-validation.pipe.js';
import { OrdersModule } from './orders/orders.module.js';

@Module({
  imports: [OrdersModule],
  providers: [
    { provide: PROBLEM_TYPE_BASE, useValue: 'https://api.example.com/problems' },
    { provide: APP_PIPE, useClass: ProblemValidationPipe },
    { provide: APP_FILTER, useClass: ProblemDetailsFilter },
    // Outermost first: the tag is computed from what the serializer lets out.
    { provide: APP_INTERCEPTOR, useClass: EntityTagInterceptor },
    { provide: APP_INTERCEPTOR, useClass: StandardSchemaSerializerInterceptor },
  ],
})
export class AppModule {}
