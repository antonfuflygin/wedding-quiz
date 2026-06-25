import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { QuizSession } from './quiz-session.entity';
import { Question } from './question.entity';
import { Player } from './player.entity';

@Entity('answers')
@Unique(['playerId', 'questionId'])
export class Answer {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'session_id' })
  sessionId!: string;

  @Column({ name: 'question_id' })
  questionId!: string;

  @Column({ name: 'player_id' })
  playerId!: string;

  @Column({ name: 'answer_text', type: 'text' })
  answerText!: string;

  @CreateDateColumn({ name: 'submitted_at' })
  submittedAt!: Date;

  @Column({ name: 'is_late', default: false })
  isLate!: boolean;

  @Column({ type: 'int', nullable: true })
  score!: number | null;

  @ManyToOne(() => QuizSession, (session) => session.answers, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'session_id' })
  session!: QuizSession;

  @ManyToOne(() => Question, (question) => question.answers, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'question_id' })
  question!: Question;

  @ManyToOne(() => Player, (player) => player.answers, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'player_id' })
  player!: Player;
}
