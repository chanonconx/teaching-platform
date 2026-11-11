import { Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, JwtUser } from '../common/decorators/current-user.decorator';
import { NotificationsService } from './notifications.service';

@ApiTags('notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(private svc: NotificationsService) {}

  @Get()
  list(@CurrentUser() user: JwtUser, @Query('unread') unread?: string) {
    return this.svc.list(user.id, unread === 'true');
  }

  @Patch('read-all')
  readAll(@CurrentUser() user: JwtUser) {
    return this.svc.markAllRead(user.id);
  }

  @Patch(':id/read')
  read(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.markRead(user.id, id);
  }
}
