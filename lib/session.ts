import { cookies } from 'next/headers';
import { findUser, type User } from './documents';
import { AppError } from './errors';

// MOCK AUTH: the cookie holds a seeded user id and is not signed. It stands in for a real
// identity provider; every permission check behind it is real and runs on the server.
export const SESSION_COOKIE = 'uid';

export async function currentUser(): Promise<User | null> {
  const id = (await cookies()).get(SESSION_COOKIE)?.value;
  return id ? findUser(id) : null;
}

export async function requireUser(): Promise<User> {
  const user = await currentUser();
  if (!user) throw new AppError(401, 'Choose a user to continue');
  return user;
}
