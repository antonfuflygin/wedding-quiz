import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { QuestionsService } from './questions.service';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { toQuestionDto } from '../../common/mappers';
import { AdminAuthGuard } from '../admin/admin-auth.guard';

@Controller('api/questions')
@UseGuards(AdminAuthGuard)
export class QuestionsController {
  constructor(private readonly questionsService: QuestionsService) {}

  @Get()
  async findAll() {
    const questions = await this.questionsService.findAll();
    return questions.map(toQuestionDto);
  }

  @Post()
  async create(@Body() dto: CreateQuestionDto) {
    const question = await this.questionsService.create(dto);
    return toQuestionDto(question);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateQuestionDto) {
    const question = await this.questionsService.update(id, dto);
    return toQuestionDto(question);
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    await this.questionsService.delete(id);
    return { ok: true };
  }
}
