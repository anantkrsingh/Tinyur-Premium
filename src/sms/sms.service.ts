import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { CreateSmsUrlDto } from './dto/create-sms-url.dto';
import { UpdateSmsUrlDto } from './dto/update-sms-url.dto';

const RESERVED_PREFIXES = new Set([
  'api',
  'health',
  'admin',
  'static',
  '_next',
  'favicon.ico',
  'robots.txt',
  'sitemap.xml',
]);

const CODE_ALPHABET =
  '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

function generateShortCode(length = 5): string {
  const bytes = randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return out;
}

@Injectable()
export class SmsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  private normalizePrefix(raw: string): string {
    const normalized = raw.trim().toLowerCase();
    if (RESERVED_PREFIXES.has(normalized)) {
      throw new BadRequestException(`Prefix "${normalized}" is reserved`);
    }
    return normalized;
  }

  private async invalidateCache(
    prefix: string | null,
    shortCode: string,
    customAlias: string | null,
  ) {
    if (!prefix) return;
    const keys = [`url:${prefix}:${shortCode}`];
    if (customAlias) {
      keys.push(`url:${prefix}:${customAlias}`);
    }
    await this.redis.del(...keys).catch(() => {});
  }

  private async resolveDomainHostname(
    userId: string,
    domainId?: string | null,
  ): Promise<{ id: string; hostname: string } | null> {
    if (!domainId) return null;
    if (!/^[a-f\d]{24}$/i.test(domainId)) {
      throw new BadRequestException("That domain isn't available.");
    }
    const domain = await this.prisma.domains.findFirst({
      where: { id: domainId, userId, verified: true, active: true },
      select: { id: true, hostname: true },
    });
    if (!domain) {
      throw new BadRequestException("That domain isn't available.");
    }
    return domain;
  }

  private formatUrl(
    u: {
      id: string;
      originalUrl: string;
      prefix: string | null;
      shortCode: string;
      customAlias: string | null;
      domainId: string | null;
      clicks: bigint;
      createdAt: Date;
      updatedAt: Date;
    },
    domainHostname: string | null = null,
  ) {
    const code = u.customAlias || u.shortCode;
    return {
      id: u.id,
      prefix: u.prefix,
      shortCode: u.shortCode,
      customAlias: u.customAlias,
      domainId: u.domainId,
      domainHostname,
      path: u.prefix ? `/${u.prefix}/${code}` : `/${code}`,
      originalUrl: u.originalUrl,
      clicks: Number(u.clicks),
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
    };
  }

  async create(userId: string, dto: CreateSmsUrlDto) {
    const prefix = this.normalizePrefix(dto.prefix);
    const domain = await this.resolveDomainHostname(userId, dto.domainId);

    if (dto.customAlias) {
      const existingAlias = await this.prisma.urls.findFirst({
        where: {
          prefix,
          OR: [
            { customAlias: dto.customAlias },
            { shortCode: dto.customAlias },
          ],
        },
        select: { id: true },
      });
      if (existingAlias) {
        throw new ConflictException(
          `Alias "${dto.customAlias}" is already in use under prefix "${prefix}"`,
        );
      }
    }

    let shortCode = '';
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = generateShortCode(5);
      const exists = await this.prisma.urls.findUnique({
        where: { shortCode: candidate },
        select: { id: true },
      });
      if (!exists) {
        shortCode = candidate;
        break;
      }
    }
    if (!shortCode) {
      throw new ConflictException('Could not generate unique short code');
    }

    const created = await this.prisma.urls.create({
      data: {
        originalUrl: dto.originalUrl,
        prefix,
        shortCode,
        customAlias: dto.customAlias ?? null,
        domainId: domain?.id ?? null,
        userId,
      },
    });

    return this.formatUrl(created, domain?.hostname ?? null);
  }

  async list(userId: string) {
    const [urls, domains] = await Promise.all([
      this.prisma.urls.findMany({
        where: {
          userId,
          prefix: { not: null },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.domains.findMany({
        where: { userId },
        select: { id: true, hostname: true },
      }),
    ]);

    const domainMap = new Map(domains.map((d) => [d.id, d.hostname]));
    return urls.map((u) =>
      this.formatUrl(u, u.domainId ? (domainMap.get(u.domainId) ?? null) : null),
    );
  }

  async update(userId: string, id: string, dto: UpdateSmsUrlDto) {
    if (!/^[a-f\d]{24}$/i.test(id)) {
      throw new NotFoundException('SMS URL not found');
    }

    const existing = await this.prisma.urls.findFirst({
      where: { id, userId, prefix: { not: null } },
    });
    if (!existing) {
      throw new NotFoundException('SMS URL not found');
    }

    const nextPrefix = dto.prefix
      ? this.normalizePrefix(dto.prefix)
      : existing.prefix!;
    const nextAlias =
      dto.customAlias !== undefined ? dto.customAlias : existing.customAlias;

    if (nextAlias && (dto.prefix || dto.customAlias !== undefined)) {
      const collision = await this.prisma.urls.findFirst({
        where: {
          id: { not: existing.id },
          prefix: nextPrefix,
          OR: [{ customAlias: nextAlias }, { shortCode: nextAlias }],
        },
        select: { id: true },
      });
      if (collision) {
        throw new ConflictException(
          `Alias "${nextAlias}" is already in use under prefix "${nextPrefix}"`,
        );
      }
    }

    const nextDomainId =
      dto.domainId !== undefined ? dto.domainId || null : existing.domainId;
    const domain = await this.resolveDomainHostname(userId, nextDomainId);

    const updated = await this.prisma.urls.update({
      where: { id: existing.id },
      data: {
        originalUrl: dto.originalUrl ?? existing.originalUrl,
        prefix: nextPrefix,
        customAlias: nextAlias,
        domainId: domain?.id ?? null,
      },
    });

    await this.invalidateCache(
      existing.prefix,
      existing.shortCode,
      existing.customAlias,
    );
    await this.invalidateCache(
      updated.prefix,
      updated.shortCode,
      updated.customAlias,
    );

    return this.formatUrl(updated, domain?.hostname ?? null);
  }

  async remove(userId: string, id: string) {
    if (!/^[a-f\d]{24}$/i.test(id)) {
      throw new NotFoundException('SMS URL not found');
    }

    const existing = await this.prisma.urls.findFirst({
      where: { id, userId, prefix: { not: null } },
    });
    if (!existing) {
      throw new NotFoundException('SMS URL not found');
    }

    await this.prisma.urls.delete({ where: { id: existing.id } });
    await this.invalidateCache(
      existing.prefix,
      existing.shortCode,
      existing.customAlias,
    );

    return { deleted: true, id: existing.id };
  }
}
