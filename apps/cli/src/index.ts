import { Command } from 'commander';
import { store } from './lib/sdk.js';
import chalk from 'chalk';
import { registerProjectCommands } from './commands/projects.js';
import { registerEndpointCommands } from './commands/endpoints.js';
import { registerEventCommands } from './commands/events.js';
import { startDashboard } from './tui/dashboard.js';

const program = new Command();

program
  .name('webhook')
  .description('Webhook Delivery Engine CLI')
  .version('0.1.0');

program
  .command('login')
  .description('Login with your API key')
  .argument('<apiKey>', 'API Key')
  .action((apiKey) => {
    store.set('apiKey', apiKey);
    console.log(chalk.green('✅ Successfully logged in!'));
  });

registerProjectCommands(program);
registerEndpointCommands(program);
registerEventCommands(program);

program
  .command('dashboard')
  .description('Launch real-time monitoring dashboard')
  .action(() => {
    startDashboard();
  });

program.parse();
