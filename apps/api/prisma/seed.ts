import "dotenv/config";
import { hashPassword } from "better-auth/crypto";
import { createPrismaAdapter } from "../src/database/prisma-client.js";
import { Prisma, PrismaClient } from "../src/generated/prisma/client.js";
import {
	AiOperationKind,
	AiRunStatus,
	BoardRole,
	InvitationStatus,
	PlatformRole,
	TaskPriority,
} from "../src/generated/prisma/enums.js";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
	throw new Error("DATABASE_URL is required to seed the database");
}

const prisma = new PrismaClient({
	adapter: createPrismaAdapter({
		connectionString: databaseUrl,
		connectionTimeoutMillis: 5000,
		max: 2,
	}),
});

const DEMO_PASSWORD = process.env.DEMO_USER_PASSWORD || "DemoPass123!";

const users = {
	olivia: {
		id: "00000000-0000-4000-8000-000000000001",
		accountId: "01000000-0000-4000-8000-000000000001",
		email: "olivia@demo.kanban",
		name: "Olivia Chen",
	},
	avery: {
		id: "00000000-0000-4000-8000-000000000002",
		accountId: "01000000-0000-4000-8000-000000000002",
		email: "avery@demo.kanban",
		name: "Avery Patel",
	},
	morgan: {
		id: "00000000-0000-4000-8000-000000000003",
		accountId: "01000000-0000-4000-8000-000000000003",
		email: "morgan@demo.kanban",
		name: "Morgan Lee",
	},
	val: {
		id: "00000000-0000-4000-8000-000000000004",
		accountId: "01000000-0000-4000-8000-000000000004",
		email: "val@demo.kanban",
		name: "Val Brooks",
	},
} as const;

const boards = {
	launch: "10000000-0000-4000-8000-000000000001",
	infra: "10000000-0000-4000-8000-000000000002",
	designArchived: "10000000-0000-4000-8000-000000000003",
} as const;

const cols = {
	launchBacklog: "20000000-0000-4000-8000-000000000001",
	launchInProgress: "20000000-0000-4000-8000-000000000002",
	launchInReview: "20000000-0000-4000-8000-000000000003",
	launchDone: "20000000-0000-4000-8000-000000000004",
	infraPlanned: "20000000-0000-4000-8000-000000000005",
	infraActive: "20000000-0000-4000-8000-000000000006",
	infraShipped: "20000000-0000-4000-8000-000000000007",
	designTodo: "20000000-0000-4000-8000-000000000008",
	designDone: "20000000-0000-4000-8000-000000000009",
} as const;

function daysFromNow(days: number): Date {
	const d = new Date();
	d.setUTCHours(17, 0, 0, 0);
	d.setUTCDate(d.getUTCDate() + days);
	return d;
}

async function seed(): Promise<void> {
	const passwordHash = await hashPassword(DEMO_PASSWORD);

	// 1. Users & Better Auth credential accounts
	for (const user of Object.values(users)) {
		await prisma.user.upsert({
			where: { id: user.id },
			update: {
				email: user.email,
				emailVerified: true,
				name: user.name,
				avatarUrl: null,
				platformRole: PlatformRole.USER,
				deletedAt: null,
			},
			create: {
				id: user.id,
				email: user.email,
				emailVerified: true,
				name: user.name,
				avatarUrl: null,
				platformRole: PlatformRole.USER,
			},
		});

		await prisma.account.upsert({
			where: { id: user.accountId },
			update: {
				accountId: user.id,
				providerId: "credential",
				userId: user.id,
				password: passwordHash,
			},
			create: {
				id: user.accountId,
				accountId: user.id,
				providerId: "credential",
				userId: user.id,
				password: passwordHash,
			},
		});
	}

	// 2. Boards
	const boardSpecs = [
		{
			id: boards.launch,
			ownerId: users.olivia.id,
			title: "Q4 Product Launch",
			description:
				"Coordinate engineering, design, and GTM readiness for the Q4 workspace release.",
			color: "#bf4f2b",
			archivedAt: null,
		},
		{
			id: boards.infra,
			ownerId: users.avery.id,
			title: "Platform Infrastructure",
			description:
				"Cloud Run scaling, Upstash Redis realtime tuning, and Neon PostgreSQL reliability.",
			color: "#2f6f5e",
			archivedAt: null,
		},
		{
			id: boards.designArchived,
			ownerId: users.olivia.id,
			title: "Design System Refresh",
			description:
				"Completed typography and warm editorial token migration (archived reference).",
			color: "#6366f1",
			archivedAt: daysFromNow(-14),
		},
	];

	for (const board of boardSpecs) {
		await prisma.board.upsert({
			where: { id: board.id },
			update: board,
			create: board,
		});
	}

	// 3. Board memberships
	const memberships: Array<{
		boardId: string;
		userId: string;
		role: BoardRole;
		invitedById: string;
	}> = [
		{
			boardId: boards.launch,
			userId: users.avery.id,
			role: BoardRole.ADMIN,
			invitedById: users.olivia.id,
		},
		{
			boardId: boards.launch,
			userId: users.morgan.id,
			role: BoardRole.MEMBER,
			invitedById: users.olivia.id,
		},
		{
			boardId: boards.launch,
			userId: users.val.id,
			role: BoardRole.VIEWER,
			invitedById: users.olivia.id,
		},
		{
			boardId: boards.infra,
			userId: users.olivia.id,
			role: BoardRole.MEMBER,
			invitedById: users.avery.id,
		},
		{
			boardId: boards.infra,
			userId: users.morgan.id,
			role: BoardRole.MEMBER,
			invitedById: users.avery.id,
		},
		{
			boardId: boards.designArchived,
			userId: users.val.id,
			role: BoardRole.MEMBER,
			invitedById: users.olivia.id,
		},
	];

	for (const m of memberships) {
		await prisma.boardMember.upsert({
			where: { boardId_userId: { boardId: m.boardId, userId: m.userId } },
			update: { role: m.role, invitedById: m.invitedById },
			create: m,
		});
	}

	// 4. Pending Board Invitation
	await prisma.boardInvitation.upsert({
		where: { id: "60000000-0000-4000-8000-000000000001" },
		update: {
			boardId: boards.launch,
			email: "new.hire@demo.kanban",
			requestedRole: BoardRole.MEMBER,
			status: InvitationStatus.PENDING,
			expiresAt: daysFromNow(7),
			invitedById: users.olivia.id,
			acceptedById: null,
			acceptedAt: null,
			tokenHash: "demo-seed-invitation-token-hash-001",
		},
		create: {
			id: "60000000-0000-4000-8000-000000000001",
			boardId: boards.launch,
			email: "new.hire@demo.kanban",
			requestedRole: BoardRole.MEMBER,
			tokenHash: "demo-seed-invitation-token-hash-001",
			status: InvitationStatus.PENDING,
			expiresAt: daysFromNow(7),
			invitedById: users.olivia.id,
		},
	});

	// 5. Columns
	const columnSpecs = [
		{
			id: cols.launchBacklog,
			boardId: boards.launch,
			title: "Backlog",
			sortKey: "a0",
			isCompleted: false,
		},
		{
			id: cols.launchInProgress,
			boardId: boards.launch,
			title: "In Progress",
			sortKey: "a1",
			isCompleted: false,
		},
		{
			id: cols.launchInReview,
			boardId: boards.launch,
			title: "In Review",
			sortKey: "a2",
			isCompleted: false,
		},
		{
			id: cols.launchDone,
			boardId: boards.launch,
			title: "Done",
			sortKey: "a3",
			isCompleted: true,
		},
		{
			id: cols.infraPlanned,
			boardId: boards.infra,
			title: "Planned",
			sortKey: "a0",
			isCompleted: false,
		},
		{
			id: cols.infraActive,
			boardId: boards.infra,
			title: "Active",
			sortKey: "a1",
			isCompleted: false,
		},
		{
			id: cols.infraShipped,
			boardId: boards.infra,
			title: "Shipped",
			sortKey: "a2",
			isCompleted: true,
		},
		{
			id: cols.designTodo,
			boardId: boards.designArchived,
			title: "To Do",
			sortKey: "a0",
			isCompleted: false,
		},
		{
			id: cols.designDone,
			boardId: boards.designArchived,
			title: "Done",
			sortKey: "a1",
			isCompleted: true,
		},
	];

	for (const column of columnSpecs) {
		await prisma.column.upsert({
			where: { id: column.id },
			update: column,
			create: column,
		});
	}

	// 6. Tasks (parents first so subtasks can reference parentTaskId)
	const parentTaskRealtimeId = "30000000-0000-4000-8000-000000000003";
	const parentTaskBillingId = "30000000-0000-4000-8000-000000000004";

	const taskSpecs = [
		// Q4 Product Launch — Backlog
		{
			id: "30000000-0000-4000-8000-000000000001",
			boardId: boards.launch,
			columnId: cols.launchBacklog,
			title: "Draft launch changelog and customer email",
			description:
				"Highlight real-time presence, AI board summaries, and simplified email sign-in.",
			priority: TaskPriority.MEDIUM,
			dueDate: daysFromNow(6),
			assigneeId: users.olivia.id,
			creatorId: users.olivia.id,
			parentTaskId: null,
			sortKey: "a0",
		},
		{
			id: "30000000-0000-4000-8000-000000000002",
			boardId: boards.launch,
			columnId: cols.launchBacklog,
			title: "Record 90-second product walkthrough video",
			description:
				"Show dragging cards across columns, live collaborator cursors, and AI task breakdown.",
			priority: TaskPriority.LOW,
			dueDate: daysFromNow(9),
			assigneeId: users.avery.id,
			creatorId: users.olivia.id,
			parentTaskId: null,
			sortKey: "a1",
		},
		// Q4 Product Launch — In Progress
		{
			id: parentTaskRealtimeId,
			boardId: boards.launch,
			columnId: cols.launchInProgress,
			title: "Stress-test Socket.IO presence with Upstash Redis",
			description:
				"Verify multi-tab join/leave events, cursor rate limiting, and graceful reconnects.",
			priority: TaskPriority.URGENT,
			dueDate: daysFromNow(0),
			assigneeId: users.morgan.id,
			creatorId: users.avery.id,
			parentTaskId: null,
			sortKey: "a0",
		},
		{
			id: parentTaskBillingId,
			boardId: boards.launch,
			columnId: cols.launchInProgress,
			title: "Finalize security & rate-limit checklist",
			description:
				"Confirm Better Auth cookie flags, CORS origins, and 1 MB payload caps on Cloud Run.",
			priority: TaskPriority.HIGH,
			dueDate: daysFromNow(-1),
			assigneeId: users.olivia.id,
			creatorId: users.olivia.id,
			parentTaskId: null,
			sortKey: "a1",
		},
		{
			id: "30000000-0000-4000-8000-000000000005",
			boardId: boards.launch,
			columnId: cols.launchInProgress,
			title: "Verify presence TTL expiry on abrupt disconnect",
			description:
				"Subtask: confirm stale sockets expire cleanly from Redis sorted sets.",
			priority: TaskPriority.MEDIUM,
			dueDate: daysFromNow(1),
			assigneeId: users.morgan.id,
			creatorId: users.avery.id,
			parentTaskId: parentTaskRealtimeId,
			sortKey: "a2",
		},
		// Q4 Product Launch — In Review
		{
			id: "30000000-0000-4000-8000-000000000006",
			boardId: boards.launch,
			columnId: cols.launchInReview,
			title: "Review AI prompt guardrails for board summaries",
			description:
				"Ensure untrusted board content is strictly treated as data and truncated boards are flagged.",
			priority: TaskPriority.HIGH,
			dueDate: daysFromNow(2),
			assigneeId: users.avery.id,
			creatorId: users.olivia.id,
			parentTaskId: null,
			sortKey: "a0",
		},
		{
			id: "30000000-0000-4000-8000-000000000007",
			boardId: boards.launch,
			columnId: cols.launchInReview,
			title: "Audit first-party cookie proxy on Cloud Run",
			description:
				"Subtask: verify SSR /dashboard stays signed in across reloads.",
			priority: TaskPriority.HIGH,
			dueDate: daysFromNow(2),
			assigneeId: users.olivia.id,
			creatorId: users.olivia.id,
			parentTaskId: parentTaskBillingId,
			sortKey: "a1",
		},
		// Q4 Product Launch — Done
		{
			id: "30000000-0000-4000-8000-000000000008",
			boardId: boards.launch,
			columnId: cols.launchDone,
			title: "Migrate authentication from Clerk to Better Auth",
			description:
				"Replaced external Clerk keys and webhooks with self-hosted Better Auth on PostgreSQL.",
			priority: TaskPriority.URGENT,
			dueDate: daysFromNow(-3),
			assigneeId: users.morgan.id,
			creatorId: users.olivia.id,
			parentTaskId: null,
			sortKey: "a0",
		},
		{
			id: "30000000-0000-4000-8000-000000000009",
			boardId: boards.launch,
			columnId: cols.launchDone,
			title: "Remove mandatory build-time VITE env variables",
			description:
				"Frontend container now builds once and reads API_ORIGIN at runtime.",
			priority: TaskPriority.HIGH,
			dueDate: daysFromNow(-2),
			assigneeId: users.avery.id,
			creatorId: users.olivia.id,
			parentTaskId: null,
			sortKey: "a1",
		},
		{
			id: "30000000-0000-4000-8000-000000000010",
			boardId: boards.launch,
			columnId: cols.launchDone,
			title: "Deploy API and Frontend to Cloud Run (Singapore)",
			description:
				"Automated Cloud Build triggers connected to main branch with health checks passing.",
			priority: TaskPriority.MEDIUM,
			dueDate: daysFromNow(-1),
			assigneeId: users.olivia.id,
			creatorId: users.avery.id,
			parentTaskId: null,
			sortKey: "a2",
		},
		// Platform Infrastructure
		{
			id: "30000000-0000-4000-8000-000000000011",
			boardId: boards.infra,
			columnId: cols.infraPlanned,
			title: "Add Cloud Monitoring uptime check on /health/ready",
			description:
				"Alert when PostgreSQL or Upstash Redis readiness fails for 2 consecutive minutes.",
			priority: TaskPriority.MEDIUM,
			dueDate: daysFromNow(4),
			assigneeId: users.avery.id,
			creatorId: users.avery.id,
			parentTaskId: null,
			sortKey: "a0",
		},
		{
			id: "30000000-0000-4000-8000-000000000012",
			boardId: boards.infra,
			columnId: cols.infraActive,
			title: "Tune Neon pool size and idle worker poll interval",
			description:
				"Keep idle polling at 15s with instant in-process nudge to minimize serverless compute wakeups.",
			priority: TaskPriority.HIGH,
			dueDate: daysFromNow(1),
			assigneeId: users.olivia.id,
			creatorId: users.avery.id,
			parentTaskId: null,
			sortKey: "a0",
		},
		{
			id: "30000000-0000-4000-8000-000000000013",
			boardId: boards.infra,
			columnId: cols.infraActive,
			title: "Enable Cloud Run session affinity for WebSockets",
			description:
				"Ensures Socket.IO polling-to-WebSocket upgrades land on the same revision instance.",
			priority: TaskPriority.HIGH,
			dueDate: daysFromNow(3),
			assigneeId: users.morgan.id,
			creatorId: users.avery.id,
			parentTaskId: null,
			sortKey: "a1",
		},
		{
			id: "30000000-0000-4000-8000-000000000014",
			boardId: boards.infra,
			columnId: cols.infraShipped,
			title: "Switch Upstash Redis connection to rediss:// TLS",
			description:
				"Configured exponential backoff reconnect strategy and verified PONG on Cloud Run.",
			priority: TaskPriority.URGENT,
			dueDate: daysFromNow(-1),
			assigneeId: users.avery.id,
			creatorId: users.avery.id,
			parentTaskId: null,
			sortKey: "a0",
		},
		// Design System Refresh (Archived)
		{
			id: "30000000-0000-4000-8000-000000000015",
			boardId: boards.designArchived,
			columnId: cols.designDone,
			title: "Standardize DM Sans & DM Serif Display typography",
			description: "Bundled self-hosted fontsource weights for crisp SSR.",
			priority: TaskPriority.MEDIUM,
			dueDate: daysFromNow(-20),
			assigneeId: users.olivia.id,
			creatorId: users.olivia.id,
			parentTaskId: null,
			sortKey: "a0",
		},
		{
			id: "30000000-0000-4000-8000-000000000016",
			boardId: boards.designArchived,
			columnId: cols.designDone,
			title: "Audit keyboard focus rings and contrast ratios",
			description: "Verified WCAG AA contrast across warm paper surfaces.",
			priority: TaskPriority.LOW,
			dueDate: daysFromNow(-16),
			assigneeId: users.olivia.id,
			creatorId: users.olivia.id,
			parentTaskId: null,
			sortKey: "a1",
		},
	];

	for (const task of taskSpecs) {
		await prisma.task.upsert({
			where: { id: task.id },
			update: task,
			create: task,
		});
	}

	// 7. Activity entries
	const activitySpecs = [
		{
			id: "40000000-0000-4000-8000-000000000001",
			boardId: boards.launch,
			actorId: users.olivia.id,
			eventName: "board.created",
			message: "Olivia Chen created Q4 Product Launch",
			payload: { boardId: boards.launch },
			requestId: "seed-activity-1",
		},
		{
			id: "40000000-0000-4000-8000-000000000002",
			boardId: boards.launch,
			actorId: users.morgan.id,
			eventName: "task.moved",
			message:
				"Morgan Lee moved 'Migrate authentication from Clerk to Better Auth' to Done",
			payload: { taskId: "30000000-0000-4000-8000-000000000008" },
			requestId: "seed-activity-2",
		},
		{
			id: "40000000-0000-4000-8000-000000000003",
			boardId: boards.launch,
			actorId: users.avery.id,
			eventName: "task.moved",
			message:
				"Avery Patel moved 'Review AI prompt guardrails for board summaries' to In Review",
			payload: { taskId: "30000000-0000-4000-8000-000000000006" },
			requestId: "seed-activity-3",
		},
		{
			id: "40000000-0000-4000-8000-000000000004",
			boardId: boards.launch,
			actorId: users.olivia.id,
			eventName: "member.invited",
			message: "Olivia Chen invited new.hire@demo.kanban as Member",
			payload: { email: "new.hire@demo.kanban" },
			requestId: "seed-activity-4",
		},
		{
			id: "40000000-0000-4000-8000-000000000005",
			boardId: boards.launch,
			actorId: users.olivia.id,
			eventName: "ai.run.succeeded",
			message: "AI board summary completed",
			payload: { operationKind: "BOARD_SUMMARY" },
			requestId: "seed-activity-5",
		},
		{
			id: "40000000-0000-4000-8000-000000000006",
			boardId: boards.infra,
			actorId: users.avery.id,
			eventName: "task.moved",
			message:
				"Avery Patel moved 'Switch Upstash Redis connection to rediss:// TLS' to Shipped",
			payload: { taskId: "30000000-0000-4000-8000-000000000014" },
			requestId: "seed-activity-6",
		},
	];

	for (const activity of activitySpecs) {
		await prisma.activity.upsert({
			where: { id: activity.id },
			update: activity,
			create: activity,
		});
	}

	// 8. AI Run history (matching exact Zod schemas in ai-schemas.ts)
	await prisma.aiRun.upsert({
		where: {
			boardId_idempotencyKey: {
				boardId: boards.launch,
				idempotencyKey: "seed-launch-summary-v1",
			},
		},
		update: {
			actorId: users.olivia.id,
			operationKind: AiOperationKind.BOARD_SUMMARY,
			provider: "openai",
			model: "gpt-5.4-mini",
			promptVersion: "v1",
			status: AiRunStatus.SUCCEEDED,
			input: { instructions: "Summarize launch readiness and top blockers." },
			output: {
				overview:
					"Core infrastructure, Better Auth migration, and Cloud Run deployment are complete. The remaining work focuses on Redis presence stress-testing, final security verification, and launch communications.",
				blockers: [
					"Security & rate-limit checklist is slightly overdue and needs sign-off before public launch.",
					"Socket.IO presence load testing with Upstash Redis is due today.",
				],
				nextActions: [
					"Complete Morgan's Upstash Redis presence stress-test and verify TTL cleanup.",
					"Finish Olivia's security checklist and cookie proxy review.",
					"Approve Avery's AI prompt guardrails review before drafting the launch email.",
				],
			},
			usage: Prisma.DbNull,
			latencyMs: 1420,
			errorMessage: null,
			startedAt: daysFromNow(-1),
			completedAt: daysFromNow(-1),
		},
		create: {
			boardId: boards.launch,
			actorId: users.olivia.id,
			operationKind: AiOperationKind.BOARD_SUMMARY,
			provider: "openai",
			model: "gpt-5.4-mini",
			promptVersion: "v1",
			status: AiRunStatus.SUCCEEDED,
			input: { instructions: "Summarize launch readiness and top blockers." },
			output: {
				overview:
					"Core infrastructure, Better Auth migration, and Cloud Run deployment are complete. The remaining work focuses on Redis presence stress-testing, final security verification, and launch communications.",
				blockers: [
					"Security & rate-limit checklist is slightly overdue and needs sign-off before public launch.",
					"Socket.IO presence load testing with Upstash Redis is due today.",
				],
				nextActions: [
					"Complete Morgan's Upstash Redis presence stress-test and verify TTL cleanup.",
					"Finish Olivia's security checklist and cookie proxy review.",
					"Approve Avery's AI prompt guardrails review before drafting the launch email.",
				],
			},
			latencyMs: 1420,
			idempotencyKey: "seed-launch-summary-v1",
			startedAt: daysFromNow(-1),
			completedAt: daysFromNow(-1),
		},
	});

	await prisma.aiRun.upsert({
		where: {
			boardId_idempotencyKey: {
				boardId: boards.launch,
				idempotencyKey: "seed-launch-tasks-v1",
			},
		},
		update: {
			actorId: users.avery.id,
			operationKind: AiOperationKind.TASK_GENERATION,
			provider: "openai",
			model: "gpt-5.4-mini",
			promptVersion: "v1",
			status: AiRunStatus.SUCCEEDED,
			input: {
				instructions: "Suggest post-launch observability and onboarding tasks.",
				count: 3,
			},
			output: {
				tasks: [
					{
						title: "Set up weekly Neon query latency digest",
						description:
							"Review top slow queries and verify index usage on tasks and activities.",
						priority: "MEDIUM",
					},
					{
						title: "Add guided empty-state checklist for new workspaces",
						description:
							"Help first-time users create their initial columns and invite a teammate.",
						priority: "HIGH",
					},
					{
						title: "Document Cloud Run rollback playbook",
						description:
							"Capture steps for shifting traffic to a previous revision if a deploy regresses.",
						priority: "LOW",
					},
				],
			},
			usage: Prisma.DbNull,
			latencyMs: 1850,
			errorMessage: null,
			startedAt: daysFromNow(-1),
			completedAt: daysFromNow(-1),
		},
		create: {
			boardId: boards.launch,
			actorId: users.avery.id,
			operationKind: AiOperationKind.TASK_GENERATION,
			provider: "openai",
			model: "gpt-5.4-mini",
			promptVersion: "v1",
			status: AiRunStatus.SUCCEEDED,
			input: {
				instructions: "Suggest post-launch observability and onboarding tasks.",
				count: 3,
			},
			output: {
				tasks: [
					{
						title: "Set up weekly Neon query latency digest",
						description:
							"Review top slow queries and verify index usage on tasks and activities.",
						priority: "MEDIUM",
					},
					{
						title: "Add guided empty-state checklist for new workspaces",
						description:
							"Help first-time users create their initial columns and invite a teammate.",
						priority: "HIGH",
					},
					{
						title: "Document Cloud Run rollback playbook",
						description:
							"Capture steps for shifting traffic to a previous revision if a deploy regresses.",
						priority: "LOW",
					},
				],
			},
			latencyMs: 1850,
			idempotencyKey: "seed-launch-tasks-v1",
			startedAt: daysFromNow(-1),
			completedAt: daysFromNow(-1),
		},
	});

	console.log("Seeded demo data successfully!");
	console.log("Demo accounts (password:", DEMO_PASSWORD, "):");
	for (const user of Object.values(users)) {
		console.log(`  - ${user.name} <${user.email}>`);
	}
}

try {
	await seed();
} finally {
	await prisma.$disconnect();
}
