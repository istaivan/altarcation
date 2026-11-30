// The page learns that it is the desktop build, and gets the smallest save bridge there is: put a string,
// get a string, delete it (docs/JOURNEY_SCHEME.md). The names are checked again in the main process.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('dpsDesktop', {
  platform: process.platform,
  save: {
    get: (name) => ipcRenderer.invoke('ak-save-get', name),
    put: (name, text) => ipcRenderer.invoke('ak-save-put', name, text),
    del: (name) => ipcRenderer.invoke('ak-save-del', name),
    // the window is closing: the page keeps the run, waits for its files, then says so
    onFlush: (fn) => ipcRenderer.on('ak-flush', () => fn()),
    flushed: () => ipcRenderer.send('ak-flushed'),
  },
});
