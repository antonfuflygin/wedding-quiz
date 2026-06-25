import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Answer } from './answer.entity';
import { Round } from './round.entity';
import { EntityQuestionType } from './question-type.enum';
import { QuestionOption } from './question-option.entity';

@Entity('questions')
export class Question {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'round_id', type: 'uuid' })
  roundId!: string;

  @ManyToOne(() => Round, (round) => round.questions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'round_id' })
  round!: Round;

  @Column({ type: 'text' })
  text!: string;

  @Column({ name: 'image_url', type: 'text', nullable: true })
  imageUrl!: string | null;

  @Column({ name: 'hide_text_from_players', type: 'boolean', default: false })
  hideTextFromPlayers!: boolean;

  @Column({
    type: 'enum',
    enum: EntityQuestionType,
    default: EntityQuestionType.TEXT,
  })
  type!: EntityQuestionType;

  @Column({ type: 'int' })
  order!: number;

  @Column({ name: 'duration_seconds', type: 'int', default: 30 })
  durationSeconds!: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @OneToMany(() => Answer, (answer) => answer.question)
  answers!: Answer[];

  @OneToMany(() => QuestionOption, (option) => option.question, { cascade: true })
  options!: QuestionOption[];
}
