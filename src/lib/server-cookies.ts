import { cookies } from 'next/headers';
import { AUTH_COOKIE_NAME } from './client-cookies';

export async function getServerCookie(name: string): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(name)?.value;
}

export async function setServerCookie(name: string, value: string, options: {
  expires?: number;
  path?: string;
  secure?: boolean;
  sameSite?: 'strict' | 'lax' | 'none';
} = {}) {
  const cookieStore = await cookies();
  cookieStore.set(name, value, options);
}

export async function removeServerCookie(name: string) {
  const cookieStore = await cookies();
  cookieStore.delete(name);
}

export { AUTH_COOKIE_NAME }; 