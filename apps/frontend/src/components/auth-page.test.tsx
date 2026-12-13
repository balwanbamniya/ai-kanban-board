import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { renderPage } from "../test/render";
import { AuthPage } from "./auth-page";

const authMocks = vi.hoisted(() => ({
	signInEmail: vi.fn().mockResolvedValue({ data: { user: { id: "u1" } } }),
	signUpEmail: vi.fn().mockResolvedValue({ data: { user: { id: "u1" } } }),
}));

vi.mock("../lib/auth-client", () => ({
	authClient: {
		signIn: { email: authMocks.signInEmail },
		signUp: { email: authMocks.signUpEmail },
	},
}));

afterEach(() => {
	cleanup();
	vi.clearAllMocks();
});

it("renders the email/password login form and submits via Better Auth", async () => {
	renderPage(<AuthPage mode="login" />);
	expect(
		await screen.findByRole("link", { name: "Back to home" }),
	).toHaveAttribute("href", "/");

	fireEvent.change(screen.getByLabelText("Email"), {
		target: { value: "alex@example.com" },
	});
	fireEvent.change(screen.getByLabelText("Password"), {
		target: { value: "Password123!" },
	});
	fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

	await waitFor(() =>
		expect(authMocks.signInEmail).toHaveBeenCalledWith({
			email: "alex@example.com",
			password: "Password123!",
		}),
	);
});

it("renders the registration form with name, email, and password", async () => {
	renderPage(<AuthPage mode="register" />);
	fireEvent.change(await screen.findByLabelText("Name"), {
		target: { value: "Alex Rivera" },
	});
	fireEvent.change(screen.getByLabelText("Email"), {
		target: { value: "alex@example.com" },
	});
	fireEvent.change(screen.getByLabelText("Password"), {
		target: { value: "Password123!" },
	});
	fireEvent.click(screen.getByRole("button", { name: "Create account" }));

	await waitFor(() =>
		expect(authMocks.signUpEmail).toHaveBeenCalledWith({
			name: "Alex Rivera",
			email: "alex@example.com",
			password: "Password123!",
		}),
	);
});
