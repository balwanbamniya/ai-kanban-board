import { z } from "zod";

const DEV_FALLBACK_AUTH_SECRET =
	"dev-only-better-auth-secret-change-in-production";

const telemetryEnvironmentSchema = z.object({
	OTEL_ENABLED: z
		.enum(["true", "false"])
		.default("false")
		.transform((value) => value === "true"),
	OTEL_SERVICE_NAME: z.string().trim().min(1).default("ai-kanban-api"),
});

const httpOriginSchema = z.url().refine(
	(value) => {
		const protocol = new URL(value).protocol;
		return protocol === "http:" || protocol === "https:";
	},
	{ message: "must use the http or https protocol" },
);

const postgresUrlSchema = z.url().refine(
	(value) => {
		const protocol = new URL(value).protocol;
		return protocol === "postgres:" || protocol === "postgresql:";
	},
	{ message: "must use the postgres or postgresql protocol" },
);

const redisUrlSchema = z.url().refine(
	(value) => {
		const protocol = new URL(value).protocol;
		return protocol === "redis:" || protocol === "rediss:";
	},
	{ message: "must use the redis or rediss protocol" },
);

const optionalTrimmed = (schema: z.ZodType<string>) =>
	z.preprocess(
		(value) =>
			typeof value === "string" && value.trim() === "" ? undefined : value,
		schema.optional(),
	);

const environmentSchema = telemetryEnvironmentSchema
	.extend({
		NODE_ENV: z
			.enum(["development", "test", "production"])
			.default("development"),
		PORT: z.coerce.number().int().min(1).max(65535).default(3001),
		API_PREFIX: z
			.string()
			.trim()
			.default("api/v1")
			.transform((value) => value.replace(/^\/+|\/+$/g, ""))
			.pipe(
				z
					.string()
					.min(1)
					.regex(/^[A-Za-z0-9]+(?:[/-][A-Za-z0-9]+)*$/),
			),
		CORS_ORIGINS: z
			.string()
			.default("http://localhost:3000")
			.transform((value) =>
				value
					.split(",")
					.map((origin) => origin.trim())
					.filter(Boolean),
			)
			.pipe(z.array(httpOriginSchema).min(1)),
		DATABASE_URL: postgresUrlSchema,
		DATABASE_POOL_MAX: z.coerce.number().int().min(1).max(100).default(10),
		DATABASE_CONNECTION_TIMEOUT_MS: z.coerce
			.number()
			.int()
			.min(100)
			.max(60_000)
			.default(5000),
		REDIS_URL: optionalTrimmed(redisUrlSchema),
		BETTER_AUTH_SECRET: optionalTrimmed(z.string().trim().min(32)),
		BETTER_AUTH_URL: optionalTrimmed(httpOriginSchema),
		OPENAI_API_KEY: optionalTrimmed(z.string().trim().min(1)),
		OPENAI_MODEL: optionalTrimmed(z.string().trim().min(1)),
		WORKERS_ENABLED: z
			.enum(["true", "false"])
			.optional()
			.transform((v) => (v === undefined ? undefined : v === "true")),
		WORKER_POLL_INTERVAL_MS: z.coerce
			.number()
			.int()
			.min(100)
			.max(300_000)
			.default(15_000),
		LOG_LEVEL: z
			.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
			.default("info"),
	})
	.superRefine((data, ctx) => {
		if (data.NODE_ENV === "production" && !data.BETTER_AUTH_SECRET) {
			ctx.addIssue({
				code: "custom",
				path: ["BETTER_AUTH_SECRET"],
				message: "BETTER_AUTH_SECRET (min 32 chars) is required in production",
			});
		}
	})
	.transform((data) => ({
		...data,
		BETTER_AUTH_SECRET: data.BETTER_AUTH_SECRET ?? DEV_FALLBACK_AUTH_SECRET,
		BETTER_AUTH_URL: data.BETTER_AUTH_URL ?? `http://localhost:${data.PORT}`,
	}));

export type Environment = z.output<typeof environmentSchema>;
export type TelemetryEnvironment = z.output<typeof telemetryEnvironmentSchema>;

function formatEnvironmentError(error: z.ZodError): Error {
	const details = error.issues
		.map(
			(issue) => `${issue.path.join(".") || "environment"}: ${issue.message}`,
		)
		.join("; ");

	return new Error(`Invalid environment configuration: ${details}`);
}

export function validateEnvironment(
	config: Record<string, unknown>,
): Environment {
	const result = environmentSchema.safeParse(config);

	if (!result.success) {
		throw formatEnvironmentError(result.error);
	}

	return result.data;
}

export function readTelemetryEnvironment(
	config: Record<string, unknown>,
): TelemetryEnvironment {
	const result = telemetryEnvironmentSchema.safeParse(config);

	if (!result.success) {
		throw formatEnvironmentError(result.error);
	}

	return result.data;
}
