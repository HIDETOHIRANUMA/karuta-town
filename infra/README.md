# Deploying Karuta Town on AWS

Karuta Town is one Amplify Gen 3 app with its own backend and nothing beside it: no bucket, no voice
service, no queue. Amplify never bills on its Basic plan, and the app's logs (0.3 MB on a day full
of deploys) stay far below the 5 GB a month CloudWatch takes for free. What is left to do by hand is
one narrow role per environment and one secret.

| File | What it is |
|---|---|
| [`iam/trust-policy.json`](iam/trust-policy.json) | Lets Amplify Gen 3 assume the role, for this account, this app and one environment only. |
| [`iam/runtime-policy.json`](iam/runtime-policy.json) | Write the build and runtime logs, refresh the app's own cache, connect to the app's own backend. Nothing else. |

`aws amplifygen3 create` would make a role with `PowerUserAccess` for each environment. The app never
needs that, so it gets these instead.

## Steps

Replace `<account>`, `<region>`, `<app>` (for example `karuta-town`) and `<env>` (`preview`, then
`production`) in the two files.

```bash
# 1. One role per environment.
aws iam create-role --role-name <app>-preview-amplify \
  --assume-role-policy-document file://infra/iam/trust-policy.json
aws iam put-role-policy --role-name <app>-preview-amplify --policy-name karuta-town \
  --policy-document file://infra/iam/runtime-policy.json
# ...and the same two commands for production, with <env> = production in both files.

# 2. The app, in the default "scoped" permissions mode, using those roles.
aws amplifygen3 create --name <app>
aws amplifygen3 env edit --env preview --role-arn arn:aws:iam::<account>:role/<app>-preview-amplify
aws amplifygen3 env edit --env production --role-arn arn:aws:iam::<account>:role/<app>-production-amplify

# 3. One secret, generated once per environment and never committed.
openssl rand -hex 32 | tr -d '\n' | aws amplifygen3 var set KT_SEAT_SECRET --secret -e preview
openssl rand -hex 32 | tr -d '\n' | aws amplifygen3 var set KT_SEAT_SECRET --secret -e production

# 4. Deploy: preview first, then production.
aws amplifygen3 deploy -e preview
aws amplifygen3 deploy -e production
```

A deploy uploads the source, applies the new files in `migrations/`, fetches the voice
(`npm run voice:fetch`, every file pinned and checked) and builds. It takes about a minute.

The unused `PowerUserAccess` roles that `create` made can be deleted once
`aws amplifygen3 env get -e <env> --output json` shows the new role under `EnvironmentRoleArn`.

## What fits in the free plan

| Allowance a month (Basic plan) | What uses it here |
|---|---|
| 5 hours of active CPU, builds included | Voicing a card for the first time, one to six seconds. The app stops itself at 2.5 hours and lets the visitor's device read instead. A build is under a minute. |
| 400 GB-hours of compute memory | A server instance stays up for five or six minutes after its last request. The front pages and every clip already played come from the edge. Loading a front page starts no server. The first move, touch, scroll or key press on it does, so that the server and the database are up when somebody taps the button. |
| 100 backend capacity unit hours and 1 GB of database, for each backend | Awake, the smallest backend uses half a unit, so this is 200 hours of open decks. It sleeps after five minutes without a request, and a deck nobody touches for ten minutes stops asking. Photos stop at 1,000. |

Read from the [pricing page](https://aws.amazon.com/amplify/pricing/) on 28 December 2026. Preview
and production share one backend's allowance. `aws amplifygen3 app get --app <app>` shows
`BCU-hours this month`, about an hour late.

## Three things to know

- **The server files come to about 214 MB, and Amplify's build stops above 250 MB.** Most of it is
  the voice: two models, ONNX Runtime and the dictionaries of both languages.
  [`next.config.ts`](../next.config.ts) lists what to pack, because tracing alone misses the
  runtime's shared library, picks up binaries for other systems and adds 37 MB of image library that
  no page here uses. CI runs the same build for x64, where the files come to about 235 MB, so a
  build that grows too big fails there first.
- **Calls the server signs have a subject.** On the deployed backend `auth.uid()` is the role's ARN
  for them, not null. A rule that means "not a signed-in user" has to ask
  `current_user = 'service_role'`. Ours didn't at first, and the sandbox stopped at three cards. The
  database tests now sign in the same way.
- **An unused free-plan backend pauses after seven days**, so something has to visit.

## The daily visit

[`.github/workflows/keepalive.yml`](../.github/workflows/keepalive.yml) calls `/api/cleanup` once a
day. That uses the database, so it never sits idle for a week, and clears what is due: try-it decks
older than three days with their photos and guest accounts, clips nobody has asked for in a month or
two, and the counts of the day before. It needs no secret and no AWS credentials, because the route
does only what is due anyway, and 40 times a day at most. Put your own site's address in the file.
