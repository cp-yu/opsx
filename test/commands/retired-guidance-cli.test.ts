import { describe, it, expect } from 'vitest';
import type { Command } from 'commander';
import { program } from '../../src/cli/index.js';
import { runCLI } from '../helpers/run-cli.js';

function commandGroups(root: Command): string[][] {
  const paths: string[][] = [[]];
  for (const child of root.commands.filter(command => command.commands.length)) {
    paths.push(...commandGroups(child).map(parts => [child.name(), ...parts]));
  }
  return paths;
}

describe('command help entry points', () => {
  it.each(commandGroups(program).map(parts => [parts.join(' ') || 'root', parts] as const))(
    '%s supports --help, but not the help subcommand', async (_label, group) => {
      const help = await runCLI([...group, '--help']);
      expect(help.exitCode).toBe(0);
      expect(help.stdout).toMatch(/^Usage:/);
      expect(help.stdout).not.toMatch(/^\s+help\s/m);
      const removed = await runCLI([...group, 'help']);
      expect(removed.exitCode).not.toBe(0);
    },
  );
});

it('does not advertise feedback in root help', async () => {
  const help = await runCLI(['--help']);
  expect(help.exitCode).toBe(0);
  expect(help.stdout).toMatch(/\bcompletion\b/);
  expect(help.stdout).not.toMatch(/\bfeedback\b/i);
});

it.each(['help authoring', 'schema which', 'schema validate', 'schemas', 'templates', 'feedback'])(
  'rejects the retired %s command', async command => {
    const result = await runCLI(command.split(' '));
    expect(result.exitCode).not.toBe(0);
    expect(result.stderr).toContain(`unknown command '${command.split(' ')[0]}'`);
  },
);

it.each(['status --change my-change', 'new change my-change'])('rejects --schema for %s', async command => {
  const result = await runCLI([...command.split(' '), '--schema', 'semantic-model']);
  expect(result.exitCode).not.toBe(0);
  expect(result.stderr).toContain("unknown option '--schema'");
});
