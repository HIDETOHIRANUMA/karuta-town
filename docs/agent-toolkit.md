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
| Polly and Rekognition have no typed integration, so the environment runs in `full` role-permissions mode. The role is written by hand **before** the app exists, instead of creating the app scoped and flipping it to a role with `PowerUserAccess`. | `integration-custom.md`, "Service known up front: role first, then the app" | [`infra/iam/`](../infra/iam), [`infra/README.md`](../infra/README.md) |
| A new table has no grants until a migration grants it, including for `service_role`; one policy per operation; `(select auth.uid())`; no `USING (true)`; a definer helper only in a schema the Data API does not serve, with `search_path = ''`. | `backend-start.md`, `backend-auth-grants-rls.md` | [`migrations/`](../migrations) |
| Photos go from the browser straight to S3 with a presigned `PUT`, because a request body to the app is capped at 6 MB, and the bucket needs its own CORS rule. | `integration-aws.md`, "Large File Uploads" | [`src/app/api/photo/upload/route.ts`](../src/app/api/photo/upload/route.ts), [`infra/s3/cors.json`](../infra/s3/cors.json) |
| Amplify Hosting has no WebSockets, so the claim board polls. | `troubleshooting-runtime.md` | [`src/components/app/DeckProvider.tsx`](../src/components/app/DeckProvider.tsx) |
| Nothing runs on a schedule inside the app, and an unused free-plan backend pauses after seven days, so a daily call from outside does both jobs. | `troubleshooting-runtime.md`, `backend-environments.md` | [`.github/workflows/keepalive.yml`](../.github/workflows/keepalive.yml) |
| `service_role` is a SigV4 signature from server code, never a key in the browser; only the backend URL and the publishable key are inlined. | `backend-auth-keys.md`, `backend-page-with-login.md` | [`src/lib/server/backend.ts`](../src/lib/server/backend.ts), [`next.config.ts`](../next.config.ts) |
| Secrets are set with `var set --secret`, never with a public prefix. | `core-var.md` | [`infra/README.md`](../infra/README.md) |
| Deploy with native git deploys, so CI holds no AWS credentials; production tracks a `release` branch and preview tracks none, so everyday pushes build nothing. | `deployment-ci-cd.md`, `core-git.md`, `core-env.md` | [`infra/README.md`](../infra/README.md), [`amplify.jsonc`](../amplify.jsonc) |

## Reproducing the setup

```bash
# Install the AWS CLI v2, then:
aws agent-toolkit add-skill --skill-name aws-amplify --region us-east-1
aws agent-toolkit list-installed-skills
```

See the toolkit's [skills guide](https://docs.aws.amazon.com/agent-toolkit/latest/userguide/skills.html)
for the other ways to install a skill.
