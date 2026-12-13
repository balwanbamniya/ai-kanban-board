import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	createContext,
	type ReactNode,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
import { authClient } from "../lib/auth-client";

export interface SessionUser {
	id: string;
	name: string;
	email: string;
	image?: string | null;
}

export interface Identity {
	isLoaded: boolean;
	userId: string | null;
	sessionToken: string | null;
	user: SessionUser | null;
	apiOrigin: string;
	signOut: () => Promise<void>;
}

const IdentityContext = createContext<Identity>({
	isLoaded: true,
	userId: null,
	sessionToken: null,
	user: null,
	apiOrigin: "http://localhost:3001",
	signOut: async () => {},
});

export function useIdentity() {
	return useContext(IdentityContext);
}

function QueryScope({ children }: { children: ReactNode }) {
	const [client] = useState(
		() =>
			new QueryClient({
				defaultOptions: {
					queries: { retry: false, staleTime: 30_000 },
					mutations: { retry: false },
				},
			}),
	);
	useEffect(
		() => () => {
			client.clear();
		},
		[client],
	);
	return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

export function Providers({
	children,
	apiOrigin = "http://localhost:3001",
}: {
	children: ReactNode;
	apiOrigin?: string;
}) {
	const { data, isPending } = authClient.useSession();
	const userId = data?.user?.id ?? null;
	const sessionId = data?.session?.id ?? null;
	const sessionToken = data?.session?.token ?? null;
	const rawUser = data?.user;
	const userName = rawUser?.name ?? null;
	const userEmail = rawUser?.email ?? null;
	const userImage = rawUser?.image ?? null;

	const identity = useMemo<Identity>(
		() => ({
			isLoaded: !isPending,
			userId,
			sessionToken,
			user:
				userId && userName && userEmail
					? {
							id: userId,
							name: userName,
							email: userEmail,
							image: userImage,
						}
					: null,
			apiOrigin,
			signOut: async () => {
				await authClient.signOut();
			},
		}),
		[
			isPending,
			userId,
			sessionToken,
			userName,
			userEmail,
			userImage,
			apiOrigin,
		],
	);

	return (
		<IdentityContext.Provider value={identity}>
			<QueryScope key={`${userId ?? "guest"}:${sessionId ?? "none"}`}>
				{children}
			</QueryScope>
		</IdentityContext.Provider>
	);
}
