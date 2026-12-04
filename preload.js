const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    // Agora o nome que o Main.js ouve ('cropAndCutVideo')
    // é o mesmo que o Preload envia.
    cropAndCutVideo: (data) => ipcRenderer.invoke('cropAndCutVideo', data),
    publishVideo: (data) => ipcRenderer.invoke('publish-video', data),
    openExternal: (url) => ipcRenderer.invoke('open-external', url),
    openLocalTerms: () => ipcRenderer.invoke('open-local-terms'),
    concatVideos: (data) => ipcRenderer.invoke('concat-videos', data),

    forceWindowFocus: () => ipcRenderer.invoke('force-window-focus'),
    forceWindowRedraw: () => ipcRenderer.invoke('force-window-redraw'),

    // Adicionar listener para progresso
    onVideoProgress: (callback) => ipcRenderer.on('video-progress', (_event, value) => callback(value)),
    onVideoError: (callback) => ipcRenderer.on('video-error', (_event, value) => callback(value)),

    // VOSK API
    checkModel: () => ipcRenderer.invoke('check-model'),
    downloadModel: () => ipcRenderer.invoke('download-model'),
    extractAudio: (path) => ipcRenderer.invoke('extract-audio', path),
    verifyFile: (path) => ipcRenderer.invoke('verify-file', path),
    saveSrt: (content) => ipcRenderer.invoke('save-srt', content),

    // WHISPER API (New)
    transcribeWhisper: (audioPath) => ipcRenderer.invoke('transcribe-whisper', audioPath),
    onWhisperProgress: (callback) => ipcRenderer.on('whisper-progress', (_event, data) => callback(data)),

    // MEME API
    insertMeme: (data) => ipcRenderer.invoke('insert-meme', data),

    // CLIP API (Renamed)
    processMultiClip: (data) => ipcRenderer.invoke('process-multi-clip', data),

    // WINDOW CONTROLS
    minimizeWindow: () => ipcRenderer.invoke('minimize-window'),
    closeWindow: () => ipcRenderer.invoke('close-window'),

    getLicenseStatus: () => ipcRenderer.invoke('license-status'),
    registerUserEmail: (payload) => ipcRenderer.invoke('register-user-email', payload),
    activateLicenseKey: (payload) => ipcRenderer.invoke('activate-license-key', payload),
    getSystemFont: (fontName) => ipcRenderer.invoke('get-system-font', fontName),

    // THUMBNAIL PREVIEW
    generateThumbnails: (data) => ipcRenderer.invoke('generate-thumbnails', data),

    // APP AUTO-UPDATER
    checkForUpdate: () => ipcRenderer.invoke('updater:check'),
    downloadUpdate: () => ipcRenderer.invoke('updater:download'),
    installUpdate: () => ipcRenderer.invoke('updater:install'),
    onUpdaterStatus: (callback) => {
        const handler = (_event, payload) => callback(payload);
        ipcRenderer.on('updater:status', handler);
        return () => ipcRenderer.removeListener('updater:status', handler);
    },
});
