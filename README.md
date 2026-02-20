# microsoft-file-viewer

An Electron application with React

## Recommended IDE Setup

- [VSCode](https://code.visualstudio.com/) + [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint) + [Prettier](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode)

## Project Setup

### Install

```bash
$ npm install
```

### Development

```bash
$ npm run dev
```

### Build

```bash
# For windows
$ npm run build:win

# For macOS
$ npm run build:mac

# For Linux
$ npm run build:linux
```
pages
1. home page with side navigation that toggles from line/icon only to full view
- menu icon
- all photos
- memories/highlights
- favorites
- folders
  - Desktop
  - Downloads ...
------ bottom showing name i.e Avatar Austine Oduk
                                      austine.oduk00@gmail.com
2. Image/video file view page 
- top bar
  - edit
  - play slideshow
  - delete
  - share
...middle name i.e 20309...857452025.jpg
On right click
  - Copy
  - Copy Address
  - Use as Wallpaper
  - Rename
  - Properties
  - Delete

3. Image Edit page
  - crop (aspect ratio bottom center, save bottom left)
  - brightness
  - others for later ...
  ... Cancel top right

4. file not fount ...