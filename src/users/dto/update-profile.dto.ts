import { PartialType } from '@nestjs/swagger';
import { ProfileBaseDto } from './profile-base.dto';

export class UpdateProfileDto extends PartialType(ProfileBaseDto) {}