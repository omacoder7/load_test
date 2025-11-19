import { Controller, Get, Query, UsePipes, ValidationPipe, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { ItemsService } from './items.service';
import { GetItemsQueryDto } from './dto/get-items-query.dto';

const DEFAULT_LIMIT = 100;
const DEFAULT_OFFSET = 0;

@Controller()
export class ItemsController {
  private readonly logger = new Logger(ItemsController.name);

  constructor(private readonly itemsService: ItemsService) {}

  @Get('items')
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async listItems(@Query() query: GetItemsQueryDto) {
    try {
      const limit = query.limit ?? DEFAULT_LIMIT;
      const offset = query.offset ?? DEFAULT_OFFSET;
      return await this.itemsService.findAll(limit, offset);
    } catch (error) {
      this.logger.error(`Error in listItems: ${error.message}`, error.stack);
      throw new HttpException(
        {
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
          message: 'Failed to fetch items',
          error: 'Internal Server Error',
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}


