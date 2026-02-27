import chalk from 'chalk';

export const ASCII_LOGO = `
${chalk.cyan('╔═══════════════════════════════════════════════════════════════╗')}
${chalk.cyan('║')}                                                               ${chalk.cyan('║')}
${chalk.cyan('║')}   ${chalk.bold.white('██████╗  █████╗ ██████╗ ███████╗██████╗    ██╗██████╗ ')}   ${chalk.cyan('║')}
${chalk.cyan('║')}   ${chalk.bold.white('██╔══██╗██╔══██╗██╔══██╗██╔════╝██╔══██╗   ██║██╔══██╗')}   ${chalk.cyan('║')}
${chalk.cyan('║')}   ${chalk.bold.white('██████╔╝███████║██████╔╝█████╗  ██████╔╝   ██║██║  ██║')}   ${chalk.cyan('║')}
${chalk.cyan('║')}   ${chalk.bold.white('██╔═══╝ ██╔══██║██╔═══╝ ██╔══╝  ██╔══██╗   ██║██║  ██║')}   ${chalk.cyan('║')}
${chalk.cyan('║')}   ${chalk.bold.white('██║     ██║  ██║██║     ███████╗██║  ██║██╗██║██████╔╝')}   ${chalk.cyan('║')}
${chalk.cyan('║')}   ${chalk.bold.white('╚═╝     ╚═╝  ╚═╝╚═╝     ╚══════╝╚═╝  ╚═╝╚═╝╚═╝╚═════╝ ')}   ${chalk.cyan('║')}
${chalk.cyan('║')}                                                               ${chalk.cyan('║')}
${chalk.cyan('║')}         ${chalk.gray('Indonesian Invoicing Platform CLI')}                      ${chalk.cyan('║')}
${chalk.cyan('║')}         ${chalk.blue('https://paper.id')} ${chalk.gray('•')} ${chalk.green('v0.1.0')}                           ${chalk.cyan('║')}
${chalk.cyan('║')}                                                               ${chalk.cyan('║')}
${chalk.cyan('╚═══════════════════════════════════════════════════════════════╝')}
`;

export const MINI_LOGO = chalk.cyan('📄 Paper.id CLI');

export function printLogo(): void {
  console.log(ASCII_LOGO);
}
