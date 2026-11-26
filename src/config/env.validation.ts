import Joi from 'joi';

export const envValidationSchema = Joi.object({
  PORT: Joi.number().default(5000),
  APP_NAME: Joi.string().required(),
  CLIENT_URL: Joi.string().allow('').optional(),
  PRISMA_DB_CONNECTION_STRING: Joi.string().required(),
  JWT_SECRET: Joi.string().required(),
  JWT_EXPIRES_IN: Joi.number().default(86400),
});
