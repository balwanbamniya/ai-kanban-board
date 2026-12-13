import { describe, expect, it } from "vitest";
import {
	readTelemetryEnvironment,
	validateEnvironment,
} from "./env.validation.js";

describe("validateEnvironment", () => {
	const requiredEnvironment = {
		DATABASE_URL:
			"postgresql://ai_kanban:ai_kanban@localhost:5432/ai_kanban?schema=public",
	};

	it("applies safe defaults with only DATABASE_URL in development", () => {
		const env = validateEnvironment(requiredEnvironment);

		expect(env).toMatchObject({
			API_PREFIX: "api/v1",
			BETTER_AUTH_URL: "http://localhost:3001",
			CORS_ORIGINS: ["http://localhost:3000"],
			DATABASE_CONNECTION_TIMEOUT_MS: 5000,
			DATABASE_POOL_MAX: 10,
			DATABASE_URL: requiredEnvironment.DATABASE_URL,
			LOG_LEVEL: "info",
			NODE_ENV: "development",
			OTEL_ENABLED: false,
			OTEL_SERVICE_NAME: "ai-kanban-api",
			PORT: 3001,
			WORKER_POLL_INTERVAL_MS: 15_000,
		});
		expect(env.REDIS_URL).toBeUndefined();
		expect(env.BETTER_AUTH_SECRET.length).toBeGreaterThanOrEqual(32);
	});

	it("requires BETTER_AUTH_SECRET in production", () => {
		expect(() =>
			validateEnvironment({
				...requiredEnvironment,
				NODE_ENV: "production",
			}),
		).toThrow("BETTER_AUTH_SECRET");

		const prodEnv = validateEnvironment({
			...requiredEnvironment,
			NODE_ENV: "production",
			BETTER_AUTH_SECRET: "a".repeat(32),
			BETTER_AUTH_URL: "https://api.example.com",
		});
		expect(prodEnv.BETTER_AUTH_SECRET).toBe("a".repeat(32));
		expect(prodEnv.BETTER_AUTH_URL).toBe("https://api.example.com");
	});

	it("rejects missing DATABASE_URL", () => {
		expect(() => validateEnvironment({})).toThrow("DATABASE_URL");
	});

	it("validates optional REDIS_URL when provided and ignores blank strings", () => {
		expect(
			validateEnvironment({ ...requiredEnvironment, REDIS_URL: "   " })
				.REDIS_URL,
		).toBeUndefined();

		expect(
			validateEnvironment({
				...requiredEnvironment,
				REDIS_URL: "rediss://example.upstash.io:6379",
			}).REDIS_URL,
		).toBe("rediss://example.upstash.io:6379");

		expect(() =>
			validateEnvironment({
				...requiredEnvironment,
				REDIS_URL: "https://example.com/redis",
			}),
		).toThrow("REDIS_URL");
	});

	it("parses multiple CORS origins and trims API_PREFIX slashes", () => {
		const env = validateEnvironment({
			...requiredEnvironment,
			API_PREFIX: "/api/v2/",
			CORS_ORIGINS: "https://app.example.com, https://admin.example.com",
			PORT: "8080",
		});

		expect(env.API_PREFIX).toBe("api/v2");
		expect(env.CORS_ORIGINS).toEqual([
			"https://app.example.com",
			"https://admin.example.com",
		]);
		expect(env.BETTER_AUTH_URL).toBe("http://localhost:8080");
	});

	it("reads telemetry environment independently", () => {
		expect(readTelemetryEnvironment({ OTEL_ENABLED: "true" })).toEqual({
			OTEL_ENABLED: true,
			OTEL_SERVICE_NAME: "ai-kanban-api",
		});
	});
});
