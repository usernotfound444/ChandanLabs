# Chandan Labs

A software and original indie game catalog by **B D Chandan Behera**, ECE student at NIT Rourkela.

- [Public website](https://chandan-labs-software.outgoingcherry256.chatgpt.site)
- [GitHub Pages address (requires Pages configured)](https://usernotfound444.github.io/ChandanLabs/)
- [Catalog workflow](https://github.com/usernotfound444/ChandanLabs/actions/workflows/catalog-sync.yml)

## Publishing another project

When creating a new utility or game with Codex, publish it to a **public repository under `usernotfound444`**, give it a useful GitHub description, and add the repository topic **`chandan-labs`**. For games, also add `game` (or `chandan-labs-game`). For utilities, add `utility` (the default). Create a non-draft GitHub Release with downloadable Windows installer or Windows ZIP assets; the site picks the newest published release, including prereleases, and reports the actual file size. Upload a checksum file named `SHA256SUMS.txt` when available.

**No updates to ChandanLabs itself are required for each new project.** A tagged project with no release is listed as source-only. The seven original projects are curated and remain listed even if their releases are private/unavailable, but new private projects are never discovered. To exclude a public project, remove the `chandan-labs` topic, or add `chandan-labs-hide` (also works for the seven public curated entries). Discovery excludes new forked and archived repositories.

Example final instruction for Codex:

> Publish this project to my public GitHub repository under usernotfound444. Add topics chandan-labs and game (or utility). Set an accurate description. Create a GitHub release containing tested Windows packages and SHA256SUMS.txt. Add a chandan-labs.json manifest and a real screenshot in docs/screenshots. Verify the repository topic, release assets, and manifest.

### Optional project metadata

Add a file named `chandan-labs.json` in the default branch of each new project:

```json
{
  "name": "My New App",
  "kind": "utility",
  "category": "Productivity",
  "description": "A short, accurate description of the problem this app solves.",
  "features": ["First feature", "Second feature"],
  "limitations": "Describe actual known issues and compatibility.",
  "screenshot": "docs/screenshots/overview.png"
}
```

Use `"kind": "game"` for games. If absent, the repository description and topics are used; an image is selected from `docs/screenshots` when available, or the original design's text fallback is shown. Screenshots must be publicly readable from the default branch. Existing curated artwork is preserved rather than represented as a new-version screenshot.

## Automatic updating

- The `Refresh public project catalog` GitHub Actions workflow runs hourly (at minute 17), on relevant source pushes, or manually from Actions.
- It uses only unauthenticated public GitHub API requests, validates results, and publishes a JSON snapshot to the dedicated `catalog-data` branch with the workflow's repository-scoped token. No personal access token or private credentials are required.
- Both the hosted website and GitHub Pages read the public snapshot directly. If the cache is missing or stale, they try the public API in the browser. The browser refreshes hourly while open; **Refresh catalog** requests current data immediately. A previous successful cache or the original catalog remains visible when GitHub or network requests fail, with status indicating the last check.
- The hourly schedule is approximate: GitHub can delay jobs, rate-limit public API calls, or disable inactive scheduled workflows. Enable Actions and check the workflow if the cache stops updating. Browser refresh remains available independently. No private repos or draft releases are queried/discovered.
- GitHub Pages can remain configured as **Deploy from a branch → main → / (root)**. Because clients fetch the separate cache directly, data-only updates do not require a Pages rebuild.

## Development

```bash
node --test tests/catalog.test.mjs
python -m http.server 8000
```

Open http://localhost:8000. A local web server is required for ES module loading. To create a local public catalog snapshot, use `node scripts/sync-catalog.mjs /tmp/catalog.json` with network access.

- `index.html`, `style.css`, `app.js`: UI
- `seed.mjs`: seven existing project previews
- `catalog.mjs`: public discovery, release and asset selection, cache validation
- `assets/`: curated project screenshots and original game artwork
- `scripts/sync-catalog.mjs`, `.github/workflows/catalog-sync.yml`: background snapshot
- `tests/catalog.test.mjs`: deterministic automated tests

The live site is hosted separately; the repository contains portable website source, not hosting credentials or deployment metadata.
