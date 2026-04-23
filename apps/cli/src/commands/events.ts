import { Command } from 'commander';
import { getClient } from '../lib/sdk.js';
import chalk from 'chalk';
import ora from 'ora';

export function registerEventCommands(program: Command) {
  const event = program.command('event').description('Manage events and deliveries');

  event
    .command('send')
    .description('Send a test event')
    .argument('<type>', 'Event type (e.g., order.created)')
    .argument('<payload>', 'JSON payload string')
    .option('-k, --key <idempotencyKey>', 'Idempotency Key')
    .action(async (type, payloadStr, options) => {
      const spinner = ora('Sending event...').start();
      try {
        let payload;
        try {
          payload = JSON.parse(payloadStr);
        } catch (e) {
          throw new Error('Invalid JSON payload');
        }

        const client = getClient();
        const result = await client.send(type, payload, {
          idempotencyKey: options.key,
        });
        spinner.succeed(chalk.green(`Event sent successfully!`));
        console.log(chalk.dim(`Event ID: ${result.event_id}`));
        console.log(chalk.dim(`Targeted Endpoints: ${result.endpoints_targeted}`));
      } catch (error: any) {
        spinner.fail(chalk.red(error.message));
      }
    });

  event
    .command('attempts')
    .description('List delivery attempts for an event')
    .argument('<eventId>', 'Event ID')
    .action(async (eventId) => {
      const spinner = ora('Fetching attempts...').start();
      try {
        const client = getClient();
        const { attempts } = await client.getEventAttempts(eventId);
        spinner.stop();

        if (attempts.length === 0) {
          console.log(chalk.yellow('No attempts found for this event.'));
          return;
        }

        console.log(chalk.bold('\nID'.padEnd(25) + 'STATUS'.padEnd(15) + 'CODE'.padEnd(10) + 'DURATION'));
        console.log('-'.repeat(60));
        attempts.forEach((att) => {
          const status = att.status === 'delivered' ? chalk.green('Delivered') : chalk.red('Failed');
          console.log(`${att.id.padEnd(25)}${status.padEnd(15)}${String(att.statusCode).padEnd(10)}${att.durationMs}ms`);
        });
        console.log('');
      } catch (error: any) {
        spinner.fail(chalk.red(error.message));
      }
    });
}
