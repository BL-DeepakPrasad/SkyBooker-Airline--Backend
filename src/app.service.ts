import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHealthStatus() {
    return {
      status: 'ok',
      message: 'SkyBooker API is up and running',
      timestamp: new Date().toISOString()
    };
  }
}