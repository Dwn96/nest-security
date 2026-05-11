import { Injectable, NestMiddleware, ForbiddenException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import * as crypto from 'crypto';

@Injectable()
export class CsrfMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    // Generate a CSRF token if one doesn't exist
    if (!req.cookies['csrf-token']) {
      const token = crypto.randomBytes(32).toString('hex');
      res.cookie('csrf-token', token, {
        httpOnly: false, // Must be readable by client script
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
      });
      req.cookies['csrf-token'] = token;
    }

    // Check token on state-changing requests
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      const tokenFromHeader = req.headers['x-csrf-token'];
      const tokenFromCookie = req.cookies['csrf-token'];

      if (!tokenFromHeader || tokenFromHeader !== tokenFromCookie) {
        throw new ForbiddenException('Invalid CSRF Token');
      }
    }

    next();
  }
}
