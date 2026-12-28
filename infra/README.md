# Deploying Karuta Town on AWS

Karuta Town calls three AWS services that Amplify Gen 3 has no typed integration for, or that it
reaches through the app's own role: Amazon Polly (reading cards aloud), Amazon Rekognition (looking
at photos before a teacher does) and Amazon S3 (photos and voice clips). Custom AWS calls need the
environment in `full` role-permissions mode, so the role is written **first**, by hand, with only
the permissions below. The app never holds a permission that is not in these files.

| File | What it is |
|---|---|
| [`iam/trust-policy.json`](iam/trust-policy.json) | Lets Amplify Gen 3 assume the role, for this account, this app and one environment only. |
| [`iam/runtime-policy.json`](iam/runtime-policy.json) | Build and runtime logs, the cache pair, the backend connection, plus `polly:SynthesizeSpeech`, `rekognition:DetectModerationLabels`, and S3 read/write under `decks/` and `audio/` of one bucket. |
| [`s3/cors.json`](s3/cors.json) | Lets the browser upload a photo with a presigned `PUT` and fetch voice clips for an offline play night. |

Polly and Rekognition take `"Resource": "*"`: `SynthesizeSpeech` only scopes to stored lexicons or
custom voices, which Karuta Town does not use, and `DetectModerationLabels` only to custom adapters.
Both are pinned to one Region with `aws:RequestedRegion` instead.

## Steps

Replace `<account>`, `<region>`, `<app>` (for example `karuta-town`), `<env>` (`preview`, then
`production`), `<bucket>` and `<your-app-domain>` in the three files.

```bash
# 1. A private bucket for photos and clips (Block Public Access stays on; objects are read through
#    short-lived presigned URLs only).
aws s3api create-bucket --bucket <bucket> --region <region> \
  --create-bucket-configuration LocationConstraint=<region>   # leave this line out in us-east-1
aws s3api put-bucket-cors --bucket <bucket> --cors-configuration file://infra/s3/cors.json

# 2. One role per environment.
aws iam create-role --role-name <app>-preview-amplify \
  --assume-role-policy-document file://infra/iam/trust-policy.json
aws iam put-role-policy --role-name <app>-preview-amplify --policy-name karuta-town \
  --policy-document file://infra/iam/runtime-policy.json
# ...and the same two commands with <env> = production in both files.

# 3. The app in full mode, using those roles.
aws amplifygen3 create --name <app> --role-permissions-mode full
aws amplifygen3 env edit --env preview --role-arn arn:aws:iam::<account>:role/<app>-preview-amplify
aws amplifygen3 env edit --env production --role-arn arn:aws:iam::<account>:role/<app>-production-amplify

# 4. The bucket as an integration (gives the app BUCKET_NAME and BUCKET_REGION).
aws amplifygen3 integration connect s3 --id <bucket> -e preview -e production

# 5. Two secrets, generated once per environment and never committed.
openssl rand -hex 32 | tr -d '\n' | aws amplifygen3 var set KT_SEAT_SECRET --secret -e preview
openssl rand -hex 32 | tr -d '\n' | aws amplifygen3 var set KT_CLEANUP_SECRET --secret -e preview

# 6. Deploy from git, but only on purpose: production tracks a `release` branch and preview
#    tracks no branch, so everyday pushes to main build nothing (Amplify Gen 3 builds a deploy
#    itself; CI holds no AWS keys).
aws amplifygen3 app edit --git https://github.com/<owner>/karuta-town --git-branch release
aws amplifygen3 env edit --git-branch "" --env preview
aws amplifygen3 env get --env production   # Git branches: release, Deploy on push: Enabled

# To ship what is on main:
git push origin main:release
```

On the Basic plan every build counts against the account's monthly hosting compute allowance, and
a backend uses its compute allowance whenever it is awake. When an allowance runs out, that part of
the app pauses until the next month ([Amplify pricing](https://aws.amazon.com/amplify/pricing/)).
So ship in batches, and read `BCU-hours this month` in `aws amplifygen3 app get --app <app>` now
and then.

`create` also makes its own roles with `PowerUserAccess`. Once both environments use the roles
above (`aws amplifygen3 env get -e <env> --output json` shows `EnvironmentRoleArn`), those unused
roles can be detached and deleted.

## The daily keep-alive

[`.github/workflows/keepalive.yml`](../.github/workflows/keepalive.yml) calls `/api/health` once a
day, so the database is used at least once a week, and `/api/cleanup`, which deletes try-it decks
older than three days together with their photos and guest accounts. Set the repository variable
`KT_SITE_URL` and the repository secret `KT_CLEANUP_SECRET` (the same value as the app's) to turn it
on. It needs no AWS credentials.
