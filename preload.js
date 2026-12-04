'use strict';
const { contextBridge, ipcRenderer, webFrame } = require('electron');
webFrame.setVisualZoomLevelLimits(1, 1);
const inv = (c) => (...a) => ipcRenderer.invoke(c, ...a);
contextBridge.exposeInMainWorld('api', {
  load: inv('load'), saveApp: inv('saveApp'), saveChar: inv('saveChar'), delChar: inv('delChar'), saveLib: inv('saveLib'),
  addFont: inv('addFont'), delFont: inv('delFont'), addImage: inv('addImage'), setRes: inv('setRes'), clearRes: inv('clearRes'),
  openFolder: inv('openFolder'), readImage: inv('readImage'), hasImage: inv('hasImage'), chooseDataDir: inv('chooseDataDir'), syncChoose: inv('syncChoose'), syncList: inv('syncList'), syncRead: inv('syncRead'), syncWrite: inv('syncWrite'), syncDel: inv('syncDel'), pdf: inv('pdf'), saveText: inv('saveText'), openText: inv('openText'),
});
