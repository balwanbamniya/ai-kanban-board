import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Check, Sparkles } from "lucide-react";
import { type FormEvent, useState } from "react";
import { safeDestination } from "../lib/auth";
import { authClient } from "../lib/auth-client";
import { Brand, Button } from "./ui";

export function AuthPage({ mode }: { mode: "login" | "register" }) {
	const login = mode === "login";
	const destination = safeDestination(useLocation().search.redirect);
	const navigate = useNavigate();
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [pending, setPending] = useState(false);

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError(null);
		const trimmedEmail = email.trim();
		const trimmedName = name.trim();
		if (!login && trimmedName.length < 1) {
			setError("Please enter your name.");
			return;
		}
		if (!trimmedEmail) {
			setError("Please enter your email address.");
			return;
		}
		if (password.length < 8) {
			setError("Password must be at least 8 characters.");
			return;
		}

		setPending(true);
		try {
			const result = login
				? await authClient.signIn.email({
						email: trimmedEmail,
						password,
					})
				: await authClient.signUp.email({
						name: trimmedName,
						email: trimmedEmail,
						password,
					});

			if (result.error) {
				setError(
					result.error.message ||
						(login
							? "Invalid email or password."
							: "Could not create your account."),
				);
				return;
			}

			void navigate({ href: destination });
		} catch {
			setError("Unable to reach the authentication server. Please try again.");
		} finally {
			setPending(false);
		}
	}

	return (
		<main id="main-content" className="auth-layout">
			<aside className="auth-editorial">
				<Brand />
				<div className="auth-story">
					<span className="eyebrow">A LITTLE STRUCTURE. MORE POSSIBILITY.</span>
					<h1>
						{login ? (
							<>
								Welcome back <br />
								to your next <br />
								<em>good idea.</em>
							</>
						) : (
							<>
								Big things <br />
								start with <br />
								<em>a little clarity.</em>
							</>
						)}
					</h1>
					<p>
						Your tasks, your people, your next chapter.
						<br />
						All with a little more room to breathe.
					</p>
					<div className="auth-note">
						<span>
							<Sparkles size={20} />
						</span>
						<div>
							<strong>Make space for what matters.</strong>
							<p>One thoughtful step at a time.</p>
						</div>
						<Check size={18} />
					</div>
				</div>
				<span className="auth-bottom">
					AI KANBAN BOARD <span>THINK IT. PLAN IT. MOVE IT.</span>
				</span>
				<span className="auth-decoration" aria-hidden="true">
					✳
				</span>
			</aside>
			<section
				className="auth-form-panel"
				aria-label={login ? "Sign in" : "Create account"}
			>
				<Link to="/" className="back-link">
					<ArrowLeft size={16} />
					Back to home
				</Link>
				<div className="auth-form-wrap">
					<span className="eyebrow">
						{login ? "PICK UP WHERE YOU LEFT OFF" : "YOUR NEXT CHAPTER"}
					</span>
					<h2>{login ? "A fresh start, again." : "Let’s make it happen."}</h2>
					<p className="auth-intro">
						{login
							? "Sign in to find your workspace, just as you left it."
							: "Create your account. Give your ideas a place to grow."}
					</p>
					<form
						className="auth-card auth-form"
						onSubmit={handleSubmit}
						noValidate
					>
						{!login && (
							<label className="field">
								Name
								<input
									type="text"
									name="name"
									autoComplete="name"
									required
									value={name}
									onChange={(e) => setName(e.target.value)}
									placeholder="Alex Rivera"
									disabled={pending}
								/>
							</label>
						)}
						<label className="field">
							Email
							<input
								type="email"
								name="email"
								autoComplete="email"
								required
								value={email}
								onChange={(e) => setEmail(e.target.value)}
								placeholder="you@example.com"
								disabled={pending}
							/>
						</label>
						<label className="field">
							Password
							<input
								type="password"
								name="password"
								autoComplete={login ? "current-password" : "new-password"}
								required
								minLength={8}
								value={password}
								onChange={(e) => setPassword(e.target.value)}
								placeholder="At least 8 characters"
								disabled={pending}
							/>
						</label>
						{error && (
							<div className="error-notice" role="alert">
								{error}
							</div>
						)}
						<Button type="submit" className="auth-primary" disabled={pending}>
							{pending
								? login
									? "Signing in…"
									: "Creating account…"
								: login
									? "Sign in"
									: "Create account"}
						</Button>
					</form>
					<p className="auth-alternative">
						{login ? "New around here?" : "Already have an account?"}{" "}
						<Link
							to={login ? "/register" : "/login"}
							search={{ redirect: destination }}
						>
							{login ? "Create an account" : "Welcome back"}{" "}
							<span aria-hidden="true">↗</span>
						</Link>
					</p>
				</div>
				<p className="auth-form-footer">A calmer place to do your best work.</p>
			</section>
		</main>
	);
}
