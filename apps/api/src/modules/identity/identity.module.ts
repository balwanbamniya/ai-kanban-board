import { Module } from "@nestjs/common";
import { AuthModule } from "@thallesp/nestjs-better-auth";
import { AppConfigService } from "../../config/app-config.service.js";
import { ConfigModule } from "../../config/config.module.js";
import { DatabaseModule } from "../../database/database.module.js";
import { PrismaService } from "../../database/prisma.service.js";
import { UsersModule } from "../users/users.module.js";
import { AuthenticationService } from "./application/authentication.service.js";
import { createBetterAuth } from "./better-auth.config.js";

@Module({
	imports: [
		UsersModule,
		AuthModule.forRootAsync({
			imports: [ConfigModule, DatabaseModule],
			inject: [PrismaService, AppConfigService],
			useFactory: (prisma: PrismaService, config: AppConfigService) => ({
				auth: createBetterAuth(prisma, config),
				disableTrustedOriginsCors: true,
				bodyParser: {
					json: { limit: "1mb" },
					urlencoded: { extended: false, limit: "1mb" },
				},
			}),
		}),
	],
	providers: [AuthenticationService],
	exports: [AuthenticationService],
})
export class IdentityModule {}
