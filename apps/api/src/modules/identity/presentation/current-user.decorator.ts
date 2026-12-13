import {
	createParamDecorator,
	type ExecutionContext,
	InternalServerErrorException,
} from "@nestjs/common";
import type { Request } from "express";
import {
	type BetterAuthUserLike,
	type CurrentUser as CurrentUserModel,
	normalizeBetterAuthUser,
} from "../../users/domain/current-user.js";

export type AuthenticatedRequest = Request & {
	session?: { user?: BetterAuthUserLike } | null;
	user?: BetterAuthUserLike | CurrentUserModel | null;
};

export const CurrentUser = createParamDecorator(
	(_data: unknown, context: ExecutionContext): CurrentUserModel => {
		const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
		const rawUser = request.user ?? request.session?.user;
		if (!rawUser) {
			throw new InternalServerErrorException(
				"Authenticated user context is unavailable.",
			);
		}
		return normalizeBetterAuthUser(rawUser);
	},
);
