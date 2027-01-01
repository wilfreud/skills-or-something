import { Catch, HttpException, Inject, Logger, Optional, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { PROBLEM_TYPE_BASE, toProblem } from './problem-details.js';

/** The only place that writes an error body. Register it as an APP_FILTER provider. */
@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  constructor(
    private readonly adapterHost: HttpAdapterHost,
    @Optional() @Inject(PROBLEM_TYPE_BASE) private readonly typeBase?: string,
  ) {}

  catch(exception: unknown, host: ArgumentsHost) {
    // GraphQL, RPC and WebSocket contexts have their own error formats.
    if (host.getType() !== 'http') {
      throw exception;
    }
    const { httpAdapter } = this.adapterHost;
    const response: unknown = host.switchToHttp().getResponse();
    const problem = toProblem(exception, this.typeBase);

    if (problem.status >= 500) {
      const cause = exception instanceof HttpException ? (exception.cause ?? exception) : exception;
      this.logger.error(cause instanceof Error ? (cause.stack ?? cause.message) : cause);
    }
    // A stream that fails midway has already sent its status: all that's left is to end it.
    if (httpAdapter.isHeadersSent(response)) {
      httpAdapter.end(response);
      return;
    }
    // RFC 9110 requires a challenge on every 401. A guard that set its own keeps it.
    if (problem.status === 401 && !httpAdapter.getHeader(response, 'WWW-Authenticate')) {
      httpAdapter.setHeader(response, 'WWW-Authenticate', 'Bearer');
    }
    httpAdapter.setHeader(response, 'Content-Type', 'application/problem+json');
    httpAdapter.setHeader(response, 'Cache-Control', 'no-store');
    // As a string: given an object, Nest 11 on Express resets the Content-Type of an error to application/json.
    httpAdapter.reply(response, JSON.stringify(problem), problem.status);
  }
}
