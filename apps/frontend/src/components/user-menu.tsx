import { Link, useNavigate } from "@tanstack/react-router";
import { LogOut, Settings } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useIdentity } from "./providers";

function initials(name?: string | null, email?: string | null): string {
	const source = (name || email || "U").trim();
	const parts = source.split(/\s+/).filter(Boolean);
	if (parts.length >= 2) {
		return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
	}
	return source.slice(0, 2).toUpperCase();
}

export function UserMenu() {
	const { user, signOut } = useIdentity();
	const navigate = useNavigate();
	const [open, setOpen] = useState(false);
	const [busy, setBusy] = useState(false);
	const containerRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (!open) return;
		function onPointerDown(event: MouseEvent) {
			if (
				containerRef.current &&
				!containerRef.current.contains(event.target as Node)
			) {
				setOpen(false);
			}
		}
		function onKeyDown(event: KeyboardEvent) {
			if (event.key === "Escape") setOpen(false);
		}
		document.addEventListener("mousedown", onPointerDown);
		document.addEventListener("keydown", onKeyDown);
		return () => {
			document.removeEventListener("mousedown", onPointerDown);
			document.removeEventListener("keydown", onKeyDown);
		};
	}, [open]);

	async function handleSignOut() {
		setBusy(true);
		try {
			await signOut();
			setOpen(false);
			void navigate({ to: "/" });
		} finally {
			setBusy(false);
		}
	}

	return (
		<div className="user-menu" ref={containerRef}>
			<button
				type="button"
				className="user-menu-trigger"
				aria-label="Account menu"
				aria-expanded={open}
				aria-haspopup="menu"
				onClick={() => setOpen((prev) => !prev)}
			>
				{initials(user?.name, user?.email)}
			</button>
			{open && (
				<div className="user-menu-popover" role="menu">
					<div className="user-menu-profile">
						<strong>{user?.name || "Signed in"}</strong>
						{user?.email && <span>{user.email}</span>}
					</div>
					<Link
						to="/settings"
						className="user-menu-item"
						role="menuitem"
						onClick={() => setOpen(false)}
					>
						<Settings size={15} />
						Account settings
					</Link>
					<button
						type="button"
						className="user-menu-item user-menu-signout"
						role="menuitem"
						disabled={busy}
						onClick={() => void handleSignOut()}
					>
						<LogOut size={15} />
						{busy ? "Signing out…" : "Sign out"}
					</button>
				</div>
			)}
		</div>
	);
}
