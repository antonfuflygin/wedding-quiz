import { Type } from 'class-transformer';
import { IsArray, IsNotEmpty, IsString, ValidateNested } from 'class-validator';

export class QuestionOptionInputDto {
  @IsString()
  @IsNotEmpty()
  text!: string;
}

export class QuestionOptionsInputDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionOptionInputDto)
  options!: QuestionOptionInputDto[];
}
