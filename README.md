# Mohamed Konsowa — personal website

[mohamedkonsowa.com](https://www.mohamedkonsowa.com/) is the canonical site. [mohamedkonswa.com](https://www.mohamedkonswa.com/) is an alternate domain. Both are hosted on Render from this GitHub repository.

## Preview locally

Run `python -m http.server 8000` from the repository root and open `http://localhost:8000/`. No package install or build step is needed. The portfolio uses plain HTML and CSS, local type, and the existing portrait.

The standalone class project in `cse522final_sim/` remains at its original URL, separate from the portfolio. The Agentic Web App Generator entry links to its source code, not a hosted demo.

## Publishing

Render serves the repository root. Push changes to `main` to trigger the configured deployment. Check both custom domains after deployment. GitHub Pages uses the same relative asset paths.

`llms.txt` is a short public profile with source links. `AGENTS.md` documents repository maintenance. `robots.txt`, `sitemap.xml`, and the homepage’s structured data use the canonical domain.
