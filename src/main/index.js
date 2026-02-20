//MAIN/ INDEX.JS -----------------------------
// Imports
// -----------------------------
import { app, shell, BrowserWindow, ipcMain, protocol } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import fs from 'fs'
import path from 'path'
import os from 'os'
import { imageSize } from 'image-size'
import sharp from 'sharp'
import exifParser from 'exif-parser'
import ffmpeg from 'fluent-ffmpeg'

import mime from 'mime'
let ffmpegPath

if (app.isPackaged) {
  ffmpegPath = path.join(
    process.resourcesPath,
    'app.asar.unpacked',
    'node_modules',
    'ffmpeg-static',
    'ffmpeg.exe'
  )
} else {
  ffmpegPath = require('ffmpeg-static')
}

console.log('Final ffmpeg path:', ffmpegPath)

// Now ffmpeg is defined properly
ffmpeg.setFfmpegPath(ffmpegPath)

console.log('FFMPEG EXISTS:', fs.existsSync(ffmpegPath))

// create a log file inside userData
const logFilePath = path.join(app.getPath('userData'), 'app.log')

// append helper
function writeToFile(...args) {
  try {
    const msg = args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ')

    fs.appendFileSync(logFilePath, `[${new Date().toISOString()}] ${msg}\n`)
  } catch (err) {
    // last resort fallback
    process.stderr.write('Failed to write log file: ' + err + '\n')
  }
}

// patch ONLY console.log / warn / error
;['log', 'warn', 'error', 'info', 'debug'].forEach((method) => {
  const original = console[method]

  console[method] = (...args) => {
    original(...args) // still prints normally
    writeToFile(...args) // also writes to file
  }
})

console.log('Logging initialized')

// -----------------------------
// FFmpeg Setup
// -----------------------------
// Ensure ffmpeg path is set for the fluent-ffmpeg wrapper
ffmpeg.setFfmpegPath(ffmpegPath)

// put this at the VERY TOP of your file
const gotLock = app.requestSingleInstanceLock()
console.log('singleInstanceLock acquired:', gotLock)

if (!gotLock) {
  console.log('❌ Another instance detected — quitting.')

  app.quit()
  process.exit(0)
}

// -----------------------------
// Constants
// -----------------------------
const THUMB_DIR = path.join(os.homedir(), '.videoThumbs')
const DEFAULT_SCAN_DIRS = [
  'Pictures',
  'Downloads',
  'Desktop',
  'Videos',
  'Documents',
  'OneDrive',
  'OneDrive/Pictures',
  'OneDrive/Videos'
]

// -----------------------------
// Video Thumbnail
// -----------------------------
async function getVideoThumbnail(videoPath, timeInSeconds = 10) {
  const thumbName = path.basename(videoPath, path.extname(videoPath)) + '.png'
  const thumbPath = path.join(THUMB_DIR, thumbName)

  // Ensure thumbnail directory exists
  await fs.promises.mkdir(THUMB_DIR, { recursive: true })

  // If thumbnail already exists, return it
  try {
    await fs.promises.access(thumbPath)
    return `image-res:///${thumbPath.replace(/\\/g, '/')}`
  } catch (err) {
    console.error(err)
  }

  // Determine video duration to avoid seeking past end
  const duration = await new Promise((resolve, reject) => {
    ffmpeg.ffprobe(videoPath, (err, metadata) => {
      if (err) return resolve(5) // fallback 5s if metadata fails
      resolve(metadata.format.duration || 5)
    })
    console.log('ffprobe called', videoPath, resolve, reject)
  })
  const seekTime = Math.min(timeInSeconds, Math.max(1, Math.floor(duration / 2)))

  // Generate thumbnail
  return new Promise((resolve) => {
    ffmpeg(videoPath)
      .seekInput(seekTime)
      .frames(1)
      .output(thumbPath)
      .on('end', () => resolve(`image-res:///${thumbPath.replace(/\\/g, '/')}`))
      .on('error', (err) => {
        console.error('Thumbnail generation failed for', videoPath, err.message)
        resolve(null) // fallback null so UI can handle
      })
      .run()
  })
}

// -----------------------------
// Recursive Video Scanner (async)
// -----------------------------
const IGNORE_DIRS = [
  'node_modules',
  '.git',
  'appdata',
  'program files',
  'program files (x86)',
  'windows',
  '$recycle.bin',
  'microsoft file viewer'
]

function shouldIgnore(fullPath) {
  const lower = fullPath.toLowerCase().replace(/\\/g, '/') // normalize all to forward slashes

  // Use a simpler check: if the path contains ANY of the ignored directory names.
  return IGNORE_DIRS.some((dir) => lower.includes(dir.toLowerCase()))
}

async function scanDirRecursiveVideosAsync(dir, results) {
  // Skip trash folders if the path segment matches
  if (shouldIgnore(dir)) return

  let entries
  try {
    entries = await fs.promises.readdir(dir, { withFileTypes: true })
  } catch {
    // no permission or folder doesn't exist
    return
  }

  for (const entry of entries) {
    const full = path.join(dir, entry.name)

    if (entry.isDirectory()) {
      await scanDirRecursiveVideosAsync(full, results)
      continue
    }

    if (!entry.isFile()) continue

    // match video extensions
    if (!/\.(mp4|mkv|avi|mov|webm)$/i.test(entry.name)) continue

    // check file size
    try {
      const stat = await fs.promises.stat(full)

      // skip empty or super tiny test videos
      if (stat.size < 0) {
        continue
      }

      results.push(full)
    } catch {
      // in case stat fails, just skip
      continue
    }
  }
}

// -----------------------------
// Window Setup
// -----------------------------
function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 670,
    show: false,
    titleBarStyle: 'hidden',
    autoHideMenuBar: true,
    fullscreen: false,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      webSecurity: true,
      nodeIntegration: false
    }
  })

  mainWindow.once('ready-to-show', () => mainWindow.show())

  mainWindow.maximize()

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  // mainWindow.webContents.openDevTools()

  return mainWindow
}

// -----------------------------
// Window control IPC handlers
// -----------------------------
ipcMain.on('window:minimize', () => {
  const window = BrowserWindow.getFocusedWindow()
  if (window) window.minimize()
})

ipcMain.on('window:maximize', () => {
  const window = BrowserWindow.getFocusedWindow()
  if (window) {
    if (window.isMaximized()) {
      window.unmaximize()
    } else {
      window.maximize()
    }
  }
})

ipcMain.on('window:close', () => {
  const window = BrowserWindow.getFocusedWindow()
  if (window) window.close()
})

// -----------------------------
// App Ready
// -----------------------------
app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.electron')
  app.on('browser-window-created', (_, window) => optimizer.watchWindowShortcuts(window))

  // -----------------------------
  // Handle Windows file-open args with multiple windows support
  // -----------------------------
  const windows = new Map()

  function openFileInWindow(filePath) {
    console.log('openFileInWindow called with:', filePath)

    if (!fs.existsSync(filePath)) {
      console.log('❌ File does NOT exist:', filePath)
      return
    }

    // Check if file already has a window
    if (windows.has(filePath)) {
      console.log('🔄 File already open, focusing window for:', filePath)
      const win = windows.get(filePath)
      if (win.isMinimized()) win.restore()
      win.focus()
      win.webContents.send('open-file', filePath)
      return
    }

    // Create a new window
    console.log('🆕 Creating NEW window for:', filePath)
    const win = createWindow()

    win.webContents.once('did-finish-load', () => {
      console.log('📤 Sending open-file event to renderer:', filePath)
      win.webContents.send('open-file', filePath)
    })

    // Track window
    windows.set(filePath, win)
    console.log('📌 Window stored. Total windows open:', windows.size)

    win.on('closed', () => {
      console.log('❎ Window closed. Removing:', filePath)
      windows.delete(filePath)
    })
  }

  let firstLaunchFile = null

  if (process.platform === 'win32' && process.argv.length >= 2) {
    // Windows gives the file path at argv[1] on first launch
    const potentialPath = process.argv[1]
    console.log('First launch arg:', potentialPath)

    if (fs.existsSync(potentialPath)) {
      console.log('✅ First launch file exists:', potentialPath)
      firstLaunchFile = potentialPath
    } else {
      console.log('❌ First launch file does NOT exist:', potentialPath)
    }
  }

  app.on('second-instance', (event, argv) => {
    const potentialFilePaths = argv.filter((arg) => !arg.startsWith('-'))

    const filePath = potentialFilePaths.slice(1).find((arg) => fs.existsSync(arg))

    if (filePath) {
      // If a valid file path is found, open it
      openFileInWindow(filePath)
    } else {
      // If no file path is found, but a window should be brought to focus (standard behavior)
      const mainWindow = BrowserWindow.getAllWindows()[0]
      if (mainWindow) {
        if (mainWindow.isMinimized()) mainWindow.restore()
        mainWindow.focus()
      }
    }
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })

  if (firstLaunchFile) {
    console.log('Opening first launch file in window:', firstLaunchFile)
    openFileInWindow(firstLaunchFile)
  } else {
    console.log('No first launch file, creating default window.')
    // Only create a default window if NO file was passed
    createWindow()
  }
  // -----------------------------
  // Chunk-based Image Streaming
  // -----------------------------
  ipcMain.on('start-image-scan', (event) => {
    const home = os.homedir()
    const dirsToScan = DEFAULT_SCAN_DIRS.map((d) => path.join(home, d))

    async function* walk(dir) {
      // 🛑 CRITICAL: Check the current directory here before reading its contents
      if (shouldIgnore(dir)) {
        console.log(`Skipping ignored directory: ${dir}`)
        return // Stop processing this branch
      }

      try {
        const items = await fs.promises.readdir(dir, { withFileTypes: true })
        for (const item of items) {
          const full = path.join(dir, item.name)

          if (item.isDirectory()) {
            yield* walk(full) // Recursive call
          } else if (/\.(png|jpe?g|gif|bmp|webp|tiff|ico|avif)$/i.test(item.name)) {
            yield full
          }
        }
      } catch {
        // no permission or folder doesn't exist
      }
    }

    ;(async () => {
      for (const dir of dirsToScan) {
        for await (const file of walk(dir)) {
          event.sender.send('image-chunk', { path: file, title: path.basename(file) })
        }
      }
      event.sender.send('image-scan-complete')
    })()
  })
  // -----------------------------
  // Video Fetch with Thumbnail
  // -----------------------------
  ipcMain.handle('get-videos', async () => {
    const home = os.homedir()
    const dirsToScan = DEFAULT_SCAN_DIRS.map((d) => path.join(home, d))
    const results = []

    for (const dir of dirsToScan) {
      try {
        await scanDirRecursiveVideosAsync(dir, results)
      } catch (err) {
        console.warn('Skipping folder (probably doesn’t exist):', dir, err)
      }
    }

    const formatted = await Promise.all(
      results.map(async (videoPath) => {
        try {
          const thumbnail = await getVideoThumbnail(videoPath)
          return { path: videoPath, title: path.basename(videoPath), thumbnail }
        } catch (err) {
          console.error('Thumbnail failure for:', videoPath, err.message)
          return { path: videoPath, title: path.basename(videoPath), thumbnail: null }
        }
      })
    )

    return formatted
  })

  // -----------------------------
  // File Protocols
  // -----------------------------
  protocol.registerFileProtocol('image-res', (req, cb) => {
    const url = decodeURIComponent(req.url.replace('image-res:///', ''))
    cb({ path: url })
  })

  protocol.registerStreamProtocol('video-res', (request, callback) => {
    try {
      let filePath = decodeURIComponent(request.url.replace('video-res:///', ''))
      filePath = filePath.replace(/\//g, path.sep)
      const mimeType = mime.getType(filePath) || 'video/mp4'
      const fileStream = fs.createReadStream(filePath)

      callback({
        statusCode: 200,
        headers: { 'Content-Type': mimeType, 'Accept-Ranges': 'bytes' },
        data: fileStream
      })
    } catch (err) {
      console.error('VIDEO STREAM ERROR:', err)
      callback({ statusCode: 404 })
    }
  })

  // -----------------------------
  // Image Info Handler (async)
  // -----------------------------
  ipcMain.handle('get-image-info', async (_, filePath) => {
    const normalizedPath = filePath.replace(/^image-res:\/\/\//, '')
    const stats = await fs.promises.stat(normalizedPath)
    const buffer = await fs.promises.readFile(normalizedPath)
    const dimensions = imageSize(buffer)
    const meta = await sharp(normalizedPath).metadata()

    let exifData = {}
    try {
      exifData = exifParser.create(buffer).parse().tags
    } catch {
      console.error('Error parsing EXIF data for file:', normalizedPath)
    }

    return {
      name: path.basename(normalizedPath),
      fullPath: normalizedPath,
      size: stats.size,
      created: stats.birthtime,
      modified: stats.mtime,
      width: meta.width,
      height: meta.height,
      type: dimensions.type,
      format: meta.format,
      exif: exifData
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
