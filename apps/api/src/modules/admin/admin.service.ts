import { Injectable, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Admin } from '../../entities';
import { hashSecret, signAdminToken, verifyAdminToken, verifySecret } from '../../common/crypto';

@Injectable()
export class AdminService implements OnModuleInit {
  constructor(
    @InjectRepository(Admin)
    private readonly adminRepo: Repository<Admin>,
  ) {}

  async onModuleInit() {
    await this.ensureAdminExists();
  }

  async ensureAdminExists() {
    const existing = await this.adminRepo.findOne({ where: {} });
    if (existing?.codeHash) return;

    const code = process.env.ADMIN_CODE || 'wedding';
    const admin =
      existing ??
      this.adminRepo.create({
        username: 'admin',
      });

    admin.codeHash = hashSecret(code);
    await this.adminRepo.save(admin);
  }

  async login(code: string): Promise<{ token: string }> {
    const admin = await this.adminRepo.findOne({ where: {} });
    if (!admin?.codeHash || !verifySecret(code, admin.codeHash)) {
      throw new UnauthorizedException('Invalid admin code');
    }

    return { token: signAdminToken() };
  }

  verifyToken(token: string): boolean {
    return verifyAdminToken(token);
  }
}
