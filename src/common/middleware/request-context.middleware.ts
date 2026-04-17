import { NextFunction, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';

export class RequestContextMiddleware {
  static create() {
    return (req: Request, res: Response, next: NextFunction): void => {
      const requestId = (req.headers['x-request-id'] as string | undefined) ?? uuidv4();
      req.headers['x-request-id'] = requestId;
      res.setHeader('x-request-id', requestId);

      if (typeof req.body === 'object' && req.body !== null) {
        RequestContextMiddleware.sanitize(req.body);
      }

      next();
    };
  }

  private static sanitize(value: unknown): unknown {
    if (typeof value === 'string') {
      return value.replace(/[<>]/g, '');
    }

    if (Array.isArray(value)) {
      return value.map((item) => RequestContextMiddleware.sanitize(item));
    }

    if (typeof value === 'object' && value !== null) {
      for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
        (value as Record<string, unknown>)[key] = RequestContextMiddleware.sanitize(item);
      }
    }

    return value;
  }
}
