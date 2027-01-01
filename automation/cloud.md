# Named versions in the cloud

Status is pending activation. The hourly job runs on a hosted runner after this workflow reaches the default branch. No desktop plugin, personal computer, tunnel or library publication is required.

Use an organization-managed Figma integration with read access to file content, version history and local variables. Confirm Enterprise eligibility and the file_variables:read scope. Store FIGMA_TOKEN in the service's encrypted secrets. Set FIGMA_FILE_KEY to the reviewed source in the snapshot. Set FIGMA_AUTHOR_IDS to the comma-separated numeric Figma IDs of authorized designers and agents. Enable FIGMA_NAMED_SYNC with the value true only after review. Keep the integration and recovery access under team ownership. Disable the switch to stop polling.

Save a version such as “Storybook · Avatar”. Only the current head is eligible. If someone edits the file before capture, save the next ready version again. A change during capture or denied access fails the run. The comparison skips identical snapshots. Review the generated changes, component implementation, release notes and required checks before accepting. The existing publication workflow runs after acceptance. Check the live story at 360 and 1366 pixels. The job never publishes a Figma library.

Run node --test automation/named-version.test.mjs for simulated scenarios. Before rollout, prove delivery using an authorized named version, including one rejected change and one reviewed release. If variable access is unavailable, keep the switch off. An organization-managed token source with its own validation and Figma import would require a separate integration.
