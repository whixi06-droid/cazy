export interface RetryConfig {
  maxRetries: number;
  initialDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
  timeout: number;
}

export class RetryPolicy {
  private static instance: RetryPolicy;
  private defaultConfig: RetryConfig = {
    maxRetries: 5,
    initialDelay: 1000, // 1 second
    maxDelay: 30000, // 30 seconds
    backoffMultiplier: 2,
    timeout: 30000, // 30 seconds
  };

  private constructor() {}

  static getInstance(): RetryPolicy {
    if (!RetryPolicy.instance) {
      RetryPolicy.instance = new RetryPolicy();
    }
    return RetryPolicy.instance;
  }

  /**
   * Execute with retry
   */
  async executeWithRetry<T>(
    fn: () => Promise<T>,
    config?: Partial<RetryConfig>
  ): Promise<T> {
    const retryConfig = {...this.defaultConfig, ...config};
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= retryConfig.maxRetries; attempt++) {
      try {
        return await Promise.race([
          fn(),
          this.createTimeout(retryConfig.timeout),
        ]) as T;
      } catch (error) {
        lastError = error as Error;

        if (attempt < retryConfig.maxRetries) {
          const delay = this.calculateDelay(attempt, retryConfig);
          await this.sleep(delay);
        }
      }
    }

    throw lastError || new Error('Max retries exceeded');
  }

  /**
   * Calculate delay with exponential backoff
   */
  private calculateDelay(attempt: number, config: RetryConfig): number {
    const delay = config.initialDelay * Math.pow(config.backoffMultiplier, attempt);
    return Math.min(delay, config.maxDelay);
  }

  /**
   * Create timeout promise
   */
  private createTimeout(ms: number): Promise<never> {
    return new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Operation timeout')), ms);
    });
  }

  /**
   * Sleep utility
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get retry config for different operations
   */
  getConfigForOperation(operation: 'message' | 'sync' | 'media'): RetryConfig {
    switch (operation) {
      case 'message':
        return {
          ...this.defaultConfig,
          maxRetries: 5,
          timeout: 30000,
        };
      case 'sync':
        return {
          ...this.defaultConfig,
          maxRetries: 3,
          timeout: 60000,
        };
      case 'media':
        return {
          ...this.defaultConfig,
          maxRetries: 10,
          timeout: 120000,
        };
      default:
        return this.defaultConfig;
    }
  }
}

