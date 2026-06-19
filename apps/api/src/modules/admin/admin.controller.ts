import { Body, Controller, Get, Headers, Post, UnauthorizedException } from '@nestjs/common';
import { AdminService } from './admin.service';
import { LoginDto } from './dto/login.dto';
import { verifyAdminToken } from '../../common/crypto';

@Controller('api/admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.adminService.login(dto.code);
  }

  @Get('me')
  me(@Headers('authorization') authorization?: string) {
    if (!authorization?.startsWith('Bearer ') || !verifyAdminToken(authorization.slice('Bearer '.length))) {
      throw new UnauthorizedException('Invalid or expired admin token');
    }
    return { ok: true };
  }
}
