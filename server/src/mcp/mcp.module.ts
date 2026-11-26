import { Module } from '@nestjs/common';
import { McpClientService } from './mcp-client.service';
import { McpCacheService } from './mcp-cache.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  providers: [McpClientService, McpCacheService],
  // McpCacheService is exported for `invalidateUser` and `stats()` — nothing
  // calls either yet, but both are the hooks a re-auth flow and a health
  // endpoint would need, and they are covered by tests.
  exports: [McpClientService, McpCacheService],
})
export class McpModule {}
