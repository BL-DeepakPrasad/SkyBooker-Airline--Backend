import {
  Injectable,
  ConflictException,
  InternalServerErrorException,
  UnauthorizedException,
  Get,
  UseGuards,
} from '@nestjs/common';
import { RegisterDto } from './dto/register.dto';
import * as bcrypt from 'bcrypt';
import { Role } from '../generated/prisma/client';
import { DatabaseService } from '../database/database.service';
import { ApiResponse } from '../common/api-response.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { LoginDto } from './dto/login.dto';
import { LoginResponseDto } from './dto/login-response.dto';
import { JwtService } from '@nestjs/jwt';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guard/jwt.auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: DatabaseService,
    private readonly jwtService: JwtService,
  ) {}

  async register(
    registerDto: RegisterDto,
  ): Promise<ApiResponse<UserResponseDto>> {
    const { email, password, fullName, phone } = registerDto;

    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });
    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    try {
      const saltRounds = 10;
      const passwordHash = await bcrypt.hash(password, saltRounds);

      const newUser = await this.prisma.user.create({
        data: { email, passwordHash, fullName, phone, role: Role.ADMIN },
      });

      console.log(newUser);

      // Map to UserResponseDto (removes password)
      const userResponse: UserResponseDto = {
        id: newUser.id,
        fullName: newUser.fullName,
        email: newUser.email,
        phone: newUser.phone || undefined,
        role: newUser.role,
        createdAt: newUser.createdAt,
      };

      // Wrap it in our Generic ApiResponse
      return new ApiResponse(201, 'User registered successfully', userResponse);
    } catch (error) {
      throw new InternalServerErrorException('Failed to register user');
    }
  }

  // get user from dto
  // check user exit in database
  // if exist compare the password using bycrypt
  // if password is mathch generate access token
  async login(loginDto: LoginDto): Promise<ApiResponse<LoginResponseDto>> {
    const { email, password } = loginDto;

    // Find user
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Account has been deactivated');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Sign JWT
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };
    const accessToken = await this.jwtService.signAsync(payload);

    // Map user (never expose passwordHash)
    const userResponse: UserResponseDto = {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone || undefined,
      role: user.role,
      createdAt: user.createdAt,
    };

    return new ApiResponse(200, 'Login successful', {
      accessToken,
      user: userResponse,
    });
  }

  
}
