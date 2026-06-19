import type { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';

type CorsOriginCallback = (
  origin: string | undefined,
  callback: (err: Error | null, allow?: boolean) => void,
) => void;

function isPrivateNetworkHost(hostname: string): boolean {
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return true;
  }
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname)) {
    return true;
  }
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname)) {
    return true;
  }
  if (/^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(hostname)) {
    return true;
  }
  return false;
}

function addLocalhostMirror(origins: Set<string>, origin: string) {
  try {
    const url = new URL(origin);
    const port = url.port ? `:${url.port}` : '';
    if (url.hostname === 'localhost') {
      origins.add(`${url.protocol}//127.0.0.1${port}`);
    }
    if (url.hostname === '127.0.0.1') {
      origins.add(`${url.protocol}//localhost${port}`);
    }
  } catch {
    // ignore invalid URL
  }
}

export function getAllowedOrigins(): string[] {
  const origins = new Set<string>();

  const explicit = process.env.CORS_ORIGINS?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (explicit?.length) {
    for (const origin of explicit) {
      origins.add(origin);
      addLocalhostMirror(origins, origin);
    }
    return [...origins];
  }

  const frontend =
    process.env.FRONTEND_URL || `http://localhost:${process.env.WEB_PORT || 3002}`;
  origins.add(frontend);
  addLocalhostMirror(origins, frontend);

  return [...origins];
}

function isDevOriginAllowed(origin: string): boolean {
  try {
    const { hostname, protocol } = new URL(origin);
    return (
      (protocol === 'http:' || protocol === 'https:') && isPrivateNetworkHost(hostname)
    );
  } catch {
    return false;
  }
}

export function createOriginChecker(allowedOrigins: string[]): CorsOriginCallback {
  const allowPrivateInDev = process.env.NODE_ENV !== 'production';

  return (origin, callback) => {
    if (!origin) {
      callback(null, true);
      return;
    }

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    if (allowPrivateInDev && isDevOriginAllowed(origin)) {
      callback(null, true);
      return;
    }

    callback(null, false);
  };
}

export function getCorsOptions(): CorsOptions {
  const origins = getAllowedOrigins();
  const isDev = process.env.NODE_ENV !== 'production';

  const origin: CorsOptions['origin'] = isDev
    ? createOriginChecker(origins)
    : origins.length === 1
      ? origins[0]
      : origins;

  return {
    origin,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  };
}
