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
import { RoundsService } from './rounds.service';
import { CreateRoundDto } from './dto/create-round.dto';
import { UpdateRoundDto } from './dto/update-round.dto';
import { toRoundDto } from '../../common/mappers';
import { AdminAuthGuard } from '../admin/admin-auth.guard';

@Controller('api/rounds')
@UseGuards(AdminAuthGuard)
export class RoundsController {
  constructor(private readonly roundsService: RoundsService) {}

  @Get()
  findAll() {
    return this.roundsService.findAllWithQuestions();
  }

  @Post()
  async create(@Body() dto: CreateRoundDto) {
    const round = await this.roundsService.create(dto);
    return toRoundDto(round);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateRoundDto) {
    const round = await this.roundsService.update(id, dto);
    return toRoundDto(round);
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    await this.roundsService.delete(id);
    return { ok: true };
  }
}
