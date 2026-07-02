import type { NextFunction, Request, Response } from 'express';
import type { ZodSchema, ZodError } from 'zod';

type ValidationSchemas = {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: ZodSchema;
};

/**
 * Validate request `body`, `query`, and/or `params` against Zod schemas.
 * Parsed (transformed, defaulted) values replace the originals on the request.
 */
export function validate(schemas: ValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (schemas.body) req.body = schemas.body.parse(req.body);
      if (schemas.query) req.query = schemas.query.parse(req.query) as Request['query'];
      if (schemas.params) req.params = schemas.params.parse(req.params) as Request['params'];
      next();
    } catch (err) {
      next(err as ZodError);
    }
  };
}
