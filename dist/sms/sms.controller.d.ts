import type { AuthenticatedRequest } from '../auth/auth.types';
import { CreateSmsUrlDto } from './dto/create-sms-url.dto';
import { UpdateSmsUrlDto } from './dto/update-sms-url.dto';
import { SmsService } from './sms.service';
export declare class SmsController {
    private readonly sms;
    constructor(sms: SmsService);
    create(req: AuthenticatedRequest, dto: CreateSmsUrlDto): Promise<{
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
    list(req: AuthenticatedRequest): Promise<{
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
    update(req: AuthenticatedRequest, id: string, dto: UpdateSmsUrlDto): Promise<{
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
    remove(req: AuthenticatedRequest, id: string): Promise<{
        deleted: boolean;
        id: string;
    }>;
}
