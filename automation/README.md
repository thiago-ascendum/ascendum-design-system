# Automatic sync from Figma

When someone publishes the Figma library, this opens a pull request with the changes. Nobody clicks the Send to code button.

**Nothing here is deployed.** The receiver is not hosted, no webhook exists, and no secrets are set. It also cannot work on the Organization plan. See below.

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

The Send to code button keeps working as before.

## What it needs

**Figma**

- The Enterprise plan. The REST API for variables is not available on lower plans.
- A token with `file_variables:read`, from a person with a Full seat. The same token also needs `file_content:read`.

**A place to host the receiver**

- Cloudflare Workers, or any host that runs a standard `fetch(request, env)` handler.
- A public HTTPS address.

**GitHub repository**

| Kind | Name | Value |
|---|---|---|
| Actions secret | `FIGMA_TOKEN` | The Figma token |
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

**The workflow**, once it is on `main`. Open Actions, choose "Figma library published", then Run workflow. Or:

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

To test the whole chain, send a publish. This starts the workflow for real:

```bash
curl -i -X POST https://<receiver-host>/figma \
  -H "Content-Type: application/json" \
  -d '{"event_type":"LIBRARY_PUBLISH","passcode":"<passcode>","file_key":"<file-key>","description":"test"}'
```

| Answer | Meaning |
|---|---|
| 202 | Sent to GitHub |
| 200 with `ignored` | Another event type or another file |
| 400 | Not JSON, or larger than 1 MB |
| 401 | Wrong passcode |
| 404 or 405 | Wrong path or method |
| 500 | A receiver setting is missing |
| 502 | GitHub refused or did not answer. `githubStatus` says why. |

## Today, on the Organization plan

Figma answers 403 when the variables are read. The reader exits with code 3. The workflow ends successfully, changes nothing, and writes this in the job summary:

> Figma plan does not allow reading variables through REST. Nothing was changed. Use the Send to code button.

Any other error makes the run fail.

## Switch it on when the plan changes

- [ ] The library file is in the Enterprise organization.
- [ ] A person with a Full seat creates the Figma token.
- [ ] `FIGMA_TOKEN` and `FIGMA_FILE_KEY` are set in GitHub.
- [ ] Run the workflow by hand. Review the first pull request with care: the REST reader and the plugin do not describe the file in exactly the same way. Read "Limits of the REST reader" below first; text styles are the main risk.
- [ ] Host the receiver and set its four settings.
- [ ] Create the webhook. Check that the ping got a 200.
- [ ] Publish a small library change. Check that one pull request appears.

## Limits

- **No storage.** The receiver cannot tell that two events belong to one publish.
- **One event per asset type.** Figma may send one publish as several events. Each one is forwarded. The workflow runs one at a time and keeps at most one waiting, so GitHub may show extra runs as cancelled. That is expected.
- **No duplicate pull requests.** A run opens nothing if `main`, or an open `figma/auto-` pull request, already has the same snapshot. The whole snapshot is compared, apart from the read time, the Figma version and the reader name.
- **A first pull request with no real change is possible.** `main` may hold a snapshot made by the plugin. The REST reader does not describe everything the same way.
- **Older pull requests stay open.** A newer publish opens a new one. Close the old one.
- **The receiver trusts the passcode.** Anyone who has it can start the workflow. They cannot choose what goes into the pull request: the workflow reads Figma itself. Rotate the passcode if it leaks.
- **The workflow reads the file as it is now.** Unpublished changes in the file are included. Review the pull request.
- **A failed dispatch.** The receiver answers 502. Figma retries a few times, then gives up. Run the workflow by hand.

## Limits of the REST reader

The REST API does not give everything the plugin reads. These limits come from Figma, not from this code.

- **Text style values are read from the layers that use the style.** The API has no direct list of style definitions. When all layers agree, that value is used. When they differ only because the field is bound to one shared variable (Desktop and Mobile sizes), the value comes from that variable's default mode, as the plugin reports it. Any other disagreement stops the run: the reader never picks one. So an override shared by every layer of a style can look like a change of the style.
- **A deleted style looks the same as an unused one.** Both are missing from the answer, so the reader keeps them from the snapshot in Git. Removing a style has to be sent with the plugin.
- **Letter spacing has no unit in REST.** It arrives in pixels. The reader keeps the unit already in Git only when it explains the spacing of every layer at its own size; otherwise it writes what the layers show. A style seen at one size only can change from a percentage to the same number of pixels without it showing. Line height does carry its unit, so a change of unit there always shows.
- **The variables part has never run against Figma.** It is tested with a file built from the plugin snapshot, in the shape Figma documents. The first real run needs a careful look.
- **The version is the latest one of the file,** which can be newer than what was published if someone kept editing.

The snapshot says which styles were read from layers (`meta.restInferred`) and which were kept from Git (`meta.restCarried`). When a publish changes text styles, or removes anything, use the Send to code button.
