import { registerAs } from '@nestjs/config';

export default registerAs('bullmq', () => ({
  maxAttempts: parseInt(process.env.MAX_DELIVERY_ATTEMPTS, 10) || 5,
  deliveryTimeout: parseInt(process.env.DELIVERY_TIMEOUT_MS, 10) || 30000,
}));
