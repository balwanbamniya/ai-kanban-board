import { createFileRoute } from "@tanstack/react-router";

function getApiOrigin(): string {
	return (process.env.API_ORIGIN || "http://localhost:3001").replace(/\/$/, "");
}

async function proxyToApi({
	request,
}: {
	request: Request;
}): Promise<Response> {
	const incomingUrl = new URL(request.url);
	const targetUrl = `${getApiOrigin()}${incomingUrl.pathname}${incomingUrl.search}`;

	const headers = new Headers();
	for (const name of [
		"accept",
		"authorization",
		"content-type",
		"cookie",
		"origin",
		"x-request-id",
	]) {
		const value = request.headers.get(name);
		if (value) headers.set(name, value);
	}

	const hasBody = !["GET", "HEAD"].includes(request.method.toUpperCase());
	const body = hasBody ? await request.arrayBuffer() : undefined;

	let upstream: Response;
	try {
		upstream = await fetch(targetUrl, {
			method: request.method,
			headers,
			body,
			redirect: "manual",
		});
	} catch {
		return Response.json(
			{ detail: "Upstream API is unavailable." },
			{ status: 502 },
		);
	}

	const responseHeaders = new Headers();
	for (const name of [
		"cache-control",
		"content-type",
		"location",
		"x-request-id",
	]) {
		const value = upstream.headers.get(name);
		if (value) responseHeaders.set(name, value);
	}
	const setCookies = upstream.headers.getSetCookie?.() ?? [];
	for (const cookie of setCookies) {
		responseHeaders.append("set-cookie", cookie);
	}

	return new Response(upstream.body, {
		status: upstream.status,
		statusText: upstream.statusText,
		headers: responseHeaders,
	});
}

export const Route = createFileRoute("/api/$")({
	server: {
		handlers: {
			GET: proxyToApi,
			POST: proxyToApi,
			PUT: proxyToApi,
			PATCH: proxyToApi,
			DELETE: proxyToApi,
			OPTIONS: proxyToApi,
		},
	},
});
