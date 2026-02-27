import Conf from 'conf';
import chalk from 'chalk';

interface ConfigSchema {
  apiKey: string;
  environment: 'staging' | 'production';
  baseUrl: string;
}

const config = new Conf<ConfigSchema>({
  projectName: 'paperid-cli',
  defaults: {
    apiKey: '',
    environment: 'staging',
    baseUrl: 'https://open-api.stag-v2.paper.id',
  },
});

export const ENVIRONMENTS = {
  staging: 'https://open-api.stag-v2.paper.id',
  production: 'https://open-api.paper.id',
} as const;

export function getConfig(): ConfigSchema {
  return {
    apiKey: config.get('apiKey'),
    environment: config.get('environment'),
    baseUrl: config.get('baseUrl'),
  };
}

export function setApiKey(key: string): void {
  config.set('apiKey', key);
}

export function setEnvironment(env: 'staging' | 'production'): void {
  config.set('environment', env);
  config.set('baseUrl', ENVIRONMENTS[env]);
}

export function getApiKey(): string {
  return config.get('apiKey');
}

export function getBaseUrl(): string {
  return config.get('baseUrl');
}

export function getEnvironment(): 'staging' | 'production' {
  return config.get('environment');
}

export function clearConfig(): void {
  config.clear();
}

export function isConfigured(): boolean {
  const apiKey = config.get('apiKey');
  return !!apiKey && apiKey.length > 0;
}

export function printConfig(): void {
  const cfg = getConfig();
  console.log(chalk.bold('\n📋 Current Configuration:\n'));
  console.log(`  ${chalk.gray('API Key:')}      ${cfg.apiKey ? chalk.green(maskApiKey(cfg.apiKey)) : chalk.red('Not set')}`);
  console.log(`  ${chalk.gray('Environment:')} ${chalk.cyan(cfg.environment)}`);
  console.log(`  ${chalk.gray('Base URL:')}    ${chalk.blue(cfg.baseUrl)}`);
  console.log(`  ${chalk.gray('Config Path:')} ${chalk.gray(config.path)}\n`);
}

function maskApiKey(key: string): string {
  if (key.length <= 8) return '****';
  return key.slice(0, 4) + '****' + key.slice(-4);
}

export { config };
