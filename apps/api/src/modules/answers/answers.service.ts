import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Answer } from '../../entities';

@Injectable()
export class AnswersService {
  constructor(
    @InjectRepository(Answer)
    private readonly answerRepo: Repository<Answer>,
  ) {}

  async findBySession(
    sessionId: string,
    questionId?: string,
  ): Promise<Answer[]> {
    const where: { sessionId: string; questionId?: string } = { sessionId };
    if (questionId) {
      where.questionId = questionId;
    }
    return this.answerRepo.find({
      where,
      relations: ['player'],
      order: { submittedAt: 'ASC' },
    });
  }

  async findByPlayerAndQuestion(
    playerId: string,
    questionId: string,
  ): Promise<Answer | null> {
    return this.answerRepo.findOne({ where: { playerId, questionId } });
  }

  async create(data: {
    sessionId: string;
    questionId: string;
    playerId: string;
    answerText: string;
    isLate: boolean;
  }): Promise<Answer> {
    const answer = this.answerRepo.create(data);
    return this.answerRepo.save(answer);
  }
}
