
import { signPayload, verifySignature } from '../apps/api/src/common/utils/sign-payload';
import { generateId } from '../apps/api/src/common/utils/generate-id';

async function main() {
  console.log('--- Starting Smoke Test ---');

  // 1. Test ID Generation
  console.log('\n1. Testing ID Generation:');
  const evtId = generateId('evt');
  const epId = generateId('ep');
  console.log(`Generated Event ID: ${evtId}`);
  console.log(`Generated Endpoint ID: ${epId}`);
  
  if (evtId.startsWith('evt_') && epId.startsWith('ep_')) {
    console.log('✅ ID prefixes are correct.');
  } else {
    console.log('❌ ID prefixes are incorrect.');
  }

  // 2. Test Signing logic
  console.log('\n2. Testing HMAC Signing:');
  const secret = 'whsec_test_secret_123';
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const payload = JSON.stringify({ event: 'test', data: 123 });
  
  const signature = signPayload(secret, timestamp, payload);
  console.log(`Payload: ${payload}`);
  console.log(`Timestamp: ${timestamp}`);
  console.log(`Signature: ${signature}`);

  const isValid = verifySignature(secret, timestamp, payload, signature);
  console.log(`Signature verification result: ${isValid}`);
  
  if (isValid) {
    console.log('✅ Signature verification passed.');
  } else {
    console.log('❌ Signature verification failed.');
  }

  // 3. Test Signature mismatch
  console.log('\n3. Testing Signature mismatch:');
  const isInvalid = verifySignature(secret, timestamp, payload, 'invalid_sig');
  if (!isInvalid) {
    console.log('✅ Signature mismatch correctly identified.');
  } else {
    console.log('❌ Signature mismatch failed to be identified.');
  }

  console.log('\n--- Smoke Test Completed ---');
}

main().catch(console.error);
