import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { extname } from 'path';

@Injectable()
export class StorageService implements OnModuleInit {
  private readonly logger = new Logger(StorageService.name);
  private client: S3Client;
  /** client สำหรับสร้าง presigned URL ที่เบราว์เซอร์เข้าถึงได้ (ต่างจาก endpoint ภายใน docker network) */
  private publicClient: S3Client;
  private bucket: string;

  constructor(private cfg: ConfigService) {
    this.bucket = cfg.get<string>('S3_BUCKET') ?? 'teaching';
    const base = {
      region: cfg.get<string>('S3_REGION') ?? 'us-east-1',
      forcePathStyle: true,
      credentials: {
        accessKeyId: cfg.get<string>('S3_ACCESS_KEY')!,
        secretAccessKey: cfg.get<string>('S3_SECRET_KEY')!,
      },
    };
    const endpoint = cfg.get<string>('S3_ENDPOINT');
    const publicEndpoint = cfg.get<string>('S3_PUBLIC_ENDPOINT') || endpoint;
    this.client = new S3Client({ ...base, endpoint });
    this.publicClient =
      publicEndpoint === endpoint
        ? this.client
        : new S3Client({ ...base, endpoint: publicEndpoint });
  }

  async onModuleInit() {
    try {
      await this.client.send(new HeadBucketCommand({ Bucket: this.bucket }));
    } catch {
      try {
        await this.client.send(new CreateBucketCommand({ Bucket: this.bucket }));
        this.logger.log(`created bucket ${this.bucket}`);
      } catch (e: any) {
        this.logger.warn(`cannot reach S3 (${e?.message}); file features will fail until it is up`);
      }
    }
  }

  buildKey(prefix: string, originalName: string): string {
    const ext = extname(originalName).toLowerCase();
    return `${prefix}/${randomUUID()}${ext}`;
  }

  async upload(key: string, body: Buffer, mimeType: string) {
    await this.client.send(
      new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: body, ContentType: mimeType }),
    );
    return key;
  }

  async presignedGetUrl(key: string, filename?: string, expiresSec = 3600): Promise<string> {
    const cmd = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ...(filename
        ? { ResponseContentDisposition: `inline; filename*=UTF-8''${encodeURIComponent(filename)}` }
        : {}),
    });
    return getSignedUrl(this.publicClient, cmd, { expiresIn: expiresSec });
  }

  async getObjectStream(key: string, range?: string) {
    const cmd = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ...(range ? { Range: range } : {}),
    });
    return this.client.send(cmd);
  }

  async remove(key: string) {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }
}
