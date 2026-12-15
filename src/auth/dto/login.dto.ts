import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsString, MinLength } from "class-validator";


export class LoginDto{

    @ApiProperty({example:"abc@gmail.com"})
    @IsEmail({}, { message: 'Please provide a valid email address' })
    email:string;

    @ApiProperty({example:"12345qwe"})
    @IsString()
    @MinLength(6)
    password:string;

}