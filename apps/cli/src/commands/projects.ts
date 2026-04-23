import { Command } from 'commander';

export function registerProjectCommands(program: Command) {
  // Projects are currently managed via the API's admin secret, which isn't in the SDK yet.
  // We'll add this later if admin management via CLI is needed.
}
