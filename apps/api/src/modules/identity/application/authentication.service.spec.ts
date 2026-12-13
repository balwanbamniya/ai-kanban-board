import { UnauthorizedException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { PlatformRole } from "../../../generated/prisma/enums.js";
import { AuthenticationService } from "./authentication.service.js";

describe("AuthenticationService", () => {
	const validSession = {
		session: {
			id: "session-1",
			userId: "00000000-0000-4000-8000-000000000001",
		},
		user: {
			id: "00000000-0000-4000-8000-000000000001",
			email: "user@example.com",
			name: "Kanban User",
			image: "https://example.com/avatar.png",
			platformRole: PlatformRole.USER,
		},
	};

	it("authenticates a bearer token via Better Auth session API", async () => {
		const getSession = vi.fn().mockResolvedValue(validSession);
		const service = new AuthenticationService({
			api: { getSession },
		} as never);

		await expect(service.authenticate("session-token")).resolves.toEqual({
			avatarUrl: "https://example.com/avatar.png",
			email: "user@example.com",
			id: "00000000-0000-4000-8000-000000000001",
			name: "Kanban User",
			platformRole: PlatformRole.USER,
		});
		const [{ headers }] = getSession.mock.calls[0] as [{ headers: Headers }];
		expect(headers.get("authorization")).toBe("Bearer session-token");
	});

	it("authenticates incoming Node headers and optional socket token", async () => {
		const getSession = vi.fn().mockResolvedValue(validSession);
		const service = new AuthenticationService({
			api: { getSession },
		} as never);

		await service.authenticateHeaders(
			{ cookie: "better-auth.session_token=abc" },
			"fallback-token",
		);
		const [{ headers }] = getSession.mock.calls[0] as [{ headers: Headers }];
		expect(headers.get("cookie")).toBe("better-auth.session_token=abc");
		expect(headers.get("authorization")).toBe("Bearer fallback-token");
	});

	it("rejects missing or invalid sessions with UnauthorizedException", async () => {
		const getSession = vi.fn().mockResolvedValue(null);
		const service = new AuthenticationService({
			api: { getSession },
		} as never);

		await expect(service.authenticate("bad-token")).rejects.toBeInstanceOf(
			UnauthorizedException,
		);
	});
});
