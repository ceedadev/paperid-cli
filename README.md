# paperid-cli

```
╔═══════════════════════════════════════════════════════════════╗
║                                                               ║
║   ██████╗  █████╗ ██████╗ ███████╗██████╗    ██╗██████╗    ║
║   ██╔══██╗██╔══██╗██╔══██╗██╔════╝██╔══██╗   ██║██╔══██╗   ║
║   ██████╔╝███████║██████╔╝█████╗  ██████╔╝   ██║██║  ██║   ║
║   ██╔═══╝ ██╔══██║██╔═══╝ ██╔══╝  ██╔══██╗   ██║██║  ██║   ║
║   ██║     ██║  ██║██║     ███████╗██║  ██║██╗██║██████╔╝   ║
║   ╚═╝     ╚═╝  ╚═╝╚═╝     ╚══════╝╚═╝  ╚═╝╚═╝╚═╝╚═════╝    ║
║                                                               ║
║         Indonesian Invoicing Platform CLI                     ║
║         https://paper.id                                      ║
║                                                               ║
╚═══════════════════════════════════════════════════════════════╝
```

A command-line interface for [Paper.id](https://paper.id), Indonesia's B2B invoicing and digital payment platform.

## Features

- 📄 **Invoice Management** - Create, send, update, and delete sales & purchase invoices
- 👥 **Partner Management** - Manage customers and suppliers with bank accounts
- 💳 **Payment Processing** - Create payments via VA, QRIS, e-wallet, credit card
- 💰 **Balance & Withdrawals** - Check balance and process withdrawals
- 🏛️ **E-Meterai** - Stamp invoices with electronic meterai
- 🔧 **Utilities** - Tax codes, units of measurement, sample generators

## Installation

```bash
# Clone the repository
git clone https://github.com/ceedadev/paperid-cli.git
cd paperid-cli

# Install dependencies
npm install

# Build
npm run build

# Link globally (optional)
npm link
```

## Quick Start

```bash
# Initialize configuration
paper config init

# Check API status
paper status

# List invoices
paper invoice ls

# Create an invoice
paper invoice create -f invoice.json

# List partners
paper partner ls
```

## Configuration

The CLI stores configuration in your system's config directory:
- Linux: `~/.config/paperid-cli/config.json`
- macOS: `~/Library/Preferences/paperid-cli/config.json`
- Windows: `%APPDATA%/paperid-cli/config.json`

### Commands

```bash
# Initialize with interactive prompts
paper config init

# Set API key directly
paper config set-key YOUR_API_KEY

# Switch environment
paper config set-env staging    # For testing
paper config set-env production # For live transactions

# View current configuration
paper config show

# Clear configuration
paper config clear
```

## Commands

### Invoices

```bash
# List sales invoices
paper invoice ls
paper invoice ls --status paid --limit 50

# Get invoice details
paper invoice get 123

# Create invoice from JSON file
paper invoice create -f invoice.json
paper invoice create -f invoice.json --send  # Create and send

# Send invoice
paper invoice send 123

# Stamp with e-Meterai
paper invoice stamp 123

# Delete invoice
paper invoice delete 123

# Check e-Meterai balance
paper invoice stamp-balance

# Purchase invoices
paper invoice purchase ls
paper invoice purchase get 456
paper invoice purchase create -f purchase.json
```

### Partners

```bash
# List partners
paper partner ls
paper partner ls --search "PT Contoh"

# Get partner details
paper partner get 123

# Create partner
paper partner create -n "PT Contoh" -e "email@example.com" --phone "+62812345678"
paper partner create -f partner.json

# Update partner
paper partner update 123 --name "New Name"

# Bank accounts
paper partner bank get 456
paper partner bank add --partner 123 --bank "BCA" --account "1234567890" --holder "John Doe"
```

### Payments

```bash
# List payment methods
paper payment methods

# Create payment
paper payment create -i 123 -m virtual_account
paper payment create -i 123 -m qris
paper payment create -i 123 -m credit_card

# Get payment details
paper payment get 456

# Cancel payment
paper payment cancel 456

# Generate credit card URL
paper payment cc-url 123

# Check balance
paper payment balance

# View transactions
paper payment transactions

# Withdrawals
paper payment withdraw create -a 1000000 -b 789
paper payment otp  # Request OTP for verification
```

### Utilities

```bash
# List tax codes
paper util taxes

# List units of measurement
paper util uom

# Generate sample files
paper util sample-invoice -o my-invoice.json
paper util sample-partner -o my-partner.json
```

## JSON Output

Add `--json` to most commands for machine-readable output:

```bash
paper invoice ls --json
paper partner get 123 --json
paper payment balance --json
```

## Sample Invoice JSON

```json
{
  "partner_id": 123,
  "due_date": "2024-12-31",
  "currency": "IDR",
  "notes": "Thank you for your business!",
  "items": [
    {
      "name": "Product A",
      "description": "High quality product",
      "quantity": 2,
      "unit_price": 150000,
      "unit": "PCS",
      "tax_code": "PPN"
    }
  ]
}
```

Generate a sample with: `paper util sample-invoice`

## Environments

| Environment | Base URL | Use Case |
|-------------|----------|----------|
| staging | `https://open-api.stag-v2.paper.id` | Development & testing |
| production | `https://open-api.paper.id` | Live transactions |

## API Documentation

- [Paper.id Open API Docs](https://open-api-paper-id.readme.io/reference)
- [Getting Started Guide](https://open-api-paper-id.readme.io/reference/get-started)

## Development

```bash
# Run in development mode
npm run dev

# Build
npm run build

# Clean build artifacts
npm run clean
```

## Requirements

- Node.js >= 18.0.0
- Paper.id API key ([Get one here](https://app.paper.id/settings/api))

## License

MIT

## Author

[@ceedadev](https://github.com/ceedadev)

---

Made with ☕ for Indonesian businesses
