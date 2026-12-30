---
title: "Scaling Langflow on Kubernetes: what changes in 1.10"
date: 2026-12-29
summary: "Why adding replicas didn't work on older Langflow, and how the Redis job queue, preload and bundle separation change running it on Kubernetes."
tags: [langflow, kubernetes, ai-agents]
published: true
---

Langflow makes it easy to build an AI agent or a RAG pipeline: you drag components onto a canvas, wire them up and run the flow. Running that same flow for many people at once is a different problem. Here is what I've learned running Langflow on Kubernetes, and what changes in Langflow 1.10.

## Why more replicas didn't help

My first instinct was the usual one: put Langflow behind a Service and raise the replica count. On older versions (I was on 1.7.x at the time), that broke flow runs in confusing ways.

The reason is the job queue. By default Langflow uses an in-memory `asyncio` queue, which keeps the state of each flow build inside the process that started it. The browser starts a build on one pod, then polls for its events. If the next request lands on a different pod, that pod has never heard of the build. With one replica everything looks fine. With three, runs stall or fail at random.

The workarounds were all unsatisfying: sticky sessions at the ingress, or one large pod with more workers and no real redundancy.

## What 1.10 changes: a shared job queue

Langflow 1.10 adds a Redis-backed job queue, so build events can be shared across workers and replicas. Every pod needs the same settings:

```yaml
env:
  - name: LANGFLOW_WORKERS
    value: "4"
  - name: LANGFLOW_JOB_QUEUE_TYPE
    value: "redis"
  - name: LANGFLOW_REDIS_QUEUE_URL
    valueFrom:
      secretKeyRef:
        name: langflow-redis
        key: queue-url   # e.g. redis://:password@redis:6379/1
  - name: LANGFLOW_DATABASE_URL
    valueFrom:
      secretKeyRef:
        name: langflow-db
        key: url         # PostgreSQL, shared by every pod
```

A few things that are easy to get wrong:

- **Same queue type everywhere.** Mixing `asyncio` and `redis` pods isn't supported, so roll the change out to all replicas together.
- **Separate Redis databases.** The cache uses Redis database 0 by default and the job queue uses database 1. Keep them apart or their keys collide.
- **Use the full URL.** `LANGFLOW_REDIS_QUEUE_URL` is the setting that handles passwords and TLS. The separate host and port settings make plain, unauthenticated connections.
- **Redis 6 or later**, reachable from every pod.
- **A shared database.** Flows live in the database, so every replica has to point at the same PostgreSQL instance rather than its own SQLite file.

## Memory: preload and worker recycling

The other thing that made scaling expensive was memory. Each Gunicorn worker used to load its own copy of every heavy dependency. Langflow's own benchmark with 30 workers went from about 20.5 GB on 1.8.3 to about 2.1 GB on 1.10, a reduction of roughly 90%.

Two settings matter here:

- `LANGFLOW_GUNICORN_PRELOAD=true` does the heavy setup once in the Gunicorn master before the workers fork, so the workers share that memory. It's off by default and still marked experimental, so test it before relying on it.
- `GUNICORN_CMD_ARGS="--max-requests 250 --max-requests-jitter 50"` recycles workers after a number of requests, which keeps slow leaks from building up. The jitter stops every worker from restarting at the same moment.

In practice this changes how I size pods. Fewer, larger pods with several workers each now make sense again, and the replica count is about availability rather than working around memory.

## Bundle separation is coming

Langflow is moving components out of the core package into standalone bundles that are versioned as their own pip packages. 1.10 ships the first few, such as `lfx-arxiv` and `lfx-docling`, and the docs flag this as an upcoming breaking change.

If you build your own Langflow image, it's worth starting now: list the bundles your flows use, install them explicitly in the Dockerfile and pin their versions. Then an upgrade won't quietly drop a component a production flow depends on.

## A side note: stateful MCP servers

Agents often call tools over MCP, and some MCP servers hold state. A browser-automation server such as Playwright MCP keeps a live browser session for each client. Scale it to several pods and the same problem comes back: the second call of a session lands on a pod that doesn't have that browser.

MCP's Streamable HTTP transport sends an `Mcp-Session-Id` header on every request after the first, so you can route on it. With Istio, a consistent-hash rule keeps each session on one pod:

```yaml
apiVersion: networking.istio.io/v1
kind: DestinationRule
metadata:
  name: playwright-mcp
spec:
  host: playwright-mcp
  trafficPolicy:
    loadBalancer:
      consistentHash:
        httpHeaderName: Mcp-Session-Id
```

Consistent hashing isn't a guarantee. When a pod is added or removed, some sessions move. For a browser session that only lives for one agent run, that has been an acceptable trade.

## Checklist

- Run PostgreSQL, not SQLite, once you have more than one replica.
- Turn on the Redis job queue on every pod, with its own Redis database.
- Try preload and worker recycling, and watch memory over a few days before cutting pod sizes.
- Pin the component bundles your flows use.
- Route stateful MCP servers by session.

Sources:

- [Langflow's multi-worker deployment guide](https://docs.langflow.org/deployment-multi-worker)
- [Langflow 1.10 release notes](https://docs.langflow.org/1.10.0/release-notes)
- ["Scaling Langflow" on the Langflow blog](https://www.langflow.org/blog/scaling-langflow/)
- [MCP Streamable HTTP transport specification](https://modelcontextprotocol.io/specification/latest/basic/transports/streamable-http)
- [Istio's DestinationRule reference](https://istio.io/latest/docs/reference/config/networking/destination-rule/)
