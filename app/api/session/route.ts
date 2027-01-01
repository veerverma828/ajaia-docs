import { NextResponse } from 'next/server';
import { findUser } from '@/lib/documents';
import { AppError } from '@/lib/errors';
import { body, handle } from '@/lib/http';
import { SESSION_COOKIE } from '@/lib/session';

export const POST = (request: Request) =>
  handle(async () => {
    const user = await findUser(String((await body(request)).userId));
    if (!user) throw new AppError(404, 'Unknown user');
    const response = NextResponse.json(user);
    response.cookies.set(SESSION_COOKIE, user.id, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
    });
    return response;
  });

export const DELETE = () =>
  handle(async () => {
    const response = NextResponse.json({ ok: true });
    response.cookies.delete(SESSION_COOKIE);
    return response;
  });
