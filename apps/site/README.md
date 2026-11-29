# NexPress official site

Run the public site locally from the workspace root.

```sh
pnpm --filter @nexpress/site dev --hostname 127.0.0.1 --port 3100
```

The English homepage and developer quickstart live at `/` and `/developers/`.
The guides use `/developers/site-build/`, `/developers/agent-gateway/`, `/developers/agent-studio/`,
`/developers/deployment/`, `/developers/community-operations/`, `/developers/shop-operations/`, `/developers/operator-recovery/`, and
`/developers/guardian-login-response/`. Prefix any route with `/ko` for the Korean edition.
Both languages share the same page components. Page copy and setup prompts
live in `src/lib/copy.ts` and `src/lib/quickstart.ts`. Each article in
`src/lib/guides/` contains both translations with the same section anchors.

The production build writes a static site to `apps/site/out/`. Set
`NP_OFFICIAL_SITE_URL` to the public HTTPS origin when building for publication.
The build uses it for canonical URLs, language alternates, and the sitemap.

```sh
pnpm --filter @nexpress/site build
pnpm --filter @nexpress/site typecheck
pnpm --filter @nexpress/site lint
```
