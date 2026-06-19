import { IoAdapter } from '@nestjs/platform-socket.io';
import type { INestApplication } from '@nestjs/common';
import type { ServerOptions } from 'socket.io';
import { getCorsOptions } from './cors.config';

export class SocketIoCorsAdapter extends IoAdapter {
  constructor(private readonly app: INestApplication) {
    super(app);
  }

  createIOServer(port: number, options?: ServerOptions) {
    const cors = getCorsOptions();
    return super.createIOServer(port, {
      ...options,
      cors: {
        origin: cors.origin,
        credentials: cors.credentials,
        methods: cors.methods,
        allowedHeaders: cors.allowedHeaders,
      },
    });
  }
}
