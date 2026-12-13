import type { ConfigService } from "@nestjs/config";
import type { Environment } from "./env.validation.js";

export class AppConfigService {
	constructor(private readonly config: ConfigService<Environment, true>) {}

	get openaiApiKey(): string | undefined {
		return this.config.get("OPENAI_API_KEY", { infer: true });
	}
	get openaiModel(): string | undefined {
		return this.config.get("OPENAI_MODEL", { infer: true });
	}
	get workersEnabled(): boolean {
		return (
			this.config.get("WORKERS_ENABLED", { infer: true }) ??
			this.environment !== "test"
		);
	}
	get workerPollIntervalMs(): number {
		return this.config.getOrThrow("WORKER_POLL_INTERVAL_MS");
	}
	get apiPrefix(): string {
		return this.config.getOrThrow("API_PREFIX");
	}

	get corsOrigins(): string[] {
		return this.config.getOrThrow("CORS_ORIGINS");
	}

	get databaseConnectionTimeoutMs(): number {
		return this.config.getOrThrow("DATABASE_CONNECTION_TIMEOUT_MS");
	}

	get databasePoolMax(): number {
		return this.config.getOrThrow("DATABASE_POOL_MAX");
	}

	get betterAuthSecret(): string {
		return this.config.getOrThrow("BETTER_AUTH_SECRET");
	}

	get betterAuthUrl(): string {
		return this.config.getOrThrow("BETTER_AUTH_URL");
	}

	get databaseUrl(): string {
		return this.config.getOrThrow("DATABASE_URL");
	}

	get environment(): Environment["NODE_ENV"] {
		return this.config.getOrThrow("NODE_ENV");
	}

	get logLevel(): Environment["LOG_LEVEL"] {
		return this.config.getOrThrow("LOG_LEVEL");
	}

	get otelServiceName(): string {
		return this.config.getOrThrow("OTEL_SERVICE_NAME");
	}

	get port(): number {
		return this.config.getOrThrow("PORT");
	}

	get redisUrl(): string | undefined {
		return this.config.get("REDIS_URL", { infer: true });
	}

	get swaggerEnabled(): boolean {
		return this.environment !== "production";
	}
}
