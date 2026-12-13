import { useNavigate } from "@tanstack/react-router";
import { type FormEvent, useEffect, useState } from "react";
import { authClient } from "../../lib/auth-client";
import { usePreferences } from "../../lib/preferences";
import { useIdentity } from "../providers";
import { Button } from "../ui";
import { AppShell } from "./app-shell";

export function SettingsPage() {
	const { preferences, update } = usePreferences();
	const { user, signOut } = useIdentity();
	const navigate = useNavigate();

	const [name, setName] = useState(user?.name ?? "");
	const [profileStatus, setProfileStatus] = useState<string | null>(null);
	const [profileError, setProfileError] = useState<string | null>(null);
	const [savingProfile, setSavingProfile] = useState(false);

	const [currentPassword, setCurrentPassword] = useState("");
	const [newPassword, setNewPassword] = useState("");
	const [passwordStatus, setPasswordStatus] = useState<string | null>(null);
	const [passwordError, setPasswordError] = useState<string | null>(null);
	const [savingPassword, setSavingPassword] = useState(false);

	useEffect(() => {
		if (user?.name) setName(user.name);
	}, [user?.name]);

	async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setProfileStatus(null);
		setProfileError(null);
		const trimmed = name.trim();
		if (!trimmed) {
			setProfileError("Display name cannot be empty.");
			return;
		}
		setSavingProfile(true);
		try {
			const res = await authClient.updateUser({ name: trimmed });
			if (res.error) {
				setProfileError(res.error.message || "Could not update profile.");
			} else {
				setProfileStatus("Profile updated.");
			}
		} catch {
			setProfileError("Could not reach the server.");
		} finally {
			setSavingProfile(false);
		}
	}

	async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setPasswordStatus(null);
		setPasswordError(null);
		if (newPassword.length < 8) {
			setPasswordError("New password must be at least 8 characters.");
			return;
		}
		setSavingPassword(true);
		try {
			const res = await authClient.changePassword({
				currentPassword,
				newPassword,
				revokeOtherSessions: true,
			});
			if (res.error) {
				setPasswordError(res.error.message || "Could not change password.");
			} else {
				setCurrentPassword("");
				setNewPassword("");
				setPasswordStatus("Password updated.");
			}
		} catch {
			setPasswordError("Could not reach the server.");
		} finally {
			setSavingPassword(false);
		}
	}

	return (
		<AppShell>
			<div className="workspace-page-heading">
				<div>
					<span className="eyebrow">MAKE YOURSELF AT HOME</span>
					<h1>A workspace that fits.</h1>
					<p>Your account and a few thoughtful preferences.</p>
				</div>
			</div>
			<section className="surface">
				<h2>Display preferences</h2>
				<p className="form-note">
					Saved for your account in this browser only.
				</p>
				<div className="form-row">
					<label className="field grow">
						Density
						<select
							value={preferences.density}
							onChange={(e) =>
								update({
									...preferences,
									density:
										e.target.value === "compact" ? "compact" : "comfortable",
								})
							}
						>
							<option value="comfortable">Comfortable</option>
							<option value="compact">Compact</option>
						</select>
					</label>
					<label className="field grow">
						Week starts on
						<select
							value={preferences.weekStart}
							onChange={(e) =>
								update({
									...preferences,
									weekStart: e.target.value === "sunday" ? "sunday" : "monday",
								})
							}
						>
							<option value="monday">Monday</option>
							<option value="sunday">Sunday</option>
						</select>
					</label>
				</div>
				<label className="check-label">
					<input
						type="checkbox"
						checked={preferences.cursors}
						onChange={(e) =>
							update({ ...preferences, cursors: e.target.checked })
						}
					/>
					Show collaborator cursors
				</label>
			</section>
			<section className="surface account-settings">
				<h2>Account and security</h2>
				{user?.email && <p className="form-note">Signed in as {user.email}.</p>}
				<form className="auth-form" onSubmit={handleProfileSubmit}>
					<label className="field">
						Display name
						<input
							type="text"
							value={name}
							onChange={(e) => setName(e.target.value)}
							disabled={savingProfile}
						/>
					</label>
					{profileError && (
						<div className="error-notice" role="alert">
							{profileError}
						</div>
					)}
					{profileStatus && (
						<p className="form-note" role="status">
							{profileStatus}
						</p>
					)}
					<div>
						<Button type="submit" disabled={savingProfile}>
							{savingProfile ? "Saving…" : "Update name"}
						</Button>
					</div>
				</form>
				<form className="auth-form" onSubmit={handlePasswordSubmit}>
					<label className="field">
						Current password
						<input
							type="password"
							autoComplete="current-password"
							value={currentPassword}
							onChange={(e) => setCurrentPassword(e.target.value)}
							disabled={savingPassword}
						/>
					</label>
					<label className="field">
						New password
						<input
							type="password"
							autoComplete="new-password"
							minLength={8}
							value={newPassword}
							onChange={(e) => setNewPassword(e.target.value)}
							disabled={savingPassword}
						/>
					</label>
					{passwordError && (
						<div className="error-notice" role="alert">
							{passwordError}
						</div>
					)}
					{passwordStatus && (
						<p className="form-note" role="status">
							{passwordStatus}
						</p>
					)}
					<div className="form-row">
						<Button type="submit" disabled={savingPassword}>
							{savingPassword ? "Updating…" : "Change password"}
						</Button>
						<Button
							type="button"
							className="button-secondary"
							onClick={async () => {
								await signOut();
								void navigate({ to: "/" });
							}}
						>
							Sign out
						</Button>
					</div>
				</form>
			</section>
		</AppShell>
	);
}
