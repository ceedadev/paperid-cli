import axios, { AxiosInstance, AxiosError } from 'axios';
import chalk from 'chalk';
import { getApiKey, getBaseUrl, isConfigured } from './config.js';

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: Record<string, string[]>;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  meta?: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

class PaperClient {
  private client: AxiosInstance | null = null;

  private getClient(): AxiosInstance {
    if (!isConfigured()) {
      console.error(chalk.red('\n❌ API key not configured.'));
      console.error(chalk.gray('   Run: paper config init\n'));
      process.exit(1);
    }

    if (!this.client) {
      this.client = axios.create({
        baseURL: getBaseUrl(),
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${getApiKey()}`,
        },
        timeout: 30000,
      });

      // Response interceptor for error handling
      this.client.interceptors.response.use(
        (response) => response,
        (error: AxiosError<ApiResponse>) => {
          if (error.response) {
            const status = error.response.status;
            const data = error.response.data;

            if (status === 401) {
              console.error(chalk.red('\n❌ Authentication failed. Check your API key.'));
            } else if (status === 403) {
              console.error(chalk.red('\n❌ Access forbidden. Insufficient permissions.'));
            } else if (status === 404) {
              console.error(chalk.red('\n❌ Resource not found.'));
            } else if (status === 422 && data?.errors) {
              console.error(chalk.red('\n❌ Validation errors:'));
              for (const [field, messages] of Object.entries(data.errors)) {
                console.error(chalk.yellow(`   ${field}: ${messages.join(', ')}`));
              }
            } else if (status >= 500) {
              console.error(chalk.red('\n❌ Server error. Please try again later.'));
            } else {
              console.error(chalk.red(`\n❌ Error: ${data?.message || 'Unknown error'}`));
            }
          } else if (error.request) {
            console.error(chalk.red('\n❌ Network error. Check your connection.'));
          } else {
            console.error(chalk.red(`\n❌ Error: ${error.message}`));
          }

          throw error;
        }
      );
    }

    return this.client;
  }

  async get<T>(path: string, params?: Record<string, unknown>): Promise<T> {
    const response = await this.getClient().get<T>(path, { params });
    return response.data;
  }

  async post<T>(path: string, data?: Record<string, unknown>): Promise<T> {
    const response = await this.getClient().post<T>(path, data);
    return response.data;
  }

  async put<T>(path: string, data?: Record<string, unknown>): Promise<T> {
    const response = await this.getClient().put<T>(path, data);
    return response.data;
  }

  async delete<T>(path: string): Promise<T> {
    const response = await this.getClient().delete<T>(path);
    return response.data;
  }

  // Reset client (useful when config changes)
  reset(): void {
    this.client = null;
  }
}

export const paperClient = new PaperClient();
