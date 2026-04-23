import { WebhookClient } from '../packages/sdk/src';
import { Redis } from 'ioredis';
import * as http from 'http';

async function run() {
  console.log('🚀 Starting end-to-end verification...');

  const API_KEY = 'test_api_key_123';
  const PROJECT_ID = 'proj_test_123';
  const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';
  const API_URL = 'http://localhost:3000';
  const RECEIVER_PORT = 4000;

  // 1. Seed Redis with a test project
  const redis = new Redis(REDIS_URL);
  const SIGNING_SECRET = 'whsec_test_secret_123';
  
  const project = {
    id: PROJECT_ID,
    name: 'Test Project',
    apiKey: API_KEY,
    signingSecret: SIGNING_SECRET,
    createdAt: Date.now().toString(),
  };

  await redis.hset(`project:${API_KEY}`, project);
  await redis.hset(`project_id:${PROJECT_ID}`, project);
  console.log('✅ Seeded test project in Redis');

  // 2. Start a mock webhook receiver
  const receiver = http.createServer((req, res) => {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      console.log('📥 Received webhook!');
      
      const signature = req.headers['webhook-signature'] as string;
      const timestamp = req.headers['webhook-timestamp'] as string;
      
      const isValid = WebhookClient.verifySignature(
        body,
        signature,
        timestamp,
        SIGNING_SECRET
      );

      if (isValid) {
        console.log('✅ Signature verified!');
        res.writeHead(200);
        res.end('OK');
        console.log('✅ Webhook processed successfully');
        process.exit(0);
      } else {
        console.error('❌ Invalid signature!');
        console.error('Received Signature:', signature);
        res.writeHead(401);
        res.end('Invalid signature');
        process.exit(1);
      }
    });
  });

  receiver.listen(RECEIVER_PORT, () => {
    console.log(`📡 Mock receiver listening on port ${RECEIVER_PORT}`);
  });

  // 3. Use SDK to create an endpoint and send an event
  const client = new WebhookClient({
    baseUrl: API_URL,
    apiKey: API_KEY,
  });

  try {
    console.log('🛠 Creating endpoint...');
    const endpoint = await client.createEndpoint({
      url: `http://127.0.0.1:${RECEIVER_PORT}`,
      description: 'Test Receiver',
      event_types: ['*'],
    });
    console.log('✅ Endpoint created:', endpoint.endpoint_id);

    console.log('📤 Sending test event...');
    const event = await client.send('test.event', {
      foo: 'bar',
      timestamp: Date.now(),
    });
    console.log('✅ Event sent:', event.event_id);
    console.log('Waiting for delivery...');

    // Timeout if not received in 30s
    setTimeout(() => {
      console.error('❌ Timeout: Webhook not received');
      process.exit(1);
    }, 30000);

  } catch (error: any) {
    console.error('❌ Verification failed:', error.message);
    process.exit(1);
  }
}

run();
