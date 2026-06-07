import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HistoryEntry } from './history.entity';
import { GenerateResponseDto } from '../generation/dto/generate-response.dto';

@Injectable()
export class HistoryService {
  private readonly logger = new Logger(HistoryService.name);

  constructor(
    @InjectRepository(HistoryEntry)
    private readonly historyRepository: Repository<HistoryEntry>,
  ) {}

  /** Save a completed generation result to history */
  async save(response: GenerateResponseDto & { spec: string }): Promise<HistoryEntry> {
    const entry = this.historyRepository.create({
      id: response.id,
      spec: response.spec,
      moduleName: response.moduleName,
      files: response.files,
      retryCount: response.retryCount,
      status: response.status,
      durationMs: response.durationMs,
      securityReport: response.securityReport as any,
    });

    return this.historyRepository.save(entry);
  }

  /** List all history entries, most recent first */
  async findAll(limit = 20, offset = 0): Promise<{ items: HistoryEntry[]; total: number }> {
    const [items, total] = await this.historyRepository.findAndCount({
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });
    return { items, total };
  }

  /** Get a single history entry by ID */
  async findById(id: string): Promise<HistoryEntry> {
    const entry = await this.historyRepository.findOne({ where: { id } });
    if (!entry) throw new NotFoundException(`Generation #${id} not found`);
    return entry;
  }

  /** Delete a history entry */
  async delete(id: string): Promise<void> {
    const entry = await this.findById(id);
    await this.historyRepository.remove(entry);
    this.logger.log(`Deleted history entry ${id}`);
  }
}
