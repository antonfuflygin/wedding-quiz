import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateRoundDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;
}
