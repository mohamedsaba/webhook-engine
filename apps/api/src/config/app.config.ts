import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
  port: parseInt(process.env.PORT, 10) || 3000,
  adminSecret: process.env.ADMIN_SECRET,
  logTtlDays: parseInt(process.env.LOG_TTL_DAYS, 10) || 30,
}));
