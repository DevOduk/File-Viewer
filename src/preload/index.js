import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

contextBridge.exposeInMainWorld('electron', electronAPI)

contextBridge.exposeInMainWorld('api', {
  getImages: () => ipcRenderer.invoke('get-images'),
  getVideos: () => ipcRenderer.invoke('get-videos'),
  getImageInfo: (filePath) => ipcRenderer.invoke('get-image-info', filePath),
  startImageScan: () => ipcRenderer.send('start-image-scan'),
  onImageChunk: (cb) => ipcRenderer.on('image-chunk', cb),
  onScanComplete: (cb) => ipcRenderer.on('image-scan-complete', cb),
  removeImageChunk: (cb) => ipcRenderer.removeListener('image-chunk', cb),
  onOpenFile: (cb) => ipcRenderer.on('open-file', (event, filePath) => cb(filePath)),
  removeListener: (channel, cb) => ipcRenderer.removeListener(channel, cb), // generic

  // Window controls
  minimize: () => ipcRenderer.send('window:minimize'),
  maximize: () => ipcRenderer.send('window:maximize'),
  close: () => ipcRenderer.send('window:close')
})
