import {
  BadRequestException,
  Injectable,
  Logger,
  OnApplicationBootstrap,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { compare, hash } from 'bcryptjs';
import { Repository } from 'typeorm';
import { Admin } from './admin.entity.js';
import type { AdminJwtPayload } from './jwt-auth.guard.js';

@Injectable()
export class AuthService implements OnApplicationBootstrap {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(Admin) private readonly admins: Repository<Admin>,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  /** Creates the first admin from env variables if the table is empty. */
  async onApplicationBootstrap() {
    if ((await this.admins.count()) > 0) return;
    const email = this.config.get<string>('ADMIN_EMAIL');
    const password = this.config.get<string>('ADMIN_PASSWORD');
    if (!email || !password) {
      this.logger.warn('No admin exists and ADMIN_EMAIL / ADMIN_PASSWORD are not set.');
      return;
    }
    await this.admins.save(
      this.admins.create({
        email: email.toLowerCase(),
        name: this.config.get<string>('ADMIN_NAME') ?? 'Admin',
        passwordHash: await hash(password, 12),
      }),
    );
    this.logger.log(`Created initial admin ${email}`);
  }

  async login(email: string, password: string) {
    const admin = await this.admins
      .createQueryBuilder('admin')
      .addSelect('admin.passwordHash')
      .where('admin.email = :email', { email: email.toLowerCase() })
      .getOne();
    if (!admin || !(await compare(password, admin.passwordHash))) {
      throw new UnauthorizedException('البريد الإلكتروني أو كلمة المرور غير صحيحة');
    }
    const payload: AdminJwtPayload = { sub: admin.id, email: admin.email, name: admin.name };
    return {
      accessToken: await this.jwt.signAsync(payload),
      admin: { id: admin.id, name: admin.name, email: admin.email },
    };
  }

  async me(id: string) {
    const admin = await this.admins.findOneBy({ id });
    if (!admin) throw new UnauthorizedException();
    return admin;
  }

  async changePassword(id: string, currentPassword: string, newPassword: string) {
    const admin = await this.admins
      .createQueryBuilder('admin')
      .addSelect('admin.passwordHash')
      .where('admin.id = :id', { id })
      .getOne();
    if (!admin) throw new UnauthorizedException();
    if (!(await compare(currentPassword, admin.passwordHash))) {
      throw new BadRequestException('كلمة المرور الحالية غير صحيحة');
    }
    await this.admins.update(id, { passwordHash: await hash(newPassword, 12) });
    return { success: true };
  }
}
