import * as Joi from 'joi';

export const envValidationSchema = Joi.object({
  DATABASE_URL: Joi.string().required(),
  JWT_ACCESS_SECRET: Joi.string().required(),
  JWT_ACCESS_TTL: Joi.string().default('15m'),
  JWT_REFRESH_SECRET: Joi.string().required(),
  JWT_REFRESH_TTL: Joi.string().default('7d'),
  REDIS_HOST: Joi.string().default('localhost'),
  REDIS_PORT: Joi.number().default(6379),
  S3_ENDPOINT: Joi.string().required(),
  S3_ACCESS_KEY: Joi.string().required(),
  S3_SECRET_KEY: Joi.string().required(),
  S3_PUBLIC_ENDPOINT: Joi.string().allow('').optional(),
  S3_BUCKET: Joi.string().default('teaching'),
  S3_REGION: Joi.string().default('us-east-1'),
  JUDGE0_URL: Joi.string().default('http://localhost:2358'),
  JUDGE0_MOCK: Joi.boolean().default(false),
  WEB_URL: Joi.string().default('http://localhost:8080'),
  PORT: Joi.number().default(3000),
  MAX_UPLOAD_MB: Joi.number().default(500),
});
