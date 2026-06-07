import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('generation_history')
export class HistoryEntry {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('text')
  spec: string;

  @Column({ length: 100 })
  @Index()
  moduleName: string;

  @Column('simple-json')
  files: Array<{ filename: string; content: string; validated: boolean }>;

  @Column({ type: 'int', default: 0 })
  retryCount: number;

  @Column({ length: 20, default: 'success' })
  status: string;

  @Column({ type: 'int', default: 0 })
  durationMs: number;

  @Column('simple-json', { nullable: true })
  securityReport: object | null;

  @CreateDateColumn()
  @Index()
  createdAt: Date;
}
