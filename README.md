# Diana Qasemian — Portfolio

Personal portfolio built with React, TypeScript, Vite, Tailwind CSS v4, and shadcn/ui.

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```

## Resume PDF

Edit `src/data/resume-content.ts` to update both the website and downloadable
resume. The Vite plugin in `scripts/resume-pdf.ts` generates the PDF during every
build, including GitHub Pages deployments. The emitted PDF has a content hash in
its filename so new deployments link to the current content without stale cache.
No manual PDF export, browser installation, or additional dependency is needed.

`npm run dev` also serves a generated PDF through the resume buttons. Changes to
the shared data restart Vite's configuration and refresh the generated content.
The template currently supports the English resume using standard Helvetica;
adding other writing systems requires an embedded Unicode font.

## GitHub Pages Deployment

This repository includes a GitHub Actions workflow at [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) that automatically builds and deploys the site on pushes to `main` (and via manual **Run workflow** dispatch).

To enable it on GitHub:

1. Push this directory as the root of your GitHub repository with a `main` branch.
2. Open your repository on GitHub and go to **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. The workflow will configure the repository's base path automatically (`VITE_BASE_PATH`) and publish `dist/`.
