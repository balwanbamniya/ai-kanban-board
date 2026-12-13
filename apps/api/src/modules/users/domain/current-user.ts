import { PlatformRole } from "../../../generated/prisma/enums.js";

export interface CurrentUser {
	avatarUrl?: string;
	email: string;
	id: string;
	name: string;
	platformRole: PlatformRole;
}

export interface BetterAuthUserLike {
	email: string;
	id: string;
	image?: string | null;
	avatarUrl?: string | null;
	name: string;
	platformRole?: string | null;
}

export function normalizeBetterAuthUser(user: BetterAuthUserLike): CurrentUser {
	const avatar = user.avatarUrl ?? user.image ?? undefined;
	const platformRole =
		user.platformRole === PlatformRole.PLATFORM_ADMIN
			? PlatformRole.PLATFORM_ADMIN
			: PlatformRole.USER;

	return {
		...(avatar ? { avatarUrl: avatar } : {}),
		email: user.email,
		id: user.id,
		name: user.name,
		platformRole,
	};
}
