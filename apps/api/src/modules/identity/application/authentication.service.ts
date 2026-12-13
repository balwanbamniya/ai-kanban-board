import type { IncomingHttpHeaders } from "node:http";
import { Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { AuthService } from "@thallesp/nestjs-better-auth";
import { fromNodeHeaders } from "better-auth/node";
import {
	type BetterAuthUserLike,
	type CurrentUser,
	normalizeBetterAuthUser,
} from "../../users/domain/current-user.js";
import type { AppBetterAuth } from "../better-auth.config.js";

@Injectable()
export class AuthenticationService {
	constructor(
		@Inject(AuthService)
		private readonly authService: AuthService<AppBetterAuth>,
	) {}

	async authenticateHeaders(
		nodeHeaders: IncomingHttpHeaders,
		bearerToken?: string,
	): Promise<CurrentUser> {
		const headers = fromNodeHeaders(nodeHeaders);
		if (bearerToken && !headers.has("authorization")) {
			headers.set("authorization", `Bearer ${bearerToken}`);
		}
		return this.authenticate(headers);
	}

	async authenticate(headersOrToken: Headers | string): Promise<CurrentUser> {
		const headers =
			typeof headersOrToken === "string"
				? new Headers({ authorization: `Bearer ${headersOrToken}` })
				: headersOrToken;

		const session = await this.authService.api.getSession({ headers });
		if (!session?.user) {
			throw new UnauthorizedException("Invalid or expired session.");
		}
		return normalizeBetterAuthUser(session.user as BetterAuthUserLike);
	}
}
