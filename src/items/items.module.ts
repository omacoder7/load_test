import { Module } from '@nestjs/common';
import { ItemsController } from './items.controller';
import { ItemsService } from './items.service';
import { ItemsSeeder } from './items.seeder';

@Module({
  controllers: [ItemsController],
  providers: [ItemsService, ItemsSeeder],
})
export class ItemsModule {}


