import { useQueryClient } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { useEffect } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { Providers } from "./providers";

const sessionState = vi.hoisted(() => ({
	data: {
		user: { id: "user-a", name: "User A", email: "a@example.com" },
		session: { id: "session-a", token: "token-a" },
	} as {
		user: { id: string; name: string; email: string };
		session: { id: string; token: string };
	} | null,
	isPending: false,
}));

vi.mock("../lib/auth-client", () => ({
	authClient: {
		useSession: () => sessionState,
		signOut: vi.fn().mockResolvedValue({}),
	},
}));

afterEach(cleanup);

it("clears old private queries and creates a separate cache on account change and logout", () => {
	const clients: ReturnType<typeof useQueryClient>[] = [];
	function Probe() {
		const client = useQueryClient();
		useEffect(() => {
			clients.push(client);
		}, [client]);
		return <span>{client.getQueryData<string>(["private"]) || "empty"}</span>;
	}
	const view = render(
		<Providers>
			<Probe />
		</Providers>,
	);
	const first = clients[0];
	first?.setQueryData(["private"], "Account A board");
	sessionState.data = {
		user: { id: "user-b", name: "User B", email: "b@example.com" },
		session: { id: "session-b", token: "token-b" },
	};
	view.rerender(
		<Providers>
			<Probe />
		</Providers>,
	);
	expect(screen.getByText("empty")).toBeInTheDocument();
	expect(first?.getQueryData(["private"])).toBeUndefined();
	expect(clients[1]).not.toBe(first);
	const second = clients[1];
	second?.setQueryData(["private"], "Account B board");
	sessionState.data = null;
	view.rerender(
		<Providers>
			<Probe />
		</Providers>,
	);
	expect(second?.getQueryData(["private"])).toBeUndefined();
	expect(screen.getByText("empty")).toBeInTheDocument();
});
