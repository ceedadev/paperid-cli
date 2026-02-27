import chalk from 'chalk';
import ora, { Ora } from 'ora';

export function formatCurrency(amount: number, currency: string = 'IDR'): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('id-ID', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleString('id-ID', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function statusBadge(status: string): string {
  const statusColors: Record<string, typeof chalk.green> = {
    paid: chalk.green,
    success: chalk.green,
    operational: chalk.green,
    sent: chalk.blue,
    pending: chalk.yellow,
    processing: chalk.yellow,
    draft: chalk.gray,
    overdue: chalk.red,
    failed: chalk.red,
    cancelled: chalk.red,
    expired: chalk.red,
    degraded: chalk.yellow,
    maintenance: chalk.magenta,
  };

  const colorFn = statusColors[status.toLowerCase()] || chalk.gray;
  return colorFn(`[${status.toUpperCase()}]`);
}

export function createSpinner(text: string): Ora {
  return ora({
    text,
    color: 'cyan',
  });
}

export function printSuccess(message: string): void {
  console.log(chalk.green(`\n✓ ${message}\n`));
}

export function printError(message: string): void {
  console.error(chalk.red(`\n✗ ${message}\n`));
}

export function printWarning(message: string): void {
  console.log(chalk.yellow(`\n⚠ ${message}\n`));
}

export function printInfo(message: string): void {
  console.log(chalk.blue(`\nℹ ${message}\n`));
}

export function printTable(headers: string[], rows: string[][]): void {
  // Calculate column widths
  const colWidths = headers.map((h, i) => {
    const maxRowWidth = Math.max(...rows.map(r => (r[i] || '').length));
    return Math.max(h.length, maxRowWidth);
  });

  // Print header
  const headerLine = headers
    .map((h, i) => chalk.bold(h.padEnd(colWidths[i])))
    .join('  ');
  console.log(`\n${headerLine}`);
  console.log(chalk.gray('-'.repeat(headerLine.length)));

  // Print rows
  for (const row of rows) {
    const rowLine = row.map((cell, i) => (cell || '').padEnd(colWidths[i])).join('  ');
    console.log(rowLine);
  }
  console.log();
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length - 3) + '...';
}

export function parseJsonFile(content: string): unknown {
  try {
    return JSON.parse(content);
  } catch {
    throw new Error('Invalid JSON format');
  }
}

export async function confirm(message: string): Promise<boolean> {
  // Simple sync confirmation for CLI
  const readline = await import('node:readline');
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(chalk.yellow(`${message} (y/N): `), (answer: string) => {
      rl.close();
      resolve(answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes');
    });
  });
}
