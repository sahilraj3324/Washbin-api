import {
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { AdminAuthGuard } from '../admin-auth/admin-auth.guard';
import { AdminUploadsService } from './admin-uploads.service';
import type { AdminImageUpload } from './admin-uploads.service';

@ApiTags('Admin - Uploads')
@ApiBearerAuth()
@UseGuards(AdminAuthGuard)
@Controller('admin/uploads')
export class AdminUploadsController {
  constructor(private readonly uploads: AdminUploadsService) {}

  @Post('image')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 4 * 1024 * 1024, files: 1 },
    }),
  )
  uploadImage(@UploadedFile() file?: AdminImageUpload) {
    return this.uploads.uploadImage(file);
  }
}
