import { Module } from '@nestjs/common';
import { AdminModule } from '../admin/admin.module';
import { UploadsController } from './uploads.controller';
import { UploadsService } from './uploads.service';

@Module({
  imports: [AdminModule],
  controllers: [UploadsController],
  providers: [UploadsService],
})
export class UploadsModule {}
