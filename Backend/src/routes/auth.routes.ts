import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const JWT_SECRET = process.env.JWT_SECRET;
const LOGIN_USER = process.env.LOGIN_USER;
const LOGIN_PASS = process.env.LOGIN_PASS;

router.post(
  '/login',
  asyncHandler(async (req: Request, res: Response) => {
    if (!JWT_SECRET || !LOGIN_USER || !LOGIN_PASS) {
      res.status(500).json({ error: 'Login não configurado no servidor.' });
      return;
    }

    const { user, pass } = req.body ?? {};
    if (typeof user !== 'string' || typeof pass !== 'string') {
      res.status(400).json({ error: 'Envie usuário e senha.' });
      return;
    }

    const userOk = user.trim() === LOGIN_USER && pass === LOGIN_PASS;
    if (!userOk) {
      res.status(401).json({ error: 'Usuário ou senha inválidos.' });
      return;
    }

    const token = jwt.sign(
      { user: user.trim(), iat: Math.floor(Date.now() / 1000) },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.json({ token });
  })
);

export default router;
