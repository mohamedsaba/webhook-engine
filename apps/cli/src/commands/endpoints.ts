import { Command } from 'commander';
import { getClient } from '../lib/sdk.js';
import chalk from 'chalk';
import ora from 'ora';

export function registerEndpointCommands(program: Command) {
  const endpoint = program.command('endpoint').description('Manage endpoints');

  endpoint
    .command('list')
    .description('List all endpoints')
    .action(async () => {
      const spinner = ora('Fetching endpoints...').start();
      try {
        const client = getClient();
        const endpoints = await client.listEndpoints();
        spinner.stop();

        if (endpoints.length === 0) {
          console.log(chalk.yellow('No endpoints found.'));
          return;
        }

        console.log(chalk.bold('\nID'.padEnd(30) + 'URL'.padEnd(40) + 'STATUS'));
        console.log('-'.repeat(80));
        endpoints.forEach((ep) => {
          const status = ep.active ? chalk.green('Active') : chalk.red('Paused');
          console.log(`${ep.endpoint_id.padEnd(30)}${ep.url.padEnd(40)}${status}`);
        });
        console.log('');
      } catch (error: any) {
        spinner.fail(chalk.red(error.message));
      }
    });

  endpoint
    .command('create')
    .description('Create a new endpoint')
    .argument('<url>', 'Webhook URL')
    .option('-d, --description <desc>', 'Description')
    .action(async (url, options) => {
      const spinner = ora('Creating endpoint...').start();
      try {
        const client = getClient();
        const ep = await client.createEndpoint({
          url,
          description: options.description,
        });
        spinner.succeed(chalk.green(`Endpoint created: ${ep.endpoint_id}`));
      } catch (error: any) {
        spinner.fail(chalk.red(error.message));
      }
    });
}
