import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { EntitySessionStatus } from './session-status.enum';
import { Player } from './player.entity';
import { Answer } from './answer.entity';

@Entity('quiz_sessions')
export class QuizSession {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ unique: true, length: 12 })
  slug!: string;

  @Column({
    type: 'enum',
    enum: EntitySessionStatus,
    default: EntitySessionStatus.WAITING,
  })
  status!: EntitySessionStatus;

  @Column({ name: 'current_round_id', type: 'uuid', nullable: true })
  currentRoundId!: string | null;

  @Column({ name: 'current_question_id', type: 'uuid', nullable: true })
  currentQuestionId!: string | null;

  @Column({ name: 'active_round_id', type: 'uuid', nullable: true })
  activeRoundId!: string | null;

  @Column({ name: 'active_question_id', type: 'uuid', nullable: true })
  activeQuestionId!: string | null;

  @Column({ name: 'question_started_at', type: 'timestamptz', nullable: true })
  questionStartedAt!: Date | null;

  @Column({ name: 'question_ends_at', type: 'timestamptz', nullable: true })
  questionEndsAt!: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;

  @OneToMany(() => Player, (player) => player.session)
  players!: Player[];

  @OneToMany(() => Answer, (answer) => answer.session)
  answers!: Answer[];
}
