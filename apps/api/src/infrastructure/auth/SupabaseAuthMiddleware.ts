import { NextFunction, Request, Response } from 'express';
import { getSupabaseAdmin } from '../persistence/supabaseClient';

export interface AuthenticatedRequest extends Request {
  adminUser?: {
    id: string;
    email?: string;
  };
}

export async function requireAdminAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'No autorizado. Inicia sesión en el panel de administración.' });
      return;
    }

    const token = authHeader.slice(7).trim();
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data?.user) {
      res.status(401).json({ error: 'Sesión inválida o expirada.' });
      return;
    }

    req.adminUser = {
      id: data.user.id,
      email: data.user.email,
    };
    next();
  } catch (err: any) {
    res.status(401).json({ error: err?.message || 'Error verificando autenticación.' });
  }
}
