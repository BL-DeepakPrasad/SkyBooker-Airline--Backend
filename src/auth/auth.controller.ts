import { Controller, Post, Body, HttpCode, HttpStatus, Get, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { ApiTags, ApiOperation, ApiCreatedResponse, ApiExtraModels, getSchemaPath, ApiOkResponse, ApiBearerAuth } from '@nestjs/swagger';

import { UserResponseDto } from './dto/user-response.dto';
import { ApiResponse } from '../common/api-response.dto';
import { LoginDto } from './dto/login.dto';
import { LoginResponseDto } from './dto/login-response.dto';
import { JwtAuthGuard } from '../common/guard/jwt.auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Auth')
@ApiExtraModels(UserResponseDto) // Tells Swagger about the nested model
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register a new user' })
  @ApiCreatedResponse({
    description: 'User successfully registered',
    schema: {
      allOf: [
        { $ref: getSchemaPath(ApiResponse) },
        {
          properties: {
            data: { $ref: getSchemaPath(UserResponseDto) },
          },
        },
      ],
    },
  })
  async register(@Body() registerDto: RegisterDto): Promise<ApiResponse<UserResponseDto>> {
    return this.authService.register(registerDto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login with email and password' })
  @ApiOkResponse({
    description: 'Login successful',
    schema: {
      allOf: [
        { $ref: getSchemaPath(ApiResponse) },
        { properties: { data: { $ref: getSchemaPath(LoginResponseDto) } } },
      ],
    },
  })
  async login(@Body() loginDto:LoginDto):Promise<ApiResponse<LoginResponseDto>>{
    return this.authService.login(loginDto);
  }


  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current logged-in user' })
  async me(@CurrentUser() user: any) {
    return new ApiResponse(200, 'Current user', user);
  }

}