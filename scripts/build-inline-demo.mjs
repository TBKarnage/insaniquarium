import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist-demo');
const artifactDir =
  process.env.DEMO_OUT_DIR ||
  '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/e8c658c2-1b5d-4cf2-a54b-61e3f21bc7b7';
const versionTag = process.env.DEMO_VERSION || 'v1';

const jsPath = path.join(distDir, 'bundle.js');
const cssPath = path.join(distDir, 'bundle.css');
const iconPath = path.resolve(process.cwd(), 'public/icons/icon.svg');

const jsCode = fs.readFileSync(jsPath, 'utf8').replace(/<\/script>/gi, '<\\/script>');
const cssCode = fs.existsSync(cssPath) ? fs.readFileSync(cssPath, 'utf8') : '';
const iconSvg = fs.existsSync(iconPath) ? fs.readFileSync(iconPath, 'utf8') : '';
const iconDataUri = `data:image/svg+xml;base64,${Buffer.from(iconSvg).toString('base64')}`;

const embedOverrides = `
/* Standalone inline embed height guard */
html, body, #root, .app-shell {
  height: 680px !important;
  min-height: 680px !important;
  max-height: 680px !important;
  overflow: hidden !important;
}
`;

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
    <link rel="icon" type="image/svg+xml" href="${iconDataUri}" />
    <title>Insaniquarium! Deluxe</title>
    <style>${cssCode}\n${embedOverrides}</style>
  </head>
  <body>
    <div id="root"></div>
    <script>${jsCode}</script>
  </body>
</html>`;

fs.mkdirSync(artifactDir, { recursive: true });
const outFile = path.join(artifactDir, `insaniquarium_${versionTag}.html`);
fs.writeFileSync(outFile, html, 'utf8');

const metaFile = `${outFile}.metadata.json`;
fs.writeFileSync(
  metaFile,
  JSON.stringify(
    {
      artifactType: 'ARTIFACT_TYPE_OTHER',
      summary: `Live interactive Insaniquarium! Deluxe preview (${versionTag})`,
      userFacing: true,
      requestFeedback: false
    },
    null,
    2
  ),
  'utf8'
);

console.log(`Built self-contained demo: ${outFile} (${(html.length / 1024).toFixed(1)} KB)`);
