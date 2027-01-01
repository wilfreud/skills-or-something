import { BadRequestException, ValidationPipe, type ValidationError } from '@nestjs/common';
import type { ProblemError } from './problem-details.js';

/**
 * For an application on class-validator, and for every Nest 11 one: provide this as APP_PIPE
 * in place of ProblemValidationPipe. A class is only ever bound to a body or a query, and both
 * name a field, so query errors carry a pointer too.
 */
export const classValidatorProblemPipe = () =>
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    exceptionFactory: (errors) =>
      // errorCode sits in the body, not in the options, because Nest 11 has no such option.
      new BadRequestException({
        message: 'The request is invalid. See errors.',
        errorCode: 'VALIDATION_FAILED',
        errors: errors.flatMap((error) => toProblemErrors(error)).slice(0, 50),
      }),
  });

function toProblemErrors({ property, constraints = {}, children = [] }: ValidationError, parent = '#'): ProblemError[] {
  const pointer = `${parent}/${encodeURIComponent(property.replaceAll('~', '~0').replaceAll('/', '~1'))}`;
  return [
    ...Object.values(constraints).map((detail) => ({ detail, pointer })),
    ...children.flatMap((child) => toProblemErrors(child, pointer)),
  ];
}
