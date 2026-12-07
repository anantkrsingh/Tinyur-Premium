import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { CreateSmsUrlDto } from './dto/create-sms-url.dto';
import { UpdateSmsUrlDto } from './dto/update-sms-url.dto';
export declare class SmsService {
    private readonly prisma;
    private readonly redis;
    constructor(prisma: PrismaService, redis: RedisService);
    private normalizePrefix;
    private invalidateCache;
    private resolveDomainHostname;
    private formatUrl;
    create(userId: string, dto: CreateSmsUrlDto): Promise<{
        id: string;
        prefix: string | null;
        shortCode: string;
        customAlias: string | null;
        domainId: string | null;
        domainHostname: string | null;
        path: string;
        originalUrl: string;
        clicks: number;
        createdAt: Date;
        updatedAt: Date;
    }>;
    list(userId: string): Promise<{
        id: string;
        prefix: string | null;
        shortCode: string;
        customAlias: string | null;
        domainId: string | null;
        domainHostname: string | null;
        path: string;
        originalUrl: string;
        clicks: number;
        createdAt: Date;
        updatedAt: Date;
    }[]>;
    update(userId: string, id: string, dto: UpdateSmsUrlDto): Promise<{
        id: string;
        prefix: string | null;
        shortCode: string;
        customAlias: string | null;
        domainId: string | null;
        domainHostname: string | null;
        path: string;
        originalUrl: string;
        clicks: number;
        createdAt: Date;
        updatedAt: Date;
    }>;
    remove(userId: string, id: string): Promise<{
        deleted: boolean;
        id: string;
    }>;
}
