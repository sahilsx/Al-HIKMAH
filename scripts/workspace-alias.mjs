import { copyFile } from 'node:fs/promises';

// Keep saved workspace links opening the same academy app.
await copyFile('build/index.html', 'build/workspace.html');
