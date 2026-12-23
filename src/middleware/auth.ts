import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthRequest extends Request {
    userId?: string;
}


export function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
   try {
    const header = req.headers['authorization'];
    if (!header) {
        res.status(401).json({message:"Unauthorized"});
        return;
    }

    const [scheme, token, ...extra] = header.trim().split(/\s+/);
    if (scheme?.toLowerCase() !== "bearer" || !token || extra.length > 0) {
        res.status(401).json({message:"Unauthorized"});
        return;
    }

    const secret = process.env['JWT_SECRET'] as string;
    if(!secret) {
        res.status(500).json({message:"internal server error"});
        return;
    }

    const payload = jwt.verify(token, secret) as { userId: string };
    req.userId = payload.userId;
    next();
   }catch(error){
    res.status(401).json({message: "Invalid token"});
   }
}

export default requireAuth;