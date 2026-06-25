import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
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

  async findBySessionAndQuestions(
    sessionId: string,
    questionIds: string[],
  ): Promise<Answer[]> {
    if (questionIds.length === 0) {
      return [];
    }
    return this.answerRepo.find({
      where: { sessionId, questionId: In(questionIds) },
      relations: ['player'],
      order: { submittedAt: 'ASC' },
    });
  }

  async updateScore(
    answerId: string,
    sessionId: string,
    score: number | null,
  ): Promise<Answer> {
    const answer = await this.answerRepo.findOne({
      where: { id: answerId, sessionId },
      relations: ['player'],
    });
    if (!answer) {
      throw new NotFoundException('Answer not found');
    }
    answer.score = score;
    return this.answerRepo.save(answer);
  }
}
