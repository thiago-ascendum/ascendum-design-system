# Publication on the Organization plan

Pending connection and independent review. A hosted receiver listens for LIBRARY_PUBLISH. The hosted job needs read access to the document. No permanent desktop session, named version, local runner or second click is required. [Connection checklist](README.md).

The Figma to Code page contains a locked reference frame. Each text value or colour swatch has a live binding and explicit mode. The job reads the document once and checks those bindings against samples.json. It retains the reviewed metadata and alias graph and checks the observed alias values against their targets. It rejects missing samples, unexpected modes, changed bindings, inconsistent aliases, reported additions or deletions, unknown reported names and files modified after the notification.

The visual document does not expose all variable metadata. A different alias with the same value, a new mode, or edits to descriptions or code syntax may be invisible. Review these in Figma and update the map and approved snapshot together on structural changes. Figma sends separate notices per asset type. Review all notices before release. Partial publishes can include other draft changes in the file. Verify the actual scope. Checks generate tokens, contracts and documentation. Custom component behavior needs a code change when applicable.

The job prepares a review. It does not approve or merge its own output. Verify the named change, contrast, navigation and light and dark previews at 360 and 1366 pixels after release. Disable the webhook to pause intake. Run npm run check:sync to exercise the receiver and validation without sending anything.
