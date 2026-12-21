# Optional browser deployment

Khyati maintains this repository at [khyatityagi/OncoLens-AI](https://github.com/khyatityagi/OncoLens-AI). Its default setup is local. Pushing a commit runs the sandbox checks without publishing a site.

## Publish from this repository

1. Check that Pages is available for the repository’s visibility and account plan. Decide who should have access before publishing.
2. In Settings → Pages, choose GitHub Actions as the publishing source.
3. Open Actions → Publish research demo → Run workflow and select the reviewed main branch.
4. Use the deployment URL reported by the workflow. Check sample 4, download a report and review the false negative in sample 17 before sharing the link.

The build uses the repository name as its URL prefix. It loads the model weights and 114 public examples from this checkout. Cases and activity stay in session storage for up to eight hours in the current tab. Closing the tab normally ends the session. PDF generation takes place in the browser.

Use the [local installation](INSTALLATION.md) for server sessions, database storage and API key management. No deployment credentials or managed databases are bundled.
