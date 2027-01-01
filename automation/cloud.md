# Publication on the Organization plan

Pending connection and independent review. A hosted receiver listens for LIBRARY_PUBLISH. The hosted job needs read access to the document. No permanent desktop session, named version, local runner or second click is required. [Connection checklist](README.md).

The Figma to Code page contains a locked reference frame. Each text value or colour swatch has a live binding and explicit mode. The job reads the document once and checks those bindings against samples.json. It retains the reviewed metadata and alias graph and checks the observed alias values against their targets. It rejects missing samples, unexpected modes, changed bindings, inconsistent aliases, reported additions or deletions, unknown reported names and files modified after the notification.

The visual document does not expose all variable metadata. A different alias with the same value, a new mode, or edits to descriptions or code syntax may be invisible. Review these in Figma and update the map and approved snapshot together on structural changes. Figma sends separate notices per asset type. Review all notices before release. Partial publishes can include other draft changes in the file. Verify the actual scope. Checks generate tokens, contracts and documentation. Custom component behavior needs a code change when applicable.

The job prepares a review. It does not approve or merge its own output. Verify the named change, contrast, navigation and light and dark previews at 360 and 1366 pixels after release. Disable the webhook to pause intake. Run npm run check:sync to exercise the receiver and validation without sending anything.

## Organization rehearsal and release

The team project must be private. Keep FIGMA_INTAKE disabled until a reviewer has confirmed the file, receiver and credential ownership. Manual workflow runs on main read the saved baseline by version, compare the normalized content and stop without writing. They use the file endpoint. Set FIGMA_FILE_KEY to the approved document and store its restricted read credential as FIGMA_TOKEN with the team. Never upload the raw file response.

For local rehearsal install the locked dependencies and Chrome. Set FIGMA_FILE_JSON to a protected response for the saved version. Run `npm run test:organization`. This checks the exact response, builds a reference, sends two synthetic notifications to the receiver in memory, substitutes recorded file data with a controlled padding change, and regenerates the preview. It tests the button and form, error handling, keyboard submission, both themes, both breakpoints, and restoration of the reference. The temporary folder printed by the test contains private design data. Keep it outside source control.

The site build runs offline checks. It never counts as proof of live synchronization. The intake workflow requires the private response for the exact candidate version before preparing a proposal. Notification time and file time alone cannot establish that every draft edit was published. Confirm scope in review. Changes in variable structure or metadata require an updated baseline and sample map. Keep Send to code available as a manual fallback.

After independent review in a test project, enable FIGMA_INTAKE with the value enabled and activate the notification. Verify one real published change, a repeat with no extra proposal, a blocked change and recovery before production. Disabling intake prevents new automatic runs. Check pending work separately. A reviewer must approve before the site updates. Product rollout remains a separate step.
