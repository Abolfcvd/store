export async function onRequest(context) {
  const { request } = context;

  if (request.method === "OPTIONS") {
    return new Response(null, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
        "Access-Control-Allow-Headers": "*",
      },
    });
  }

  try {
    const target = new URL(request.url).searchParams.get("url");
    if (!target) {
      return context.next();
    }

    const parsed = new URL(target);
    if (!/^https?:$/i.test(parsed.protocol)) {
      return new Response("Invalid protocol", { status: 400 });
    }
    const h = parsed.hostname.toLowerCase();
    if (h === "localhost" || h === "127.0.0.1" || h.startsWith("192.168.") || h.startsWith("10.")) {
      return new Response("Private host blocked", { status: 403 });
    }

    const headers = new Headers();
    for (const [k, v] of request.headers.entries()) {
      const kl = k.toLowerCase();
      if (kl === "host" || kl.startsWith("cf-") || kl.startsWith("x-forwarded-") || kl === "x-real-ip") {
        continue;
      }
      headers.set(k, v);
    }

    const hasBody = request.method !== "GET" && request.method !== "HEAD";
    const body = hasBody ? await request.arrayBuffer() : undefined;

    const resp = await fetch(target, {
      method: request.method,
      headers,
      body,
      redirect: "follow",
    });

    const outHeaders = new Headers(resp.headers);
    outHeaders.set("Access-Control-Allow-Origin", "*");
    return new Response(resp.body, {
      status: resp.status,
      statusText: resp.statusText,
      headers: outHeaders,
    });
  } catch (e) {
    return new Response("Proxy Error: " + (e?.message || String(e)), { status: 502 });
  }
}
