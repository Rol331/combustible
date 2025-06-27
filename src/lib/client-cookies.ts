export const AUTH_COOKIE_NAME = 'auth_token';

export function getCookie(name: string): string | undefined {
  if (typeof window === 'undefined') return undefined;
  
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) {
    return parts.pop()?.split(';').shift();
  }
}

export function setCookie(name: string, value: string, options: {
  expires?: number;
  path?: string;
  secure?: boolean;
  sameSite?: 'strict' | 'lax' | 'none';
} = {}) {
  if (typeof window === 'undefined') return;

  let cookie = `${name}=${value}`;
  if (options.expires) {
    const date = new Date();
    date.setTime(date.getTime() + options.expires * 24 * 60 * 60 * 1000);
    cookie += `; expires=${date.toUTCString()}`;
  }
  if (options.path) cookie += `; path=${options.path}`;
  if (options.secure) cookie += '; secure';
  if (options.sameSite) cookie += `; samesite=${options.sameSite}`;
  document.cookie = cookie;
}

export function removeCookie(name: string, options: { path?: string } = {}) {
  if (typeof window === 'undefined') return;
  setCookie(name, '', { ...options, expires: -1 });
} 