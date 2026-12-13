import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { bearer } from "better-auth/plugins";
import type { AppConfigService } from "../../config/app-config.service.js";
import type { PrismaService } from "../../database/prisma.service.js";

export function createBetterAuth(
	prisma: PrismaService,
	config: AppConfigService,
) {
	return betterAuth({
		database: prismaAdapter(prisma, {
			provider: "postgresql",
		}),
		secret: config.betterAuthSecret,
		baseURL: config.betterAuthUrl,
		basePath: "/api/auth",
		trustedOrigins: config.corsOrigins,
		emailAndPassword: {
			enabled: true,
		},
		plugins: [bearer()],
		user: {
			fields: {
				image: "avatarUrl",
			},
			additionalFields: {
				platformRole: {
					type: "string",
					defaultValue: "USER",
					input: false,
				},
			},
		},
		advanced: {
			database: {
				generateId: "uuid",
			},
		},
		rateLimit: {
			enabled: config.environment !== "test",
		},
	});
}

export type AppBetterAuth = ReturnType<typeof createBetterAuth>;
