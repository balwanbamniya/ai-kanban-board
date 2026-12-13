import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";

function getApiOrigin(): string {
	return (process.env.API_ORIGIN || "http://localhost:3001").replace(/\/$/, "");
}

export function safeDestination(value: unknown): string {
	if (
		typeof value !== "string" ||
		!value.startsWith("/") ||
		value.startsWith("//") ||
		value.includes("\\")
	)
		return "/dashboard";
	const url = new URL(value, "https://local.invalid");
	if (
		![
			"/dashboard",
			"/my-tasks",
			"/calendar",
			"/team",
			"/settings",
			"/invite",
		].includes(url.pathname) &&
		!/^\/board\/[0-9a-f-]{36}$/i.test(url.pathname)
	)
		return "/dashboard";
	const keys = url.pathname.startsWith("/board/")
		? ["taskId"]
		: ["/calendar", "/my-tasks"].includes(url.pathname)
			? ["taskId", "taskBoardId"]
			: url.pathname === "/team"
				? ["boardId"]
				: [];
	const query = new URLSearchParams();
	for (const key of keys) {
		const id = url.searchParams.get(key);
		if (
			id &&
			/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
				id,
			)
		)
			query.set(key, id);
	}
	return url.pathname + (query.size ? `?${query}` : "");
}

export const getRuntimeConfig = createServerFn({ method: "GET" }).handler(
	async () => ({
		apiOrigin: getApiOrigin(),
	}),
);

export const getSession = createServerFn({ method: "GET" }).handler(
	async () => {
		const cookie = getRequestHeader("cookie");
		if (!cookie) return { userId: null };
		try {
			const response = await fetch(`${getApiOrigin()}/api/auth/get-session`, {
				headers: { cookie },
				cache: "no-store",
			});
			if (!response.ok) return { userId: null };
			const data = (await response.json()) as {
				user?: { id?: string };
			} | null;
			return { userId: data?.user?.id ?? null };
		} catch {
			return { userId: null };
		}
	},
);
