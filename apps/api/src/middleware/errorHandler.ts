import { Request, Response, NextFunction } from 'express';

export default function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  console.error(err);
  if (err?.name === 'ZodError') {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid request', details: err.errors } });
  }

  res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err?.message ?? 'Internal error' } });
}
