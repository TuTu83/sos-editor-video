const { app, BrowserWindow, ipcMain, dialog, screen, shell } = require('electron');

const { setupUpdater } = require('./updater');
setupUpdater(() => BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0] || null);
const { initializeLicenseSystem } = require('./app/core/bootstrap');
const { execFile } = require('child_process');
const path = require('path');
const fs = require('fs');
const ffmpeg = require('fluent-ffmpeg');

// --- HELPER LOGGING ---
function logDebug(message) {
    console.log(`[DEBUG] ${message}`);
}

// CONFIGURAÇÃO DO CAMINHO DO FFMPEG E FFPROBE
const ffmpegPath = path.join(__dirname, 'bin', 'ffmpeg.exe').replace('app.asar', 'app.asar.unpacked');
const ffprobePath = path.join(__dirname, 'bin', 'ffprobe.exe').replace('app.asar', 'app.asar.unpacked');

// Force ffprobe-static if local binary not found (CRITICAL FIX)
try {
    const ffprobeStatic = require('ffprobe-static');
    let ffprobeBin = ffprobeStatic.path.replace('app.asar', 'app.asar.unpacked');
    if (fs.existsSync(ffprobeBin)) {
        ffmpeg.setFfprobePath(ffprobeBin);
        console.log(`[DEBUG] ffprobe-static configured: ${ffprobeBin}`);
    } else {
         // Fallback to asar path if unpacked doesn't exist (dev mode)
         if (fs.existsSync(ffprobeStatic.path)) {
             ffmpeg.setFfprobePath(ffprobeStatic.path);
         }
    }
} catch (e) {
    console.warn("[WARN] ffprobe-static not found, falling back to local check");
}

if (fs.existsSync(ffmpegPath)) {
    ffmpeg.setFfmpegPath(ffmpegPath);
} else {
    try {
        const ffmpegStatic = require('ffmpeg-static');
        let ffmpegBin = ffmpegStatic.replace('app.asar', 'app.asar.unpacked');
        if (fs.existsSync(ffmpegBin)) {
             ffmpeg.setFfmpegPath(ffmpegBin);
        } else {
             // Fallback for dev mode
             ffmpeg.setFfmpegPath(ffmpegStatic);
        }
    } catch (e) {
        console.error("FFmpeg não encontrado.");
    }
}

// Local override if exists (legacy behavior)
if (fs.existsSync(ffprobePath)) {
    ffmpeg.setFfprobePath(ffprobePath);
}

let mainWindow;

function createWindow() {
    const { width, height } = screen.getPrimaryDisplay().workAreaSize;
    mainWindow = new BrowserWindow({
        width: width,
        height: height,
        icon: path.join(__dirname, 'build', 'icon.ico'),
        frame: false, // Necessário para transparência funcionar corretamente no Windows
        resizable: false,      
        maximizable: false,    
        minimizable: true,     
        fullscreenable: false,
        transparent: true,
        backgroundColor: '#00000000', 
        // Windows 10/11 Transparency Effect
        // backgroundMaterial: 'acrylic', // REMOVIDO: Causa fundo cinza no Windows
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'), 
            nodeIntegration: false,
            contextIsolation: true,
            webSecurity: false 
        }
    });

    const indexPath = fs.existsSync(path.join(__dirname, 'app', 'index.html'))
        ? path.join(__dirname, 'app', 'index.html')
        : path.join(__dirname, 'index.html');

    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url && (url.startsWith('https://') || url.startsWith('http://'))) {
        openUrlInExternalBrowser(url);
    }
    return { action: 'deny' };
});

mainWindow.loadFile(indexPath);
}

app.disableHardwareAcceleration(); // FIX: Re-enabled to allow video loading/decoding. If blinking returns, we must find another way.

app.whenReady().then(async () => {
    try {
        await initializeLicenseSystem(app);
    } catch (err) {
        console.error('Falha ao inicializar sistema de licenca:', err);
    }
    createWindow();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});

// --- IPC HANDLERS ---

ipcMain.handle('open-file-dialog', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
        properties: ['openFile'],
        filters: [{ name: 'Videos', extensions: ['mp4', 'mkv', 'avi', 'mov'] }]
    });
    if (result.canceled) return null;
    return result.filePaths[0];
});

ipcMain.handle('get-video-duration', async (event, filePath) => {
    return new Promise((resolve, reject) => {
        ffmpeg.ffprobe(filePath, (err, metadata) => {
            if (err) reject(err);
            else resolve(metadata.format.duration);
        });
    });
});

// ===================================================================
// AUDIO EXTRACTION & TRANSCRIPTION (WHISPER)
// ===================================================================

ipcMain.handle('extract-audio', async (event, videoPath) => {
    const tempDir = path.join(app.getPath('temp'), 'video_editor_temp');
    if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });
    
    const audioPath = path.join(tempDir, `audio_${Date.now()}.wav`);
    
    return new Promise((resolve, reject) => {
        ffmpeg(videoPath)
            .noVideo()
            .audioCodec('pcm_s16le')
            .audioChannels(1)
            .audioFrequency(16000)
            .output(audioPath)
            .on('end', () => resolve(audioPath))
            .on('error', (err) => reject(err))
            .run();
    });
});

ipcMain.handle('transcribe-whisper', async (event, audioPath) => {
    try {
        // Use dynamic import for ESM module compatibility
        const { pipeline, env } = await import('@xenova/transformers');
        
        // Configure cache directory to a writable location
        env.cacheDir = path.join(app.getPath('userData'), 'models');
        env.allowLocalModels = true;
        env.useBrowserCache = false;

        console.log("Whisper Cache Dir:", env.cacheDir);
        
        // Notify progress for model loading
        const transcriber = await pipeline('automatic-speech-recognition', 'Xenova/whisper-small', {
            // revision: 'main', // Default is 'main'
            progress_callback: (data) => {
                // data: { status: 'progress', file: '...', progress: 0-100, ... }
                if (event && !event.sender.isDestroyed()) {
                     event.sender.send('whisper-progress', data);
                }
            }
        });
        
        // CONVERT AUDIO TO RAW FLOAT32 ARRAY (Required because AudioContext is missing in Node)
        // We use FFmpeg to convert the input WAV to raw PCM float32le 16kHz mono
        const rawPath = audioPath + '.raw';
        
        await new Promise((resolve, reject) => {
            ffmpeg(audioPath)
                .noVideo()
                .audioChannels(1)
                .audioFrequency(16000)
                .audioCodec('pcm_f32le') // 32-bit floating point little-endian
                .format('f32le')         // Force format
                .output(rawPath)
                .on('end', resolve)
                .on('error', reject)
                .run();
        });

        // Read the raw file into a Float32Array
        const buffer = fs.readFileSync(rawPath);
        const float32Array = new Float32Array(buffer.buffer, buffer.byteOffset, buffer.length / 4);

        // Run transcription
        const output = await transcriber(float32Array, {
            chunk_length_s: 30,
            stride_length_s: 5,
            language: 'portuguese',
            task: 'transcribe',
            return_timestamps: 'word'
        });
        
        // Cleanup raw file
        if (fs.existsSync(rawPath)) fs.unlinkSync(rawPath);
        
        return output;
    } catch (error) {
        console.error("Transcription error:", error);
        throw error;
    }
});

ipcMain.handle('save-srt', async (event, content) => {
    const tempDir = path.join(app.getPath('temp'), 'video_editor_temp');
    if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });
    const srtPath = path.join(tempDir, `subtitles_${Date.now()}.srt`);
    fs.writeFileSync(srtPath, content);
    return srtPath;
});

ipcMain.handle('force-window-focus', () => {
    if (mainWindow) mainWindow.focus();
});

ipcMain.handle('force-window-redraw', () => {
    if (mainWindow) {
        const { width, height } = mainWindow.getBounds();
        mainWindow.setSize(width, height + 1);
        mainWindow.setSize(width, height);
    }
});

ipcMain.handle('minimize-window', () => {
    if (mainWindow) mainWindow.minimize();
});

ipcMain.handle('close-window', () => {
    if (mainWindow) mainWindow.close();
});

ipcMain.handle('get-system-font', async (event, fontName) => {
    // Basic mapping for common Windows fonts (Faster fallback)
    const fontMap = {
        'Arial': 'arial.ttf',
        'Arial Black': 'ariblk.ttf',
        'Verdana': 'verdana.ttf',
        'Tahoma': 'tahoma.ttf',
        'Georgia': 'georgia.ttf',
        'Courier New': 'cour.ttf',
        'Times New Roman': 'times.ttf',
        'Impact': 'impact.ttf',
        'Comic Sans MS': 'comic.ttf',
        'Trebuchet MS': 'trebuc.ttf',
        'Segoe UI': 'segoeui.ttf',
        'Microsoft Sans Serif': 'micross.ttf'
    };

    let fileName = fontMap[fontName];
    let fullPath = '';

    // Helper to check file existence and read
    const tryReadFont = (p) => {
        try {
            if (fs.existsSync(p)) {
                return fs.readFileSync(p).toString('base64');
            }
        } catch (e) {
            console.error(`Error reading font at ${p}:`, e);
        }
        return null;
    };

    if (fileName) {
        fullPath = path.join('C:\\Windows\\Fonts', fileName);
        const data = tryReadFont(fullPath);
        if (data) return data;
    }

    // Advanced Registry Search for ANY installed font
    const getFontFromRegistry = () => {
        return new Promise((resolve) => {
            const { exec } = require('child_process');
            exec('reg query "HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Fonts" /s', (err, stdout, stderr) => {
                if (err) {
                    resolve(null);
                    return;
                }
                
                const lines = stdout.split('\r\n');
                const target = fontName.toLowerCase().trim();
                
                for (const line of lines) {
                    if (!line.includes('REG_SZ')) continue;
                    
                    const parts = line.split('REG_SZ');
                    if (parts.length < 2) continue;

                    let namePart = parts[0].trim();
                    let filePart = parts[1].trim();
                    
                    // Normalize registry font name
                    // Remove " (TrueType)", " (OpenType)", etc.
                    const cleanName = namePart.replace(/\s*\(TrueType\)/i, '')
                                            .replace(/\s*\(OpenType\)/i, '')
                                            .replace(/\s*\(PostScript\)/i, '')
                                            .trim().toLowerCase();
                    
                    if (cleanName === target) {
                        resolve(filePart);
                        return;
                    }
                }
                resolve(null);
            });
        });
    };

    const registryFile = await getFontFromRegistry();
    if (registryFile) {
        // Registry can return absolute path or just filename
        if (path.isAbsolute(registryFile)) {
            const data = tryReadFont(registryFile);
            if (data) return data;
        } else {
            // Try Windows Fonts folder
            const data = tryReadFont(path.join('C:\\Windows\\Fonts', registryFile));
            if (data) return data;
            
            // Try Local AppData Fonts (User installed)
            const localAppData = process.env.LOCALAPPDATA;
            if (localAppData) {
                const userFontPath = path.join(localAppData, 'Microsoft\\Windows\\Fonts', registryFile);
                const data2 = tryReadFont(userFontPath);
                if (data2) return data2;
            }
        }
    }

    return null;
});

function parseTimemark(timemark) {
    if (typeof timemark === 'number') return timemark;
    if (typeof timemark !== 'string') return 0;
    
    // Clean up
    timemark = timemark.trim();
    
    const parts = timemark.split(':');
    let seconds = 0;
    
    if (parts.length === 3) {
        seconds += parseFloat(parts[0]) * 3600;
        seconds += parseFloat(parts[1]) * 60;
        seconds += parseFloat(parts[2]);
    } else if (parts.length === 2) {
        seconds += parseFloat(parts[0]) * 60;
        seconds += parseFloat(parts[1]);
    } else {
        seconds = parseFloat(timemark);
    }
    
    if (isNaN(seconds)) return 0;
    return seconds;
}

// Helper to safely invoke ffprobe or fallback to ffmpeg
function getDuration(filePath) {
    return new Promise((resolve) => {
        // Tentar primeiro com ffprobe
        ffmpeg.ffprobe(filePath, (err, meta) => {
            if (!err && meta && meta.format && meta.format.duration) {
                resolve(parseFloat(meta.format.duration));
            } else {
                console.warn(`[getDuration] ffprobe failed for ${filePath}, trying ffmpeg fallback... Error: ${err ? err.message : 'unknown'}`);
                
                // Fallback: usar ffmpeg -i
                let currentFfmpegPath = null;
                const localFfmpeg = path.join(__dirname, 'bin', 'ffmpeg.exe');
                
                if (fs.existsSync(localFfmpeg)) {
                    currentFfmpegPath = localFfmpeg;
                } else {
                    try {
                        currentFfmpegPath = require('ffmpeg-static');
                    } catch (e) {}
                }

                if (!currentFfmpegPath) {
                    console.error("[getDuration] FFmpeg path not found for fallback");
                    resolve(0);
                    return;
                }

                execFile(currentFfmpegPath, ['-i', filePath], (error, stdout, stderr) => {
                    // ffmpeg escreve info no stderr
                    const output = stderr || stdout || '';
                    const match = output.match(/Duration: (\d{2}):(\d{2}):(\d{2}\.\d+)/);
                    if (match) {
                        const hours = parseFloat(match[1]);
                        const minutes = parseFloat(match[2]);
                        const seconds = parseFloat(match[3]);
                        const total = hours * 3600 + minutes * 60 + seconds;
                        console.log(`[getDuration] Fallback success: ${total}s`);
                        resolve(total);
                    } else {
                        console.error("[getDuration] Could not parse duration from ffmpeg output");
                        resolve(0);
                    }
                });
            }
        });
    });
}

ipcMain.handle('concat-videos', async (event, filePaths) => {
    if (!filePaths || filePaths.length === 0) return null;
    
    const tempDir = path.join(app.getPath('temp'), 'video_editor_temp');
    if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });
    const outputPath = path.join(tempDir, `concat_${Date.now()}.mp4`);
    
    // Calculate total duration for progress
    let totalDuration = 0;
    try {
        for (const fp of filePaths) {
            const d = await getDuration(fp);
            totalDuration += d;
        }
        console.log(`[DEBUG-CONCAT] Total calculated duration: ${totalDuration}`);
    } catch (e) {
        console.error("Error calculating total duration for concat:", e);
    }
    
    return new Promise((resolve, reject) => {
        // Create concat list file manually to avoid fluent-ffmpeg's probing
        const listPath = path.join(tempDir, `concat_list_${Date.now()}.txt`);
        try {
            const fileContent = filePaths.map(f => `file '${f.replace(/'/g, "'\\''")}'`).join('\n');
            fs.writeFileSync(listPath, fileContent);
        } catch (err) {
            return reject(err);
        }

        // Determine ffmpeg path
        let currentFfmpegPath = path.join(__dirname, 'bin', 'ffmpeg.exe');
        if (!fs.existsSync(currentFfmpegPath)) {
            try {
                currentFfmpegPath = require('ffmpeg-static');
            } catch (e) {
                return reject(new Error("FFmpeg not found"));
            }
        }

        const args = [
            '-f', 'concat',
            '-safe', '0',
            '-i', listPath,
            '-c', 'copy',
            '-y',
            outputPath
        ];

        console.log('[DEBUG-CONCAT] Running ffmpeg manually:', currentFfmpegPath, args.join(' '));

        const child = execFile(currentFfmpegPath, args, (error, stdout, stderr) => {
            // Clean up list file
            try { fs.unlinkSync(listPath); } catch (e) {}

            if (error) {
                console.error('[DEBUG-CONCAT] Error:', error);
                console.error('[DEBUG-CONCAT] Stderr:', stderr);
                reject(error);
            } else {
                console.log('[DEBUG-CONCAT] Success');
                if (event && !event.sender.isDestroyed()) event.sender.send('video-progress', 100);
                resolve(outputPath);
            }
        });

        // Parse progress from stderr
        if (child.stderr) {
            child.stderr.on('data', (data) => {
                const output = data.toString();
                // Look for time=HH:MM:SS.mm
                const match = output.match(/time=(\d{2}):(\d{2}):(\d{2}\.\d+)/);
                if (match) {
                    const hours = parseFloat(match[1]);
                    const minutes = parseFloat(match[2]);
                    const seconds = parseFloat(match[3]);
                    const currentSeconds = hours * 3600 + minutes * 60 + seconds;
                    
                    let percent = 0;
                    if (totalDuration > 0) {
                        percent = Math.round((currentSeconds / totalDuration) * 100);
                    }
                    
                    if (percent > 100) percent = 100;
                    if (event && !event.sender.isDestroyed()) {
                        event.sender.send('video-progress', percent);
                    }
                }
            });
        }
    });
});

ipcMain.handle('insert-meme', async (event, data) => {
    const { baseVideoPath, memes } = data;
    return insertMemes(baseVideoPath, memes, event);
});

async function insertMemes(baseVideoPath, memes, event) {
    return new Promise((resolve, reject) => {
        const outputPath = baseVideoPath.replace('.mp4', '_memes.mp4');
        
        ffmpeg.ffprobe(baseVideoPath, (err, metadata) => {
            if (err) return reject(err);
            
            const vStream = metadata.streams.find(s => s.codec_type === 'video');
            const duration = metadata.format.duration;
            const width = vStream ? (vStream.width || 1280) : 1280;
            const height = vStream ? (vStream.height || 720) : 720;
            
            console.log(`Base Video for Memes: ${width}x${height}, Dur: ${duration}s`);
            
            const cmd = ffmpeg();
            cmd.input(baseVideoPath);
            cmd.inputOptions(['-hwaccel auto']);
            
            memes.forEach(m => cmd.input(m.path));
            
            // Sort memes by startTime
            memes.sort((a, b) => a.startTime - b.startTime);
            
            const filterParts = [];
            const concatSegments = [];
            let lastPos = 0;
            
            memes.forEach((m, idx) => {
                const segDuration = m.startTime - lastPos;
                
                if (segDuration > 0.1) {
                    const segId = `v_seg_${idx}`;
                    const audId = `a_seg_${idx}`;
                    
                    filterParts.push(`[0:v]trim=start=${lastPos}:end=${m.startTime},setpts=PTS-STARTPTS[${segId}]`);
                    filterParts.push(`[0:a]atrim=start=${lastPos}:end=${m.startTime},asetpts=PTS-STARTPTS[${audId}]`);
                    
                    concatSegments.push(`[${segId}][${audId}]`);
                }
                
                const memeInputIdx = idx + 1;
                const memeVidId = `v_meme_${idx}`;
                
                filterParts.push(`[${memeInputIdx}:v]scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,setsar=1[${memeVidId}]`);
                
                if (m.muted) {
                     const memeAudId = `a_meme_silence_${idx}`;
                     filterParts.push(`[${memeInputIdx}:a]volume=0[${memeAudId}]`);
                     concatSegments.push(`[${memeVidId}][${memeAudId}]`);
                } else {
                     concatSegments.push(`[${memeVidId}][${memeInputIdx}:a]`);
                }
                
                lastPos = m.startTime;
            });
            
            if (lastPos < duration) {
                const segId = `v_seg_final`;
                const audId = `a_seg_final`;
                
                filterParts.push(`[0:v]trim=start=${lastPos},setpts=PTS-STARTPTS[${segId}]`);
                filterParts.push(`[0:a]atrim=start=${lastPos},asetpts=PTS-STARTPTS[${audId}]`);
                
                concatSegments.push(`[${segId}][${audId}]`);
            }
            
            const concatStr = concatSegments.join('') + `concat=n=${concatSegments.length}:v=1:a=1[v][a]`;
            filterParts.push(concatStr);
            
            cmd.complexFilter(filterParts)
                .outputOptions(['-map [v]', '-map [a]?', '-preset superfast', '-crf 23']) // Optimized preset
                .videoCodec('libx264')
                .audioCodec('aac')
                .on('start', (c) => {
                    console.log('Meme Insert CMD:', c);
                    if (event) event.sender.send('video-progress', 91);
                })
                .on('progress', (p) => {
                     let percent = 0;
                     if (p && typeof p.percent === 'number' && !isNaN(p.percent)) {
                         percent = p.percent;
                     } else if (p && p.timemark) {
                         const currentSeconds = parseTimemark(p.timemark);
                         if (duration > 0) {
                             percent = (currentSeconds / duration) * 100;
                         }
                     }
                     
                     if (percent < 0) percent = 0;
                     if (percent > 100) percent = 100;

                     if (event) {
                         const finalPercent = 90 + (percent / 10);
                         event.sender.send('video-progress', Math.min(99, Math.round(finalPercent)));
                     }
                })
                .on('error', (err, stdout, stderr) => {
                    console.error('Meme Insert Error:', err);
                    reject(err);
                })
                .on('end', () => {
                    console.log('Meme Insertion Complete:', outputPath);
                    resolve(outputPath);
                })
                .save(outputPath);
        });
    });
}

ipcMain.handle('generate-thumbnails', async (event, data) => {
    console.log("[DEBUG] generate-thumbnails called with:", data);
    const { videoPath, count = 20 } = data; // Aumentado para 20 para melhor resolução
    
    if (!videoPath || !fs.existsSync(videoPath)) {
        console.error("[DEBUG] Video path not found or invalid:", videoPath);
        return [];
    }

    const tempDir = path.join(app.getPath('temp'), 'video_editor_temp', `thumbs_${Date.now()}`);
    console.log("[DEBUG] Creating temp dir for thumbs:", tempDir);
    
    if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });

    return new Promise((resolve, reject) => {
        console.log("[DEBUG] Starting FFmpeg screenshots...");
        const cmd = ffmpeg(videoPath);
        
        // Try to use hardware acceleration for faster decoding
        cmd.inputOptions(['-hwaccel auto']);

        const screenshotConfig = {
            folder: tempDir,
            filename: 'thumbnail-%i.jpg',
            size: '120x?' // Largura fixa 120px (reduzido para acelerar o carregamento), altura auto
        };

        if (data.duration && data.duration > 0) {
            // Calcular timestamps manualmente
            const timestamps = [];
            // Se o count for muito grande, o FFmpeg pode demorar. 50 é ok.
            const realCount = Math.min(count, 50); 
            
            for (let i = 0; i < realCount; i++) {
                // Distribui uniformemente começando do 0 para alinhar com o início do bloco
                // Ex: duration=10, count=5 -> [0, 2, 4, 6, 8]
                const time = (i * data.duration) / realCount;
                timestamps.push(time);
            }
            console.log(`[DEBUG] Using explicit timestamps (${timestamps.length}):`, timestamps);
            screenshotConfig.timestamps = timestamps;
        } else {
            console.log("[DEBUG] Using auto count (requires ffprobe)");
            screenshotConfig.count = count;
        }

        cmd.on('start', (commandLine) => {
                console.log("[DEBUG] FFmpeg command:", commandLine);
            })
            .on('end', () => {
                console.log("[DEBUG] FFmpeg screenshots finished.");
                // Ler arquivos gerados
                try {
                    const files = fs.readdirSync(tempDir)
                        .filter(f => f.endsWith('.jpg'))
                        .sort((a, b) => {
                             // Sort numerically by extracted number (thumbnail-1, thumbnail-2...)
                             // Note: When using timestamps, filenames might differ depending on version, 
                             // but usually it's thumbnail-1.jpg, thumbnail-2.jpg etc if %i is used
                             // OR it uses seconds. Let's check.
                             // fluent-ffmpeg docs say: "filename: pattern" -> uses %i for index or %s for seconds
                             
                             // If using timestamps, fluent-ffmpeg usually produces filenames based on the pattern provided.
                             // If we used %i, it should be sequential.
                             
                             const matchA = a.match(/thumbnail-(\d+)/);
                             const matchB = b.match(/thumbnail-(\d+)/);
                             
                             // Fallback if regex fails (maybe timestamps in name?)
                             if (!matchA || !matchB) return a.localeCompare(b);
                             
                             const numA = parseInt(matchA[1]);
                             const numB = parseInt(matchB[1]);
                             return numA - numB;
                        }) 
                        .map(f => path.join(tempDir, f));
                    
                    console.log(`[DEBUG] Found ${files.length} thumbnails.`);
                    resolve(files);
                } catch (e) {
                    console.error("[DEBUG] Error reading thumbnails directory:", e);
                    resolve([]);
                }
            })
            .on('error', (err) => {
                console.error("[DEBUG] Thumbnail generation error:", err);
                resolve([]); // Não falhar o app
            })
            .screenshots(screenshotConfig);
    });
});

ipcMain.handle('process-multi-clip', async (event, data) => {
    const { clips, width, height } = data; // Array of { path, start, end }

    const tempDir = path.join(app.getPath('temp'), 'video_editor_temp');
    if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });

    const finalOutputPath = path.join(tempDir, `concat_video_${Date.now()}.mp4`);
    
    // Ensure FFmpeg path
    let ffmpegPath = path.join(__dirname, 'bin', 'ffmpeg.exe');
    if (!fs.existsSync(ffmpegPath)) {
        try { 
            const staticPath = require('ffmpeg-static');
            if (staticPath) ffmpegPath = staticPath;
        } catch(e) {}
    }
    if (!fs.existsSync(ffmpegPath)) {
        throw new Error("FFmpeg binary not found.");
    }
    ffmpeg.setFfmpegPath(ffmpegPath);

    // Ensure FFprobe path
    let ffprobePath = ffmpegPath.replace('ffmpeg.exe', 'ffprobe.exe');
    if (!fs.existsSync(ffprobePath)) {
        try {
            const staticProbe = require('ffprobe-static').path;
            if (staticProbe) ffprobePath = staticProbe;
        } catch(e) {}
    }
    if (fs.existsSync(ffprobePath)) {
        ffmpeg.setFfprobePath(ffprobePath);
    }

    return new Promise(async (resolve, reject) => {
        const cmd = ffmpeg();
        
        console.log(`[DEBUG_MULTI] Starting process-multi-clip with ${clips.length} clips.`);
        clips.forEach((c, i) => console.log(`[DEBUG_MULTI] Clip ${i}: ${c.path} (Start: ${c.start}, End: ${c.end}, FadeIn: ${c.fadeIn}, FadeOut: ${c.fadeOut})`));

        // Ensure even dimensions for libx264
        const safeWidth = width ? ((width >> 1) << 1) : 1280;
        const safeHeight = height ? ((height >> 1) << 1) : 720;

        // 1. Add Inputs with trimming options and check audio
        const processedClips = [];
        
        try {
            for (let i = 0; i < clips.length; i++) {
                const clip = clips[i];
                // Validate numbers
                let start = parseFloat(clip.start) || 0;
                let end = parseFloat(clip.end) || 0;
                let duration = end - start;
                
                if (duration <= 0) duration = 0.1; // Safety

                // Check for audio stream and get duration
                let hasAudio = false;
                let fileDuration = 0;
                try {
                    const metadata = await new Promise((res, rej) => {
                        ffmpeg.ffprobe(clip.path, (err, meta) => {
                            if (err) rej(err);
                            else res(meta);
                        });
                    });
                    if (metadata && metadata.streams) {
                        hasAudio = metadata.streams.some(s => s.codec_type === 'audio');
                    }
                    if (metadata && metadata.format && metadata.format.duration) {
                        fileDuration = parseFloat(metadata.format.duration);
                    }
                } catch (e) {
                    console.warn(`Probe failed for ${clip.path}, assuming audio exists:`, e);
                    hasAudio = true; // Keep fallback true to avoid silence on valid files if probe fails
                }
                
                // Clamp duration to actual file duration if available, but be lenient
                if (fileDuration > 0) {
                     // Only clamp if significantly larger to avoid cutting off valid content 
                     // due to metadata mismatch.
                     // We trust the user/frontend values more than the probe for small diffs.
                     if (start > fileDuration) {
                         console.log(`[Main] Adjusting start ${start} to fileDuration ${fileDuration}`);
                         start = Math.max(0, fileDuration - 0.1);
                     }
                     
                     if (end > fileDuration) {
                         console.log(`[Main] Requested end ${end} exceeds duration ${fileDuration}.`);
                         // Do not strictly clamp end to fileDuration as it might cause the 11s drop issue.
                         // FFmpeg handles EOF gracefully.
                         // end = fileDuration; 
                     }
                     
                     // Recalculate duration
                     duration = end - start;
                     if (duration <= 0) duration = 0.1;
                }
                
                processedClips.push({ ...clip, start, end, duration, hasAudio });

                // Use -ss and -t as input options to trim efficiently
                cmd.input(clip.path)
                   .inputOptions([`-ss ${start.toFixed(3)}`, `-t ${duration.toFixed(3)}`]);
            }
        } catch (err) {
            return reject(err);
        }

        // ARCHITECTURE REFACTOR:
        // 1. Process each clip INDIVIDUALLY to an intermediate MP4 (Scale + Trim)
        // 2. Use CONCAT DEMUXER (txt file) to join them. This is robust.
        
        const intermediateFiles = [];

        try {
            // STEP 1: Process each clip
            for (let i = 0; i < processedClips.length; i++) {
                const clip = processedClips[i];
                const start = parseFloat(clip.start) || 0;
                const end = parseFloat(clip.end) || 0;
                let duration = Math.max(0.1, end - start);
                
                // Ensure fade values are numbers
                const fadeIn = parseFloat(clip.fadeIn) || 0;
                const fadeOut = parseFloat(clip.fadeOut) || 0;
                const fadeInColor = clip.fadeInColor || 'black';
                const fadeOutColor = clip.fadeOutColor || 'black';
                const fadeInEffect = clip.fadeInEffect || 'fade';
                const fadeOutEffect = clip.fadeOutEffect || 'fade';
                
                const clipOutputPath = path.join(tempDir, `clip_${i}_${Date.now()}.mp4`);
                intermediateFiles.push(clipOutputPath);

                await new Promise((resolveClip, rejectClip) => {
                    const argsClip = [
                        '-y',
                        '-hide_banner',
                        '-loglevel', 'error', 
                        '-ss', start.toFixed(3),
                        '-t', duration.toFixed(3),
                        '-i', clip.path,
                    ];
                    
                    // Build Complex Filter Graph for ONE clip
                    let filterGraph = [];
                    let currentV = '0:v';
                    
                    // 1. Base Scaling/Formatting
                    const scaleFilter = `scale=${safeWidth}:${safeHeight}:force_original_aspect_ratio=decrease,pad=${safeWidth}:${safeHeight}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30,format=yuv420p`;
                    filterGraph.push(`[${currentV}]${scaleFilter}[v_scaled]`);
                    currentV = 'v_scaled';

                    // 2. Fade In
                    if (fadeIn > 0) {
                         if (fadeInEffect === 'flash') {
                             filterGraph.push(`[${currentV}]fade=t=in:st=0:d=${fadeIn}:color=white[v_in]`);
                             currentV = 'v_in';
                         } else if (fadeInEffect.startsWith('slide_')) {
                             const bgLabel = 'bg_in';
                             filterGraph.push(`color=c=black:s=${safeWidth}x${safeHeight}[${bgLabel}]`);
                             let xExpr = '0', yExpr = '0';
                             if (fadeInEffect === 'slide_left') xExpr = `if(lte(t,${fadeIn}), -w+(t/${fadeIn})*w, 0)`;
                             else if (fadeInEffect === 'slide_right') xExpr = `if(lte(t,${fadeIn}), w-(t/${fadeIn})*w, 0)`;
                             else if (fadeInEffect === 'slide_up') yExpr = `if(lte(t,${fadeIn}), -h+(t/${fadeIn})*h, 0)`;
                             else if (fadeInEffect === 'slide_down') yExpr = `if(lte(t,${fadeIn}), h-(t/${fadeIn})*h, 0)`;
                             filterGraph.push(`[${bgLabel}][${currentV}]overlay=x=${xExpr}:y=${yExpr}:shortest=1[v_in]`);
                             currentV = 'v_in';
                         } else if (fadeInEffect === 'zoom_in') {
                             filterGraph.push(`[${currentV}]zoompan=z='if(lte(time,${fadeIn}), 1.2-0.2*(time/${fadeIn}), 1)':x='iw/2-(iw/zoom)/2':y='ih/2-(ih/zoom)/2':d=1:fps=30:s=${safeWidth}x${safeHeight}[v_zoom_in]`);
                             filterGraph.push(`[v_zoom_in]fade=t=in:st=0:d=${fadeIn}[v_in]`);
                             currentV = 'v_in';
                         } else if (fadeInEffect === 'zoom_out') {
                             filterGraph.push(`[${currentV}]zoompan=z='if(lte(time,${fadeIn}), 1+0.2*(time/${fadeIn}), 1)':x='iw/2-(iw/zoom)/2':y='ih/2-(ih/zoom)/2':d=1:fps=30:s=${safeWidth}x${safeHeight}[v_zoom_out]`);
                             filterGraph.push(`[v_zoom_out]fade=t=in:st=0:d=${fadeIn}[v_in]`);
                             currentV = 'v_in';
                         } else if (fadeInEffect === 'wipe_circle') {
                             filterGraph.push(`[${currentV}]vignette=a='if(lte(t,${fadeIn}), (t/${fadeIn})*(PI/2), PI/2)':x0=w/2:y0=h/2[v_in]`);
                             currentV = 'v_in';
                         } else {
                             filterGraph.push(`[${currentV}]fade=t=in:st=0:d=${fadeIn}:color=${fadeInColor}[v_in]`);
                             currentV = 'v_in';
                         }
                    }

                    // 3. Fade Out
                    if (fadeOut > 0) {
                         const fadeOutStart = Math.max(0, duration - fadeOut);
                         if (fadeOutEffect === 'flash') {
                             filterGraph.push(`[${currentV}]fade=t=out:st=${fadeOutStart.toFixed(3)}:d=${fadeOut}:color=white[v_out_tmp]`);
                             currentV = 'v_out_tmp';
                         } else if (fadeOutEffect.startsWith('slide_')) {
                             const bgLabel = 'bg_out';
                             filterGraph.push(`color=c=black:s=${safeWidth}x${safeHeight}[${bgLabel}]`);
                             const tRel = `(t-${fadeOutStart})`;
                             const cond = `gte(t,${fadeOutStart})`;
                             let xExpr = '0', yExpr = '0';
                             if (fadeOutEffect === 'slide_left') xExpr = `if(${cond}, -(${tRel}/${fadeOut})*w, 0)`;
                             else if (fadeOutEffect === 'slide_right') xExpr = `if(${cond}, (${tRel}/${fadeOut})*w, 0)`;
                             else if (fadeOutEffect === 'slide_up') yExpr = `if(${cond}, -(${tRel}/${fadeOut})*h, 0)`;
                             else if (fadeOutEffect === 'slide_down') yExpr = `if(${cond}, (${tRel}/${fadeOut})*h, 0)`;
                             filterGraph.push(`[${bgLabel}][${currentV}]overlay=x=${xExpr}:y=${yExpr}:shortest=1[v_out_tmp]`);
                             currentV = 'v_out_tmp';
                         } else if (fadeOutEffect === 'zoom_in') {
                             filterGraph.push(`[${currentV}]zoompan=z='if(gte(time,${fadeOutStart}), 1+0.5*((time-${fadeOutStart})/${fadeOut}), 1)':x='iw/2-(iw/zoom)/2':y='ih/2-(ih/zoom)/2':d=1:fps=30:s=${safeWidth}x${safeHeight}[v_zoom_in_out]`);
                             filterGraph.push(`[v_zoom_in_out]fade=t=out:st=${fadeOutStart.toFixed(3)}:d=${fadeOut}[v_out_tmp]`);
                             currentV = 'v_out_tmp';
                         } else if (fadeOutEffect === 'zoom_out') {
                             const bgLabel = 'bg_out_zoom';
                             filterGraph.push(`color=c=black:s=${safeWidth}x${safeHeight}[${bgLabel}]`);
                             const tRel = `(time-${fadeOutStart})`;
                             filterGraph.push(`[${currentV}]scale=w='iw*(1-min(1,max(0,${tRel}/${fadeOut})))':h=-1:eval=frame[v_scaled_down]`);
                             filterGraph.push(`[${bgLabel}][v_scaled_down]overlay=x='(W-w)/2':y='(H-h)/2'[v_out_tmp]`);
                             currentV = 'v_out_tmp';
                         } else if (fadeOutEffect === 'wipe_circle') {
                             filterGraph.push(`[${currentV}]vignette=a='if(gte(t,${fadeOutStart}), PI/2 - ((t-${fadeOutStart})/${fadeOut})*(PI/2), PI/2)':x0=w/2:y0=h/2[v_out_tmp]`);
                             currentV = 'v_out_tmp';
                         } else {
                             filterGraph.push(`[${currentV}]fade=t=out:st=${fadeOutStart.toFixed(3)}:d=${fadeOut}:color=${fadeOutColor}[v_out_tmp]`);
                             currentV = 'v_out_tmp';
                         }
                    }

                    // Map final video output
                    filterGraph.push(`[${currentV}]null[v_out]`);

                    // Audio Filters
                    if (clip.hasAudio) {
                        let af = 'aresample=48000,aformat=channel_layouts=stereo';
                        if (fadeIn > 0) af += `,afade=t=in:st=0:d=${fadeIn}`;
                        if (fadeOut > 0) {
                            const fadeOutStart = Math.max(0, duration - fadeOut);
                            af += `,afade=t=out:st=${fadeOutStart.toFixed(3)}:d=${fadeOut}`;
                        }
                        filterGraph.push(`[0:a]${af}[a_out]`);
                    } else {
                        filterGraph.push(`anullsrc=channel_layout=stereo:sample_rate=48000:d=${duration.toFixed(3)}[a_out]`);
                    }

                    argsClip.push('-filter_complex', filterGraph.join(';'));
                    argsClip.push('-map', '[v_out]', '-map', '[a_out]?');
                    argsClip.push('-c:a', 'aac');

                    // Encoding options - Robustness
                    argsClip.push(
                        '-r', '30', // Enforce output frame rate
                        '-c:v', 'libx264', 
                        '-preset', 'superfast', 
                        '-crf', '23',
                        '-max_muxing_queue_size', '4096', 
                        '-avoid_negative_ts', 'make_zero',
                        '-fflags', '+genpts',
                        '-video_track_timescale', '90000' // Force consistent timebase
                    );
                    
                    argsClip.push(clipOutputPath);
                    
                    console.log(`[ProcessMultiClip] Processing clip ${i} with args:`, argsClip.join(' '));
                    
                    const childClip = require('child_process').spawn(ffmpegPath, argsClip);
                    
                    let stderr = '';
                    childClip.stderr.on('data', d => stderr += d.toString());
                    
                    childClip.on('close', (code) => {
                        if (code === 0) resolveClip();
                        else {
                            console.error(`[ProcessMultiClip] Clip ${i} failed. Code: ${code}. Stderr: ${stderr}`);
                            rejectClip(new Error(`Clip ${i} failed with code ${code}: ${stderr}`));
                        }
                    });
                });
            }
            
            // STEP 2: Concat Demuxer
            
            const concatListPath = path.join(tempDir, `concat_list_${Date.now()}.txt`);
            const concatContent = intermediateFiles.map(f => `file '${f.replace(/\\/g, '/')}'`).join('\n');
            fs.writeFileSync(concatListPath, concatContent);
            
            console.log(`[DEBUG_MULTI] Concat List Content:\n${concatContent}`);
            console.log(`[DEBUG_MULTI] Intermediate Files Count: ${intermediateFiles.length}`);

            const concatArgs = [
                '-y',
                '-f', 'concat',
                '-safe', '0',
                '-i', concatListPath,
                '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '20', // RE-ENCODE to guarantee stream continuity
                '-r', '30', // Force frame rate on output
                '-max_muxing_queue_size', '4096',
                '-c:a', 'aac',
                finalOutputPath
            ];
            
            await new Promise((resolveConcat, rejectConcat) => {
                 const childConcat = require('child_process').spawn(ffmpegPath, concatArgs);
                 childConcat.on('close', (code) => {
                     if (code === 0) resolveConcat();
                     else rejectConcat(new Error(`Concat failed with code ${code}`));
                 });
            });
            
            resolve(finalOutputPath);

        } catch (err) {
            reject(err);
        }
        
        // STOP EXECUTION HERE (The rest of the old code is skipped)
        return; 

        // --- OLD CODE BELOW (Kept for reference but unreachable) ---
        // 2. Build Complex Filter
        /*
        const filterComplex = [];
        ...
        */
    });
});

ipcMain.handle('cropAndCutVideo', async (event, data) => {
    try {
        console.log('=== [DEBUG] cropAndCutVideo INVOKED ===');
        const { 
            inputPath, startTime, endTime, text, posX, posY, 
            textColor, bgColor, bgOpacity, fontSize, isBold, isItalic, isUnderline, overlayWidth, lineWidths, videoWidth, videoHeight, // ADDED videoHeight
            isMuted, externalAudioPath, audioStartTime, audioEndTime,
            videoVolume, audioVolume, bgRounding, bgImageBase64,
            subtitlePath, // New parameter for SRT path
            blurRegions, // New parameter for watermark removal
            adjBrightness, adjContrast, adjSaturation, // Adjustments
            skipTrimming, // Flag to skip start/duration trimming
            fadeIn, fadeOut, fadeInColor, fadeOutColor, fadeInEffect, fadeOutEffect, // Fade parameters
            textOverlayData // New: Per-overlay data
        } = data;
        console.log("Recebido bgImageBase64?", !!bgImageBase64);
        if (bgImageBase64) console.log("bgImageBase64 length:", bgImageBase64.length);
        
        console.log("Recebido subtitlePath?", subtitlePath);
        console.log("skipTrimming:", skipTrimming);
        console.log("Fades:", fadeIn, fadeOut, fadeInColor, fadeOutColor);
        console.log(`[DEBUG_CROP] Processing cropAndCutVideo. Input: ${inputPath}`);
        console.log(`[DEBUG_CROP] skipTrimming: ${skipTrimming}, startTime: ${startTime}, endTime: ${endTime}`);
        
        const tempDir = path.join(app.getPath('temp'), 'video_editor_temp');
        if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });
        
        const outputPath = path.join(tempDir, `output_${Date.now()}.mp4`);
        const textFilePath = path.join(tempDir, `text_${Date.now()}.txt`);

        console.log('[DEBUG_CROP] Preparing FFmpeg command...');

        return new Promise((resolve, reject) => {
            let command = ffmpeg(inputPath);
            
            // Performance optimization - DISABLED HW ACCEL TO FIX STALLS
            // command.inputOptions(['-hwaccel auto']);
            command.inputOptions(['-hwaccel none']);
            
            if (!skipTrimming) {
                const start = parseFloat(startTime);
                const end = parseFloat(endTime);
                let duration = end - start;
                
                if (isNaN(start) || start < 0) throw new Error("Invalid Start Time");
                if (isNaN(duration) || duration <= 0) duration = 0.1;

                logDebug(`Applying Input Seek: -ss ${start.toFixed(3)} -t ${duration.toFixed(3)}`);
                // Use INPUT seeking for reliability on large files
                command.inputOptions([`-ss ${start.toFixed(3)}`]);
                command.outputOptions([`-t ${duration.toFixed(3)}`]);
            }

            command
                .videoCodec('libx264')
                .audioCodec('aac')
            .outputOptions(['-preset superfast', '-crf 23', '-pix_fmt yuv420p', '-r 30']); // Changed to superfast for speed

        let videoStreamLabel = '0:v';
        // Track the next available input index (0 is the main video)
        let nextInputIndex = 1;
        const complexFilters = [];

        // --- Adjustments Filter (Incremental Tool) ---
        if (adjBrightness !== undefined && adjContrast !== undefined && adjSaturation !== undefined) {
             const b = parseFloat(adjBrightness);
             const c = parseFloat(adjContrast);
             const s = parseFloat(adjSaturation);
             
             // Check if values are valid numbers and deviate from default (1.0)
             if (!isNaN(b) && !isNaN(c) && !isNaN(s) && 
                (Math.abs(b - 1.0) > 0.01 || Math.abs(c - 1.0) > 0.01 || Math.abs(s - 1.0) > 0.01)) {
                 // Mapping:
                 // CSS Brightness (0..2, 1=def) -> EQ Brightness (-1..1, 0=def) => EQ = CSS - 1
                 // CSS Contrast (0..2, 1=def) -> EQ Contrast (0..2, 1=def) => Direct
                 // CSS Saturation (0..3, 1=def) -> EQ Saturation (0..3, 1=def) => Direct
                 
                 const eqBrightness = (b - 1.0).toFixed(2);
                 const eqContrast = c.toFixed(2);
                 const eqSaturation = s.toFixed(2);
                 
                 complexFilters.push({
                     filter: 'eq',
                     options: `brightness=${eqBrightness}:contrast=${eqContrast}:saturation=${eqSaturation}`,
                     inputs: [videoStreamLabel],
                     outputs: ['v_eq']
                 });
                 videoStreamLabel = 'v_eq';
             }
        }

        // --- Watermark Removal (Delogo with Edge Protection) ---
        // Strategy: Pad -> Delogo -> Crop
        // This allows 'delogo' to work at edges (even 0,0) without crashing (error 4294967274),
        // and provides the best "Inpainting" quality to remove watermarks invisibly.
        
        if (Array.isArray(blurRegions) && blurRegions.length > 0) {
            
            // 1. Apply global padding (20px border) to ensure delogo never hits the edge
            // 2. Fill borders with MIRROR mode to prevent black artifacts in delogo interpolation
            const padLabel = `v_pad_start`;
            const fillLabel = `v_pad_fill`;
            const PADDING = 20; 
            
            // Step 1: Add Black Padding
            complexFilters.push({
                filter: 'pad',
                options: `w=iw+${PADDING*2}:h=ih+${PADDING*2}:x=${PADDING}:y=${PADDING}:color=black`,
                inputs: [videoStreamLabel],
                outputs: [padLabel]
            });

            // Step 2: Fill the padding with mirrored video content
            // This ensures delogo sees continuity at the edges instead of a hard black border.
            complexFilters.push({
                filter: 'fillborders',
                options: `left=${PADDING}:right=${PADDING}:top=${PADDING}:bottom=${PADDING}:mode=mirror`,
                inputs: [padLabel],
                outputs: [fillLabel]
            });

            videoStreamLabel = fillLabel;

            blurRegions.forEach((region, index) => {
                let x = parseInt(region.x);
                let y = parseInt(region.y);
                let w = parseInt(region.w);
                let h = parseInt(region.h);
                
                if (isNaN(x) || isNaN(y) || isNaN(w) || isNaN(h)) return;

                // Adjust coordinates to account for padding
                // Original (0,0) is now at (20,20)
                x += PADDING;
                y += PADDING;

                // Force even dimensions/coords (safe for yuv420p)
                x = Math.floor(x / 2) * 2;
                y = Math.floor(y / 2) * 2;
                w = Math.floor(w / 2) * 2;
                h = Math.floor(h / 2) * 2;

                    if (w >= 4 && h >= 4) {
                     const delogoLabel = `v_delogo_${index}`;
                     console.log(`[FFMPEG] Applying Delogo (Padded): x=${x}:y=${y}:w=${w}:h=${h}`);
                     
                     // 1. Expanded Delogo with Deep Background Copy
                     // EXPAND: Significantly increased to 10px.
                     // Why? To step completely OUTSIDE the "glow" or "halo" of the watermark.
                     // The delogo filter will now interpolate using ONLY clean background pixels far from the artifact.
                     const EXPAND = 10;
                     
                     // Safe expansion logic (ensure we don't go negative, though PADDING=20 makes this safe)
                     const dx = Math.max(0, x - EXPAND);
                     const dy = Math.max(0, y - EXPAND);
                     const dw = w + (EXPAND * 2);
                     const dh = h + (EXPAND * 2);

                     complexFilters.push({
                         filter: 'delogo',
                         options: `x=${dx}:y=${dy}:w=${dw}:h=${dh}:show=0`,
                         inputs: [videoStreamLabel],
                         outputs: [delogoLabel]
                     });

                     // 2. Post-Processing Chain (Advanced Watermark Removal)
                     // Goal: Polish the delogo result locally (Split -> Crop -> Effects -> Feather -> Overlay)
                     // Filters: Boxblur -> Eq -> Noise -> Unsharp -> GEQ (Alpha) -> Overlay
                     
                     const bgLabel = `v_pp_bg_${index}`;
                     const fgLabel = `v_pp_fg_${index}`;
                     const cropLabel = `v_pp_crop_${index}`;
                     const blurLabel = `v_pp_blur_${index}`;
                     const eqLabel = `v_pp_eq_${index}`;
                     const noiseLabel = `v_pp_noise_${index}`;
                     const unsharpLabel = `v_pp_unsharp_${index}`;
                     const alphaLabel = `v_pp_alpha_${index}`;
                     const nextLabel = `v_done_${index}`;

                     // Split: Background (keep) vs Foreground (process)
                     complexFilters.push({
                         filter: 'split',
                         options: '2',
                         inputs: [delogoLabel],
                         outputs: [bgLabel, fgLabel]
                     });

                     // Crop region
                     complexFilters.push({
                         filter: 'crop',
                         options: `w=${w}:h=${h}:x=${x}:y=${y}`,
                         inputs: [fgLabel],
                         outputs: [cropLabel]
                     });

                     // A) Reconstruct: Gaussian Blur (Professional Organic Smoothness)
                    // Replaces Boxblur. 'gblur' creates a natural, non-blocky diffusion.
                    // sigma=3.0 ensures we kill any remaining delogo artifacts.
                    complexFilters.push({
                        filter: 'gblur',
                        options: 'sigma=3.0:steps=2',
                        inputs: [cropLabel],
                        outputs: [blurLabel]
                    });

                    // B) Luminance & Color Correction (Natural Camouflage Strategy)
                    // Previous "Aggressive Lift" caused a visible "light" or "glow" in the patch.
                    // New Strategy: Neutrality.
                    // gamma=1.03: Barely lift midtones to counter delogo shadowing.
                    // brightness=0.00: Do NOT lift black floor (prevents grey box on black backgrounds).
                    // contrast=1.02: Slight contrast recovery.
                    // saturation=1.05: Slight color recovery.
                    complexFilters.push({
                        filter: 'eq',
                        options: 'gamma=1.03:contrast=1.02:brightness=0.00:saturation=1.05', 
                        inputs: [blurLabel],
                        outputs: [eqLabel]
                    });

                    // C) Grain/Noise (Cinema Texture Match)
                    // alls=4: Moderate grain. 5 was slightly too aggressive/visible.
                    complexFilters.push({
                        filter: 'noise',
                        options: 'alls=4:allf=t',
                        inputs: [eqLabel],
                        outputs: [noiseLabel]
                    });

                    // D) Unsharp (Micro-Contrast Restoration)
                    // 3:3:0.3: Very gentle sharpening. High values create "halos" (glows) at edges.
                    complexFilters.push({
                        filter: 'unsharp',
                        options: '3:3:0.3',
                        inputs: [noiseLabel],
                        outputs: [unsharpLabel]
                    });

                    // E) Feathering / Soft Mask (Seamless Blend - Universal Method)
                    // Replaces 'geq' which fails on some FFmpeg versions (Error 2880417800).
                    // Strategy: Create a Black/White mask using Drawbox + Blur -> Alphamerge
                    
                    const maskBgLabel = `v_pp_mask_bg_${index}`;
                    const maskBoxLabel = `v_pp_mask_box_${index}`;
                    const maskBlurLabel = `v_pp_mask_blur_${index}`;
                    const splitLabel = `v_pp_split_${index}`;
                    const baseLabel = `v_pp_base_${index}`;
                    
                    // Calculate safe feather size (Tight blend to cover dark edges)
                    // Reduced max feather from 8 to 6 to minimize visibility of the underlying dark delogo.
                    const feather = Math.min(6, Math.floor(w / 8), Math.floor(h / 8));
                    const fSize = Math.max(1, feather);

                     // Split unsharp output: 1 for Base, 1 for Mask Generation
                     complexFilters.push({
                         filter: 'split',
                         options: '2',
                         inputs: [unsharpLabel],
                         outputs: [baseLabel, maskBgLabel]
                     });

                     // 1. Create Black Background (Reset mask)
                     const maskTmpLabel = `${maskBgLabel}_tmp`;
                     complexFilters.push({
                         filter: 'drawbox',
                         options: `x=0:y=0:w=iw:h=ih:color=black:t=fill`,
                         inputs: [maskBgLabel],
                         outputs: [maskTmpLabel]
                     });

                     // 2. Draw White Inner Box (The visible area)
                     complexFilters.push({
                         filter: 'drawbox',
                         options: `x=${fSize}:y=${fSize}:w=iw-${fSize*2}:h=ih-${fSize*2}:color=white:t=fill`,
                         inputs: [maskTmpLabel],
                         outputs: [maskBoxLabel]
                     });

                     // 3. Blur the mask to create feather gradient
                     complexFilters.push({
                         filter: 'boxblur',
                         options: `luma_radius=${fSize}:luma_power=1`,
                         inputs: [maskBoxLabel],
                         outputs: [maskBlurLabel]
                     });

                     // 4. Apply Mask to Base using Alphamerge
                     complexFilters.push({
                         filter: 'alphamerge',
                         inputs: [baseLabel, maskBlurLabel],
                         outputs: [alphaLabel]
                     });

                     // Overlay with alpha blending
                     complexFilters.push({
                         filter: 'overlay',
                         options: `x=${x}:y=${y}:eof_action=pass`,
                         inputs: [bgLabel, alphaLabel],
                         outputs: [nextLabel]
                     });

                     videoStreamLabel = nextLabel;
                }
            });

            // 2. Crop back to original size
            // We use 'iw' and 'ih' of the PADDED video here? No, crop accepts w/h as output size.
            // But we need to know the original size.
            // Actually, we can just subtract the padding we added.
            // iw-40, ih-40.
            
            const cropLabel = `v_depad_end`;
            complexFilters.push({
                filter: 'crop',
                options: `w=iw-${PADDING*2}:h=ih-${PADDING*2}:x=${PADDING}:y=${PADDING}`,
                inputs: [videoStreamLabel],
                outputs: [cropLabel]
            });
            videoStreamLabel = cropLabel;
        }

        let bgSvgPath = null;
        let textConfig = null;
        // let nextInputIndex = 1; // ALREADY DECLARED AT TOP
        
        if (Array.isArray(textOverlayData) && textOverlayData.length > 0) {
            console.log(`[FFMPEG] Processing ${textOverlayData.length} text overlays`);
            
            textOverlayData.forEach((overlay, idx) => {
                const { imageBase64, startTime, endTime, rawText, centerX, centerY, fontSize, color, boxWidth, boxHeight, bgColor, bgOpacity, animIn, animOut } = overlay;
                
                const hasImage = !!imageBase64;
                const hasText = rawText && String(rawText).trim().length > 0;
                if (!hasImage && !hasText) return;

                const st = (typeof startTime === 'number' && !isNaN(startTime) && startTime >= 0) ? startTime : 0;
                let et = (typeof endTime === 'number' && !isNaN(endTime) && endTime > 0) ? endTime : 9999;
                
                // Força o overlay a aparecer mesmo que t=0
                // Se o tempo de fim for muito curto, ajusta para garantir visibilidade mínima
                const safeEt = Math.max(et, st + 0.1);
                
                // CORREÇÃO: Se safeEt foi ajustado (porque et era <= st), atualizamos et
                if (safeEt > et) et = safeEt;

                console.log(`[FFmpeg Overlay] idx=${idx} st=${st} et=${et} safeEt=${safeEt} animIn=${animIn} animOut=${animOut}`);

                const inEff = animIn || 'none';
                const outEff = animOut || 'none';

                // Calcula a duração disponível para animações
                const totalOverlayDuration = safeEt - st;
                // Define a duração da animação dinamicamente:
                // - Padrão: 0.5s
                // - Se o vídeo for curto, usa metade da duração total para evitar sobreposição de entrada/saída
                const animDurVal = Math.min(0.5, totalOverlayDuration / 2);
                const animDur = animDurVal.toFixed(3); // Ensure string with fixed decimals for filter

                if (hasImage) {
                    const overlayPath = path.join(tempDir, `overlay_${Date.now()}_${idx}.png`);
                    try {
                        fs.writeFileSync(overlayPath, Buffer.from(imageBase64, 'base64'));
                    } catch (e) {
                        console.error("Failed to write overlay image, will fallback to text:", e);
                    }

                    if (fs.existsSync(overlayPath)) {
                        const inputIdx = nextInputIndex++;
                        command.input(overlayPath).inputOptions(['-loop 1']);
                        let ovLabel = `${inputIdx}:v`;

                        // Helper para detectar fade (inclui variações com fade no nome ou zoom)
                        const hasFadeIn = inEff.includes('fade') || inEff === 'zoom_in';
                        const hasFadeOut = outEff.includes('fade') || outEff === 'zoom_out';

                        // 1. SEMPRE Aplica formato RGBA para garantir transparência correta (crucial para st=0)
                        const fmtLabel = `v_ov_fmt_${idx}`;
                        complexFilters.push({
                            filter: 'format',
                            options: 'rgba',
                            inputs: [ovLabel],
                            outputs: [fmtLabel]
                        });
                        ovLabel = fmtLabel;

                        // 2. Aplica Fade In
                        if (hasFadeIn) {
                            const fadeInLabel = `v_ov_fadein_${idx}`;
                            complexFilters.push({
                                filter: 'fade',
                                options: `t=in:st=${st}:d=${animDur}:alpha=1`,
                                inputs: [ovLabel],
                                outputs: [fadeInLabel]
                            });
                            ovLabel = fadeInLabel;
                        }

                        // 3. Aplica Fade Out
                        // IMPORTANTE: O fade out deve terminar em safeEt.
                        // Então começa em safeEt - animDur.
                        // Se safeEt for 10.0 e animDur 0.5, fade começa em 9.5 e termina em 10.0 (invisível).
                        if (hasFadeOut) {
                            const outStart = Math.max(st, safeEt - animDur);
                            const fadeOutLabel = `v_ov_fadeout_${idx}`;
                            // t=out -> fade out (opacidade de 1 para 0)
                            // st -> start time do efeito
                            // d -> duração
                            complexFilters.push({
                                filter: 'fade',
                                options: `t=out:st=${outStart}:d=${animDur}:alpha=1`,
                                inputs: [ovLabel],
                                outputs: [fadeOutLabel]
                            });
                            ovLabel = fadeOutLabel;
                        }

                        // 4. Lógica de Movimento (Slides) com Easing (Suavização)
                        // Usamos smoothstep: S = P*P*(3 - 2*P) onde P é o progresso linear (0 a 1)
                        // IMPORTANTE: Para slide de entrada com st=0, precisamos garantir que comece já visível/movendo
                        
                        let xExpr = '0';
                        let yExpr = '0';
                        
                        // --- ENTRADA (Início) ---
                        // Se o efeito de entrada for slide, ele acontece entre st e st+animDur.
                        if (inEff.includes('slide')) {
                            // Usar strings com decimais fixos para evitar notação científica ou imprecisão no FFmpeg
                            const stStr = st.toFixed(3);
                            const animDurStr = parseFloat(animDur).toFixed(3);

                            // P = (t - st) / animDur
                            const P = `((t-${stStr})/${animDurStr})`;
                            // Easing Smoothstep
                            const S = `(${P}*${P}*(3-2*${P}))`;

                            // Usamos lte() para garantir que pegue o intervalo inicial corretamente
                            // Se t <= st + dur, aplica a animação. Se t > st + dur, fica na posição final (0).
                            // A visibilidade antes de st é controlada pelo 'enable'.
                            const cond = `lte(t,${stStr}+${animDurStr})`;

                            if (inEff.includes('slide_left')) {
                                const expr = `w*(${S}-1)`;
                                xExpr = `if(${cond}, ${expr}, ${xExpr})`;
                            } else if (inEff.includes('slide_right')) {
                                const expr = `w*(1-${S})`;
                                xExpr = `if(${cond}, ${expr}, ${xExpr})`;
                            } else if (inEff.includes('slide_up')) {
                                const expr = `h*(${S}-1)`;
                                yExpr = `if(${cond}, ${expr}, ${yExpr})`;
                            } else if (inEff.includes('slide_down')) {
                                const expr = `h*(1-${S})`;
                                yExpr = `if(${cond}, ${expr}, ${yExpr})`;
                            }
                        }

                        // --- SAÍDA (Fim) ---
                        // A animação de saída deve TERMINAR em safeEt.
                        // Então ela começa em safeEt - animDur.
                        const slideOutStartVal = Math.max(st, safeEt - parseFloat(animDur));
                        const slideOutStart = slideOutStartVal.toFixed(3);
                        const safeEtStr = safeEt.toFixed(3);
                        
                        if (outEff.includes('slide')) {
                            const animDurStr = parseFloat(animDur).toFixed(3);
                            const P = `((t-${slideOutStart})/${animDurStr})`;
                            const S = `(${P}*${P}*(3-2*${P}))`;

                            // Usamos gte() para garantir que pegue o final.
                            // Se t >= slideOutStart, aplica animação de saída.
                            // Antes disso, mantém posição normal (0).
                            const cond = `gte(t,${slideOutStart})`;

                            if (outEff.includes('slide_left')) {
                                const expr = `-w*${S}`;
                                xExpr = `if(${cond}, ${expr}, ${xExpr})`;
                            } else if (outEff.includes('slide_right')) {
                                const expr = `w*${S}`;
                                xExpr = `if(${cond}, ${expr}, ${xExpr})`;
                            } else if (outEff.includes('slide_up')) {
                                const expr = `-h*${S}`;
                                yExpr = `if(${cond}, ${expr}, ${yExpr})`;
                            } else if (outEff.includes('slide_down')) {
                                const expr = `h*${S}`;
                                yExpr = `if(${cond}, ${expr}, ${yExpr})`;
                            }
                        }

                        const nextLabel = `v_ov_img_${idx}`;
                        complexFilters.push({
                            filter: 'overlay',
                            options: {
                                x: xExpr,
                                y: yExpr,
                                // Use gte/lte instead of between for better boundary precision
                                enable: `gte(t,${st.toFixed(3)})*lte(t,${safeEt.toFixed(3)})`,
                                eof_action: 'pass'
                            },
                            inputs: [videoStreamLabel, ovLabel],
                            outputs: [nextLabel]
                        });

                        videoStreamLabel = nextLabel;
                        return;
                    }
                }

                if (hasText) {
                    const cleanText = String(rawText).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
                    const escapedLine = cleanText.replace(/\\/g, '\\\\').replace(/:/g, '\\:').replace(/'/g, "'\\\\''").replace(/\n/g, '\\n');
                    const fsVal = fontSize && !isNaN(parseInt(fontSize)) ? parseInt(fontSize) : 30;
                    let textColorVal = color || '#ffffff';
                    if (typeof textColorVal === 'string' && textColorVal.startsWith('#')) {
                        textColorVal = '0x' + textColorVal.slice(1);
                    }
                    let bgColorVal = bgColor || '#000000';
                    if (typeof bgColorVal === 'string' && bgColorVal.startsWith('#')) {
                        bgColorVal = '0x' + bgColorVal.slice(1);
                    }

                    const xCenter = typeof centerX === 'number' && !isNaN(centerX) ? Math.round(centerX) : null;
                    const yCenter = typeof centerY === 'number' && !isNaN(centerY) ? Math.round(centerY) : null;
                    const bw = typeof boxWidth === 'number' && boxWidth > 0 ? Math.round(boxWidth) : null;
                    const bh = typeof boxHeight === 'number' && boxHeight > 0 ? Math.round(boxHeight) : null;

                    let xBoxExpr = '(W-w)/2';
                    let yBoxExpr = '(H-h)/2';
                    if (xCenter !== null && bw !== null) xBoxExpr = `${xCenter}-${Math.round(bw / 2)}`;
                    if (yCenter !== null && bh !== null) yBoxExpr = `${yCenter}-${Math.round(bh / 2)}`;

                    let xTextExpr = '(W-tw)/2';
                    let yTextExpr = '(H-th)/2';
                    if (xCenter !== null) xTextExpr = `${xCenter}-tw/2`;
                    if (yCenter !== null) yTextExpr = `${yCenter}-th/2`;

                    if (bw && bh && bgOpacity !== undefined && bgOpacity > 0) {
                        const nextBgLabel = `v_txt_bg_${idx}`;
                        complexFilters.push({
                            filter: 'drawbox',
                            options: {
                                x: xBoxExpr,
                                y: yBoxExpr,
                                w: bw,
                                h: bh,
                                color: `${bgColorVal}@${bgOpacity}`,
                                t: 'fill',
                                enable: `gte(t,${st.toFixed(3)})*lte(t,${et.toFixed(3)})`
                            },
                            inputs: [videoStreamLabel],
                            outputs: [nextBgLabel]
                        });
                        videoStreamLabel = nextBgLabel;
                    }

                    const fontFileName = "arial.ttf";
                    const fontPathRaw = `C:/Windows/Fonts/${fontFileName}`;
                    const fontPath = fontPathRaw.replace(/:/g, '\\:');

                    const nextLabel = `v_txt_${idx}`;
                    // Use gte/lte for consistency and fixed decimals
                    const options = `text='${escapedLine}':x=${xTextExpr}:y=${yTextExpr}:fontsize=${fsVal}:fontcolor=${textColorVal}:fontfile='${fontPath}':box=0:fix_bounds=1:enable='gte(t,${st.toFixed(3)})*lte(t,${et.toFixed(3)})'`;

                    complexFilters.push({
                        filter: 'drawtext',
                        options,
                        inputs: [videoStreamLabel],
                        outputs: [nextLabel]
                    });

                    videoStreamLabel = nextLabel;
                }
            });
        }

        // Legacy Single Overlay (Ignored if textOverlayData is present, or keep as fallback?)
        // We will remove the old block to avoid conflicts.
        /* 
        if (bgImageBase64) { ... } 
        */


        if (text) {
            const cleanText = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
            const lines = cleanText.split('\n');
            const totalLines = lines.length;
            const bgBoxBorder = 10;
            const lineHeightConst = Math.round(parseInt(fontSize) * 1.2);
            const ySafe = Math.max(0, posY);
            const yTopBlock = ySafe;
            const owRaw = typeof overlayWidth === 'number' ? overlayWidth : parseInt(overlayWidth);
            const ow = !isNaN(owRaw) && owRaw > 0 ? owRaw : 0;
            const vw = typeof videoWidth === 'number' && videoWidth > 0 ? videoWidth : 0;
            const xSafe = posX.toString().includes('tw') || posX.toString().includes('text_w') ? posX : Math.max(0, posX);
            let xBgExpr;
            if (typeof xSafe === 'string') {
                if (bgRounding && bgRounding > 0) {
                    xBgExpr = '(W-w)/2';
                } else {
                    if (vw > 0) xBgExpr = Math.round((vw - ow) / 2);
                    else xBgExpr = `(w-${ow})/2`;
                }
            } else {
                xBgExpr = `${xSafe}`;
            }

            const bgPadTop = bgBoxBorder;
            const textBlockHeight = (totalLines) * lineHeightConst; 
            const finalBgHeight = textBlockHeight + bgPadTop * 2;
            const finalOpacity = (bgOpacity !== undefined && bgOpacity !== null) ? bgOpacity : 0.5;

            if (!bgImageBase64 && bgRounding && bgRounding > 0) {
                 const r = parseInt(bgColor.substr(1,2), 16);
                 const g = parseInt(bgColor.substr(3,2), 16);
                 const b = parseInt(bgColor.substr(5,2), 16);
                 
                 const svgContent = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<svg width="${ow}" height="${finalBgHeight}" viewBox="0 0 ${ow} ${finalBgHeight}" version="1.1" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="${ow}" height="${finalBgHeight}" rx="${bgRounding}" ry="${bgRounding}" fill="rgb(${r},${g},${b})" fill-opacity="${finalOpacity}" />
</svg>`;
                 bgSvgPath = path.join(app.getPath('temp'), `bg_${Date.now()}.svg`);
                 fs.writeFileSync(bgSvgPath, svgContent);
            }

            textConfig = {
                lines, lineHeightConst, yTopBlock, xBgExpr, ow, bgHeight: finalBgHeight, finalOpacity, xSafe, vw, bgBoxBorder
            };
        }

        // nextInputIndex is already initialized and incremented by text overlays
        let audioInputIndex = -1;
        let svgInputIndex = -1;

        if (externalAudioPath && fs.existsSync(externalAudioPath)) {
            audioInputIndex = nextInputIndex++;
            command.input(externalAudioPath);
            const audioStart = audioStartTime || 0;
            const audioEnd = audioEndTime || 0;
            const audioDuration = (audioEnd > audioStart) ? (audioEnd - audioStart) : 0;
            command.inputOptions([`-ss ${audioStart}`]);
            if (audioDuration > 0) command.inputOptions([`-t ${audioDuration}`]);
        }

        if (bgSvgPath) {
            svgInputIndex = nextInputIndex++;
            command.input(bgSvgPath).inputOptions(['-loop 1']); 
        }

        if (bgImageBase64 && bgSvgPath && svgInputIndex !== -1) {
             complexFilters.push({
                filter: 'overlay',
                options: { x: 0, y: 0, shortest: 1 },
                inputs: [videoStreamLabel, `${svgInputIndex}:v`],
                outputs: ['v_bg']
            });
            videoStreamLabel = 'v_bg';
        }
        else if (textConfig) {
            const { lines, lineHeightConst, yTopBlock, xBgExpr, ow, bgHeight, finalOpacity, xSafe, vw, bgBoxBorder } = textConfig;
            
            if (bgSvgPath && svgInputIndex !== -1) {
                complexFilters.push({
                    filter: 'overlay',
                    options: { x: xBgExpr, y: yTopBlock, shortest: 1 },
                    inputs: [videoStreamLabel, `${svgInputIndex}:v`],
                    outputs: ['v_bg']
                });
                videoStreamLabel = 'v_bg';
            } else if (bgColor) {
                    const r = parseInt(bgColor.substr(1,2), 16);
                    const g = parseInt(bgColor.substr(3,2), 16);
                    const b = parseInt(bgColor.substr(5,2), 16);
                    const opacity = (bgOpacity !== undefined) ? bgOpacity : 0.5;

                    complexFilters.push({
                        filter: 'drawbox',
                        options: {
                            x: xBgExpr,
                            y: yTopBlock,
                            w: ow,
                            h: bgHeight,
                            color: `0x${bgColor.substr(1)}@${opacity}`,
                            t: 'fill'
                        },
                        inputs: [videoStreamLabel],
                        outputs: ['v_bg']
                    });
                    videoStreamLabel = 'v_bg';
            }

            if (lines.length > 0) {
                const fontFileName = isBold && isItalic ? "arialbi.ttf" : isBold ? "arialbd.ttf" : isItalic ? "ariali.ttf" : "arial.ttf";
                const fontPathRaw = `C:/Windows/Fonts/${fontFileName}`; 
                const fontPath = fontPathRaw.replace(/:/g, '\\:'); 

                const xExprLine = typeof xSafe === 'string' ? '(w-tw)/2' : `${xSafe}+${ow/2}-tw/2`;
    
                lines.forEach((line, index) => {
                    const escapedLine = line.replace(/\\/g, '\\\\').replace(/:/g, '\\:').replace(/'/g, "'\\\\''");
                    const currentY = `${yTopBlock}+${bgBoxBorder}+${index}*${lineHeightConst}`;
                    const nextLabel = `v_txt_${index}`;
                    
                    let filterStr = `text='${escapedLine}':x=${xExprLine}:y=${currentY}:fontsize=${fontSize}:fontcolor=${textColor}:fontfile='${fontPath}':box=0:text_align=center:fix_bounds=1`;
                    if (isBold) filterStr += `:borderw=1:bordercolor=${textColor}`;
                    
                    complexFilters.push({
                        filter: 'drawtext',
                        options: filterStr,
                        inputs: [videoStreamLabel],
                        outputs: [nextLabel]
                    });
                    videoStreamLabel = nextLabel;
    
                    if (isUnderline) {
                        const pad = 4;
                        const lwMeasured = Array.isArray(lineWidths) && lineWidths[index] > 0 ? lineWidths[index] : 0;
                        const lwCap = ow > 0 ? Math.max(0, ow - pad * 2) : lwMeasured;
                        const lw = Math.max(2, Math.min(lwMeasured || lwCap, lwCap));
                        const underlineH = Math.max(2, Math.round(parseInt(fontSize) * 0.06));
                        const underlineY = `${yTopBlock}+${bgBoxBorder}+${index}*${lineHeightConst}+${parseInt(fontSize)+2}`;
                        const xExprBox = typeof xSafe === 'string' 
                            ? (vw > 0 ? Math.round((vw - lw) / 2) : `(w-${lw})/2`) 
                            : `${xSafe}+${ow/2}-${lw/2}`;
                        
                        const ulLabel = `v_ul_${index}`;
                        complexFilters.push({
                            filter: 'drawbox',
                            options: { x: xExprBox, y: underlineY, w: lw, h: underlineH, color: textColor, t: 'fill' },
                            inputs: [videoStreamLabel],
                            outputs: [ulLabel]
                        });
                        videoStreamLabel = ulLabel;
                    }
                });
            }
        }

        if (subtitlePath && fs.existsSync(subtitlePath)) {
            // Escape path for filter
            // Convert backslashes to forward slashes and escape colons for FFmpeg filter syntax
            const escapedSubPath = subtitlePath.replace(/\\/g, '/').replace(/:/g, '\\:');
            
            const nextLabel = 'v_subs';
            
            // We use simple string option for subtitles filter to avoid object parsing ambiguity
            // Syntax: subtitles='path':force_style='...'
            // We can add ForceStyle if we want consistent look, e.g., defined by user
            // For now, let's stick to default or minimal styling
            
            complexFilters.push({
                filter: 'subtitles',
                options: `'${escapedSubPath}':force_style='FontName=Arial,FontSize=24'`,
                inputs: [videoStreamLabel],
                outputs: [nextLabel]
            });
            videoStreamLabel = nextLabel;
        }

        // --- Fade In/Out Video (Enhanced) ---
        if (fadeIn > 0 || fadeOut > 0) {
            const dur = endTime - startTime;
            if (dur > 0) {
                 const safeInColor = (fadeInColor) ? fadeInColor : 'black';
                 const safeOutColor = (fadeOutColor) ? fadeOutColor : 'black';
                 const inEff = fadeInEffect || 'fade';
                 const outEff = fadeOutEffect || 'fade';

                 // Helper to apply Flash (force white color, standard fade)
                 // Or Geometric (Wipe Circle) - Approximated with vignette
                 
                 // --- FADE IN ---
                 if (fadeIn > 0) {
                     if (inEff === 'flash') {
                         complexFilters.push({
                             filter: `fade=t=in:st=0:d=${fadeIn}:color=white`,
                             inputs: [videoStreamLabel],
                             outputs: ['v_in_flash']
                         });
                         videoStreamLabel = 'v_in_flash';
                     } else if (inEff.startsWith('slide_')) {
                         // Slide In Logic (requires background generation or padding)
                         // Simplified: Overlay current video on Black BG, moving from outside
                         // Direction: left (-w to 0), right (w to 0), up (-h to 0), down (h to 0)
                         
                         // Create Black BG
                         const bgLabel = `bg_in_${Date.now()}`;
                         complexFilters.push({
                             filter: 'color',
                             options: `c=black:s=${videoWidth}x${videoWidth*9/16}`, // Approx aspect
                             outputs: [bgLabel]
                         });
                         
                         let xExpr = '0', yExpr = '0';
                         if (inEff === 'slide_left') xExpr = `if(lte(t,${fadeIn}), -w+(t/${fadeIn})*w, 0)`;
                         else if (inEff === 'slide_right') xExpr = `if(lte(t,${fadeIn}), w-(t/${fadeIn})*w, 0)`;
                         else if (inEff === 'slide_up') yExpr = `if(lte(t,${fadeIn}), -h+(t/${fadeIn})*h, 0)`;
                         else if (inEff === 'slide_down') yExpr = `if(lte(t,${fadeIn}), h-(t/${fadeIn})*h, 0)`;

                         complexFilters.push({
                             filter: 'overlay',
                             options: { x: xExpr, y: yExpr, shortest: 1 },
                             inputs: [bgLabel, videoStreamLabel],
                             outputs: ['v_in_slide']
                         });
                         videoStreamLabel = 'v_in_slide';

                     } else {
                        // Standard Fade
                        complexFilters.push({
                            filter: `fade=t=in:st=0:d=${fadeIn}:color=${safeInColor}`,
                            inputs: [videoStreamLabel],
                            outputs: ['v_in_fade']
                        });
                        videoStreamLabel = 'v_in_fade';
                    }
                 }

                 // --- FADE OUT ---
                 if (fadeOut > 0) {
                     const fadeOutStart = Math.max(0, dur - fadeOut);
                     
                     if (outEff === 'flash') {
                         complexFilters.push({
                             filter: `fade=t=out:st=${fadeOutStart.toFixed(3)}:d=${fadeOut}:color=white`,
                             inputs: [videoStreamLabel],
                             outputs: ['v_out_flash']
                         });
                         videoStreamLabel = 'v_out_flash';
                     } else if (outEff.startsWith('slide_')) {
                         // Slide Out
                         // Overlay video on Black BG (created new)
                         // Move video AWAY.
                         const bgLabel = `bg_out_${Date.now()}`;
                         complexFilters.push({
                             filter: 'color',
                             options: `c=black:s=${videoWidth}x${videoWidth*9/16}`,
                             outputs: [bgLabel]
                         });

                         let xExpr = '0', yExpr = '0';
                         // Time relative to fadeOutStart
                         // t_rel = t - fadeOutStart
                         const tRel = `(t-${fadeOutStart})`;
                         const cond = `gte(t,${fadeOutStart})`;
                         
                         if (outEff === 'slide_left') xExpr = `if(${cond}, -(${tRel}/${fadeOut})*w, 0)`;
                         else if (outEff === 'slide_right') xExpr = `if(${cond}, (${tRel}/${fadeOut})*w, 0)`;
                         else if (outEff === 'slide_up') yExpr = `if(${cond}, -(${tRel}/${fadeOut})*h, 0)`;
                         else if (outEff === 'slide_down') yExpr = `if(${cond}, (${tRel}/${fadeOut})*h, 0)`;

                         complexFilters.push({
                             filter: 'overlay',
                             options: { x: xExpr, y: yExpr, shortest: 1 },
                             inputs: [bgLabel, videoStreamLabel], // Order: BG, FG
                             outputs: ['v_out_slide']
                         });
                         videoStreamLabel = 'v_out_slide';

                     } else {
                        // Standard Fade
                        complexFilters.push({
                            filter: `fade=t=out:st=${fadeOutStart.toFixed(3)}:d=${fadeOut}:color=${safeOutColor}`,
                            inputs: [videoStreamLabel],
                            outputs: ['v_out_fade']
                        });
                        videoStreamLabel = 'v_out_fade';
                    }
                 }
            }
        }

        const vVol = (videoVolume !== undefined) ? videoVolume : 1.0;
        const aVol = (audioVolume !== undefined) ? audioVolume : 1.0;
        let finalAudioLabel = null;
        const getVolOpt = (val) => String(val); 

        if (audioInputIndex !== -1) {
             if (isMuted) {
                 complexFilters.push({ filter: 'volume', options: getVolOpt(aVol), inputs: `${audioInputIndex}:a`, outputs: 'a_out' });
                 finalAudioLabel = 'a_out';
             } else {
                 complexFilters.push({ filter: 'volume', options: getVolOpt(vVol), inputs: '0:a', outputs: 'v_vol' });
                 complexFilters.push({ filter: 'volume', options: getVolOpt(aVol), inputs: `${audioInputIndex}:a`, outputs: 'a_vol' });
                 
                 complexFilters.push({ 
                    filter: 'amix', 
                    options: { inputs: 2, duration: 'first', dropout_transition: 2 }, 
                    inputs: ['v_vol', 'a_vol'], 
                    outputs: 'a_out' 
                 });
                 finalAudioLabel = 'a_out';
             }
        } else {
             if (isMuted) {
                 finalAudioLabel = null;
             } else {
                 if (vVol !== 1.0) {
                     complexFilters.push({ filter: 'volume', options: getVolOpt(vVol), inputs: '0:a', outputs: 'a_out' });
                     finalAudioLabel = 'a_out';
                 } else {
                     finalAudioLabel = '0:a';
                 }
             }
        }

        // --- Fade In/Out Audio ---
        // Apply master fade to the final audio mix
        if (finalAudioLabel && (fadeIn > 0 || fadeOut > 0)) {
            const dur = endTime - startTime;
            if (dur > 0) {
                let afadeParts = [];
                if (fadeIn > 0) afadeParts.push(`afade=t=in:st=0:d=${fadeIn}`);
                if (fadeOut > 0) {
                     const fadeOutStart = Math.max(0, dur - fadeOut);
                     afadeParts.push(`afade=t=out:st=${fadeOutStart.toFixed(3)}:d=${fadeOut}`);
                }
                
                if (afadeParts.length > 0) {
                    complexFilters.push({
                        filter: afadeParts.join(','),
                        inputs: [finalAudioLabel],
                        outputs: 'a_faded_final'
                    });
                    finalAudioLabel = 'a_faded_final';
                }
            }
        }

        if (complexFilters.length > 0) command.complexFilter(complexFilters);
        
        const outputMaps = [];
        const formatMap = (label) => {
            if (/^\d+:[va]$/.test(label)) {
                return label.endsWith(':a') ? `-map ${label}?` : `-map ${label}`;
            }
            return `-map [${label}]`;
        };

        outputMaps.push(formatMap(videoStreamLabel));
        if (finalAudioLabel) outputMaps.push(formatMap(finalAudioLabel));
        
        command.outputOptions(outputMaps);

        // Watchdog to detect hangs
        let lastProgressTime = Date.now();
        const watchdog = setInterval(() => {
            if (Date.now() - lastProgressTime > 180000) { // Increased to 180s (3 minutes)
                console.error("FFmpeg process stalled for 180s. Killing.");
                clearInterval(watchdog);
                try { command.kill(); } catch(e) {}
                if (event && !event.sender.isDestroyed()) {
                    event.sender.send('video-error', 'O processamento demorou demais (3 min sem resposta) e foi cancelado.');
                }
                reject(new Error('Processamento travou (timeout 180s).'));
            }
        }, 5000);

        command
            .on('start', (cmd) => {
                console.log('FFMPEG CMD:', cmd);
                // Force initial progress to show activity
                event.sender.send('video-progress', 1);
                lastProgressTime = Date.now();
            })
            .on('stderr', (stderrLine) => {
                // Log stderr for debugging
                console.log('FFmpeg Stderr:', stderrLine);
                // Update watchdog on ANY activity from ffmpeg
                lastProgressTime = Date.now();

                // Fallback progress parsing if standard progress event fails
                if (stderrLine.includes('time=')) {
                    // Try HH:MM:SS.mm format
                    let match = stderrLine.match(/time=(\d+):(\d+):(\d+\.\d+)/);
                    if (match) {
                        const h = parseFloat(match[1]);
                        const m = parseFloat(match[2]);
                        const s = parseFloat(match[3]);
                        const currentSeconds = h * 3600 + m * 60 + s;
                        const totalSeconds = endTime - startTime;
                        
                        if (totalSeconds > 0) {
                            let percent = Math.round((currentSeconds / totalSeconds) * 100);
                            if (percent < 0) percent = 0;
                            if (percent > 100) percent = 100;
                            
                            if (event && !event.sender.isDestroyed()) {
                                event.sender.send('video-progress', percent);
                            }
                        }
                    } else {
                        // Try seconds format (time=123.45)
                        match = stderrLine.match(/time=(\d+\.\d+)/);
                        if (match && !stderrLine.includes(':')) {
                            const currentSeconds = parseFloat(match[1]);
                            const totalSeconds = endTime - startTime;
                            
                            if (totalSeconds > 0) {
                                let percent = Math.round((currentSeconds / totalSeconds) * 100);
                                if (percent < 0) percent = 0;
                                if (percent > 100) percent = 100;
                                
                                if (event && !event.sender.isDestroyed()) {
                                    event.sender.send('video-progress', percent);
                                }
                            }
                        }
                    }
                }
            })
            .on('progress', (progress) => {
                 lastProgressTime = Date.now();
                 let percent = 0;
                 
                 console.log('[DEBUG-CROP] Raw progress:', JSON.stringify(progress));

                 if (progress && typeof progress.percent === 'number' && !isNaN(progress.percent)) {
                     percent = Math.round(progress.percent);
                 } else if (progress && progress.timemark) {
                     const currentSeconds = parseTimemark(progress.timemark);
                     const totalSeconds = endTime - startTime;
                     
                     console.log(`[DEBUG-CROP] Timemark: ${progress.timemark} -> ${currentSeconds}s / ${totalSeconds}s`);

                     if (totalSeconds > 0) {
                         percent = Math.round((currentSeconds / totalSeconds) * 100);
                     } else {
                         percent = 1; 
                     }
                 }

                 if (percent < 0) percent = 0;
                 if (percent > 100) percent = 100;
                 
                 // Force at least 1% if we have timemark > 0
                 if (percent === 0 && progress && progress.timemark && parseTimemark(progress.timemark) > 0.5) {
                     percent = 1;
                 }
                 
                 // If we have memes to insert, scale this progress to 0-90%
                 if (data.memes && data.memes.length > 0) {
                    percent = Math.round(percent * 0.9);
                 }
                 
                 console.log(`[DEBUG-CROP] Sending percent: ${percent}`);

                 if (event && !event.sender.isDestroyed()) {
                    event.sender.send('video-progress', percent);
                 }
            })
            .on('end', async () => {
                clearInterval(watchdog);
                if (fs.existsSync(textFilePath)) try { fs.unlinkSync(textFilePath); } catch(e){}
                if (bgSvgPath && fs.existsSync(bgSvgPath)) try { fs.unlinkSync(bgSvgPath); } catch(e){}
                
                if (data.memes && data.memes.length > 0) {
                    try {
                        console.log("Starting meme insertion...");
                        if (event && !event.sender.isDestroyed()) event.sender.send('video-progress', 90);
                        const finalPath = await insertMemes(outputPath, data.memes, event);
                        if (event && !event.sender.isDestroyed()) event.sender.send('video-progress', 100);
                        resolve(finalPath);
                    } catch (e) {
                        console.error("Error inserting memes:", e);
                        reject(e);
                    }
                } else {
                    if (event && !event.sender.isDestroyed()) event.sender.send('video-progress', 100);
                    
                    if (fs.existsSync(outputPath)) {
                        const stats = fs.statSync(outputPath);
                        logDebug(`Output file created: ${outputPath}, Size: ${stats.size} bytes`);
                        if (stats.size < 100) {
                            if (event && !event.sender.isDestroyed()) event.sender.send('video-error', 'Erro: O arquivo de vídeo gerado está vazio.');
                            reject(new Error("Video generated is empty (0 bytes). Check logs."));
                            return;
                        }
                    } else {
                         if (event && !event.sender.isDestroyed()) event.sender.send('video-error', 'Erro: O arquivo de vídeo não foi criado.');
                         reject(new Error("Video file was not created."));
                         return;
                    }

                    resolve(outputPath);
                }
            })
            .on('error', (err, stdout, stderr) => {
                clearInterval(watchdog);
                console.error('FFmpeg Error:', err.message);
                if (fs.existsSync(textFilePath)) try { fs.unlinkSync(textFilePath); } catch(e){}
                if (bgSvgPath && fs.existsSync(bgSvgPath)) try { fs.unlinkSync(bgSvgPath); } catch(e){}
                
                if (event && !event.sender.isDestroyed()) {
                    event.sender.send('video-error', `Erro no processamento: ${err.message}`);
                }
                
                reject(new Error(`FFmpeg error: ${err.message}`));
            })
            .save(outputPath);
    });
    } catch (err) {
        console.error('CRITICAL SYNC ERROR in cropAndCutVideo:', err);
        if (event && !event.sender.isDestroyed()) {
            event.sender.send('video-error', `Erro crítico na preparação: ${err.message}`);
        }
        throw err;
    }
});

ipcMain.handle('publish-video', async (_event, payload = {}) => {
const filePath = String(payload.filePath || '').trim();
const title = String(payload.title || '').trim() || ('Video ' + new Date().toISOString().slice(0, 19));
const apiBase = String(payload.apiBase || 'https://api.soseditor.com.br').replace(/\/+$/, '');

console.log('[PUBLISH-VIDEO] Iniciando fluxo presigned:', { filePath, title, apiBase });

if (!filePath || !fs.existsSync(filePath)) {
    return { ok: false, error: 'Arquivo de vídeo cortado não encontrado para publicação.' };
}

const stat = fs.statSync(filePath);
if (!stat.size || stat.size <= 0) {
    return { ok: false, error: 'Arquivo de vídeo está vazio.' };
}

const ext = (path.extname(filePath).replace(/^\./, '') || 'mp4').toLowerCase();
const mimeMap = {
    mp4: 'video/mp4',
    webm: 'video/webm',
    mov: 'video/quicktime',
    mkv: 'video/x-matroska',
    avi: 'video/x-msvideo'
};
const mimeType = mimeMap[ext] || 'video/mp4';
const fileName = path.basename(filePath);

const parseJsonSafe = (text) => {
    try { return text ? JSON.parse(text) : {}; } catch (_) { return { raw: text }; }
};

const formatResult = (data, fallbackTitle) => {
    const publicUrl = data.url || data.storage_url || data.public_url || (data.data && (data.data.url || data.data.storage_url)) || '';
    const videoId = data.video_id || data.id || (data.data && data.data.id) || '';
    if (!publicUrl || !String(publicUrl).startsWith('http')) {
        return { ok: false, error: 'Servidor respondeu sem URL pública válida do CDN.' };
    }
    return {
        ok: true,
        url: publicUrl,
        video_id: videoId,
        title: data.title || fallbackTitle,
        created_at: data.created_at || new Date().toISOString()
    };
};

try {
    const buffer = await fs.promises.readFile(filePath);

    const initRes = await fetch(apiBase + '/api/videos/init-upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            filename: fileName,
            size_bytes: stat.size,
            mime_type: mimeType,
            title
        })
    });
    const initData = parseJsonSafe(await initRes.text());
    if (!initRes.ok) {
        return {
            ok: false,
            error: initData.error || initData.message || ('Falha ao iniciar upload (HTTP ' + initRes.status + ').')
        };
    }

    const presignedUrl = initData.presigned_url || initData.upload_url || (initData.data && (initData.data.presigned_url || initData.data.upload_url)) || '';
    const videoId = initData.video_id || initData.id || (initData.data && initData.data.id) || '';
    const r2Key = initData.r2_key || (initData.data && initData.data.r2_key) || '';

    if (!presignedUrl) {
        return { ok: false, error: 'Servidor não retornou URL pré-assinada para upload direto.' };
    }

    const putRes = await fetch(presignedUrl, {
        method: 'PUT',
        headers: { 'Content-Type': mimeType },
        body: buffer
    });
    if (!putRes.ok) {
        return { ok: false, error: 'Falha no envio direto ao storage (HTTP ' + putRes.status + ').' };
    }

    const confirmRes = await fetch(apiBase + '/api/videos/confirm-upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            video_id: videoId,
            r2_key: r2Key,
            title,
            original_filename: fileName,
            size_bytes: stat.size,
            mime_type: mimeType
        })
    });
    const confirmData = parseJsonSafe(await confirmRes.text());
    if (!confirmRes.ok) {
        return {
            ok: false,
            error: confirmData.error || confirmData.message || ('Falha ao confirmar upload (HTTP ' + confirmRes.status + ').')
        };
    }

    return formatResult(confirmData, title);
} catch (err) {
    return {
        ok: false,
        error: err && err.message ? err.message : 'Erro de rede ao publicar vídeo.'
    };
}
});
function openUrlInExternalBrowser(rawUrl) {
try {
    const trimmed = String(rawUrl || '').trim();
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        return { ok: false, error: 'Protocolo não permitido.' };
    }
    shell.openExternal(parsed.href);
    return { ok: true };
} catch (err) {
    return { ok: false, error: err && err.message ? err.message : 'Falha ao abrir no navegador.' };
}
}
ipcMain.handle('open-local-terms', async () => {
    const localTermsPath = 'D:\\video-editor-desktop\\sos-editor-site\\termos.html';
    try {
        const res = await shell.openPath(localTermsPath);
        if (res) {
            return { ok: false, error: res };
        }
        return { ok: true };
    } catch (err) {
        return { ok: false, error: err && err.message ? err.message : 'Falha ao abrir termos locais.' };
    }
});

const { evaluateLicenseAtStartup, registerUserEmail, activateLicenseKey } = require('./app/license/licenseManager');

ipcMain.handle('license-status', async () => {
    try {
        return await evaluateLicenseAtStartup();
    } catch (err) {
        return { allowed: true, mode: 'unrestricted', error: String(err?.message || err) };
    }
});

ipcMain.handle('register-user-email', async (_event, payload = {}) => {
    try {
        return await registerUserEmail(payload);
    } catch (err) {
        return { success: false, error: String(err?.message || err) };
    }
});

ipcMain.handle('activate-license-key', async (_event, payload = {}) => {
    try {
        const key = typeof payload === 'string' ? payload : payload?.licenseKey;
        const planInfo = typeof payload === 'object' ? payload?.planInfo : null;
        return await activateLicenseKey(key, planInfo);
    } catch (err) {
        return { success: false, error: String(err?.message || err) };
    }
});

ipcMain.handle('open-external', async (_event, targetUrl) => {
return openUrlInExternalBrowser(targetUrl);
});