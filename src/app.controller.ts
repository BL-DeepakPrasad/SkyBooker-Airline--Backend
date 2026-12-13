import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Health')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('health') // :/health
  @ApiOperation({summary:"check if api is working "})
  getHealthStatus() {
    return this.appService.getHealthStatus();
  }
}
