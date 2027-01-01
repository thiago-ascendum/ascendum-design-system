# Automatic sync from Figma

When someone publishes the Figma library, this opens a pull request with the changes. Nobody clicks the Send to code button.

**Team rollout pending.** The pilot receiver is hosted and the pilot notification is paused. Check the target before activating anything. See [the release checks](cloud.md) for the Organization plan.

## The pieces

```
Figma library publish
        |  webhook LIBRARY_PUBLISH
        v
automation/receiver/worker.js          small hosted receiver: checks the passcode and the file
        |  repository_dispatch "figma_library_publish"
        v
.github/workflows/figma-publish.yml    GitHub Actions
        |  pipeline/01e_snapshot_rest.py reads the file through the Figma REST API
        |  regenerates tokens and contracts, runs the gate
        v
Pull request from figma/auto-<timestamp>  ->  checks.yml  ->  a person reviews and merges
```

- **Receiver.** Accepts `POST /figma` only. It forwards a publish of one file to GitHub. It stores nothing.
- **Workflow.** Reads the file, rebuilds, and opens a pull request only if the snapshot changed. It runs the same commands as `pipeline/send_to_code.sh`.
- **Tests.** `automation/receiver/worker.test.mjs`.

The Send to code plugin remains a separate fallback. Confirm its destination before use.

## What it needs

**Figma**

- Team-managed read access to the document with `file_content:read`. The publish route reads visible values from bound samples.

**A place to host the receiver**

- Cloudflare Workers, or any host that runs a standard `fetch(request, env)` handler.
- A public HTTPS address.

**GitHub repository**

| Kind | Name | Value |
|---|---|---|
| Actions secret | `FIGMA_TOKEN` | Team-managed file read token in a private repository |
| Actions variable | `FIGMA_INTAKE` | Leave unset during setup. Set to `enabled` after review for a controlled test |
| Actions variable | `FIGMA_FILE_KEY` | The key of the library file |

Also turn on "Allow GitHub Actions to create and approve pull requests" (Settings, Actions, General).

**Receiver settings**

| Name | Value |
|---|---|
| `FIGMA_PASSCODE` | A long random text, up to 100 characters. Store it as a secret. |
| `FIGMA_FILE_KEY` | The same file key as in GitHub |
| `GITHUB_REPO` | `owner/name` |
| `GITHUB_TOKEN` | A token that can send `repository_dispatch`. Store it as a secret. |

For `GITHUB_TOKEN`, use a fine-grained token limited to this one repository, with **Contents: read and write**. That is the minimum GitHub offers for this call. A classic token would need the whole `repo` scope, so do not use one. A GitHub App token with the same permission also works.

## Create the Figma webhook

Do this after the receiver is hosted. It needs a token with `webhooks:write` and edit access to the file.

```bash
curl -X POST https://api.figma.com/v2/webhooks \
  -H "X-Figma-Token: <figma-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "event_type": "LIBRARY_PUBLISH",
    "context": "file",
    "context_id": "<file-key>",
    "endpoint": "https://<receiver-host>/figma",
    "passcode": "<passcode>",
    "description": "Library publish to GitHub"
  }'
```

Figma sends a `PING` when the webhook is created. The receiver answers 200.

## Test without Figma

**The receiver**, with no network and no dependencies (Node 22 or later):

```bash
node --test automation/receiver/*.test.mjs
```

**Manual Organization audit.** In the private team project, compare the saved reference against the same file version without creating a proposal. This requires no Variables API access.

```bash
gh workflow run figma-publish.yml
```

This still reads Figma, so it needs `FIGMA_TOKEN` and `FIGMA_FILE_KEY`.

**A hosted receiver.** A ping changes nothing:

```bash
curl -i -X POST https://<receiver-host>/figma \
  -H "Content-Type: application/json" \
  -d '{"event_type":"PING","passcode":"<passcode>"}'
```

For a controlled test, follow [the Organization rehearsal](cloud.md). A real publication requires a matching team receiver and an approved test file. A 202 response only confirms delivery to GitHub.

| Answer | Meaning |
|---|---|
| 202 | Sent to GitHub |
| 200 with `ignored` | Another event type or another file |
| 400 | Not JSON, or larger than 1 MB |
| 401 | Wrong passcode |
| 404 or 405 | Wrong path or method |
| 500 | A receiver setting is missing |
| 502 | GitHub refused or did not answer. `githubStatus` says why. |

## Activation

- [ ] Complete independent review and install the workflow on the default branch.
- [ ] Set the file connection, host the receiver, register the webhook and verify PING.
- [ ] After team authorization, publish one test change. Confirm a single review, compare generated values, verify checks and inspect the site after approval.

## Limits

- **No storage.** The receiver cannot tell that two events belong to one publish.
- **One event per asset type.** Figma may send one publish as several events. Each one is forwarded. The workflow runs one at a time and keeps at most one waiting, so GitHub may show extra runs as cancelled. That is expected.
- **No duplicate pull requests.** A run opens nothing if `main`, or an open `figma/auto-` pull request, already has the same snapshot. The comparison uses shared design data. It ignores reader metadata, private review styles and collection ordering.
- **Older pull requests stay open.** A newer publish opens a new one. Close the old one.
- **The receiver trusts the passcode.** Anyone who has it can start the workflow. They cannot choose what goes into the pull request: the workflow reads Figma itself. Rotate the passcode if it leaks.
- **Review the snapshot.** The workflow rejects a file modified after the event. The timestamp cannot prove the exact scope of a partial publish.
- **A failed dispatch.** The receiver answers 502. Figma retries a few times, then gives up. Investigate and redeliver the verified event.

## Limits of the REST reader

The REST API does not give everything the plugin reads. These limits come from Figma, not from this code.

- **Text style values are read from the layers that use the style.** The API has no direct list of style definitions. When all layers agree, that value is used. When they differ only because the field is bound to one shared variable (Desktop and Mobile sizes), the value comes from that variable's default mode, as the plugin reports it. Any other disagreement stops the run: the reader never picks one. So an override shared by every layer of a style can look like a change of the style.
- **A deleted style looks the same as an unused one.** Both are missing from the answer, so the reader keeps them from the snapshot in Git. Removing a style has to be sent with the plugin.
- **Letter spacing has no unit in REST.** It arrives in pixels. The reader keeps the unit already in Git only when it explains the spacing of every layer at its own size; otherwise it writes what the layers show. A style seen at one size only can change from a percentage to the same number of pixels without it showing. Line height does carry its unit, so a change of unit there always shows.
- **The publication route uses samples.** Structural changes require updating the sample map. See cloud.md.
- **The manual diagnostic** uses a saved version and bound samples. It validates data that the file endpoint can expose.

The snapshot says which styles were read from layers (`meta.restInferred`) and which were kept from Git (`meta.restCarried`). When a publish changes text styles, or removes anything, use the Send to code button.
