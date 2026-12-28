# Built with the Agent Toolkit for AWS

The [Agent Toolkit for AWS](https://docs.aws.amazon.com/agent-toolkit/latest/userguide/skills.html)
(the competition rules call it the AWS Agent Toolkit) publishes skills: instructions and reference
pages that a coding agent loads for an AWS task.
Karuta Town was built with the toolkit's **Amplify skill** (`aws-amplify`, version `v3`) installed.

## The installed skill

```console
$ aws --version
aws-cli/2.44.8 Python/3.14.10 Linux/6.18.44-fc-v5796 exe/x86_64.ubuntu.24

$ aws agent-toolkit list-installed-skills
{
    "skills": [
        {
            "agent": "Claude Code",
            "name": "aws-amplify",
            "path": "/root/.claude/skills/aws-amplify/SKILL.md"
        }
    ]
}

$ aws agent-toolkit get-skill-metadata --skill-name aws-amplify --region us-east-1
{
    "name": "aws-amplify",
    "skillVersion": "v3",
    "categories": [
        "aws-core"
    ],
    ...
}
```

## Where the skill shaped the build

| Decision | Skill reference | In this repository |
|---|---|---|
| The app has no integration at all: no bucket, no voice service, no model endpoint. It stays in the default `scoped` permissions mode, and each environment runs with a role written by hand that can log, refresh its cache and connect to its backend, instead of the `PowerUserAccess` role `create` makes. | `core-env.md`, `integration-overview.md` | [`infra/iam/`](../infra/iam), [`infra/README.md`](../infra/README.md) |
| A new table has no grants until a migration grants it, including for `service_role`; policies named for what they allow, and no catch-all; `(select auth.uid())`; no `USING (true)`; a definer helper only in a schema the Data API does not serve, with `search_path = ''`. | `backend-start.md`, `backend-auth-grants-rls.md` | [`migrations/`](../migrations) |
| An applied migration is never edited. What the first one got wrong was put right by later files. | `backend-migrations-applied.md` | [`migrations/`](../migrations) |
| A photo travels through the app, not to a bucket, so the browser makes it small first: a request body is capped at 6 MB. | `troubleshooting-runtime.md` | [`src/lib/client/photo.ts`](../src/lib/client/photo.ts), [`src/lib/server/photos.ts`](../src/lib/server/photos.ts) |
| Pages that anyone can hit are static, and clips never change behind their address, so the edge answers and the free plan's compute is left for people writing cards. | `isr-cache.md`, `metrics.md` | [`src/app/(en)/`](../src/app), [`src/app/api/clip/`](../src/app/api/clip) |
| Amplify Hosting has no WebSockets, so the claim board polls. | `troubleshooting-runtime.md` | [`src/components/app/DeckProvider.tsx`](../src/components/app/DeckProvider.tsx) |
| Nothing runs on a schedule inside the app, and an unused free-plan backend pauses after seven days, so one daily call from outside does both jobs. | `troubleshooting-runtime.md`, `backend-environments.md` | [`.github/workflows/keepalive.yml`](../.github/workflows/keepalive.yml) |
| `service_role` is a SigV4 signature from server code, never a key in the browser; only the backend URL and the publishable key are inlined. | `backend-auth-keys.md`, `backend-page-with-login.md` | [`src/lib/server/backend.ts`](../src/lib/server/backend.ts), [`next.config.ts`](../next.config.ts) |
| Secrets are set with `var set --secret`, never with a public prefix. | `core-var.md` | [`infra/README.md`](../infra/README.md) |
| Schema reaches production only after a checked preview deploy. The rules are tested on every push; sign-up, seat cards and invites are walked through by hand on the local stack, never with made-up accounts in the cloud. | `backend-deploy.md`, `backend-local-run.md` | [`tests/rls/`](../tests/rls) |

## Reproducing the setup

```bash
# Install the AWS CLI v2, then:
aws agent-toolkit add-skill --skill-name aws-amplify --region us-east-1
aws agent-toolkit list-installed-skills
```

See the toolkit's [skills guide](https://docs.aws.amazon.com/agent-toolkit/latest/userguide/skills.html)
for the other ways to install a skill.
