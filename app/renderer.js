// ===================================================================
// 0. CARREGAMENTO DE FONTES LOCAIS (PREVIEW & UI)
// ===================================================================
function loadLocalFonts() {
    const fonts = [
        "Roboto", "Open Sans", "Montserrat", "Lato", "Poppins", "Raleway", "Oswald",
        "Bebas Neue", "Anton", "Alfa Slab One", "Titan One", "Creepster", "Russo One",
        "Nunito", "Quicksand", "Work Sans", "Ubuntu", "Lora", "Bitter", "Crimson Text",
        "Inconsolata", "Source Code Pro", "Merriweather", "Playfair Display", "Lobster",
        "Pacifico", "Dancing Script", "Satisfy", "Courgette", "Kaushan Script",
        "Great Vibes", "Shadows Into Light", "Indie Flower", "Abril Fatface",
        "Bangers", "Permanent Marker", "Righteous", "Fredoka", "Orbitron", "Cinzel", "Exo 2"
    ];

    const style = document.createElement('style');
    let css = '/* Local Fonts Injection */\n';

    fonts.forEach(font => {
        // Use TTF as primary source since we downloaded them locally
        css += `
            @font-face {
                font-family: '${font}';
                src: url('assets/fonts/${font}.ttf') format('truetype');
                font-weight: normal;
                font-style: normal;
                font-display: swap;
            }
            @font-face {
                font-family: '${font}';
                src: url('assets/fonts/${font}.ttf') format('truetype');
                font-weight: bold;
                font-style: normal;
                font-display: swap;
            }
        `;
    });

    style.textContent = css;
    document.head.appendChild(style);
    console.log("[FontManager] Injected local font styles for UI/Preview");
}
loadLocalFonts();

// ===================================================================
// UTILS: TIME FORMATTING (GLOBAL)
// ===================================================================
window.utilParseMMSSToSeconds = function(mmss) {
    if (!mmss) return 0;
    
    // Aceita também formato numérico simples (segundos)
    if (typeof mmss === 'number') return mmss;
    if (!mmss.includes(':')) {
        const val = parseFloat(mmss.replace(',', '.')); // Aceita vírgula
        return isNaN(val) ? 0 : val;
    }
    
    const parts = mmss.split(':');
    let m = 0;
    let s = 0;
    
    if (parts.length === 2) {
        m = parseInt(parts[0], 10) || 0;
        s = parseFloat(parts[1].replace(',', '.')) || 0;
    } else if (parts.length === 1) {
        s = parseFloat(parts[0].replace(',', '.')) || 0;
    }
    
    return (m * 60) + s;
};
// Alias para compatibilidade e evitar erro de "not defined"
window.parseMMSSToSeconds = window.utilParseMMSSToSeconds;

window.utilFormatSecondsToMMSS = function(seconds) {
    if (seconds === null || seconds === undefined || isNaN(seconds)) return "00:00";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};
// Alias para compatibilidade
window.formatSecondsToMMSS = window.utilFormatSecondsToMMSS;

// ===================================================================
// 1. MAPEAMENTO DE ELEMENTOS
// ===================================================================
const videoInput = document.getElementById('videoInput');
const extraVideoInput = document.getElementById('extraVideoInput');
const universalAddBtn = document.getElementById('universalAddBtn');
const video = document.getElementById('video');
const outputVideo = document.getElementById('outputVideo');
const videoWrapper = document.getElementById('videoWrapper');
const startRange = document.getElementById('startRange');
const endRange = document.getElementById('endRange');
const videoSelectedRange = document.getElementById('videoSelectedRange');
const startTimeLabel = document.getElementById('startTime');
const endTimeLabel = document.getElementById('endTime');
const cutDurationLabel = document.getElementById('cutDuration');
const cutFirstBtn = document.getElementById('cutFirstBtn');
const cutBtn = document.getElementById('cutBtn');
const loading = document.getElementById('loadingContainer');
const progressBarFill = document.getElementById('progressBarFill');
const progressPercent = document.getElementById('progressPercent');
const outputArea = document.getElementById('outputArea');
const downloadBtn = document.getElementById('downloadBtn');
const textStep = document.getElementById('textStep');
const addTextBtn = document.getElementById('addTextBtn');
const addBlurBtn = document.getElementById('addBlurBtn');
const textCountLabel = document.getElementById('textCountLabel');
const timelineContainer = document.querySelector('.timeline-container');
const fontSelect = document.getElementById('fontSelect');
const fontSizeInput = document.getElementById('fontSizeInput');
const fontSizeIncBtn = document.getElementById('fontSizeIncBtn');
const fontSizeDecBtn = document.getElementById('fontSizeDecBtn');
const textColorPicker = document.getElementById('textColorPicker');
const bgColorPicker = document.getElementById('bgColorPicker');
const bgOpacitySlider = document.getElementById('bgOpacitySlider');
const boldBtn = document.getElementById('boldBtn');
const italicBtn = document.getElementById('italicBtn');
const underlineBtn = document.getElementById('underlineBtn');
const bgToggleBtn = document.getElementById('bgToggleBtn');
const muteBtn = document.getElementById('muteBtn');
const audioInput = document.getElementById('audioInput');
const audioSelectBtn = document.getElementById('audioSelectBtn');
const audioName = document.getElementById('audioName');
const audioCutControl = document.getElementById('audioCutControl');
const audioPreview = document.getElementById('audioPreview');
const audioStartRange = document.getElementById('audioStartRange');
const audioEndRange = document.getElementById('audioEndRange');
const audioStartTimeLabel = document.getElementById('audioStartTimeLabel');
const audioEndTimeLabel = document.getElementById('audioEndTimeLabel');
const audioTotalTimeLabel = document.getElementById('audioTotalTimeLabel');
const audioSelected = document.getElementById('audioSelected');
const videoVolumeSlider = document.getElementById('videoVolumeSlider');
const audioVolumeSlider = document.getElementById('audioVolumeSlider');
const audioVolumeContainer = document.getElementById('audioVolumeContainer');
const bgRoundingSlider = document.getElementById('bgRoundingSlider');

const modal = document.getElementById('textConfirmModal');
const modalYes = document.getElementById('modalYes');
const modalNo = document.getElementById('modalNo');
const homeBtn = document.getElementById('homeBtn');

// ===================================================================
// FADE GLOBALS & UI
// ===================================================================
let mainFadeIn = 0;
let mainFadeOut = 0;
let mainFadeInColor = 'black'; 
let mainFadeOutColor = 'black';
let mainFadeInEffect = 'fade'; // New
let mainFadeOutEffect = 'fade'; // New

function updateFadeUI() {
    const container = document.getElementById('fadeContainer');
    if (!container) return;
    container.innerHTML = '';

    const allVideos = [];
    if (videoPath) {
        allVideos.push({ 
            type: 'main', 
            index: 0, 
            name: 'Vídeo Principal', 
            fadeIn: mainFadeIn, 
            fadeOut: mainFadeOut
        });
    }
    extraVideos.forEach((v, i) => {
        allVideos.push({ 
            type: 'extra', 
            index: i + 1, 
            name: `Vídeo Extra ${i + 1}`, 
            obj: v
        });
    });

    if (allVideos.length === 0) {
        container.innerHTML = '<div style="color: #aaa; font-size: 11px;">Adicione vídeos para habilitar opções de fade.</div>';
        return;
    }

    // Reset Button removed from top


    const colors = [
        {val: 'black', txt: 'Preto'},
        {val: 'white', txt: 'Branco'},
        {val: 'red', txt: 'Vermelho'},
        {val: 'blue', txt: 'Azul'},
        {val: 'green', txt: 'Verde'},
        {val: 'yellow', txt: 'Amarelo'},
        {val: 'orange', txt: 'Laranja'},
        {val: 'purple', txt: 'Roxo'},
        {val: 'cyan', txt: 'Ciano'},
        {val: 'magenta', txt: 'Magenta'}
    ];

    const effects = [
        {val: 'fade', txt: 'Padrão (Fade)'},
        {val: 'flash', txt: 'Flash (Luz)'},
        {val: 'slide_left', txt: 'Deslizar Esq.'},
        {val: 'slide_right', txt: 'Deslizar Dir.'},
        {val: 'slide_up', txt: 'Deslizar Cima'},
        {val: 'slide_down', txt: 'Deslizar Baixo'}
    ];

    allVideos.forEach((vid) => {
        const vidContainer = document.createElement('div');
        vidContainer.style.background = '#333';
        vidContainer.style.borderRadius = '4px';
        vidContainer.style.padding = '8px';
        vidContainer.style.marginBottom = '10px';
        
        // Header
        const header = document.createElement('div');
        header.innerText = vid.name;
        header.style.fontWeight = 'bold';
        header.style.marginBottom = '8px';
        header.style.fontSize = '12px';
        header.style.color = '#eee';
        vidContainer.appendChild(header);

        // Helper to create a Fade Row (In or Out)
        const createFadeRow = (label, type) => {
             const row = document.createElement('div');
             row.style.display = 'flex';
             row.style.alignItems = 'center';
             row.style.justifyContent = 'space-between';
             row.style.marginBottom = '6px';
             
             // Label
             const lbl = document.createElement('span');
             lbl.innerText = label;
             lbl.style.width = '30px';
             lbl.style.fontSize = '11px';
             lbl.style.color = '#ccc';
             row.appendChild(lbl);
             
             // Slider Container
             const sliderContainer = document.createElement('div');
             sliderContainer.style.flex = '1';
             sliderContainer.style.display = 'flex';
             sliderContainer.style.alignItems = 'center';
             sliderContainer.style.marginRight = '10px';
             
             // Slider
             const slider = document.createElement('input');
             slider.type = 'range';
             slider.min = '0';
             slider.max = '5'; 
             slider.step = '0.1';
             slider.style.width = '100%';
             slider.style.cursor = 'pointer';
             slider.style.height = '4px';
             
             const currentVal = type === 'in' 
                 ? (vid.type === 'main' ? mainFadeIn : (vid.obj.fadeIn || 0)) 
                 : (vid.type === 'main' ? mainFadeOut : (vid.obj.fadeOut || 0));
             slider.value = currentVal;
             
             // Value Display
             const valDisplay = document.createElement('span');
             valDisplay.innerText = parseFloat(slider.value).toFixed(1) + 's';
             valDisplay.style.fontSize = '11px';
             valDisplay.style.marginLeft = '8px';
             valDisplay.style.minWidth = '32px';
             valDisplay.style.textAlign = 'right';
             valDisplay.style.color = '#fff';
             
             slider.oninput = (e) => {
                 const val = parseFloat(e.target.value);
                 valDisplay.innerText = val.toFixed(1) + 's';
                 if (type === 'in') {
                     if (vid.type === 'main') mainFadeIn = val;
                     else vid.obj.fadeIn = val;
                 } else {
                     if (vid.type === 'main') mainFadeOut = val;
                     else vid.obj.fadeOut = val;
                 }
             };
             
             sliderContainer.appendChild(slider);
             sliderContainer.appendChild(valDisplay);
             row.appendChild(sliderContainer);
             
             // Effect Select (New)
             const effectSelect = document.createElement('select');
             effectSelect.style.fontSize = '10px';
             effectSelect.style.background = '#222';
             effectSelect.style.color = '#fff';
             effectSelect.style.border = '1px solid #444';
             effectSelect.style.borderRadius = '3px';
             effectSelect.style.maxWidth = '90px';
             effectSelect.style.padding = '2px';
             effectSelect.style.marginRight = '5px';

             effects.forEach(ef => {
                 const opt = document.createElement('option');
                 opt.value = ef.val;
                 opt.innerText = ef.txt;
                 
                 const currentEffect = type === 'in'
                    ? (vid.type === 'main' ? mainFadeInEffect : (vid.obj.fadeInEffect || 'fade'))
                    : (vid.type === 'main' ? mainFadeOutEffect : (vid.obj.fadeOutEffect || 'fade'));
                    
                 if (currentEffect === ef.val) opt.selected = true;
                 effectSelect.appendChild(opt);
             });

             effectSelect.onchange = (e) => {
                 const val = e.target.value;
                 if (type === 'in') {
                     if (vid.type === 'main') mainFadeInEffect = val;
                     else vid.obj.fadeInEffect = val;
                 } else {
                     if (vid.type === 'main') mainFadeOutEffect = val;
                     else vid.obj.fadeOutEffect = val;
                 }
             };

             // Color Picker (RGB)
            const colorPicker = document.createElement('input');
            colorPicker.type = 'color';
            colorPicker.style.border = 'none';
            colorPicker.style.width = '25px';
            colorPicker.style.height = '25px';
            colorPicker.style.padding = '0';
            colorPicker.style.background = 'transparent';
            colorPicker.style.cursor = 'pointer';
            
            // Helper to convert legacy names to hex for the picker display
            const nameToHex = {
                'black': '#000000', 'white': '#ffffff', 'red': '#ff0000', 
                'blue': '#0000ff', 'green': '#008000', 'yellow': '#ffff00', 
                'orange': '#ffa500', 'purple': '#800080', 'cyan': '#00ffff', 'magenta': '#ff00ff'
            };

            let currentColor = type === 'in'
               ? (vid.type === 'main' ? mainFadeInColor : (vid.obj.fadeInColor || 'black'))
               : (vid.type === 'main' ? mainFadeOutColor : (vid.obj.fadeOutColor || 'black'));
            
            // Ensure we have a hex value for the input
            if (nameToHex[currentColor]) {
                currentColor = nameToHex[currentColor];
            } else if (!currentColor.startsWith('#')) {
                currentColor = '#000000'; // Fallback
            }
            
            colorPicker.value = currentColor;
            
            colorPicker.oninput = (e) => {
                const val = e.target.value;
                if (type === 'in') {
                    if (vid.type === 'main') mainFadeInColor = val;
                    else vid.obj.fadeInColor = val;
                } else {
                    if (vid.type === 'main') mainFadeOutColor = val;
                    else vid.obj.fadeOutColor = val;
                }
            };
            
            row.appendChild(effectSelect); // Added Effect Dropdown
            row.appendChild(colorPicker);
             return row;
        };
        
        vidContainer.appendChild(createFadeRow('In:', 'in'));
        vidContainer.appendChild(createFadeRow('Out:', 'out'));

        // Reset Button (Only for Main Video)
        if (vid.type === 'main') {
            const resetBtn = document.createElement('button');
            resetBtn.innerText = 'Resetar Fades';
            resetBtn.className = 'style-btn';
            resetBtn.style.width = '100%';
            resetBtn.style.justifyContent = 'center';
            resetBtn.style.marginTop = '10px';
            resetBtn.style.backgroundColor = '#555';
            
            resetBtn.onclick = () => {
                // Reset Main
                mainFadeIn = 0;
                mainFadeOut = 0;
                mainFadeInColor = 'black';
                mainFadeOutColor = 'black';
                mainFadeInEffect = 'fade';
                mainFadeOutEffect = 'fade';
                
                // Reset Extras
                extraVideos.forEach(v => {
                    v.fadeIn = 0;
                    v.fadeOut = 0;
                    v.fadeInColor = 'black';
                    v.fadeOutColor = 'black';
                    v.fadeInEffect = 'fade';
                    v.fadeOutEffect = 'fade';
                });
                
                // Re-render UI
                updateFadeUI();
            };
            
            vidContainer.appendChild(resetBtn);
        }
        
        container.appendChild(vidContainer);
    });
}

// Toggle Listener
const toggleFade = document.getElementById('toggleFade');
const fadeContent = document.getElementById('fadeContent');
if (toggleFade && fadeContent) {
    toggleFade.parentElement.style.cursor = 'pointer';
    toggleFade.parentElement.onclick = () => {
        fadeContent.classList.toggle('hidden');
        toggleFade.textContent = fadeContent.classList.contains('hidden') ? '>' : 'v';
    };
}

// Toggle Watermark
const toggleWatermark = document.getElementById('toggleWatermark');
const watermarkContent = document.getElementById('watermarkContent');
if (toggleWatermark && watermarkContent) {
    toggleWatermark.parentElement.style.cursor = 'pointer';
    toggleWatermark.parentElement.onclick = () => {
        watermarkContent.classList.toggle('hidden');
        toggleWatermark.textContent = watermarkContent.classList.contains('hidden') ? '>' : 'v';
    };
}

const backBtn = document.getElementById('backBtn');
const removeTextBtn = document.getElementById('removeTextBtn');
const minimizeBtn = document.getElementById('minimizeBtn');
const closeBtn = document.getElementById('closeBtn');
const clockDisplay = document.getElementById('clockDisplay');

// CLOCK LOGIC
function updateClock() {
    if (!clockDisplay) return;
    const now = new Date();
    const options = { 
        timeZone: 'America/Sao_Paulo', 
        hour: '2-digit', 
        minute: '2-digit', 
        second: '2-digit',
        hour12: false 
    };
    clockDisplay.textContent = now.toLocaleTimeString('pt-BR', options);
}

if (clockDisplay) {
    updateClock();
    setInterval(updateClock, 1000);
}

// WINDOW CONTROLS
if (minimizeBtn) {
    minimizeBtn.addEventListener('click', () => {
        window.api.minimizeWindow();
    });
}

if (closeBtn) {
    closeBtn.addEventListener('click', () => {
        window.api.closeWindow();
    });
}

const alignLeftBtn = document.getElementById('alignLeftBtn');
const alignCenterBtn = document.getElementById('alignCenterBtn');
const alignRightBtn = document.getElementById('alignRightBtn');
const subtitleBtn = document.getElementById('subtitleBtn'); // Manual subtitle button

// ===================================================================
// 2. ESTADO DA APLICAÇÃO
// ===================================================================
let videoPath = '';
let croppedVideoPath = '';
let wantTextAfterCut = false;
let dragging = false;
let editing = false;
let offsetX = 0;
let offsetY = 0;
let isBold = false;
let isItalic = false;
let isUnderline = false;
let hasBackground = true;
let isMuted = false;
let externalAudioPath = null;
let isProgrammaticRestoration = false; // Flag to prevent selection overwrite

// SUBTITLE STATE
let currentSubtitlePath = null;
let isTranscribing = false;

// HELPER FOR SRT TIME
function formatSRTTime(seconds) {
    if (seconds === null || seconds === undefined) return '00:00:00,000';
    const date = new Date(0);
    date.setMilliseconds(seconds * 1000);
    const iso = date.toISOString();
    // 1970-01-01T00:00:00.000Z -> 00:00:00,000
    return iso.substr(11, 12).replace('.', ',');
}

const messageModal = document.getElementById('messageModal');
const messageModalText = document.getElementById('messageModalText');
const messageModalOk = document.getElementById('messageModalOk');

// Ensure event listener is attached once when DOM is ready
function ensureMessageModalListener() {
    if (messageModal && messageModalOk) {
        // Only attach if not already attached (prevent duplicate listeners)
        if (!messageModalOk.onclick) {
            messageModalOk.onclick = () => {
                messageModal.classList.add('hidden');
            };
        }
    } else {
        console.warn('[MessageModal] Elements missing:', {
            modal: !messageModal,
            text: !messageModalText,
            okBtn: !messageModalOk
        });
    }
}

function showMessage(text) {
    if (messageModal && messageModalText) {
        messageModalText.textContent = text;
        messageModal.classList.remove('hidden');
        
        // Ensure the OK button has an event listener
        ensureMessageModalListener();
    } else {
        console.error('[MessageModal] Modal elements not found in DOM');
        alert(text);
    }
}

// Attach initial listener when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ensureMessageModalListener);
} else {
    // DOM is already loaded
    ensureMessageModalListener();
}

// LISTENER FOR SUBTITLES
if (subtitleBtn) {
    subtitleBtn.addEventListener('click', async () => {
        // TOGGLE LOGIC: REMOVE IF EXISTS
        if (currentSubtitlePath) {
            currentSubtitlePath = null;
            subtitleBtn.innerText = "Adicionar Legenda";
            // Reset styles
            subtitleBtn.style.backgroundColor = '';
            subtitleBtn.style.borderColor = '';
            subtitleBtn.style.color = '';
            return;
        }

        if (!videoPath) {
            showMessage("Carregue um vídeo primeiro!");
            return;
        }
        if (isTranscribing) return;

        isTranscribing = true;
        const originalText = subtitleBtn.innerText;
        subtitleBtn.innerText = "⏳ Extraindo áudio...";
        subtitleBtn.disabled = true;

        try {
            // 1. Extract Audio
            const targetVideo = croppedVideoPath || videoPath;
            console.log("Extracting audio from:", targetVideo);
            const audioPath = await window.api.extractAudio(targetVideo);
            
            // 2. Transcribe
            subtitleBtn.innerText = "🧠 Transcrevendo (aguarde)...";
            
            // Setup progress listener
            const progressHandler = (data) => {
                if (data.status === 'progress') {
                    subtitleBtn.innerText = `🧠 Modelo: ${Math.round(data.progress)}%`;
                }
            };
            // Assuming we exposed onWhisperProgress in preload (we did check main.js/preload.js)
            // But checking preload.js again, we did add onWhisperProgress.
            // Wait, I need to make sure I subscribe to it.
            window.api.onWhisperProgress(progressHandler);

            console.log("Starting transcription for:", audioPath);
            const output = await window.api.transcribeWhisper(audioPath);
            console.log("Transcription result:", output);

            // 3. Convert to SRT
            if (!output || !output.chunks) {
                throw new Error("Falha na transcrição ou nenhum texto detectado.");
            }

            // New logic: Group words into "standard" subtitles (Max 40 chars, Max 3s)
            // This handles "fast speech" by breaking it into small, readable chunks
            // and ensures professional "standard video" look.
            
            const MAX_CHARS_PER_LINE = 42;
            const MAX_DURATION_PER_SUB = 3.0; // Seconds
            
            const subtitles = [];
            let buffer = [];
            let bufferCharCount = 0;

            // Helper to flush buffer
            const flushBuffer = () => {
                if (buffer.length === 0) return;
                const startTime = buffer[0].timestamp[0];
                const endTime = buffer[buffer.length - 1].timestamp[1];
                const text = buffer.map(c => c.text.trim()).join(' ');
                
                subtitles.push({
                    start: formatSRTTime(startTime),
                    end: formatSRTTime(endTime),
                    text: text
                });
                buffer = [];
                bufferCharCount = 0;
            };

            for (const chunk of output.chunks) {
                const text = chunk.text.trim();
                if (!text) continue;

                // Check if adding this word exceeds limits
                // 1. Character limit
                // 2. Duration limit (current word end - buffer start)
                // 3. Significant silence gap (> 0.5s)
                
                let shouldFlush = false;
                
                if (buffer.length > 0) {
                    const currentDuration = chunk.timestamp[1] - buffer[0].timestamp[0];
                    const gap = chunk.timestamp[0] - buffer[buffer.length - 1].timestamp[1];
                    
                    if (bufferCharCount + text.length + 1 > MAX_CHARS_PER_LINE) shouldFlush = true;
                    if (currentDuration > MAX_DURATION_PER_SUB) shouldFlush = true;
                    if (gap > 0.5) shouldFlush = true;
                }

                if (shouldFlush) {
                    flushBuffer();
                }

                buffer.push(chunk);
                bufferCharCount += text.length + 1; // +1 for space
            }
            flushBuffer(); // Final flush

            const srtContent = subtitles.map((sub, index) => {
                return `${index + 1}\n${sub.start} --> ${sub.end}\n${sub.text}\n`;
            }).join('\n');

            // 4. Save SRT
            const srtPath = await window.api.saveSrt(srtContent);
            currentSubtitlePath = srtPath;
            console.log("SRT saved at:", srtPath);

            // CHANGE BUTTON STATE TO REMOVE
            subtitleBtn.innerText = "Remover Legenda";
            subtitleBtn.style.backgroundColor = '#ff4444';
            subtitleBtn.style.borderColor = '#cc0000';
            subtitleBtn.style.color = 'white';
            subtitleBtn.disabled = false;

            showMessage("Legendas geradas com sucesso! Elas serão aplicadas automaticamente ao aplicar o vídeo.");

        } catch (error) {
            console.error("Subtitle error:", error);
            subtitleBtn.innerText = "❌ Erro";
            showMessage("Erro ao gerar legendas: " + error.message);
            setTimeout(() => {
                subtitleBtn.innerText = originalText;
                subtitleBtn.disabled = false;
            }, 3000);
        } finally {
            isTranscribing = false;
        }
    });
}


// MULTI-TEXT STATE
let textOverlays = [];
let blurOverlays = [];
const MAX_TEXT_OVERLAYS = 6;
let activeOverlay = null;
let draggedOverlay = null;
let savedRange = null;

// MULTI-VIDEO STATE
let extraVideos = []; // Array of {path, start, end, duration, id}
let currentEditingExtraIndex = -1;
let isMergedVideo = false;
let draggedVideoIndex = null;

// ===================================================================
// 3. FUNÇÕES DE MÉTRICA
// ===================================================================
function getVideoDisplayMetrics() {
    const videoRect = video.getBoundingClientRect();
    const wrapperRect = videoWrapper.getBoundingClientRect();
    const videoWidth = video.videoWidth;
    const videoHeight = video.videoHeight;
    if (!videoWidth || !videoHeight) return null;

    const videoAspect = videoWidth / videoHeight;
    const elementAspect = videoRect.width / videoRect.height;
    let displayW, displayH, offX, offY, screenImageX, screenImageY;

    // Use video.offsetLeft/Top directly as they are relative to the padding edge of the positioned ancestor (videoWrapper)
    const baseOffsetX = video.offsetLeft;
    const baseOffsetY = video.offsetTop;

    if (elementAspect > videoAspect) {
        displayH = videoRect.height;
        displayW = videoAspect * displayH;
        
        // Relative to padding box (for DOM positioning)
        offX = baseOffsetX + (videoRect.width - displayW) / 2;
        offY = baseOffsetY;

        // Relative to viewport (for Canvas rendering)
        screenImageX = videoRect.left + (videoRect.width - displayW) / 2;
        screenImageY = videoRect.top;
    } else {
        displayW = videoRect.width;
        displayH = displayW / videoAspect;
        
        // Relative to padding box (for DOM positioning)
        offX = baseOffsetX;
        offY = baseOffsetY + (videoRect.height - displayH) / 2;

        // Relative to viewport (for Canvas rendering)
        screenImageX = videoRect.left;
        screenImageY = videoRect.top + (videoRect.height - displayH) / 2;
    }
    return { 
        offsetXVideo: offX, 
        offsetYVideo: offY, 
        videoDisplayWidth: displayW, 
        videoDisplayHeight: displayH, 
        actualVideoW: videoWidth, 
        actualVideoH: videoHeight,
        screenImageX: screenImageX,
        screenImageY: screenImageY
    };
}

// ===================================================================
// 4. INTERAÇÃO COM O TEXTO (MULTI-TEXT)
// ===================================================================

function updateTextCount() {
    textCountLabel.textContent = `(${textOverlays.length}/${MAX_TEXT_OVERLAYS})`;
    addTextBtn.disabled = textOverlays.length >= MAX_TEXT_OVERLAYS;
    addTextBtn.style.opacity = textOverlays.length >= MAX_TEXT_OVERLAYS ? '0.5' : '1';
    
    updateLayerList(); // Call layer list update
}

// ===================================================================
// LAYER LIST MANAGEMENT
// ===================================================================
function updateLayerList() {
    const listContainer = document.getElementById('textLayerList');
    if (!listContainer) return;

    listContainer.innerHTML = '';

    // Animation Options (Hardcoded to match index.html)
    const animInOptions = `
        <option value="none">Nenhuma</option>
        <option value="fade">Fade Suave</option>
        <option value="slide_left">Slide Esq</option>
        <option value="slide_right">Slide Dir</option>
        <option value="slide_up">Slide Cima</option>
        <option value="slide_down">Slide Baixo</option>
        <option value="slide_left_fade">Slide Esq + Fade</option>
        <option value="slide_right_fade">Slide Dir + Fade</option>
        <option value="slide_up_fade">Slide Cima + Fade</option>
        <option value="slide_down_fade">Slide Baixo + Fade</option>
        <option value="zoom_in">Zoom In</option>
    `;

    const animOutOptions = `
        <option value="none">Nenhuma</option>
        <option value="fade">Fade Suave</option>
        <option value="slide_left">Slide Esq</option>
        <option value="slide_right">Slide Dir</option>
        <option value="slide_up">Slide Cima</option>
        <option value="slide_down">Slide Baixo</option>
        <option value="slide_left_fade">Slide Esq + Fade</option>
        <option value="slide_right_fade">Slide Dir + Fade</option>
        <option value="slide_up_fade">Slide Cima + Fade</option>
        <option value="slide_down_fade">Slide Baixo + Fade</option>
        <option value="zoom_out">Zoom Out</option>
    `;

    textOverlays.forEach((overlay, index) => {
        const item = document.createElement('div');
        item.className = 'layer-item';
        if (overlay === activeOverlay) {
            item.classList.add('active');
        }

        // ==========================
        // HEADER (Eye + Label)
        // ==========================
        const header = document.createElement('div');
        header.className = 'layer-header';

        // Eye Icon (Visibility Toggle)
        const eyeBtn = document.createElement('button');
        eyeBtn.className = 'layer-visibility-btn';
        eyeBtn.title = 'Ocultar/Mostrar na visualização';
        
        const isHidden = overlay.classList.contains('editor-hidden');
        if (isHidden) {
             eyeBtn.innerHTML = '🚫';
             eyeBtn.style.opacity = '0.5';
             overlay.style.visibility = 'hidden';
             overlay.style.opacity = '0';
        } else {
             eyeBtn.innerHTML = '👁️';
             eyeBtn.style.opacity = '1';
             overlay.style.visibility = 'visible';
             overlay.style.opacity = '1';
        }

        eyeBtn.onclick = (e) => {
            e.stopPropagation(); 
            overlay.classList.toggle('editor-hidden');
            const nowHidden = overlay.classList.contains('editor-hidden');
            if (nowHidden) {
                eyeBtn.innerHTML = '🚫';
                eyeBtn.style.opacity = '0.5';
                overlay.style.visibility = 'hidden';
                overlay.style.opacity = '0';
            } else {
                eyeBtn.innerHTML = '👁️';
                eyeBtn.style.opacity = '1';
                overlay.style.visibility = 'visible';
                overlay.style.opacity = '1';
            }
        };

        // Label
        const label = document.createElement('div');
        label.className = 'layer-label';
        const num = overlay.dataset.index || (index + 1);
        const textContent = overlay.innerText.replace(num, '').trim() || 'Texto Sem Conteúdo';
        label.textContent = `Box ${num}: ${textContent.substring(0, 15)}${textContent.length > 15 ? '...' : ''}`;

        header.appendChild(eyeBtn);
        header.appendChild(label);
        item.appendChild(header);

        // ==========================
        // CONTROLS (Timing + Anim)
        // ==========================
        const controls = document.createElement('div');
        controls.className = 'layer-controls';
        
        // Prevent click on controls from selecting the layer (optional, but good UX)
        controls.onclick = (e) => e.stopPropagation();

        // Row 1: Start
        const rowStart = document.createElement('div');
        rowStart.className = 'layer-control-row';
        
        const lblStart = document.createElement('span');
        lblStart.className = 'layer-control-label';
        lblStart.textContent = 'Início:';
        
        const inpStart = document.createElement('input');
        inpStart.type = 'text';
        inpStart.className = 'layer-control-input';
        inpStart.id = `layer-start-${index}`;
        inpStart.value = formatSecondsToMMSS(parseFloat(overlay.dataset.startTime || 0));
        inpStart.onchange = (e) => {
            const val = parseMMSSToSeconds(e.target.value);
            if (val !== null && !isNaN(val)) {
                overlay.dataset.startTime = val;

                // Jump to time
                const cutOffset = (typeof startRange !== 'undefined' && startRange.value) ? parseFloat(startRange.value) : 0;
                video.currentTime = val + cutOffset + 0.1;
                video.dispatchEvent(new Event('timeupdate'));
            } else {
                e.target.value = formatSecondsToMMSS(parseFloat(overlay.dataset.startTime || 0));
            }
        };

        rowStart.appendChild(lblStart);
        rowStart.appendChild(inpStart);

        // Row 2: End
        const rowEnd = document.createElement('div');
        rowEnd.className = 'layer-control-row';

        const lblEnd = document.createElement('span');
        lblEnd.className = 'layer-control-label';
        lblEnd.textContent = 'Fim:';
        
        const inpEnd = document.createElement('input');
        inpEnd.type = 'text';
        inpEnd.className = 'layer-control-input';
        inpEnd.id = `layer-end-${index}`;
        inpEnd.value = formatSecondsToMMSS(parseFloat(overlay.dataset.endTime || 0));
        inpEnd.onchange = (e) => {
            const val = parseMMSSToSeconds(e.target.value);
            if (val !== null && !isNaN(val)) {
                overlay.dataset.endTime = val;

                // Jump to time
                const cutOffset = (typeof startRange !== 'undefined' && startRange.value) ? parseFloat(startRange.value) : 0;
                video.currentTime = parseFloat(overlay.dataset.startTime || 0) + cutOffset + 0.1;
                video.dispatchEvent(new Event('timeupdate'));
            } else {
                e.target.value = formatSecondsToMMSS(parseFloat(overlay.dataset.endTime || 0));
            }
        };

        rowEnd.appendChild(lblEnd);
        rowEnd.appendChild(inpEnd);

        controls.appendChild(rowStart);
        controls.appendChild(rowEnd);

        // Row 2: Anim In
        const row2 = document.createElement('div');
        row2.className = 'layer-control-row';
        
        const lblIn = document.createElement('span');
        lblIn.className = 'layer-control-label';
        lblIn.textContent = 'Entrada:';
        
        const selIn = document.createElement('select');
        selIn.className = 'layer-control-select';
        selIn.id = `layer-anim-in-${index}`;
        selIn.innerHTML = animInOptions;
        selIn.value = overlay.dataset.animIn || 'none';
        selIn.onchange = (e) => {
            overlay.dataset.animIn = e.target.value;
            
            // Reset Start Time if Animation is None (back to 00:00)
            if (e.target.value === 'none' || e.target.value === '') {
                 overlay.dataset.startTime = '0.0';
                 // Update Layer List Input
                 const inpStart = document.getElementById(`layer-start-${index}`);
                 if (inpStart) inpStart.value = formatSecondsToMMSS(0);
                 
                 // FIX: Jump video to 0 + cutOffset
                 const cutOffset = (typeof startRange !== 'undefined' && startRange.value) ? parseFloat(startRange.value) : 0;
                 video.currentTime = cutOffset + 0.1;
                 
                 // Force visibility update
                 video.dispatchEvent(new Event('timeupdate'));
            }
        };

        row2.appendChild(lblIn);
        row2.appendChild(selIn);

        // Row 3: Anim Out
        const row3 = document.createElement('div');
        row3.className = 'layer-control-row';
        
        const lblOut = document.createElement('span');
        lblOut.className = 'layer-control-label';
        lblOut.textContent = 'Saída:';
        
        const selOut = document.createElement('select');
        selOut.className = 'layer-control-select';
        selOut.id = `layer-anim-out-${index}`;
        selOut.innerHTML = animOutOptions;
        selOut.value = overlay.dataset.animOut || 'none';
        selOut.onchange = (e) => {
            overlay.dataset.animOut = e.target.value;

            // Reset End Time if Animation is None (back to video duration)
            if (e.target.value === 'none' || e.target.value === '') {
                 const duration = video.duration || 0;
                 overlay.dataset.endTime = duration.toFixed(1);
                 // Update Layer List Input
                 const inpEnd = document.getElementById(`layer-end-${index}`);
                 if (inpEnd) inpEnd.value = formatSecondsToMMSS(duration);
                 
                 // FIX: Jump video to start time so text is visible
                 const cutOffset = (typeof startRange !== 'undefined' && startRange.value) ? parseFloat(startRange.value) : 0;
                 const relStart = parseFloat(overlay.dataset.startTime || 0);
                 video.currentTime = relStart + cutOffset + 0.1;
                 
                 // Force visibility update
                 video.dispatchEvent(new Event('timeupdate'));
            }
        };

        row3.appendChild(lblOut);
        row3.appendChild(selOut);

        controls.appendChild(row2);
        controls.appendChild(row3);
        item.appendChild(controls);

        // Click to Select (on item/header)
        header.onclick = () => {
            setActiveOverlay(overlay);
        };
        // Also allow clicking empty space in item to select
        item.onclick = (e) => {
            if (e.target === item) setActiveOverlay(overlay);
        };

        listContainer.appendChild(item);
    });
}

function parseColorToHexAndAlpha(colorStr) {
    if (!colorStr || colorStr === 'transparent' || colorStr === 'rgba(0, 0, 0, 0)') {
        return { hex: '#000000', alpha: 0 };
    }
    const match = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (match) {
        const r = parseInt(match[1]);
        const g = parseInt(match[2]);
        const b = parseInt(match[3]);
        const hex = "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
        const alpha = match[4] !== undefined ? parseFloat(match[4]) : 1;
        return { hex, alpha };
    }
    return { hex: '#000000', alpha: 1 };
}

function syncUIWithOverlay(overlay) {
    if (!overlay) return;

    let targetElement = overlay;

    // Se o overlay está ativo, tenta pegar o estilo do elemento sob o cursor
    if (overlay === activeOverlay) {
        const sel = window.getSelection();
        if (sel.rangeCount > 0 && overlay.contains(sel.anchorNode)) {
            let node = sel.anchorNode;
            if (node.nodeType === 3) { // TEXT_NODE
                node = node.parentElement;
            }
            // Garante que o nó faz parte do conteúdo do overlay
            if (overlay.contains(node)) {
                targetElement = node;
            }
        }
    }

    const style = window.getComputedStyle(targetElement);

    // Font Family (remove quotes)
    const font = style.fontFamily.replace(/['"]/g, '');
    if (fontSelect) fontSelect.value = font;

    // Font Size
    const size = parseInt(style.fontSize);
    if (fontSizeInput) fontSizeInput.value = size;

    // Text Color
    const colorInfo = parseColorToHexAndAlpha(style.color);
    if (textColorPicker) textColorPicker.value = colorInfo.hex;

// Background (sempre do container principal, pois spans não costumam ter bg independente neste editor)
    // Se quisermos suportar bg por palavra, usaríamos targetElement, mas por enquanto mantemos overlay para bg
    // para evitar confusão se o usuário clicar num span transparente e achar que o bg sumiu.
    // Mas o usuário pediu "Estilo de Texto". Vamos manter bg no container por segurança de UX.
    const containerStyle = window.getComputedStyle(overlay);
    const bgInfo = parseColorToHexAndAlpha(containerStyle.backgroundColor);
    hasBackground = containerStyle.backgroundColor !== 'transparent' && containerStyle.backgroundColor !== 'rgba(0, 0, 0, 0)';
    
    if (bgToggleBtn) bgToggleBtn.classList.toggle('active', hasBackground);
    
    if (hasBackground) {
        if (bgColorPicker) bgColorPicker.value = bgInfo.hex;
        if (bgOpacitySlider) bgOpacitySlider.value = bgInfo.alpha.toFixed(2);
    }

    // Border Radius (do container)
    const radius = parseInt(containerStyle.borderRadius) || 0;
    if (bgRoundingSlider) bgRoundingSlider.value = radius;

    // Rotation
    const rotation = overlay.dataset.rotation || 0;
    const textRotationSlider = document.getElementById('textRotationSlider');
    if (textRotationSlider) textRotationSlider.value = rotation;

    // Styles Globals (baseado no targetElement)
    isBold = (style.fontWeight === 'bold' || parseInt(style.fontWeight) >= 700);
    if (boldBtn) boldBtn.classList.toggle('active', isBold);

    isItalic = (style.fontStyle === 'italic');
    if (italicBtn) italicBtn.classList.toggle('active', isItalic);

    isUnderline = (style.textDecoration.includes('underline'));
    if (underlineBtn) underlineBtn.classList.toggle('active', isUnderline);

    // Alignment (geralmente é propriedade de bloco, então container ou div pai)
    const align = style.textAlign;
    if (alignLeftBtn) alignLeftBtn.classList.toggle('active', align === 'left');
    if (alignCenterBtn) alignCenterBtn.classList.toggle('active', align === 'center');
    if (alignRightBtn) alignRightBtn.classList.toggle('active', align === 'right');





// ... existing code ...


}

function setActiveOverlay(overlay) {
    activeOverlay = overlay;
    
    // Update visuals for TEXT overlays
    textOverlays.forEach(el => {
        if (el === activeOverlay) {
            el.style.outline = '2px dashed #00c3ff';
            el.style.zIndex = '100';
            el.classList.add('active');
        } else {
            el.style.outline = 'none';
            el.style.zIndex = '10';
            el.classList.remove('active');
        }
    });

    // Update visuals for BLUR overlays
    blurOverlays.forEach(el => {
        if (el === activeOverlay) {
            el.style.outline = '2px dashed #00c3ff'; // Same active style
            el.style.zIndex = '100';
            el.classList.add('active');
        } else {
            el.style.outline = 'none';
            el.style.zIndex = '10';
            el.classList.remove('active');
        }
    });

    // Update Remove Button visibility
    if (removeTextBtn) {
        removeTextBtn.style.display = activeOverlay ? 'inline-block' : 'none';
    }

    // Sync UI Controls (Only if it's a text overlay)
    if (activeOverlay && textOverlays.includes(activeOverlay)) {
        syncUIWithOverlay(activeOverlay);
    }

    // Update Layer List Highlight
    const listItems = document.querySelectorAll('#textLayerList .layer-item');
    listItems.forEach(item => item.classList.remove('active'));
    if (activeOverlay) {
        const index = textOverlays.indexOf(activeOverlay);
        if (index >= 0 && listItems[index]) {
            listItems[index].classList.add('active');
            // Scroll into view if needed
            listItems[index].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    }
}

// Global Resize State
let resizing = false;
let resizeDirection = '';
let resizeStartX = 0;
let resizeStartY = 0;
let resizeStartWidth = 0;
let resizeStartHeight = 0;
let resizeStartLeft = 0;
let resizeStartTop = 0;
let activeResizeOverlay = null;

// New Drag State Variables
let dragStartStyleLeft = 0;
let dragStartStyleTop = 0;
let dragStartRect = null; // Store initial AABB for snapping logic

// Inject Resize Handle Styles
function injectResizeStyles() {
    const style = document.createElement('style');
    style.textContent = `
        .resize-handle {
            position: absolute;
            width: 10px;
            height: 10px;
            background: #00c3ff;
            border: 2px solid #fff;
            border-radius: 50%;
            z-index: 1001;
            display: none;
            box-shadow: 0 0 5px rgba(0,0,0,0.5);
        }
        .text-overlay.active .resize-handle,
        .blur-overlay.active .resize-handle {
            display: block;
        }
        .resize-handle.nw { top: -5px; left: -5px; cursor: nw-resize; }
        .resize-handle.n  { top: -5px; left: 50%; transform: translateX(-50%); cursor: n-resize; }
        .resize-handle.ne { top: -5px; right: -5px; cursor: ne-resize; }
        .resize-handle.e  { top: 50%; right: -5px; transform: translateY(-50%); cursor: e-resize; }
        .resize-handle.se { bottom: -5px; right: -5px; cursor: se-resize; }
        .resize-handle.s  { bottom: -5px; left: 50%; transform: translateX(-50%); cursor: s-resize; }
        .resize-handle.sw { bottom: -5px; left: -5px; cursor: sw-resize; }
        .resize-handle.w  { top: 50%; left: -5px; transform: translateY(-50%); cursor: w-resize; }

        /* Overlay Number Badge */
        .overlay-number-badge {
            position: absolute;
            top: -12px;
            left: -12px;
            width: 24px;
            height: 24px;
            background: #007bff;
            color: white;
            font-size: 14px;
            font-weight: bold;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 50%;
            z-index: 1002;
            box-shadow: 0 2px 5px rgba(0,0,0,0.3);
            border: 2px solid white;
            pointer-events: none;
        }
    `;
    document.head.appendChild(style);
}
injectResizeStyles();

function addResizeHandles(el) {
    const directions = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
    directions.forEach(dir => {
        const handle = document.createElement('div');
        handle.className = `resize-handle ${dir}`;
        handle.addEventListener('mousedown', (e) => {
            e.stopPropagation(); // Prevent drag
            e.preventDefault(); // Prevent default browser actions
            resizing = true;
            resizeDirection = dir;
            activeResizeOverlay = el;
            resizeStartX = e.clientX;
            resizeStartY = e.clientY;
            resizeStartWidth = el.offsetWidth;
            resizeStartHeight = el.offsetHeight;
            resizeStartLeft = el.offsetLeft;
            resizeStartTop = el.offsetTop;
            
            // Remove CSS constraints during resize to allow expansion to the left/top
            // (Manual constraints in mousemove will ensure it stays within video)
            el.style.maxWidth = 'none';
            el.style.maxHeight = 'none';
        });
        el.appendChild(handle);
    });
}

function updateResizeConstraints(el) {
    // Don't interfere during active interaction (resize/drag)
    // The manual constraints in mousemove are sufficient and stricter.
    if (resizing || dragging) return;

    const m = getVideoDisplayMetrics();
    if (!m) return;
    
    // Use offsetLeft/Top for accurate current position relative to parent
    const currentLeft = el.offsetLeft;
    const currentTop = el.offsetTop;
    
    // Calcular limites direitos e inferiores baseados na área do vídeo
    const videoRight = m.offsetXVideo + m.videoDisplayWidth;
    const videoBottom = m.offsetYVideo + m.videoDisplayHeight;
    
    // O máximo que podemos ter de largura é a distância até a borda direita do vídeo
    let maxW = videoRight - currentLeft;
    // O máximo que podemos ter de altura é a distância até a borda inferior do vídeo
    let maxH = videoBottom - currentTop;
    
    // Se por algum motivo o elemento estiver posicionado antes do início do vídeo (esquerda/topo),
    // devemos ajustar também, mas isso é tratado no drag.
    // Aqui focamos em impedir crescimento para fora.
    
    el.style.maxWidth = `${Math.max(10, maxW)}px`; // Min 10px to avoid collapse
    el.style.maxHeight = `${Math.max(10, maxH)}px`;
}

function createTextOverlay(initialText = "Sua caixa de texto aqui") {
    if (textOverlays.length >= MAX_TEXT_OVERLAYS) return;

    // Find first available number 1-6
    const usedIndices = textOverlays.map(overlay => parseInt(overlay.dataset.index || '0')).filter(n => n > 0);
    let nextIndex = 1;
    while (usedIndices.includes(nextIndex)) {
        nextIndex++;
    }
    
    if (nextIndex > MAX_TEXT_OVERLAYS) return;

    const el = document.createElement('div');
    el.className = 'text-overlay';
    el.dataset.index = nextIndex;

    // Add Number Badge
    const badge = document.createElement('div');
    badge.className = 'overlay-number-badge';
    badge.innerText = nextIndex;
    el.appendChild(badge);

    // Create Inner Wrapper for proper text flow
    const inner = document.createElement('div');
    inner.className = 'text-content-inner';
    inner.innerText = initialText;
    inner.contentEditable = "false";
    inner.style.width = "100%";
    inner.style.outline = "none";
    inner.style.display = "block"; // Ensure block behavior for text
    inner.style.cursor = "inherit"; // Inherit move/text cursor
    inner.style.whiteSpace = "pre-wrap"; // Preserve line breaks
    inner.style.textAlign = "center"; // FORCE CENTER ALIGNMENT
    
    // Initial Styles (RESET TO DEFAULTS - ignore previous/current UI values)
    el.style.fontFamily = 'Arial';
    el.style.fontSize = '16px';
    el.style.color = '#ffffff'; // White
    el.style.background = 'rgba(0,0,0,0.5)'; // Semi-transparent black

    el.style.padding = '2px'; // Minimal padding to keep box small
    el.style.borderRadius = '0px';
    el.style.textAlign = 'center';
    
    // FIX: Center text vertically and horizontally, and prevent "bottom gap"
    el.style.display = 'flex';
    el.style.flexDirection = 'column';
    el.style.justifyContent = 'center';
    el.style.alignItems = 'center';
    
    // FIX: Ensure overlay remains visible and selectable even when empty (allows creating shapes/backgrounds)
    el.style.minWidth = '10px';
    el.style.minHeight = '10px';
    // el.style.display = 'inline-block'; // Removed in favor of flex
    
    el.style.zIndex = '100'; // Start on top
    el.style.userSelect = 'none'; // Prevent text selection while dragging
    el.style.cursor = 'move';
    
    // Initial Position (Center)
    el.style.top = '50%';
    el.style.left = '50%';
    
    // Timing & Animation Defaults
    // Use current video time as start time for better UX
    // Se curTime for 0, é começo.
    const curTime = (video && !isNaN(video.currentTime)) ? video.currentTime : 0;
    const vidDur = (video && !isNaN(video.duration)) ? video.duration : 10;
    
    // Default: Start at 0 (or current time if desired, but user asked for 0,0 logic)
    // Se o vídeo estiver pausado no início, usa 0. Se estiver no meio, usa o tempo atual.
    // Mas para facilitar a lógica de "0,0 = tudo", vamos iniciar com 0 se estivermos perto do início.
    const startTime = curTime < 0.5 ? 0 : curTime;
    
    el.dataset.startTime = startTime.toFixed(1);
    // Default End: Video Duration (User requested auto-fill to end)
    el.dataset.endTime = vidDur; // Store full float for precision
    

    
    el.dataset.animIn = 'fade';
    el.dataset.animOut = 'fade';

    // Events
    el.addEventListener('mousedown', (e) => {
        if (inner.isContentEditable) return; // Editing mode
        e.stopPropagation(); 
        
        setActiveOverlay(el);

        draggedOverlay = el;
        dragging = true;
        
        // Capture initial state for Delta-based Drag (Rotation Safe)
        dragStartStyleLeft = parseFloat(el.style.left) || 0;
        dragStartStyleTop = parseFloat(el.style.top) || 0;
        resizeStartX = e.clientX; // Use as Drag Start X
        resizeStartY = e.clientY; // Use as Drag Start Y
        dragStartRect = el.getBoundingClientRect();
    });
    
    // Listener para garantir que o resize obedeça limites
    el.addEventListener('mouseup', () => {
        updateResizeConstraints(el);
    });

    // Observer para redimensionamento e input
    const resizeObserver = new ResizeObserver(() => {
        updateResizeConstraints(el);
    });
    resizeObserver.observe(el);
    
    // Attach input to inner
    inner.addEventListener('input', () => {
        updateResizeConstraints(el);
        // Debounce updateLayerList to avoid performance hit
        if (this.layerUpdateTimeout) clearTimeout(this.layerUpdateTimeout);
        this.layerUpdateTimeout = setTimeout(() => {
            updateLayerList();
        }, 500);
    });

    el.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        inner.contentEditable = "true";
        inner.focus();
        el.style.cursor = "text";
        inner.style.cursor = "text";
        editing = true;
        setActiveOverlay(el);
    });

    // Cursor position tracking for Emoji
    inner.addEventListener('keyup', saveSelection);
    inner.addEventListener('mouseup', saveSelection);
    inner.addEventListener('click', saveSelection);
    inner.addEventListener('focus', saveSelection);
    
    // Blur handling
    inner.addEventListener('blur', () => {
        const sel = window.getSelection();
        if (sel.rangeCount > 0 && inner.contains(sel.anchorNode)) {
            savedRange = sel.getRangeAt(0).cloneRange();
        }
    });

    // Append inner to el
    el.appendChild(inner);

    addResizeHandles(el);
    videoWrapper.appendChild(el);
    textOverlays.push(el);
    setActiveOverlay(el);
    updateTextCount();
    
    // Reposition to center if metrics available (overriding CSS)
    setTimeout(() => {
        const m = getVideoDisplayMetrics();
        if (m) {
            const centerX = m.offsetXVideo + (m.videoDisplayWidth / 2) - (el.offsetWidth / 2);
            const centerY = m.offsetYVideo + (m.videoDisplayHeight / 2) - (el.offsetHeight / 2);
            el.style.left = `${centerX}px`;
            el.style.top = `${centerY}px`;
            updateResizeConstraints(el);
        }
    }, 10);
}

function createBlurOverlay() {
    if (blurOverlays.length >= 5) {
        alert("Limite de 5 áreas de desfoque atingido.");
        return;
    }

    const el = document.createElement('div');
    el.className = 'blur-overlay';
    
    // Styling
    el.style.position = 'absolute';
    el.style.background = 'rgba(255, 0, 0, 0.15)'; // Visual indicator (red tint)
    el.style.backdropFilter = 'blur(10px)'; // Preview effect
    el.style.webkitBackdropFilter = 'blur(10px)';
    el.style.border = '2px dashed rgba(255, 0, 0, 0.5)';
    el.style.cursor = 'move';
    el.style.zIndex = '100';
    
    // Initial Size
    el.style.width = '150px';
    el.style.height = '80px';
    el.style.minWidth = '20px';
    el.style.minHeight = '20px';

    // Initial Position (Center)
    el.style.top = '50%';
    el.style.left = '50%';

    // Events
    el.addEventListener('mousedown', (e) => {
        e.stopPropagation();
        setActiveOverlay(el);
        draggedOverlay = el;
        dragging = true;
        
        // Capture initial state for Delta-based Drag (Rotation Safe)
        dragStartStyleLeft = parseFloat(el.style.left) || 0;
        dragStartStyleTop = parseFloat(el.style.top) || 0;
        resizeStartX = e.clientX; 
        resizeStartY = e.clientY;
        dragStartRect = el.getBoundingClientRect();
    });

    el.addEventListener('mouseup', () => {
        updateResizeConstraints(el);
    });

    const resizeObserver = new ResizeObserver(() => {
        updateResizeConstraints(el);
    });
    resizeObserver.observe(el);

    addResizeHandles(el);
    videoWrapper.appendChild(el);
    blurOverlays.push(el);
    setActiveOverlay(el);
    
    // Reposition to center
    setTimeout(() => {
        const m = getVideoDisplayMetrics();
        if (m) {
            const centerX = m.offsetXVideo + (m.videoDisplayWidth / 2) - (el.offsetWidth / 2);
            const centerY = m.offsetYVideo + (m.videoDisplayHeight / 2) - (el.offsetHeight / 2);
            el.style.left = `${centerX}px`;
            el.style.top = `${centerY}px`;
            updateResizeConstraints(el);
        }
    }, 10);
}

function removeActiveOverlay() {
    if (activeOverlay) {
        if (activeOverlay.parentNode) {
            activeOverlay.parentNode.removeChild(activeOverlay);
        }
        
        if (textOverlays.includes(activeOverlay)) {
            textOverlays = textOverlays.filter(t => t !== activeOverlay);
            updateTextCount();
        } else if (blurOverlays.includes(activeOverlay)) {
            blurOverlays = blurOverlays.filter(t => t !== activeOverlay);
        }

        activeOverlay = null;
        
        // Se houver outros textos, define o último como ativo, senão esconde controles
        if (textOverlays.length > 0) {
            setActiveOverlay(textOverlays[textOverlays.length - 1]);
        } else if (blurOverlays.length > 0) {
            setActiveOverlay(blurOverlays[blurOverlays.length - 1]);
        } else {
            if (removeTextBtn) removeTextBtn.style.display = 'none';
        }
    }
}

if (removeTextBtn) {
    removeTextBtn.onclick = (e) => {
        if(e) e.preventDefault();
        removeActiveOverlay();
    };
}

addTextBtn.onclick = () => createTextOverlay("Novo Texto");

if (addBlurBtn) {
    addBlurBtn.onclick = () => createBlurOverlay();
}

// Global Delete Key Support
document.addEventListener('keydown', (e) => {
    // Ignore if typing in an input
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) return;

    if (activeOverlay) {
        // Check if inner content is editable
        const inner = activeOverlay.querySelector('.text-content-inner');
        const isEditing = inner && inner.isContentEditable;
        
        if (!isEditing) {
            if (e.key === 'Delete' || e.key === 'Backspace') {
                removeActiveOverlay();
            }
        }
    }
});

// Global Mouse Events
document.addEventListener('mousedown', (e) => {
    // Click outside to deselect/stop editing
    // FIX: Exclude color pickers and sliders to prevent losing focus/selection when adjusting styles
    if (activeOverlay && 
        !activeOverlay.contains(e.target) && 
        !e.target.closest('.controls-row') && 
        !e.target.closest('.controls-container') && 
        !e.target.closest('.control-group') && 
        !e.target.closest('.toolbar') &&
        !e.target.closest('.emoji-picker') && 
        !e.target.closest('.tools-panel') && 
        e.target !== addTextBtn &&
        e.target !== textColorPicker &&
        e.target !== bgColorPicker &&
        e.target !== bgOpacitySlider &&
        e.target !== bgRoundingSlider &&
        e.target !== fontSizeInput
        ) {
        const inner = activeOverlay.querySelector('.text-content-inner');
        if (inner && inner.isContentEditable) {
            console.log('Click outside overlay and controls - disabling edit mode');
            inner.contentEditable = "false";
            activeOverlay.style.cursor = "move";
            inner.style.cursor = "inherit";
            editing = false;
        }
    }
});

document.addEventListener('mousemove', (e) => {
    // RESIZE LOGIC
    if (resizing && activeResizeOverlay) {
        e.preventDefault();
        
        const m = getVideoDisplayMetrics();
        if (!m) return;

        // Calculate Delta (Screen Coordinates)
        const dx = e.clientX - resizeStartX;
        const dy = e.clientY - resizeStartY;
        
        // Rotation Support
        const angle = parseFloat(activeResizeOverlay.dataset.rotation || 0);
        const rad = angle * Math.PI / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);

        // Project Delta to Local Space (CW Rotation)
        // x_local = x_global * cos(A) + y_global * sin(A)
        // y_local = -x_global * sin(A) + y_global * cos(A)
        const localDx = dx * cos + dy * sin;
        const localDy = -dx * sin + dy * cos;

        let newWidth = resizeStartWidth;
        let newHeight = resizeStartHeight;
        
        // Calculate Dimension Changes (Local Space)
        let dWidth = 0;
        let dHeight = 0;
        
        if (resizeDirection.includes('e')) dWidth = localDx;
        if (resizeDirection.includes('w')) dWidth = -localDx;
        if (resizeDirection.includes('s')) dHeight = localDy;
        if (resizeDirection.includes('n')) dHeight = -localDy;

        newWidth = Math.max(10, resizeStartWidth + dWidth);
        newHeight = Math.max(10, resizeStartHeight + dHeight);

        // Recalculate actual delta applied (after min size clamping)
        const actualDWidth = newWidth - resizeStartWidth;
        const actualDHeight = newHeight - resizeStartHeight;

        // Calculate Position Shift to Anchor Opposite Side
        // We need to shift the unrotated Top-Left corner (left/top) 
        // to compensate for the growth in Local Space.
        // Rotate the Local Shift Vector back to Global Space.
        // V_global = R(A) * V_local
        // x_g = x_l * cos - y_l * sin
        // y_g = x_l * sin + y_l * cos
        
        let shiftLocalX = 0;
        let shiftLocalY = 0;

        if (resizeDirection.includes('w')) shiftLocalX = -actualDWidth;
        if (resizeDirection.includes('n')) shiftLocalY = -actualDHeight;

        const shiftGlobalX = shiftLocalX * cos - shiftLocalY * sin;
        const shiftGlobalY = shiftLocalX * sin + shiftLocalY * cos;

        let newLeft = resizeStartLeft + shiftGlobalX;
        let newTop = resizeStartTop + shiftGlobalY;

        // VIDEO BOUNDARY CONSTRAINTS (Apply to Unrotated Box for stability)
        // Note: For rotated elements, this is an approximation but prevents losing the element.
        const videoLeft = m.offsetXVideo;
        const videoTop = m.offsetYVideo;
        const videoRight = m.offsetXVideo + m.videoDisplayWidth;
        const videoBottom = m.offsetYVideo + m.videoDisplayHeight;
        
        // Simple bounding check (can be improved for OBB later)
        // Only constrain if unrotated (angle == 0) to avoid confusion, 
        // or apply loose constraints.
        if (angle === 0) {
            if (newLeft < videoLeft) newLeft = videoLeft;
            if (newTop < videoTop) newTop = videoTop;
            if (newLeft + newWidth > videoRight) newWidth = videoRight - newLeft; 
            if (newTop + newHeight > videoBottom) newHeight = videoBottom - newTop;
        }

        activeResizeOverlay.style.width = `${newWidth}px`;
        activeResizeOverlay.style.height = `${newHeight}px`;
        activeResizeOverlay.style.left = `${newLeft}px`;
        activeResizeOverlay.style.top = `${newTop}px`;
        
        return;
    }

    if (!dragging || !draggedOverlay || draggedOverlay.isContentEditable) return;
    
    const m = getVideoDisplayMetrics();
    if (!m) return;

    // Delta-based calculation (Rotation Safe)
    let dx = e.clientX - resizeStartX;
    let dy = e.clientY - resizeStartY;

    // 1. Calculate Proposed AABB (Screen Coordinates)
    // We use the initial AABB (dragStartRect) and shift it by dx, dy
    let proposedRect = {
        left: dragStartRect.left + dx,
        top: dragStartRect.top + dy,
        right: dragStartRect.right + dx,
        bottom: dragStartRect.bottom + dy,
        width: dragStartRect.width,
        height: dragStartRect.height,
        centerX: dragStartRect.left + dx + dragStartRect.width / 2,
        centerY: dragStartRect.top + dy + dragStartRect.height / 2
    };

    // 2. MAGNETIC SNAP (AABB to AABB)
    const SNAP_THRESH = 10;
    let snapDx = 0;
    let snapDy = 0;
    let minDiffX = SNAP_THRESH;
    let minDiffY = SNAP_THRESH;

    // Calculate Video Screen Boundaries for Snapping/Constraints
    const videoWrapperRect = videoWrapper.getBoundingClientRect();
    const wrapperStyle = window.getComputedStyle(videoWrapper);
    const borderL = parseFloat(wrapperStyle.borderLeftWidth) || 0;
    const borderT = parseFloat(wrapperStyle.borderTopWidth) || 0;

    const videoScreenLeft = videoWrapperRect.left + borderL + m.offsetXVideo;
    const videoScreenTop = videoWrapperRect.top + borderT + m.offsetYVideo;
    const videoScreenRight = videoScreenLeft + m.videoDisplayWidth;
    const videoScreenBottom = videoScreenTop + m.videoDisplayHeight;
    const videoScreenCenterX = videoScreenLeft + m.videoDisplayWidth / 2;

    // Snap to Video Center
    if (Math.abs(proposedRect.centerX - videoScreenCenterX) < SNAP_THRESH) {
        const centerSnap = videoScreenCenterX - proposedRect.centerX;
        if (Math.abs(centerSnap) < minDiffX) {
            snapDx = centerSnap;
            minDiffX = Math.abs(centerSnap);
            draggedOverlay.style.borderLeft = "2px solid #00c3ff"; // Visual Feedback
        }
    } else {
        draggedOverlay.style.borderLeft = "none";
    }

    // Snap to Other Overlays
    const allOverlays = textOverlays.concat(blurOverlays);
    allOverlays.forEach(other => {
        if (other === draggedOverlay) return;
        const otherRect = other.getBoundingClientRect();

        // Horizontal Snapping
        // Right -> Left
        const dRL = Math.abs(proposedRect.right - otherRect.left);
        if (dRL < minDiffX) { snapDx = otherRect.left - proposedRect.right; minDiffX = dRL; }
        // Left -> Right
        const dLR = Math.abs(proposedRect.left - otherRect.right);
        if (dLR < minDiffX) { snapDx = otherRect.right - proposedRect.left; minDiffX = dLR; }
        // Left -> Left
        const dLL = Math.abs(proposedRect.left - otherRect.left);
        if (dLL < minDiffX) { snapDx = otherRect.left - proposedRect.left; minDiffX = dLL; }
        // Right -> Right
        const dRR = Math.abs(proposedRect.right - otherRect.right);
        if (dRR < minDiffX) { snapDx = otherRect.right - proposedRect.right; minDiffX = dRR; }

        // Vertical Snapping
        // Bottom -> Top
        const dBT = Math.abs(proposedRect.bottom - otherRect.top);
        if (dBT < minDiffY) { snapDy = otherRect.top - proposedRect.bottom; minDiffY = dBT; }
        // Top -> Bottom
        const dTB = Math.abs(proposedRect.top - otherRect.bottom);
        if (dTB < minDiffY) { snapDy = otherRect.bottom - proposedRect.top; minDiffY = dTB; }
        // Top -> Top
        const dTT = Math.abs(proposedRect.top - otherRect.top);
        if (dTT < minDiffY) { snapDy = otherRect.top - proposedRect.top; minDiffY = dTT; }
        // Bottom -> Bottom
        const dBB = Math.abs(proposedRect.bottom - otherRect.bottom);
        if (dBB < minDiffY) { snapDy = otherRect.bottom - proposedRect.bottom; minDiffY = dBB; }
    });

    // Apply Snap
    dx += snapDx;
    dy += snapDy;

    // Re-calculate Proposed Rect with Snap for Constraints
    proposedRect.left = dragStartRect.left + dx;
    proposedRect.top = dragStartRect.top + dy;
    proposedRect.right = dragStartRect.right + dx;
    proposedRect.bottom = dragStartRect.bottom + dy;

    // 3. CONSTRAINTS (AABB inside Video)
    // Shift if out of bounds (Prevent dragging outside video area)
    // Note: We constrain the AABB, so even if rotated, the visible box stays inside.
    if (proposedRect.left < videoScreenLeft) dx += (videoScreenLeft - proposedRect.left);
    if (proposedRect.top < videoScreenTop) dy += (videoScreenTop - proposedRect.top);
    if (proposedRect.right > videoScreenRight) dx += (videoScreenRight - proposedRect.right);
    if (proposedRect.bottom > videoScreenBottom) dy += (videoScreenBottom - proposedRect.bottom);

    // 4. APPLY TO STYLE
    draggedOverlay.style.left = `${dragStartStyleLeft + dx}px`;
    draggedOverlay.style.top = `${dragStartStyleTop + dy}px`;
    
    // FIX: Do NOT update resize constraints during drag. 
    // This was causing the "maxWidth" to shrink as you moved right, forcing text wrap.
});

document.addEventListener('mouseup', () => {
    const wasResizing = resizing;
    const overlayResizing = activeResizeOverlay;
    
    resizing = false;
    activeResizeOverlay = null;

    if (wasResizing && overlayResizing) {
        updateResizeConstraints(overlayResizing);
    }

    const wasDragging = dragging;
    const overlayDragging = draggedOverlay;

    dragging = false;
    draggedOverlay = null;
    
    if (wasDragging && overlayDragging) {
        updateResizeConstraints(overlayDragging);
    }

    if (activeOverlay) activeOverlay.style.borderLeft = "none";
});

window.addEventListener('resize', () => {
    textOverlays.forEach(el => updateResizeConstraints(el));
});

// ===================================================================
// 5. ESTILOS E FONTES
// ===================================================================
fontSelect.onchange = () => {
    if (!activeOverlay) return;
    
    const inner = activeOverlay.querySelector('.text-content-inner');
    const isEditing = inner && inner.isContentEditable;

    // Tenta aplicar apenas na seleção se estiver editando
    let applied = false;
    if (isEditing) {
        applied = applyCommandToSelection('fontName', fontSelect.value);
    }
    
    // Se não houver seleção (ou não estiver editando), aplica no container todo
    if (!isEditing) {
        activeOverlay.style.fontFamily = fontSelect.value;
    }
    
    // Restore focus to overlay to show selection
    if (isEditing && inner) {
        inner.focus();
    }
};

fontSizeInput.oninput = () => {
    if (!activeOverlay) return;

    const inner = activeOverlay.querySelector('.text-content-inner');
    const isEditing = inner && inner.isContentEditable;

    // Verifica se há seleção real (texto destacado)
    const hasSelection = savedRange && !savedRange.collapsed;

    // Tenta aplicar na seleção se estiver editando
    let applied = false;
    if (isEditing) {
        applied = applyFontSizeToSelection(fontSizeInput.value);
    }

    // Se não aplicou na seleção E não havia seleção (apenas cursor ou foco geral),
    // então aplica no container. 
    // Se TINHA seleção e falhou (ou funcionou), NÃO mexemos no container para não estragar o layout.
    if (!applied && !hasSelection) {
        activeOverlay.style.fontSize = `${fontSizeInput.value}px`;
    }
};

// --- TEXT TIMING & ANIMATION LISTENERS ---
// (Time inputs are handled by updateStartTime/updateEndTime functions defined below)



// VIDEO PLAYBACK SYNC (Show/Hide Text based on Time)
video.addEventListener('timeupdate', () => {
    const currentTime = video.currentTime;
    
    // 1. Sync Text Overlays
    // FIX: Consider Cut Start Time for preview visibility
    // User inputs are treated as Relative to the Cut Start (e.g. 00:05 means 5s into the cut)
    const cutOffset = (typeof startRange !== 'undefined' && startRange.value) ? parseFloat(startRange.value) : 0;

    textOverlays.forEach(overlay => {
        const relStart = parseFloat(overlay.dataset.startTime || 0);
        // If endTime is roughly video duration, treat as "until end"
        let relEnd = parseFloat(overlay.dataset.endTime || video.duration || 99999);
        
        // Calculate Absolute Times for Preview Check
        const absStart = relStart + cutOffset;
        const absEnd = relEnd + cutOffset;
        
        // Only hide if we are NOT editing this specific overlay (to avoid confusion while typing)
        // But if we want a true preview, we should hide it.
        // Compromise: If editing, keep visible. If just playback, toggle.
        const isEditingThis = (editing && activeOverlay === overlay);
        
        const isHidden = overlay.classList.contains('editor-hidden');
        if (isHidden) {
             overlay.style.visibility = 'hidden';
             overlay.style.opacity = '0';
        } else {
             // ALWAYS VISIBLE (User Request: "nunca pode esconder sozinho")
             // REMOVED DIMMING: User requested "nunca deve mudar a formatação automaticamente"
             // which implies opacity should not change based on time.
             overlay.style.visibility = 'visible';
             overlay.style.opacity = '1'; 
        }
    });

    // 2. Sync Progress Bar (Existing Logic Check)
    if (video.duration) {
        const percent = (video.currentTime / video.duration) * 100;
        if (progressBarFill) progressBarFill.style.width = `${percent}%`;
    }
});

// --- NOVOS BOTÕES DE TAMANHO DE FONTE (+/-) ---
function setupRepeatButton(btn, action) {
    let interval;
    let timeout;
    
    const start = (e) => {
        if(e.button !== 0) return; 
        e.preventDefault(); // Evita perder foco
        action();
        
        timeout = setTimeout(() => {
            interval = setInterval(action, 100);
        }, 500);
        
        const stop = () => {
            clearTimeout(timeout);
            clearInterval(interval);
            document.removeEventListener('mouseup', stop);
            document.removeEventListener('mouseleave', stop);
        };
        
        document.addEventListener('mouseup', stop);
        document.addEventListener('mouseleave', stop);
    };
    
    btn.addEventListener('mousedown', start);
}

if (fontSizeIncBtn) {
    // Limpa listeners antigos se houver (embora seja nova carga)
    fontSizeIncBtn.onmousedown = null;
    
    setupRepeatButton(fontSizeIncBtn, () => {
        let val = parseInt(fontSizeInput.value) || 15;
        val = Math.min(val + 1, 200);
        fontSizeInput.value = val;
        fontSizeInput.oninput();
    });
}

if (fontSizeDecBtn) {
    fontSizeDecBtn.onmousedown = null;
    
    setupRepeatButton(fontSizeDecBtn, () => {
        let val = parseInt(fontSizeInput.value) || 15;
        val = Math.max(val - 1, 10);
        fontSizeInput.value = val;
        fontSizeInput.oninput();
    });
}



// CORES
if (textColorPicker) {
    textColorPicker.oninput = () => {
        if (!activeOverlay) return;
        
        // Sempre opacidade 100%
        const hex = textColorPicker.value;
        const opacity = 1.0; 
        
        // Converter hex para rgb
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        const rgba = `rgba(${r}, ${g}, ${b}, ${opacity})`;
        
        // DEBUG: Log color application attempt
        console.log('[DEBUG] Color Input:', hex, 'ActiveOverlay:', !!activeOverlay, 'SavedRange:', !!savedRange);

        // Tenta aplicar na seleção
        // execCommand 'foreColor' usa hex. Para rgba precisamos de span.
        // Mas o user quer apenas COR. Hex serve.
        const applied = applyCommandToSelection('foreColor', hex);
        
        console.log('[DEBUG] Applied result:', applied);

        if (!applied) {
            console.log('[DEBUG] Applied failed, fallback to overlay color');
            activeOverlay.style.color = rgba;
        }
    };

    // FIX: Remove text selection after picking color to avoid "background" confusion
    textColorPicker.onchange = () => {
        if (activeOverlay) {
             const inner = activeOverlay.querySelector('.text-content-inner');
             if (inner) inner.focus();
        }
        
        // DEBUG: Check range before clearing
        console.log('[DEBUG] Color Change Committed (Mouse Up). SavedRange was:', !!savedRange);

        // We do NOT clear savedRange anymore to allow continuous editing
        // const sel = window.getSelection();
        // if (sel) sel.collapseToEnd();
        // savedRange = null;
    };
}

// BG Color
if (bgColorPicker) {
    bgColorPicker.oninput = updateBg;
}
if (bgOpacitySlider) {
    bgOpacitySlider.oninput = updateBg;
}

function updateBg() {
    if (!activeOverlay) return;
    if (!hasBackground) {
        activeOverlay.style.background = 'transparent';
        return;
    }
    
    const hex = bgColorPicker.value;
    const opacity = parseFloat(bgOpacitySlider.value);
    
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    
    activeOverlay.style.background = `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

if (bgToggleBtn) {
    bgToggleBtn.onclick = () => {
        hasBackground = !hasBackground;
        bgToggleBtn.classList.toggle('active', hasBackground);
        updateBg();
    };
}

// ARREDONDAMENTO
if (bgRoundingSlider) {
    bgRoundingSlider.oninput = () => {
        if (!activeOverlay) return;
        activeOverlay.style.borderRadius = `${bgRoundingSlider.value}px`;
    };
}

// ROTAÇÃO
const textRotationSlider = document.getElementById('textRotationSlider');
if (textRotationSlider) {
    textRotationSlider.oninput = () => {
        if (!activeOverlay) return;
        const deg = textRotationSlider.value;
        activeOverlay.style.transform = `rotate(${deg}deg)`;
        activeOverlay.dataset.rotation = deg;
    };
}

// ALINHAMENTO
alignLeftBtn.onclick = () => { 
    if(activeOverlay) {
        activeOverlay.style.textAlign = 'left'; 
        activeOverlay.style.alignItems = 'flex-start';
    }
    updateAlignBtns('left'); 
};
alignCenterBtn.onclick = () => { 
    if(activeOverlay) {
        activeOverlay.style.textAlign = 'center'; 
        activeOverlay.style.alignItems = 'center';
    }
    updateAlignBtns('center'); 
};
alignRightBtn.onclick = () => { 
    if(activeOverlay) {
        activeOverlay.style.textAlign = 'right'; 
        activeOverlay.style.alignItems = 'flex-end';
    }
    updateAlignBtns('right'); 
};

function updateAlignBtns(align) {
    alignLeftBtn.classList.toggle('active', align === 'left');
    alignCenterBtn.classList.toggle('active', align === 'center');
    alignRightBtn.classList.toggle('active', align === 'right');
}

// B/I/U
boldBtn.onclick = () => {
    const applied = applyCommandToSelection('bold');
    if (!applied && activeOverlay) {
        isBold = !isBold;
        activeOverlay.style.fontWeight = isBold ? 'bold' : 'normal';
        boldBtn.classList.toggle('active', isBold);
    }
};

italicBtn.onclick = () => {
    const applied = applyCommandToSelection('italic');
    if (!applied && activeOverlay) {
        isItalic = !isItalic;
        activeOverlay.style.fontStyle = isItalic ? 'italic' : 'normal';
        italicBtn.classList.toggle('active', isItalic);
    }
};

underlineBtn.onclick = () => {
    const applied = applyCommandToSelection('underline');
    if (!applied && activeOverlay) {
        isUnderline = !isUnderline;
        activeOverlay.style.textDecoration = isUnderline ? 'underline' : 'none';
        underlineBtn.classList.toggle('active', isUnderline);
    }
};

// ===================================================================
// THUMBNAIL LOGIC
// ===================================================================
async function updateTimelineThumbnails(path, duration, containerSelector = '#timelineContainer .timeline') {
    const timeline = document.querySelector(containerSelector);
    if (!timeline) return;

    // Remove existing thumbnails
    const oldContainer = timeline.querySelector('.timeline-thumbnails');
    if (oldContainer) oldContainer.remove();

    // Create container
    const container = document.createElement('div');
    container.className = 'timeline-thumbnails';
    
    // Loading indicator
    const loading = document.createElement('div');
    loading.className = 'timeline-loading';
    loading.textContent = 'Carregando preview...';
    container.appendChild(loading);
    
    // Insert as first child to be behind everything
    timeline.insertBefore(container, timeline.firstChild);

    try {
        console.log("Generating thumbnails for:", path, "Duration:", duration);
        
        // Calculate optimal thumbnail count based on width
        const timelineWidth = timeline.clientWidth || 800; // Fallback width
        const thumbWidth = 220; // Target width per thumbnail for detailed view (Increased to reduce count further)
        const count = Math.min(Math.ceil(timelineWidth / thumbWidth), 50); // Cap at 50 to prevent performance issues

        // Request thumbnails from main process
        const images = await window.api.generateThumbnails({ videoPath: path, count: count, duration: duration });
        
        // Remove loading
        if (loading.parentNode) loading.remove();

        if (images && images.length > 0) {
            images.forEach(imgSrc => {
                const img = document.createElement('img');
                img.src = `file:///${imgSrc.replace(/\\/g, '/')}`;
                img.className = 'timeline-thumbnail';
                container.appendChild(img);
            });
            console.log(`Loaded ${images.length} thumbnails`);
        } else {
            console.warn("No thumbnails generated");
            container.innerHTML = '<span style="color:#444; font-size:10px; padding:10px;">Preview indisponível</span>';
        }
    } catch (e) {
        console.error("Failed to update timeline thumbnails:", e);
        if (loading.parentNode) loading.remove();
    }
}

// ===================================================================
// 7. TIMELINE LOGIC
// ===================================================================
function updateVideoTimelineUI() {
    if (!videoSelectedRange || !startRange || !endRange) return;
    const duration = startRange.max;
    if (!duration) return;
    
    const start = parseFloat(startRange.value);
    const end = parseFloat(endRange.value);
    
    const startPercent = (start / duration) * 100;
    const endPercent = (end / duration) * 100;
    
    videoSelectedRange.style.left = `${startPercent}%`;
    videoSelectedRange.style.width = `${endPercent - startPercent}%`;
    
    if (startTimeLabel) startTimeLabel.textContent = formatTime(start);
    if (endTimeLabel) endTimeLabel.textContent = formatTime(end);
    
    if (cutDurationLabel) {
        const cutLen = Math.max(0, end - start);
        cutDurationLabel.textContent = `Duração: ${formatTime(cutLen)}`;
    }
}

function updateExtraVideoTimelineUI() {
    const range = document.getElementById('extraVideoSelectedRange');
    const s = document.getElementById('extraStartRange');
    const e = document.getElementById('extraEndRange');
    
    if (!range || !s || !e) return;
    const max = parseFloat(s.max) || 100;
    const start = parseFloat(s.value);
    const end = parseFloat(e.value);
    
    // console.log('[DEBUG] updateExtraVideoTimelineUI', { start, end, max });

    const startP = (start / max) * 100;
    const endP = (end / max) * 100;
    
    range.style.left = `${startP}%`;
    range.style.width = `${endP - startP}%`;
    
    // Fix visibility
    if (end > start) {
        range.style.display = 'block';
    } else {
        range.style.display = 'none';
    }
    
    const l1 = document.getElementById('extraStartTime');
    const l2 = document.getElementById('extraEndTime');
    const l3 = document.getElementById('extraCutDuration');
    if(l1) l1.textContent = formatTime(start);
    if(l2) l2.textContent = formatTime(end);
    if(l3) {
        const cutLen = Math.max(0, end - start);
        l3.textContent = `Duração: ${formatTime(cutLen)}`;
    }
}

function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 10);
    return `${m}:${s.toString().padStart(2, '0')}.${ms}`;
}

const percentStart = (parseFloat(startRange.value) / startRange.max) * 100;
const percentEnd = (parseFloat(endRange.value) / endRange.max) * 100;
const width = percentEnd - percentStart;

if (videoSelectedRange) {
    videoSelectedRange.style.left = `${percentStart}%`;
    videoSelectedRange.style.width = `${width}%`;
}

videoInput.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Reset para permitir selecionar o mesmo arquivo novamente
    e.target.value = '';

    if (!videoPath) {
        // --- PRIMEIRO VÍDEO (PRINCIPAL) ---
        videoPath = file.path;
        timelineContainer.classList.remove('hidden');
        if (cutFirstBtn) cutFirstBtn.classList.remove('hidden'); // Ensure cut button is visible
        
        // Garante que a lista de vídeos seja renderizada
        renderVideoList();
        
        video.onloadedmetadata = () => {
            startRange.max = endRange.max = video.duration;
            startRange.value = 0;
            endRange.value = video.duration;
            updateVideoTimelineUI();
            
            // Generate thumbnails for timeline preview
            // updateTimelineThumbnails(videoPath, video.duration);

            // FORCE RESET VISUALS
            video.style.filter = 'none';
            video.style.opacity = '1';
            video.style.backgroundColor = '#000';
            if (window.VideoAdjustments) window.VideoAdjustments.reset();
        };

        video.onerror = (e) => {
            console.error("Erro ao carregar vídeo:", video.error);
            let msg = "Erro desconhecido ao carregar vídeo.";
            if (video.error) {
                switch (video.error.code) {
                    case 3: msg = "Erro de decodificação."; break;
                    case 4: msg = "Formato não suportado."; break;
                }
            }
            alert(`Erro ao carregar vídeo: ${msg} (Código: ${video.error ? video.error.code : '?'})`);
        };

        video.src = `file:///${videoPath.replace(/\\/g, '/')}`;
    } else {
        // --- VÍDEOS EXTRAS (ATÉ 3 NO TOTAL) ---
        if (extraVideos.length >= 2) {
            alert('Máximo de 3 vídeos atingido (1 Principal + 2 Extras).');
            return;
        }

        // Cria elemento temporário para pegar a duração
        const tempVid = document.createElement('video');
        tempVid.preload = 'metadata';
        
        tempVid.onloadedmetadata = () => {
            extraVideos.push({
                path: file.path,
                start: 0,
                end: tempVid.duration,
                duration: tempVid.duration,
                fadeIn: 0,
                fadeOut: 0,
                id: Date.now() + Math.random()
            });
            
            // Atualiza a interface
            selectExtraVideo(extraVideos.length - 1);
        };
        
        tempVid.onerror = () => {
            alert('Erro ao carregar vídeo extra.');
        };

        tempVid.src = `file:///${file.path.replace(/\\/g, '/')}`;
    }
};

if (universalAddBtn) {
    universalAddBtn.onclick = () => {
        videoInput.click();
    };
}


// Listeners de input para range slider (video timeline)
startRange.oninput = () => { 
    const start = parseFloat(startRange.value);
    const end = parseFloat(endRange.value);
    if (start >= end) startRange.value = end - 0.1;
    video.currentTime = startRange.value; 
    updateVideoTimelineUI();
};

endRange.oninput = () => { 
    const start = parseFloat(startRange.value);
    const end = parseFloat(endRange.value);
    if (end <= start) endRange.value = start + 0.1;
    video.currentTime = endRange.value; 
    updateVideoTimelineUI();
};

// --- FIX: Cut Button Logic (Show Modal) ---
cutFirstBtn.onclick = () => {
if (videoPath) {
    if (modal) modal.classList.remove('hidden');
}
};

if (modalYes) {
    modalYes.onclick = () => {
        if (modal) modal.classList.add('hidden');
        wantTextAfterCut = false;
        executeCut();
    };
}

if (modalNo) {
    modalNo.onclick = () => {
        if (modal) modal.classList.add('hidden');
    };
}
async function executeCut() {
    if (loading) loading.classList.remove('hidden');
    if (progressBarFill) progressBarFill.style.width = '0%';
    if (progressPercent) {
        progressPercent.textContent = '0%';
        progressPercent.style.display = 'block';
    }
    
    // Pequena pausa para garantir que a UI atualize (mostre o loading) antes de congelar no IPC
    await new Promise(r => setTimeout(r, 50));
    
    // Oculta botão de corte inicial para evitar confusão
    if (cutFirstBtn) cutFirstBtn.classList.add('hidden');

    try {
        // 1. Corta o vídeo principal
        const tempPath = await window.api.cropAndCutVideo({
            inputPath: videoPath,
            startTime: +startRange.value,
            endTime: +endRange.value,
            text: null
        });
        
        let finalSegmentPath = tempPath;
        
        // 2. Se houver extras, corta e concatena
        if (extraVideos && extraVideos.length > 0) {
             const extraCutPromises = extraVideos.map(async (vid) => {
                return window.api.cropAndCutVideo({
                    inputPath: vid.path,
                    startTime: vid.start,
                    endTime: vid.end,
                    text: null,
                    isMuted: false
                });
            });
            
            const extraPaths = await Promise.all(extraCutPromises);
            const allPaths = [tempPath, ...extraPaths];
            
            console.log("Merging videos:", allPaths);
            finalSegmentPath = await window.api.concatVideos(allPaths);
            isMergedVideo = true;
        } else {
            isMergedVideo = false;
        }

        croppedVideoPath = finalSegmentPath;
        const safePath = `file:///${croppedVideoPath.replace(/\\/g, '/')}?t=${Date.now()}`;
        
        video.onloadedmetadata = () => {
            if (timelineContainer) timelineContainer.classList.add('hidden');
            const extraTimelineContainer = document.getElementById('extraTimelineContainer');
            if (extraTimelineContainer) extraTimelineContainer.classList.add('hidden');
            
            // Oculta painel de gerenciamento se existir
            const videoManagementPanel = document.getElementById('videoManagementPanel');
            if (videoManagementPanel) videoManagementPanel.classList.add('hidden');

            if (wantTextAfterCut) {
                // Otimização: Tenta obter métricas imediatamente, se falhar, tenta por até 200ms
                const checkMetricsAndInit = (attempts = 0) => {
                    const m = getVideoDisplayMetrics();
                    if (m && m.videoDisplayHeight > 0) {
                        // Calculate proportional font size (approx 5% of video height, min 14px)
                        let propSize = 20;
                        if (m.videoDisplayHeight) {
                            propSize = Math.max(14, Math.round(m.videoDisplayHeight * 0.05));
                        }
                        
                        if (fontSizeInput) fontSizeInput.value = propSize;
                        
                        // Create initial text overlay
                        // Se houver vídeo carregado, pega a duração, senão 10s padrão
                        const initDuration = video.duration ? video.duration : 10;
                        const defaultOverlay = createTextOverlay("Sua caixa de texto aqui");
                        
                        // Define o tempo final como o final do vídeo
                        if (defaultOverlay) {
                            defaultOverlay.dataset.endTime = initDuration;

                        }
                        
                        updateTextCount();
                        
                        if (textStep) textStep.classList.remove('hidden');
                    } else if (attempts < 10) {
                        // Retry every 20ms
                        setTimeout(() => checkMetricsAndInit(attempts + 1), 20);
                    } else {
                        // Fallback force init
                        console.warn("Metrics timeout, forcing init");
                        
                        const initDuration = video.duration ? video.duration : 10;
                        const defaultOverlay = createTextOverlay("Sua caixa de texto aqui");
                        

                        
                        updateTextCount();
                        if (textStep) textStep.classList.remove('hidden');
                    }
                };
                
                checkMetricsAndInit();
            } else {
                if (outputVideo) {
            outputVideo.src = safePath;
            // Removed filter copy to prevent double darkening
            outputVideo.style.filter = 'none';

            // DEBUG: Investigate Dark Video Issue
            setTimeout(() => {
                const computed = window.getComputedStyle(outputVideo);
                console.log('=== DEBUG: OUTPUT VIDEO STYLES ===');
                console.log('Inline Filter:', outputVideo.style.filter);
                console.log('Computed Filter:', computed.filter);
                console.log('Computed Opacity:', computed.opacity);
                console.log('Computed Background:', computed.backgroundColor);
                console.log('Computed MixBlendMode:', computed.mixBlendMode);
                console.log('Video Element:', outputVideo);
            }, 500);
        }
                if (downloadBtn) downloadBtn.href = safePath;
                if (outputArea) {
                    showOnlyCutVideoUI();
                    outputArea.classList.remove('hidden');
                    // Ensure download button is visible by scrolling to it specifically
                    setTimeout(() => {
                        if (downloadBtn) {
                            downloadBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        } else {
                            outputArea.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }
                    }, 300);
                }
            }
        };

        video.src = safePath;
    } catch (e) {
        console.error(e);
        alert('Erro no processamento do corte: ' + e.message);
    } finally {
        if (loading) loading.classList.add('hidden');
    }
}

cutBtn.onclick = async () => {
    const m = getVideoDisplayMetrics();
    if (!m) return;

    if (loading) loading.classList.remove('hidden');

    try {
        const m = getVideoDisplayMetrics(); // Ensure metrics are fresh



        // 1. COLETAR REGIÕES DE DESFOQUE (WATERMARK REMOVAL) - Independent of Text
        // We calculate this first to ensure scaleX/scaleY are available
        const scaleX = m.actualVideoW / m.videoDisplayWidth;
        const scaleY = m.actualVideoH / m.videoDisplayHeight;

        const blurRegions = [];
        for (const el of blurOverlays) {
             const currentLeft = el.offsetLeft;
             const currentTop = el.offsetTop;
             const width = el.offsetWidth;
             const height = el.offsetHeight;
             
             const x = Math.round((currentLeft - m.offsetXVideo) * scaleX);
             const y = Math.round((currentTop - m.offsetYVideo) * scaleY);
             const w = Math.round(width * scaleX);
             const h = Math.round(height * scaleY);
             
             const safeX = Math.max(0, Math.min(x, m.actualVideoW));
             const safeY = Math.max(0, Math.min(y, m.actualVideoH));
             const safeW = Math.min(w, m.actualVideoW - safeX);
             const safeH = Math.min(h, m.actualVideoH - safeY);

             // Ensure minimum size (at least 4x4)
             if (safeW >= 4 && safeH >= 4) {
                 blurRegions.push({ x: safeX, y: safeY, w: safeW, h: safeH });
             }
        }

        const textOverlayData = [];
        
        for (const el of textOverlays) {
            if (el.innerText.trim().length === 0) continue;

            const canvas = document.createElement('canvas');
            canvas.width = m.actualVideoW;
            canvas.height = m.actualVideoH;
            const ctx = canvas.getContext('2d');

            const renderOk = await renderTextOverlayToCanvas(ctx, el, scaleX, scaleY, m);

            let imageBase64 = null;
            if (renderOk) {
                try {
                    imageBase64 = canvas.toDataURL('image/png').split(',')[1];
                } catch (e) {
                    console.error("Error generating overlay image:", e);
                }
            }

            const startTime = parseFloat(el.dataset.startTime);
            const rawEnd = parseFloat(el.dataset.endTime);
            // Use duration or a very long time if not available
            const totalDur = video.duration || 99999;

            let st = (!isNaN(startTime) && startTime >= 0) ? startTime : 0;
            // Se rawEnd for válido e > 0, usa ele. Se não (0, NaN, vazio), usa totalDur.
            // Verifica se rawEnd é suspeitosamente pequeno (ex: < 0.2s) e se o input era diferente
            // Mas com o parseMMSSToSeconds forçado acima, deve estar correto.
            let et = (!isNaN(rawEnd) && rawEnd > 0) ? rawEnd : totalDur;

            // Log de verificação
            console.log(`[TextOverlay] ID=${el.id}, Input Start=${el.dataset.startTime} -> st=${st}, Input End=${el.dataset.endTime} -> et=${et}`);

            // REMOVED: Clamping to video.duration caused issues with preview duration not matching logic.
            // REMOVED: Shifting st based on et. Let main.js handle safety.

            const animIn = el.dataset.animIn || 'none';
            const animOut = el.dataset.animOut || 'none';
            const rotation = parseFloat(el.dataset.rotation || 0);

            const rect = el.getBoundingClientRect();
            const centerXRel = (rect.left + rect.width / 2) - m.screenImageX;
            const centerYRel = (rect.top + rect.height / 2) - m.screenImageY;
            const centerXVideo = centerXRel * scaleX;
            const centerYVideo = centerYRel * scaleY;

            const style = window.getComputedStyle(el);
            const fontSizePx = parseInt(style.fontSize) || 30;
            const colorInfo = parseColorToHexAndAlpha(style.color);
            const containerStyle = window.getComputedStyle(el);
            const bgInfo = parseColorToHexAndAlpha(containerStyle.backgroundColor);
            const boxWidth = Math.round(el.offsetWidth * scaleX);
            const boxHeight = Math.round(el.offsetHeight * scaleY);

            textOverlayData.push({
                imageBase64: imageBase64,
                startTime: st,
                endTime: et,
                animIn: animIn,
                animOut: animOut,
                rotation: rotation,
                rawText: el.innerText,
                centerX: centerXVideo,
                centerY: centerYVideo,
                fontSize: fontSizePx,
                color: colorInfo.hex,
                boxWidth: boxWidth,
                boxHeight: boxHeight,
                bgColor: bgInfo.hex,
                bgOpacity: bgInfo.alpha
            });
        }

        let processingPath = croppedVideoPath;
        let totalDuration = 0;
        let isMultiClip = false;

        // --- MULTI-CLIP PROCESSING ---
        const hasMultipleClips = extraVideos.length > 0;
        
        console.log(`[DEBUG_RENDERER] Starting Cut/Render. hasMultipleClips: ${hasMultipleClips}`);
        console.log(`[DEBUG_RENDERER] extraVideos count: ${extraVideos.length}`);

        if (hasMultipleClips) {
            console.log("[RENDERER] Detected multi-clip list. Processing...");
            
            const rawClips = [];

            // 1.1 Capture Main Video Data
            if (videoPath) {
                const mainStart = parseFloat(startRange.value);
                const mainEnd = parseFloat(endRange.value);
                
                rawClips.push({
                    type: 'main',
                    path: videoPath,
                    start: mainStart,
                    end: mainEnd,
                    // Note: id not strictly needed for main but helps consistency
                    id: 'main'
                });
            }

            // 1.2 Capture Extra Videos Data
            extraVideos.forEach(v => {
                rawClips.push({
                    type: 'extra',
                    path: v.path,
                    start: v.start,
                    end: v.end,
                    id: v.id, // Important for matching fade
                    fadeIn: v.fadeIn,
                    fadeOut: v.fadeOut
                });
            });

            // 2. BUILD CLIPS FOR IPC
            const clipsToProcess = rawClips.map((rc, i) => {
                const duration = rc.end - rc.start;
                // Determine fade values
                let fIn = 0, fOut = 0;
                let fInColor = 'black', fOutColor = 'black';
                let fInEffect = 'fade', fOutEffect = 'fade';

                if (rc.type === 'main') {
                    fIn = mainFadeIn;
                    fOut = mainFadeOut;
                    fInColor = mainFadeInColor;
                    fOutColor = mainFadeOutColor;
                    fInEffect = mainFadeInEffect;
                    fOutEffect = mainFadeOutEffect;
                } else {
                    // Find matching extra video object to get current fade values
                    const extraObj = extraVideos.find(ev => ev.id === rc.id) || extraVideos.find(ev => ev.path === rc.path);
                    if (extraObj) {
                        fIn = extraObj.fadeIn || 0;
                        fOut = extraObj.fadeOut || 0;
                        fInColor = extraObj.fadeInColor || 'black';
                        fOutColor = extraObj.fadeOutColor || 'black';
                        fInEffect = extraObj.fadeInEffect || 'fade';
                        fOutEffect = extraObj.fadeOutEffect || 'fade';
                    }
                }
                
                return {
                    index: i,
                    path: rc.path,
                    start: rc.start,
                    end: rc.end,
                    duration: duration,
                    fadeIn: fIn,
                    fadeOut: fOut,
                    fadeInColor: fInColor,
                    fadeOutColor: fOutColor,
                    fadeInEffect: fInEffect,
                    fadeOutEffect: fOutEffect
                };
            });

            // Calculate expected total duration
            totalDuration = clipsToProcess.reduce((acc, c) => acc + c.duration, 0);
            console.log(`[RENDERER] Calculated totalDuration: ${totalDuration}s (from ${clipsToProcess.length} clips)`);
            console.log(`[DEBUG_RENDERER] Calling processMultiClip with clips:`, JSON.stringify(clipsToProcess, null, 2));
            
            try {
                processingPath = await window.api.processMultiClip({ 
                    clips: clipsToProcess,
                    width: Math.round(m.actualVideoW),
                    height: Math.round(m.actualVideoH)
                });
                isMultiClip = true;
                console.log(`[DEBUG_RENDERER] processMultiClip success. Path: ${processingPath}`);
            } catch (err) {
                // Silent catch or simple console error, user requested removing debug alerts
                console.error("Multi Clip Error:", err);
            }
        }
        // ----------------------------

        console.log(`[DEBUG_RENDERER] Calling cropAndCutVideo.`);
        console.log(`[DEBUG_RENDERER] skipTrimming: ${isMultiClip}`);
        console.log(`[DEBUG_RENDERER] startTime: ${isMultiClip ? 0 : parseFloat(startRange.value)}`);
        console.log(`[DEBUG_RENDERER] endTime: ${isMultiClip ? (totalDuration > 0 ? totalDuration : video.duration) : parseFloat(endRange.value)}`);
        console.log(`[DEBUG_RENDERER] Fades: In=${isMultiClip ? 0 : mainFadeIn} Out=${isMultiClip ? 0 : mainFadeOut}`);
        
        const adjValues = window.VideoAdjustments ? window.VideoAdjustments.getValues() : {};
        console.log(`[DEBUG_RENDERER] Adjustments:`, adjValues);

        const finalOut = await window.api.cropAndCutVideo({
            inputPath: processingPath,
            skipTrimming: true, // Always skip trimming in final pass as we are processing an already cut clip
            startTime: 0,
            endTime: isMultiClip ? (totalDuration > 0 ? totalDuration : video.duration) : video.duration,
            // Single clip Fade (only if NOT multi-clip)
            fadeIn: isMultiClip ? 0 : mainFadeIn,
            fadeOut: isMultiClip ? 0 : mainFadeOut,
            fadeInColor: isMultiClip ? 'black' : mainFadeInColor,
            fadeOutColor: isMultiClip ? 'black' : mainFadeOutColor,
            fadeInEffect: isMultiClip ? 'fade' : mainFadeInEffect,
            fadeOutEffect: isMultiClip ? 'fade' : mainFadeOutEffect,
            
            text: null, 
            textOverlayData: textOverlayData, // Pass the new per-overlay data
            posX: 0, 
            posY: 0,
            overlayWidth: m.actualVideoW,
            videoWidth: m.actualVideoW, 
            videoHeight: m.actualVideoH, // PASS HEIGHT
            bgImageBase64: null, // Disable legacy full overlay
            isMuted,
            externalAudioPath,
            audioStartTime: parseFloat(audioStartRange.value) || 0,
            audioEndTime: parseFloat(audioEndRange.value) || 0,
            videoVolume: !isNaN(parseFloat(videoVolumeSlider.value)) ? parseFloat(videoVolumeSlider.value) : 1.0,
            audioVolume: !isNaN(parseFloat(audioVolumeSlider.value)) ? parseFloat(audioVolumeSlider.value) : 1.0,
            memes: window.memeController ? window.memeController.memes : [],
            blurRegions: blurRegions, // Pass blur regions
            subtitlePath: currentSubtitlePath, // Pass generated subtitle path
            ...(window.VideoAdjustments ? window.VideoAdjustments.getValues() : {})
        });

        const finalPath = `file:///${finalOut.replace(/\\/g, '/')}?t=${Date.now()}`;
        outputVideo.src = finalPath;
        downloadBtn.href = finalPath;
        outputArea.classList.remove('hidden');

        // Reset adjustments to prevent double application or stuck states
        if (window.VideoAdjustments) {
            window.VideoAdjustments.reset();
        }
        
        // DEBUG: Responsiveness Check
        console.log('=== DEBUG: FINAL VIDEO LAYOUT ===');
        console.log('Window Size:', window.innerWidth, 'x', window.innerHeight);
        console.log('Output Area:', outputArea.getBoundingClientRect());
        const btnRect = downloadBtn.getBoundingClientRect();
        console.log('Download Btn:', btnRect);
        console.log('Is Btn Visible?', btnRect.top >= 0 && btnRect.bottom <= window.innerHeight);
        
        setTimeout(() => {
            outputArea.scrollIntoView({ behavior: 'smooth', block: 'center' });
            // Double check after scroll
            const newBtnRect = downloadBtn.getBoundingClientRect();
            console.log('Download Btn (After Scroll):', newBtnRect);
        }, 100);
    } catch (e) {
        console.error(e);
        let msg = 'Erro ao salvar vídeo final.';
        if (e.message) msg += '\n' + e.message;
        alert(msg);
    } finally {
        if (loading) loading.classList.add('hidden');
    }
};

// ===================================================================
// FONT MANAGER HELPER
// ===================================================================
const FontManager = {
    cssContent: null,
    fonts: new Map(), // name -> base64

    async init() {
        if (this.cssContent) return;
        const link = document.querySelector("link[href*='fonts.googleapis.com']");
        if (link) {
            try {
                const res = await fetch(link.href);
                this.cssContent = await res.text();
            } catch (e) {
                console.error("Failed to fetch font CSS", e);
            }
        }
    },

    findFontUrlFromStyleSheets(targetName) {
        targetName = targetName.toLowerCase();
        for (const sheet of document.styleSheets) {
            try {
                // Tenta acessar regras (pode falhar por CORS se não configurado, mas Google Fonts permite)
                if (!sheet.href && !sheet.cssRules) continue;
                
                const rules = sheet.cssRules;
                if (!rules) continue;

                for (const rule of rules) {
                    if (rule.type === CSSRule.FONT_FACE_RULE) {
                        const family = rule.style.getPropertyValue('font-family').replace(/['"]/g, '').trim().toLowerCase();
                        if (family === targetName) {
                            const src = rule.style.getPropertyValue('src');
                            // Extrai URL: url("...")
                            const match = src.match(/url\(['"]?([^'"]+)['"]?\)/);
                            if (match) return match[1];
                        }
                    }
                }
            } catch (e) {
                // Ignora erros de segurança/CORS
            }
        }
        return null;
    },

    async getFontBase64(fontFamily) {
        // Normaliza o nome para busca
        const cleanName = fontFamily.split(',')[0].replace(/['"]/g, '').trim();
        const cacheKey = cleanName.toLowerCase();
        
        if (this.fonts.has(cacheKey)) return this.fonts.get(cacheKey);

        console.log(`[FontManager] Looking for font: ${fontFamily} (clean: ${cleanName})`);

        // =================================================================
        // 1. Tenta buscar arquivo local na pasta assets/fonts (PRIORIDADE MÁXIMA)
        // =================================================================
        console.log(`[FontManager] Checking local assets for ${cleanName}...`);
        const variations = [
            `${cleanName}.ttf`,
            `${cleanName}.woff2`,
            `${cleanName.replace(/\s+/g, '')}.ttf`,
            `${cleanName.replace(/\s+/g, '')}.woff2`,
            `${cleanName.replace(/\s+/g, '-')}.ttf`,
            `${cleanName.replace(/\s+/g, '-')}.woff2`,
            // Variações comuns
            `${cleanName}-Regular.ttf`, `${cleanName}-Regular.woff2`,
            `${cleanName}-Bold.ttf`, `${cleanName}-Bold.woff2`
        ];

        for (const filename of variations) {
            try {
                // Check if file exists using window.api.verifyFile if available to avoid 404 console errors
                // We reuse verifyFile since it's exposed, but we need absolute path.
                // Since assets are relative, fetch is easier but causes 404 logs.
                // We can't easily check existence without causing 404s unless we have a specific API.
                // Let's skip local asset check if we are sure it's a system font like 'Courier New'
                if (['courier new', 'arial', 'verdana', 'tahoma', 'times new roman', 'georgia', 'impact'].includes(cacheKey)) {
                    continue; // Skip local asset check for common system fonts to avoid 404 spam
                }

                const localPath = `assets/fonts/${filename}`;
                const res = await fetch(localPath);
                if (res.ok) {
                    console.log(`[FontManager] Found local asset: ${localPath}`);
                    const blob = await res.blob();
                    return new Promise((resolve) => {
                        const reader = new FileReader();
                        reader.onloadend = () => {
                            let mimeType = filename.endsWith('.woff2') ? 'font/woff2' : 'font/ttf';
                            const base64Data = reader.result.split(',')[1];
                            const finalDataUrl = `data:${mimeType};base64,${base64Data}`;
                            this.fonts.set(cacheKey, finalDataUrl);
                            resolve(finalDataUrl);
                        };
                        reader.readAsDataURL(blob);
                    });
                }
            } catch (e) { }
        }

        // =================================================================
    // 3. Tenta buscar do sistema (via IPC para fontes nativas)
    // =================================================================
    console.log(`[FontManager] Checking system fonts for ${cleanName}...`);
    try {
        // Tenta buscar pelo nome limpo ou pelo nome original da família
        let sysBase64 = await window.api.getSystemFont(cleanName);
        
        if (!sysBase64) {
             // Tenta variações comuns se falhar
             const variations = [
                 cleanName,
                 cleanName.replace(/\s+/g, ''),
                 cleanName.replace(/-/g, ' '),
                 fontFamily.split(',')[0].replace(/['"]/g, '').trim()
             ];
             
             for (const v of variations) {
                 if (v === cleanName) continue;
                 sysBase64 = await window.api.getSystemFont(v);
                 if (sysBase64) break;
             }
        }

        if (sysBase64) {
            console.log(`[FontManager] Found system font for ${cleanName} via IPC`);
            const dataUrl = `data:font/truetype;base64,${sysBase64}`;
            this.fonts.set(cacheKey, dataUrl);
            return dataUrl;
        }
    } catch (e) {
        console.warn("Falha ao buscar fonte do sistema via IPC", e);
    }

        // =================================================================
        // 3. Tenta encontrar via StyleSheets (Online/Browser Cache - FALLBACK)
        // =================================================================
        let url = this.findFontUrlFromStyleSheets(cacheKey);
        if (url) console.log(`[FontManager] Found via StyleSheets: ${url}`);

        if (!url) {
            if (!this.cssContent) await this.init();
            if (this.cssContent) {
                const blocks = this.cssContent.split('}');
                for (const block of blocks) {
                    if (!block.includes('@font-face')) continue;
                    const familyMatch = block.match(/font-family:\s*['"]?([^;'\"]+)['"]?/i);
                    if (familyMatch && familyMatch[1].trim().toLowerCase() === cacheKey) {
                        const urlMatch = block.match(/url\(\s*(?:['"])([^'"]+)(?:['"])\s*\)|url\(([^)'"]+)\)/);
                        if (urlMatch) {
                            url = urlMatch[1] || urlMatch[2];
                            console.log(`[FontManager] Found via CSS Content: ${url}`);
                            if (block.includes('woff2')) break; 
                        }
                    }
                }
            }
        }

        if (url) {
            try {
                console.log(`[FontManager] Fetching: ${url}`);
                const res = await fetch(url);
                if (!res.ok) throw new Error(`Status: ${res.status}`);
                const blob = await res.blob();
                
                let mimeType = 'font/woff2';
                if (url.includes('.ttf')) mimeType = 'font/ttf';
                else if (url.includes('.woff') && !url.includes('.woff2')) mimeType = 'font/woff';
                
                return new Promise((resolve) => {
                    const reader = new FileReader();
                    reader.onloadend = () => {
                        const base64Data = reader.result.split(',')[1];
                        const finalDataUrl = `data:${mimeType};base64,${base64Data}`;
                        this.fonts.set(cacheKey, finalDataUrl);
                        resolve(finalDataUrl);
                    };
                    reader.readAsDataURL(blob);
                });
            } catch (e) {
                console.error("Failed to fetch font file for " + cleanName, e);
            }
        }
        
        console.warn(`Fonte não encontrada: ${cleanName}`);
        return null;
    }
};

// ===================================================================
// HELPER: RENDERIZAÇÃO DE TEXTO RICO (SVG -> CANVAS)
// ===================================================================
async function renderTextOverlayToCanvas(ctx, overlay, scaleX, scaleY, videoMetrics) {
    const rect = overlay.getBoundingClientRect();
    const m = videoMetrics;

    // Rotation Logic Support
    const rotation = parseFloat(overlay.dataset.rotation || 0);
    const rad = rotation * Math.PI / 180;

    // Use OFFSET dimensions for UNROTATED size (rect is AABB)
    // We must use the unrotated size for the SVG clone to prevent reflow
    const width = Math.max(1, overlay.offsetWidth + 1);
    const height = Math.max(1, overlay.offsetHeight);

    // Calculate CENTER of the overlay on Canvas
    // rect is AABB. Center of AABB = Center of Rotated Object.
    const centerX_rel = (rect.left + rect.width / 2) - m.screenImageX;
    const centerY_rel = (rect.top + rect.height / 2) - m.screenImageY;

    const centerX = centerX_rel * scaleX;
    const centerY = centerY_rel * scaleY;

    const clone = overlay.cloneNode(true);
    
    // REMOVE RESIZE HANDLES FROM CLONE
    // We don't want them in the final video render as they appear as white dots/lines
    const handles = clone.querySelectorAll('.resize-handle');
    handles.forEach(h => h.remove());

    // REMOVE NUMBER BADGE FROM CLONE (User Request: "númeração... não deve aparecer no vídeo final")
    const badges = clone.querySelectorAll('.overlay-number-badge');
    badges.forEach(b => b.remove());

    // REMOVE ACTIVE CLASS to avoid borders/outlines
    clone.classList.remove('active');

    copyComputedStyles(overlay, clone);
    
    clone.style.position = 'static';
    clone.style.margin = '0';
    clone.style.transform = 'none'; // Ensure no rotation on clone
    
    // FIX: Force visibility and opacity for render, regardless of current playback time
    clone.style.visibility = 'visible';
    clone.style.opacity = '1';

    // FIX: Force inner visibility too (in case of inheritance)
    const cloneInner = clone.querySelector('.text-content-inner');
    if (cloneInner) {
        cloneInner.style.visibility = 'visible';
        cloneInner.style.opacity = '1';
    }

    // FIX: Use explicit dimensions to match preview exactly
    clone.style.width = `${width}px`;
    clone.style.height = `${height}px`;
    clone.style.overflow = 'visible';
    clone.style.whiteSpace = 'pre-wrap';
    clone.style.wordWrap = 'break-word';
    clone.style.border = 'none';
    clone.style.outline = 'none';
    
    // FIX: Match alignment logic from createTextOverlay but respecting user changes
    clone.style.display = 'flex';
    clone.style.flexDirection = 'column';
    
    // Copy flex alignment from original overlay to respect user choice (Left/Center/Right)
    const computedSource = window.getComputedStyle(overlay);
    clone.style.justifyContent = computedSource.justifyContent;
    clone.style.alignItems = computedSource.alignItems;

    // Handle inner wrapper if present
    const inner = clone.querySelector('.text-content-inner');
    const originalInner = overlay.querySelector('.text-content-inner');
    if (inner && originalInner) {
        copyComputedStyles(originalInner, inner);
        
        // FIX: Force disable contentEditable and remove edit-mode background
        // The user reported a background appearing when the text is selected/focused during render.
        // This comes from the CSS rule .text-content-inner[contenteditable="true"] { background: ... }
        // captured by copyComputedStyles.
        inner.removeAttribute('contenteditable');
        inner.style.backgroundColor = 'transparent'; 
        inner.style.background = 'transparent';
        inner.style.boxShadow = 'none'; // Just in case
        
        console.log("[Render Debug] Cleaned inner background for export");

        inner.style.whiteSpace = 'pre-wrap';
        inner.style.wordWrap = 'break-word';
        inner.style.outline = 'none';
        inner.style.border = 'none';
    }
    
    // Ensure styles are preserved for sharpness
    clone.style.textRendering = 'geometricPrecision';
    clone.style.webkitFontSmoothing = 'antialiased';
    
    clone.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    const serializer = new XMLSerializer();
    let htmlContent = serializer.serializeToString(clone);

    htmlContent = htmlContent.replace(/&nbsp;/g, '&#160;');
    
    // Calculate SUPERSAMPLED dimensions for sharpness
    // Increase supersampling factor to 4x (Extreme Quality) to eliminate any aliasing on rotated text
    const supersample = 4;
    
    // Ensure integer pixel dimensions for SVG to prevent sub-pixel rendering issues
    // We round UP to ensure we don't clip any content
    const targetWidth = Math.ceil(width * scaleX * supersample);
    const targetHeight = Math.ceil(height * scaleY * supersample);
    
    // Inject Fonts (Base64)
    // Coleta TODAS as fontes usadas (pai e filhos) e mapeia para nomes internos (Aliases)
    // para evitar problemas com nomes de fontes que contêm espaços ou aspas
    const usedFonts = new Map(); // Map<RealNameLowerCase, {alias, realName}>
    let fontCounter = 0;

    const collectFonts = (el) => {
        const style = window.getComputedStyle(el);
        const family = style.fontFamily;
        if (family) {
            const clean = family.split(',')[0].replace(/['"]/g, '').trim();
            const lower = clean.toLowerCase();
            if (clean && !usedFonts.has(lower)) {
                usedFonts.set(lower, { alias: `CustomFont_${fontCounter++}`, realName: clean });
            }
        }
    };
    collectFonts(overlay);
    overlay.querySelectorAll('*').forEach(collectFonts);
    
    if (usedFonts.size === 0) usedFonts.set('arial', { alias: 'CustomFont_0', realName: 'Arial' });

    // Define font-face para TODAS as fontes encontradas usando ALIASES
    let fontFaceRule = '';
    for (const [lower, data] of usedFonts) {
        const fontBase64 = await FontManager.getFontBase64(data.realName);
        if (fontBase64) {
            console.log(`[SVG Render] Injecting font ${data.realName} as ${data.alias}. Size: ${fontBase64.length}`);
            
            // Detect format from base64 header or assume woff2
            let format = 'woff2';
            if (fontBase64.includes('font/ttf')) format = 'truetype';
            else if (fontBase64.includes('font/woff')) format = 'woff';
            
            // Remove o prefixo data: URI para o src (alguns browsers preferem apenas o base64, outros data uri completo)
            // Na verdade, url() aceita data URI completo.
            
            // FIX: Only define the base font-face (normal/normal).
            // Do NOT define explicit mappings for bold/italic pointing to the same regular file,
            // otherwise the browser thinks "I have the bold font" (which is actually regular) and won't synthesize faux bold.
            fontFaceRule += `
                @font-face { 
                    font-family: '${data.alias}'; 
                    src: url('${fontBase64}') format('${format}'); 
                    font-weight: normal; 
                    font-style: normal; 
                }
            `;
        } else {
            console.warn(`[SVG Render] Failed to get base64 for ${data.realName}`);
        }
    }
    
    // Precisamos aplicar os aliases no conteúdo HTML clonado
    // Substitui font-family inline nos elementos clonados pelos aliases
    const applyFontAliases = (el) => {
        // Se tiver style inline com font-family, substitui
        if (el.style && el.style.fontFamily) {
             const clean = el.style.fontFamily.split(',')[0].replace(/['"]/g, '').trim();
             const lower = clean.toLowerCase();
             if (usedFonts.has(lower)) {
                 const alias = usedFonts.get(lower).alias;
                 // Força o alias e adiciona sans-serif como fallback sintático
                 el.style.fontFamily = `'${alias}', sans-serif`;
             }
        }
        // Itera sobre filhos
        if (el.children) {
            Array.from(el.children).forEach(applyFontAliases);
        }
    };
    applyFontAliases(clone);

    // Fonte principal para o wrapper (caso o container tenha fonte definida)
    const rawMainFont = overlay.style.fontFamily ? overlay.style.fontFamily.split(',')[0].replace(/['"]/g, '').trim() : 'Arial';
    const mainFontData = usedFonts.get(rawMainFont.toLowerCase());
    const mainFontAlias = mainFontData ? mainFontData.alias : 'sans-serif';

    // Aumenta ligeiramente a largura do container SVG para evitar quebra de linha indesejada
    const safeWidth = width + 5; 
    const safeHeight = height + 5;

    const svgData = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${targetWidth}" height="${targetHeight}" shape-rendering="geometricPrecision" text-rendering="geometricPrecision">
        <style>
            ${fontFaceRule}
            .content-wrapper {
                width: ${safeWidth}px;
                height: ${safeHeight}px;
                transform: scale(${scaleX * supersample}, ${scaleY * supersample});
                transform-origin: top left;
                overflow: visible;
                -webkit-font-smoothing: antialiased;
                -moz-osx-font-smoothing: grayscale;
            }
        </style>
        <foreignObject width="100%" height="100%">
            <div xmlns="http://www.w3.org/1999/xhtml" class="content-wrapper">
                <div style="width:100%;height:100%;font-family:'${mainFontAlias}', sans-serif;box-sizing:border-box;">
                    ${serializer.serializeToString(clone)}
                </div>
            </div>
        </foreignObject>
    </svg>`;
    
    const img = new Image();
    const base64Svg = btoa(unescape(encodeURIComponent(svgData)));
    const dataUrl = `data:image/svg+xml;base64,${base64Svg}`;
    
    return new Promise((resolve) => {
        img.onload = () => {
            // FIX: Delay aumentado para 500ms para garantir carregamento de fontes pesadas/lentas no SVG
            console.log("[SVG Render] Waiting 500ms for font rendering...");
            setTimeout(() => {
                ctx.save();
                
                // Translate to Center (Round to avoid sub-pixel blurring during rotation pivot)
                // However, for smooth rotation, float might be better? 
                // Actually, aligning the pivot to pixel grid usually helps sharpness.
                ctx.translate(Math.round(centerX), Math.round(centerY));
                ctx.rotate(rad);
                
                // Draw centered
                // img.width/height are SCALED dimensions (supersampled)
                // We need to draw them downscaled back to the canvas resolution (1x)
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
                
                // Calculate draw dimensions based on the ACTUAL generated image size
                // This ensures we respect the aspect ratio exactly
                const drawW = img.width / supersample;
                const drawH = img.height / supersample;
                
                // Draw at rounded coordinates to ensure pixel alignment
                // We use Math.floor/ceil to align the top-left corner to the pixel grid
                const drawX = -drawW / 2;
                const drawY = -drawH / 2;
                
                ctx.drawImage(img, drawX, drawY, drawW, drawH);
                
                ctx.restore();
                resolve(true);
            }, 500); // 500ms delay (Increased from 100ms)
        };
        
        img.onerror = (e) => {
            console.error("Erro render text SVG", e);
            resolve(false);
        };
        img.src = dataUrl;
    });
}

function copyComputedStyles(source, target) {
    const computed = window.getComputedStyle(source);
    const props = [
        'color', 'background-color', 
        'font-family', 'font-size', 'font-weight', 'font-style', 'font-variant',
        'text-decoration', 'text-align', 'line-height', 'letter-spacing', 
        'text-transform', 'white-space', 'word-wrap', 'word-break',
        'text-shadow', 'opacity',
        '-webkit-text-fill-color', '-webkit-text-stroke-width', '-webkit-text-stroke-color',
        'box-sizing', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
        'border-width', 'border-style', 'border-color', 'border-radius'
    ];
    
    props.forEach(prop => {
        const value = computed.getPropertyValue(prop);
        if (value) {
            let finalValue = value;
            if (prop === 'font-family') {
                finalValue = value.replace(/"/g, "'");
            }
            target.style.setProperty(prop, finalValue);
        }
    });

    if (source.children.length > 0 && target.children.length > 0) {
        for (let i = 0; i < source.children.length; i++) {
            if (target.children[i]) {
                const tag = target.children[i].tagName.toUpperCase();
                if (['SPAN', 'FONT', 'B', 'I', 'U', 'STRONG', 'EM', 'MARK'].includes(tag)) {
                     target.children[i].style.setProperty('display', 'inline', 'important');
                }
                copyComputedStyles(source.children[i], target.children[i]);
            }
        }
    }
}

// ===================================================================
// 8. NAVEGAÇÃO
// ===================================================================
homeBtn.onclick = () => {
    window.location.reload();
};

backBtn.onclick = () => {
    if (!outputArea.classList.contains('hidden')) {
        outputArea.classList.add('hidden');
        outputVideo.pause();
        outputVideo.src = "";

        if (wantTextAfterCut) {
            textStep.classList.remove('hidden');
            textOverlays.forEach(el => el.style.display = 'flex');
            video.src = `file:///${croppedVideoPath.replace(/\\/g, '/')}?t=${Date.now()}`;
    } else {
        if (timelineContainer) timelineContainer.classList.add('hidden');
        if (videoWrapper) videoWrapper.classList.add('hidden');
        if (video) {
            try { video.pause(); } catch (_) {}
        }
            
            // Fix: Restore video management panel and update list visibility
            const videoManagementPanel = document.getElementById('videoManagementPanel');
            if (videoManagementPanel) videoManagementPanel.classList.remove('hidden');
            renderVideoList();

            // Fix: Restore video source properly to avoid preview freeze
            if (videoPath) {
                video.onerror = (e) => {
                console.error("Erro ao carregar vídeo:", video.error);
                let msg = "Erro desconhecido ao carregar vídeo.";
                if (video.error) {
                    switch (video.error.code) {
                        case 1: msg = "Processo abortado pelo usuário."; break;
                        case 2: msg = "Erro de rede ao carregar vídeo."; break;
                        case 3: msg = "Erro de decodificação. O formato do vídeo pode não ser suportado."; break;
                        case 4: msg = "Vídeo não suportado ou formato inválido."; break;
                    }
                }
                alert(`Falha ao carregar vídeo: ${msg}\n\nDetalhes: ${video.error ? video.error.message : 'N/A'}`);
            };

            video.onerror = (e) => {
                console.error("Erro ao carregar vídeo:", video.error);
                let msg = "Erro desconhecido ao carregar vídeo.";
                if (video.error) {
                    switch (video.error.code) {
                        case 3: msg = "Erro de decodificação."; break;
                        case 4: msg = "Formato não suportado."; break;
                    }
                }
                alert(`Erro ao carregar vídeo: ${msg} (Código: ${video.error ? video.error.code : '?'})`);
            };

            video.src = `file:///${videoPath.replace(/\\/g, '/')}`;
                // Re-attach metadata handler to ensure timeline works
                video.onloadedmetadata = () => {
                    startRange.max = endRange.max = video.duration;
                    updateVideoTimelineUI();
                    video.currentTime = parseFloat(startRange.value);
                };
                // updateTimelineThumbnails(videoPath);
            } else if (videoInput.files && videoInput.files[0]) {
                video.src = URL.createObjectURL(videoInput.files[0]);
                video.onloadedmetadata = () => {
                    startRange.max = endRange.max = video.duration;
                    startRange.value = 0;
                    endRange.value = video.duration;
                    updateVideoTimelineUI();
                    video.currentTime = 0;
                };
            }
        }
        return;
    }

    if (!textStep.classList.contains('hidden')) {
        textStep.classList.add('hidden');
        textOverlays.forEach(el => el.style.display = 'none');
        timelineContainer.classList.remove('hidden');
        
        // Show video management again
        const videoManagementPanel = document.getElementById('videoManagementPanel');
        if (videoManagementPanel) videoManagementPanel.classList.remove('hidden');
        
        // Show correct timeline
        if (currentEditingExtraIndex > -1) {
            const extraTimelineContainer = document.getElementById('extraTimelineContainer');
            if (extraTimelineContainer) extraTimelineContainer.classList.remove('hidden');
        }

        // We might need to restore the ORIGINAL video src if we were editing it
        if (videoPath) {
             video.src = `file:///${videoPath.replace(/\\/g, '/')}`;
        }
        return;
    }

    if (!timelineContainer.classList.contains('hidden') && videoPath) {
        window.location.reload();
    }
};

// ===================================================================
// 9. MULTI-VIDEO & MEME LOGIC
// ===================================================================

function renderVideoList() {
    let list = document.getElementById('videoList');
    if (!list) {
        const parent = timelineContainer.parentNode;
        list = document.createElement('div');
        list.id = 'videoList';
        list.style.marginBottom = '20px';
        list.style.display = 'flex';
        list.style.flexDirection = 'column';
        list.style.gap = '10px';
        parent.insertBefore(list, timelineContainer);
    }

    list.innerHTML = '';
    
    const allItems = [];
    
    if (videoPath) {
        allItems.push({
            type: 'main',
            path: videoPath,
            start: parseFloat(startRange.value),
            end: parseFloat(endRange.value),
            duration: startRange.max, 
            index: -1
        });
    }
    
    extraVideos.forEach((v, idx) => {
        allItems.push({
            type: 'extra',
            ...v,
            index: idx
        });
    });

    allItems.forEach((vid, globalIndex) => {
        const item = document.createElement('div');
        item.className = 'video-item'; 
        item.style.background = '#333';
        item.style.padding = '10px';
        item.style.borderRadius = '5px';
        item.style.display = 'flex';
        item.style.alignItems = 'center';
        item.style.justifyContent = 'space-between';
        // Use pointer to indicate clickable for editing
        item.style.cursor = 'pointer';
        
        const isMainActive = vid.type === 'main' && currentEditingExtraIndex === -1;
        const isExtraActive = vid.type === 'extra' && currentEditingExtraIndex === vid.index;
        
        if (isMainActive || isExtraActive) {
            item.style.border = '1px solid #00c3ff';
            item.style.background = '#444';
        }

        const info = document.createElement('div');
        const name = vid.path.split(/[/\\]/).pop();
        // Removed any confusing icons/text. Just the name and info.
        info.innerHTML = `<strong>${globalIndex + 1}. ${name}</strong><br>
            <span style="font-size: 10px; color: #aaa;">
            Corte: ${vid.start.toFixed(1)}s - ${vid.end.toFixed(1)}s (${(vid.end - vid.start).toFixed(1)}s)
            </span>`;
        
        item.appendChild(info);

        // Click on the whole item to select/edit
        item.onclick = (e) => {
            // Prevent triggering if clicking delete button
            if (e.target.closest('.delete-btn')) return;
            
            if (vid.type === 'main') {
                selectMainVideo();
            } else {
                selectExtraVideo(vid.index);
            }
        };

        const actions = document.createElement('div');
        actions.style.display = 'flex';
        actions.style.gap = '5px';

        if (vid.type === 'extra') {
            const removeBtn = document.createElement('button');
            removeBtn.className = 'delete-btn'; // Class for filtering clicks
            removeBtn.textContent = '❌';
            removeBtn.style.background = 'transparent';
            removeBtn.style.border = 'none';
            removeBtn.style.color = '#ff4444';
            removeBtn.style.cursor = 'pointer';
            removeBtn.onclick = (e) => {
                e.stopPropagation();
                removeExtraVideo(vid.index);
            };
            actions.appendChild(removeBtn);
        }

        item.appendChild(actions);
        
        item.setAttribute('draggable', 'true');
        item.ondragstart = (e) => {
            draggedVideoIndex = globalIndex;
            e.dataTransfer.effectAllowed = 'move';
            item.style.opacity = '0.5';
        };
        item.ondragend = (e) => {
            item.style.opacity = '1';
            draggedVideoIndex = null;
        };
        item.ondragover = (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
        };
        item.ondrop = (e) => {
            e.preventDefault();
            if (draggedVideoIndex !== null) {
                swapVideos(draggedVideoIndex, globalIndex);
            }
        };

        list.appendChild(item);
    });

    if (universalAddBtn) {
        const total = (videoPath ? 1 : 0) + extraVideos.length;
        if (total === 0) {
            universalAddBtn.innerText = "Adicionar Vídeo";
            universalAddBtn.disabled = false;
            universalAddBtn.style.opacity = '1';
        } else if (total < 3) {
            universalAddBtn.innerText = `Adicionar Vídeo Extra (${total}/3)`;
            universalAddBtn.disabled = false;
            universalAddBtn.style.opacity = '1';
        } else {
            universalAddBtn.innerText = "Limite Atingido (3/3)";
            universalAddBtn.disabled = true;
            universalAddBtn.style.opacity = '0.5';
        }
    }
    
    updateFadeUI();
}

function selectMainVideo() {
    currentEditingExtraIndex = -1;
    if (timelineContainer) timelineContainer.classList.remove('hidden');
    const extraTimelineContainer = document.getElementById('extraTimelineContainer');
    if (extraTimelineContainer) extraTimelineContainer.classList.add('hidden');
    
    if (videoPath) {
        const safePath = `file:///${videoPath.replace(/\\/g, '/')}`;
        video.onloadedmetadata = () => {
            startRange.max = endRange.max = video.duration;
            updateVideoTimelineUI();
            video.currentTime = parseFloat(startRange.value);
            // Generate thumbnails for timeline preview
            // updateTimelineThumbnails(videoPath, video.duration, '#timelineContainer .timeline');
        };
        video.src = safePath;
    }
    renderVideoList();
}

function selectExtraVideo(index) {
    if (index < 0 || index >= extraVideos.length) return;
    currentEditingExtraIndex = index;
    const vid = extraVideos[index];

    if (timelineContainer) timelineContainer.classList.add('hidden');
    const extraTimelineContainer = document.getElementById('extraTimelineContainer');
    if (extraTimelineContainer) extraTimelineContainer.classList.remove('hidden');
    
    // Set video source to extra video
    video.src = `file:///${vid.path.replace(/\\/g, '/')}`;
    
    const es = document.getElementById('extraStartRange');
    const ee = document.getElementById('extraEndRange');
    
    // We need to wait for metadata? 
    // Usually yes, but we might have duration cached.
    video.onloadedmetadata = () => {
        if (es) {
            es.min = 0;
            es.max = video.duration;
            es.value = vid.start;
        }
        if (ee) {
            ee.min = 0;
            ee.max = video.duration;
            ee.value = vid.end;
        }
        updateExtraVideoTimelineUI();
        video.currentTime = vid.start;
        // Generate thumbnails for extra video timeline
        updateTimelineThumbnails(vid.path, video.duration, '#extraTimelineContainer .timeline');
    };

    renderVideoList();
}

function removeExtraVideo(index) {
    if (index < 0 || index >= extraVideos.length) return;
    extraVideos.splice(index, 1);
    
    if (currentEditingExtraIndex === index) {
        selectMainVideo();
    } else if (currentEditingExtraIndex > index) {
        currentEditingExtraIndex--;
    }
    
    renderVideoList();
}

function swapVideos(fromIndex, toIndex) {
    if (fromIndex === toIndex) return;

    // 1. Snapshot current state
    const mainState = {
        path: videoPath,
        start: parseFloat(startRange.value),
        end: parseFloat(endRange.value),
        duration: parseFloat(startRange.max),
        id: 'main_' + Date.now()
    };

    // Combine into a single list
    const allItems = [mainState, ...extraVideos];

    // 2. Perform Swap
    const temp = allItems[fromIndex];
    allItems[fromIndex] = allItems[toIndex];
    allItems[toIndex] = temp;

    // 3. Restore State
    const newMain = allItems[0];
    const newExtras = allItems.slice(1);

    // Update Main Video Globals and DOM
    videoPath = newMain.path;
    startRange.max = endRange.max = newMain.duration;
    startRange.value = newMain.start;
    endRange.value = newMain.end;
    
    // Update Extra Videos Array
    extraVideos = newExtras.map(item => ({
        path: item.path,
        start: item.start,
        end: item.end,
        duration: item.duration,
        id: item.id || Date.now() + Math.random()
    }));

    // 4. Update Selection to follow the dragged item
    let currentGlobalIndex = currentEditingExtraIndex === -1 ? 0 : currentEditingExtraIndex + 1;
    let newGlobalIndex = currentGlobalIndex;

    // If selected item was moved
    if (currentGlobalIndex === fromIndex) {
        newGlobalIndex = toIndex;
    } 
    // If selected item was displaced by the move (swapped with)
    else if (currentGlobalIndex === toIndex) {
        newGlobalIndex = fromIndex;
    }

    // Apply new selection
    if (newGlobalIndex === 0) {
        selectMainVideo();
    } else {
        selectExtraVideo(newGlobalIndex - 1);
    }
}

function saveSelection() {
    const sel = window.getSelection();
    if (sel.rangeCount > 0) {
        let node = sel.anchorNode;
        if (node && node.nodeType === 3) node = node.parentNode;
        
        if (node && node.closest('.text-overlay')) {
            savedRange = sel.getRangeAt(0).cloneRange();
            console.log('[DEBUG] Selection saved successfully', savedRange);
        }
    }
}

function applyColorToSelection(hexColor) {
    console.log('[DEBUG] applyColorToSelection called with:', hexColor);
    const inner = activeOverlay ? activeOverlay.querySelector('.text-content-inner') : null;
    const isEditable = inner ? inner.isContentEditable : (activeOverlay && activeOverlay.isContentEditable);

    // FIX: Capture savedRange locally to avoid race conditions/null reference
    const rangeToUse = savedRange ? savedRange.cloneRange() : null;
    console.log('[DEBUG] rangeToUse valid:', !!rangeToUse);

    if (!activeOverlay || !isEditable || !rangeToUse || !hexColor) {
        console.warn('[DEBUG] applyColorToSelection aborted. conditions:', {
            hasActiveOverlay: !!activeOverlay,
            isEditable: isEditable,
            hasRange: !!rangeToUse,
            hasColor: !!hexColor
        });
        return false;
    }

    // 1. Restore the original selection
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(rangeToUse);
    
    // Capture state before command
    let currentFont = '';
    let currentSize = '';
    
    // Safe access using local variable
    let container = rangeToUse.commonAncestorContainer;
    if (container.nodeType === 3) container = container.parentNode;
    
    try {
        const computed = window.getComputedStyle(container);
        currentFont = computed.fontFamily;
        currentSize = computed.fontSize;
    } catch (e) {}

    // 2. Use standard execCommand with CSS
    document.execCommand('styleWithCSS', false, true);
    const success = document.execCommand('foreColor', false, hexColor);
    
    // 3. Cleanup and Restore
    if (success) {
        // Fix potential font resets and unwanted backgrounds
        if (activeOverlay) {
             const allSpans = activeOverlay.querySelectorAll('span, font');
             allSpans.forEach(s => {
                  // Restore font family if it was reset/lost (common execCommand quirk)
                  if (currentFont && !s.style.fontFamily) {
                      s.style.fontFamily = currentFont;
                  }
                  // Restore font size if lost
                  if (currentSize && !s.style.fontSize) {
                      s.style.fontSize = currentSize;
                  }
                  
                  // CLEAR BACKGROUNDS (User request: don't paint background)
                  if (s.style.backgroundColor) s.style.backgroundColor = '';
                  if (s.style.background) s.style.background = '';
             });
        }
        
        saveSelection();
    }
    
    return success;
}

function applyCommandToSelection(command, value) {
    // Only attempt if we have an editable element active or saved range in editable area
    const inner = activeOverlay ? activeOverlay.querySelector('.text-content-inner') : null;
    const isEditable = inner ? inner.isContentEditable : (activeOverlay && activeOverlay.isContentEditable);
    
    if (!isEditable) return false;

    // Special handler for color to preserve font-family
    if (command === 'foreColor') {
        return applyColorToSelection(value);
    }

    // Capture state before command
    let currentFont = '';
    let currentSize = '';
    if (savedRange) {
        // Restore selection first
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(savedRange);
        
        // Capture styles from common ancestor
        let container = savedRange.commonAncestorContainer;
        if (container.nodeType === 3) container = container.parentNode;
        
        try {
            const computed = window.getComputedStyle(container);
            currentFont = computed.fontFamily;
            currentSize = computed.fontSize;
        } catch (e) {}
    }
    
    // Enable CSS mode for better styling (uses spans instead of font tags)
    document.execCommand('styleWithCSS', false, true);
    const success = document.execCommand(command, false, value);
    // document.execCommand('styleWithCSS', false, false); // Optional: reset
    
    // FIX: Restore font/size if they were lost/reset on the modified elements
    const commandsToFix = ['bold', 'italic', 'underline', 'strikethrough'];
    if (commandsToFix.includes(command) && success && savedRange) {
        const sel = window.getSelection();
        if (sel.rangeCount > 0) {
            let node = sel.anchorNode;
            if (node.nodeType === 3) node = node.parentNode;
            
            // Walk up to find the span created/modified
            const span = node.closest('span');
            if (span) {
                if (currentFont && !span.style.fontFamily) {
                    // Check if it really differs (ignoring quotes)
                    const f1 = currentFont.replace(/['"]/g, '').toLowerCase();
                    const f2 = window.getComputedStyle(span).fontFamily.replace(/['"]/g, '').toLowerCase();
                    // If it reverted to default (e.g. Arial) or just doesn't match
                    if (f1 !== f2) {
                        span.style.fontFamily = currentFont;
                    }
                }
                if (currentSize && !span.style.fontSize) {
                     const s1 = currentSize;
                     const s2 = window.getComputedStyle(span).fontSize;
                     if (s1 !== s2) {
                         span.style.fontSize = currentSize;
                     }
                }
                
                // FIX: Remove unwanted background color if execCommand added it
                // We must check all spans in the active overlay to be safe, or at least the current one and children
                if (activeOverlay) {
                    const allSpans = activeOverlay.querySelectorAll('span');
                    allSpans.forEach(s => {
                         if (s.style.backgroundColor) s.style.backgroundColor = '';
                         if (s.style.background) s.style.background = ''; // Clear composite background too
                    });
                }
            }
        }
    }

    // FIX: Remove text selection if user forgot it, to avoid confusion with "background"
    // The user said: "if I forget it selected and apply ... we can remove this background"
    // This implies they want to see the result without the selection highlight.
    // However, if we clear selection, they can't continue editing easily. 
    // But since they explicitly asked to "remove this background" (referring to selection highlight or style),
    // and "only what I formatted" should apply. 
    // If it's the selection highlight, collapsing it solves the visual issue.
    if (success) {
        // We only clear selection for COLOR operations if requested, but for general formatting 
        // we MUST preserve it to allow chaining commands (e.g. Bold -> Color).
        // Since this function handles general commands, we should update the saved range.
        saveSelection();
        return success;
    }

    saveSelection();
    return success; 
}

function applyFontSizeToSelection(pxSize) {
    const inner = activeOverlay ? activeOverlay.querySelector('.text-content-inner') : null;
    const isEditable = inner ? inner.isContentEditable : (activeOverlay && activeOverlay.isContentEditable);

    if (!activeOverlay || !isEditable || !savedRange || !pxSize) return false;

    // Detect if we came from the input field (typing)
    const fromInput = (document.activeElement === fontSizeInput);

    // 1. Restore the original selection
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(savedRange);
    
    // OPTIMIZATION: Check if we are inside a span that we can just update
    // This prevents infinite nesting of spans when dragging the slider
    let container = savedRange.commonAncestorContainer;
    if (container.nodeType === 3) container = container.parentNode; // Text node -> Parent
    
    // Capture the current font family to preserve it
    let currentFont = '';
    try {
        currentFont = window.getComputedStyle(container).fontFamily;
        // Remove quotes if present to ensure clean style string, though browsers handle it.
        // Actually, keep it as is, computed style is usually correct.
    } catch (e) {
        console.warn("Could not get computed font style", e);
    }

    // If the container is a span, has font-size, and our selection covers it entirely
    if (container.tagName === 'SPAN' && container.style.fontSize) {
        // Simple heuristic: if text matches, assume we selected the whole thing
        if (container.textContent === savedRange.toString()) {
            container.style.fontSize = `${pxSize}px`;
            
            // Ensure font-family is preserved/enforced if it was inherited
            if (currentFont && !container.style.fontFamily) {
                 container.style.fontFamily = currentFont;
            }

            // Clean up potentially nested font sizes inside to ensure this one wins
            // (e.g. if user pasted rich text)
            const nested = container.querySelectorAll('[style*="font-size"]');
            nested.forEach(el => el.style.fontSize = '');
            
            saveSelection();
            return true;
        }
    }
    
    // 2. Prepare HTML with a unique marker to find it back
    // Use cloneContents() + div wrapper to preserve existing HTML structure
    const fragment = savedRange.cloneContents();
    
    // CLEANUP: Remove existing font-sizes from the fragment so the new wrapper wins
    // This fixes the issue where inner spans with font-size would override the new outer span
    const dirtyElements = fragment.querySelectorAll('*');
    dirtyElements.forEach(el => {
        if (el.style && el.style.fontSize) {
            el.style.fontSize = ''; // Remove inline style
        }
        if (el.tagName === 'FONT' && el.getAttribute('size')) {
            el.removeAttribute('size'); // Remove font tag size
        }
    });

    const div = document.createElement('div');
    div.appendChild(fragment);
    const innerHtml = div.innerHTML;
    
    const markerId = "sel-marker-" + Date.now();
    
    // FIX: Explicitly apply the current font-family to the new wrapper
    // This prevents the browser from resetting the font to the container's default
    // when the selection context is replaced.
    let styleAttr = `font-size: ${pxSize}px;`;
    if (currentFont) {
        styleAttr += ` font-family: ${currentFont};`;
    }
    
    const html = `<span id="${markerId}" style="${styleAttr}">${innerHtml}</span>`;
    
    // 3. Execute replacement
    const success = document.execCommand('insertHTML', false, html);
    
    // 4. Find the marked element and re-select its contents
    const markedSpan = document.getElementById(markerId);
    if (markedSpan) {
        const newRange = document.createRange();
        newRange.selectNodeContents(markedSpan);
        sel.removeAllRanges();
        sel.addRange(newRange);
        
        // Update the saved range for the next operation
        savedRange = newRange.cloneRange();
        
        // Remove the marker ID but keep the span and style
        markedSpan.removeAttribute('id');
    } else {
        saveSelection();
    }
    
    // 5. Restore focus
    if (fromInput) {
        fontSizeInput.focus();
    } else {
        if (inner) inner.focus();
        else if (activeOverlay) activeOverlay.focus();
    }
    
    return success;
}


// Extra Timeline Listeners
const es = document.getElementById('extraStartRange');
const ee = document.getElementById('extraEndRange');

if (es && ee) {
    // Optimizing scrubbing performance
    es.oninput = () => {
        let val = parseFloat(es.value);
        let end = parseFloat(ee.value);
        if (val >= end) es.value = end - 0.1;
        video.currentTime = parseFloat(es.value);
        updateExtraVideoTimelineUI();
        if (currentEditingExtraIndex > -1 && extraVideos[currentEditingExtraIndex]) {
            extraVideos[currentEditingExtraIndex].start = parseFloat(es.value);
            // Removed renderVideoList from scrubbing to improve performance
        }
    };
    
    es.onchange = () => {
        if (currentEditingExtraIndex > -1 && extraVideos[currentEditingExtraIndex]) {
            extraVideos[currentEditingExtraIndex].start = parseFloat(es.value);
            renderVideoList();
        }
    };

    ee.oninput = () => {
        let val = parseFloat(ee.value);
        let start = parseFloat(es.value);
        if (val <= start) ee.value = start + 0.1;
        video.currentTime = parseFloat(ee.value);
        updateExtraVideoTimelineUI();
        if (currentEditingExtraIndex > -1 && extraVideos[currentEditingExtraIndex]) {
            extraVideos[currentEditingExtraIndex].end = parseFloat(ee.value);
             // Removed renderVideoList from scrubbing to improve performance
        }
    };

    ee.onchange = () => {
        if (currentEditingExtraIndex > -1 && extraVideos[currentEditingExtraIndex]) {
             extraVideos[currentEditingExtraIndex].end = parseFloat(ee.value);
             renderVideoList();
        }
    };
}

// ===================================================================
// EMOJI PICKER LOGIC
// ===================================================================

const emojiData = {
    smileys: ['😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚', '😋', '😛', '😝', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🤩', '🥳', '😏', '😒', '😞', '😔', 'worried', '😕', '🙁', '☹️', '😣', '😖', '😫', '😩', '🥺', '😢', '😭', '😤', '😠', '😡', '🤬', '🤯', '😳', '🥵', '🥶', '😱', '😨', '😰', '😥', '😓', '🤗', '🤔', '🤭', '🤫', '🤥', '😶', '😐', '😑', '😬', '🙄', '😯', '😦', '😧', '😮', '😲', '🥱', '😴', '🤤', '😪', '😵', '🤐', '🥴', '🤢', '🤮', '🤧', '😷', '🤒', '🤕', '🤑', '🤠', '😈', '👿', '👹', '👺', '🤡', '💩', '👻', '💀', '☠️', '👽', '👾', '🤖', '🎃', '😺', '😸', '😹', '😻', '😼', '😽', '🙀', '😿', '😾'],
    people: ['👋', '🤚', '🖐', '✋', '🖖', '👌', '🤏', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '🖕', '👇', '☝️', '👍', '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌', '👐', '🤲', '🤝', '🙏', '✍️', '💅', '🤳', '💪', '🦾', '🦵', '🦿', '🦶', '👂', '🦻', '👃', '🧠', '🫀', '🫁', '🦷', '🦴', '👀', '👁', '👅', '👄', '💋', '👶', '🧒', '👦', '👧', '🧑', '👱', '👨', '🧔', '👩', '🧓', '👴', '👵'],
    animals: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐽', '🐸', '🐵', '🙈', '🙉', '🙊', '🐒', '🐔', '🐧', '🐦', '🐤', '🐣', '🐥', '🦆', '🦅', '🦉', '🦇', '🐺', '🐗', '🐴', '🦄', '🐝', '🐛', '🦋', '🐌', '🐞', '🐜', '🦟', '🦗', '🕷', '🕸', '🦂', '🐢', '🐍', '🦎', '🦖', '🦕', '🐙', '🦑', '🦐', '🦞', '🦀', '🐡', '🐠', '🐟', '🐬', '🐳', '🐋', '🦈', '🐊', '🐅', '🐆', '🦓', '🦍', '🦧', '🦣', '🐘', '🦛', '🦏', '🐪', '🐫', '🦒', '🦘', '🦬', '🐃', '🐂', '🐄', '🐎', '🐖', '🐏', '🐑', '🦙', '🐐', '🦌', '🐕', '🐩', '🦮', '🐕‍🦺', '🐈', '🐈‍⬛', '🐓', '🦃', '🦚', '🦜', '🦢', '🦩', '🕊', '🐇', '🦝', '🦨', '🦡', '🦫', '🦦', '🦥', '🐁', '🐀', '🐿', '🦔', '🐾', '🐉', '🐲'],
    food: ['🍏', '🍎', '🍐', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🫐', '🍈', '🍒', '🍑', '🥭', '🍍', '🥥', '🥝', '🍅', '🍆', '🥑', '🥦', '🥬', '🥒', '🌶', '🫑', '🌽', '🥕', '🫒', '🧄', '🧅', '🥔', '🍠', '🥐', '🥯', '🍞', '🥖', '🥨', '🧀', '🥚', '🍳', '🧈', '🥞', '🧇', '🥓', '🥩', '🍗', '🍖', '🦴', '🌭', '🍔', '🍟', 'pizza', '🫓', '🥪', '🥙', '🧆', '🌮', '🌯', '🫔', '🥗', '🥘', '🫕', '🥫', '🍝', '🍜', '🍲', '🍛', '🍣', '🍱', '🥟', '🦪', '🍤', '🍙', '🍚', '🍘', '🍥', '🥠', '🥮', '🍢', '🍡', '🍧', '🍨', '🍦', '🥧', '🧁', '🍰', '🎂', '🍮', '🍭', '🍬', '🍫', '🍿', '🍩', '🍪', '🌰', '🥜', '🍯', '🥛', '🍼', '🫖', '☕', '🍵', '🧃', '🥤', '🧋', '🍶', '🍺', '🍻', '🥂', '🍷', '🥃', '🍸', '🍹', '🧉', '🍾', '🧊', '🥄', '🍴', '🍽', '🥣', '🥡', '🥢', '🧂'],
    activity: ['⚽', '🏀', '🏈', '⚾', '🥎', '🎾', '🏐', '🏉', '🥏', '🎱', '🪀', '🏓', '🏸', '🏒', '🏑', '🥍', '🏏', '🥅', '⛳', '🪁', '🏹', '🎣', '🤿', '🥊', '🥋', '🎽', '🛹', '🛼', '🛷', '⛸', '🥌', '🎿', '⛷', '🏂', '🪂', '🏋', '🤼', '🤸', '⛹', '🤺', '🤾', '🏌', '🏇', '🧘', '🏄', '🏊', '🤽', '🚣', '🧗', '🚵', '🚴', '🏆', '🥇', '🥈', '🥉', '🏅', '🎖', '🏵', '🎗', '🎫', '🎟', '🎪', '🤹', '🎭', '🩰', '🎨', '🎬', '🎤', '🎧', '🎼', '🎹', '🥁', '🪘', '🎷', '🎺', '🪗', '🎸', '🪕', '🎻', '🎲', '♟', '🎯', '🎳', '🎮', '🎰', '🧩'],
    travel: ['🚗', '🚕', '🚙', '🚌', '🚎', '🏎', '🚓', '🚑', '🚒', '🚐', '🛻', '🚚', '🚛', '🚜', '🛴', '🚲', '🛵', '🏍', '🛺', '🚨', '🚔', '🚍', '🚘', '🚖', '🚡', '🚠', '🚟', '🚃', '🚋', '🚞', '🚝', '🚄', '🚅', '🚈', '🚂', '🚆', '🚇', '🚊', '🚉', '🚁', '🛩', '✈️', '🛫', '🛬', '🪂', '💺', '🛰', '🚀', '🛸', '🛶', '⛵', '🛥', '🚤', '⛴', '🛳', '🚢', '⚓', '🪝', '⛽', '🚧', '🚦', '🚥', '🚏', '🗺', '🗿', '🗽', '🗼', '🏰', '🏯', '🏟', '🎡', '🎢', '🎠', '⛲', '⛱', '🏖', '🏝', '🏜', '🌋', '⛰', '🏔', '🗻', '🏕', '⛺', '🛖', '🏠', '🏡', '🏘', '🏚', '🏗', '🏭', '🏢', '🏬', '🏣', '🏤', '🏥', '🏦', '🏨', '🏪', '🏫', '🏩', '💒', '🏛', '⛪', '🕌', '🕍', '🕋', '⛩', '🛤', '🛣', '🗾', '🎑', '🏞', '🌅', '🌄', '🌠', '🎇', '🎆', '🌇', '🌆', '🏙', '🌃', '🌌', '🌉', '🌁'],
    objects: ['⌚', '📱', '📲', '💻', '⌨️', '🖥', '🖨', '🖱', '🖲', '🕹', '🗜', '💽', '💾', '💿', '📀', '📼', '📷', '📸', '📹', '🎥', '📽', '🎞', '📞', '☎️', '📟', '📠', '📺', '📻', '🎙', '🎚', '🎛', '🧭', '⏱', '⏲', '⏰', '🕰', '⌛', '⏳', '📡', '🔋', '🔌', '💡', '🔦', '🕯', '🪔', '🧯', '🛢', '💸', '💵', '💴', '💶', '💷', '🪙', '💰', '💳', '💎', '⚖️', '🪜', '🧰', '🪛', '🔧', '🔨', '⚒', '🛠', '⛏', '🪚', '🔩', '⚙️', '🪤', '🧱', '⛓', '🧲', '🔫', '💣', '🧨', '🪓', '🔪', '🗡', '⚔️', '🛡', '🚬', '⚰️', '🪦', '⚱️', '🏺', '🔮', '📿', '🧿', '💈', '⚗️', '🔭', '🔬', '🕳', '🩹', '🩺', '💊', '💉', '🩸', '🧬', '🦠', '🧫', '🧪', '🌡', '🧹', '🪠', '🧺', '🧻', '🚽', '🚰', '🚿', '🛁', '🛀', '🧼', '🪥', '🪒', '🧽', '🪣', '🧴', '🛎', '🔑', '🗝', '🚪', '🪑', '🛋', '🛏', '🛌', '🧸', '🪆', '🖼', '🪞', '🪟', '🛍', '🛒', '🎁', '🎈', '🎏', '🎀', '🪄', '🪅', '🎊', '🎉', '🎎', '🏮', '🎐', '🧧', '✉️', '📩', '📨', '📧', '💌', '📥', '📤', '📦', '🏷', '🪧', '📪', '📫', '📬', '📭', '📮', '📯', '📜', '📃', '📄', '📑', '🧾', '📊', '📈', '📉', '🗒', '🗓', '📆', '📅', '🗑', '📇', '🗃', '🗳', '🗄', '📋', '📁', '📂', '🗂', '🗞', '📰', '📓', '📔', '📒', '📕', '📗', '📘', '📙', '📚', '📖', '🔖', '🧷', '🔗', '📎', '🖇', '📐', '📏', '🧮', '📌', '📍', '✂️', '🖊', '🖋', '✒️', '🖌', '🖍', '📝', '✏️', '🔍', '🔎', '🔏', '🔐', '🔒', '🔓'],
    symbols: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '☮️', '✝️', '☪️', '🕉', '☸️', '✡️', '🔯', '🕎', '☯️', '☦️', '🛐', '⛎', '♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓', '🆔', '⚛️', '🉑', '☢️', '☣️', '📴', '📳', '🈶', '🈚', '🈸', '🈺', '🈷️', '✴️', '🆚', '💮', '🉐', '㊙️', '㊗️', '🈴', '🈵', '🈹', '🈲', '🅰️', '🅱️', '🆎', '🆑', '🅾️', '🆘', '❌', '⭕', '🛑', '⛔', '📛', '🚫', '💯', '💢', '♨️', '🚷', '🚯', '🚳', '🚱', '🔞', '📵', '🚭', '❗️', '❕', '❓', '❔', '‼️', '⁉️', '🔅', '🔆', '〽️', '⚠️', '🚸', '🔱', '⚜️', '🔰', '♻️', '✅', '🈯', '💹', '❇️', '✳️', '❎', '🌐', '💠', 'Ⓜ️', '🌀', '💤', '🏧', '🚾', '♿', '🅿️', '🛗', '🈳', '🈂️', '🛂', '🛃', '🛄', '🛅', '🚹', '🚺', '🚼', '🚻', '🚮', '🎦', '📶', '🈁', '🔣', 'ℹ️', '🔤', '🔡', '🔠', '🆖', '🆗', '🆙', '🆒', '🆕', '🆓', '0️⃣', '1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟', '🔢', '#️⃣', '*️⃣', '⏏️', '▶️', '⏸', '⏯', '⏹', '⏺', '⏭', '⏮', '⏩', '⏪', '⏫', '⏬', '◀️', '🔼', '🔽', '➡️', '⬅️', '⬆️', '⬇️', '↗️', '↘️', '↙️', '↖️', '↕️', '↔️', '↪️', '↩️', '⤴️', '⤵️', '🔀', '🔁', '🔂', '🔄', '🔃', '🎵', '🎶', '➕', '➖', '➗', '✖️', '♾', '💲', '💱', '™️', '©️', '®️', '👁‍🗨', '🔚', '🔙', '🔛', '🔝', '🔜', '〰️', '➰', '➿', '✔️', '☑️', '🔘', '🔴', '🟠', '🟡', '🟢', '🔵', '🟣', '⚫', '⚪', '🟤', '🔺', '🔻', '🔸', '🔹', '🔶', '🔷', '🔳', '🔲', '▪️', '▫️', '◾', '◽', '◼️', '◻️', '🟥', '🟧', '🟨', '🟩', '🟦', '🟪', '⬛', '⬜', '🟫', '🔈', '🔇', '🔉', '🔊', '🔔', '🔕', '📣', '📢', '💬', '💭', '🗯', '♠️', '♣️', '♥️', '♦️', '🃏', '🎴', '🀄', '🕐', '🕑', '🕒', '🕓', '🕔', '🕕', '🕖', '🕗', '🕘', '🕙', '🕚', '🕛', '🕜', '🕝', '🕞', '🕟', '🕠', '🕡', '🕢', '🕣', '🕤', '🕥', '🕦', '🕧'],
    flags: ['🏳️', '🏴', '🏁', '🚩', '🏳️‍🌈', '🏳️‍⚧️', '🏴‍☠️', '🇦🇫', '🇦🇽', '🇦🇱', '🇩🇿', '🇦🇸', '🇦🇩', '🇦🇴', '🇦🇮', '🇦🇶', '🇦🇬', '🇦🇷', '🇦🇲', '🇦🇼', '🇦🇺', '🇦🇹', '🇦🇿', '🇧🇸', '🇧🇭', '🇧🇩', '🇧🇧', '🇧🇾', '🇧🇪', '🇧🇿', '🇧🇯', '🇧🇲', '🇧🇹', '🇧🇴', '🇧🇦', '🇧🇼', '🇧🇷', '🇮🇴', '🇧🇳', '🇧🇬', '🇧🇫', '🇧🇮', '🇰🇭', '🇨🇲', '🇨🇦', '🇮🇨', '🇨🇻', '🇧7', '🇰🇾', '🇨🇫', '🇹🇩', '🇨🇱', '🇨🇳', '🇨🇽', '🇨🇨', '🇨🇴', '🇰🇲', '🇨🇬', '🇨🇩', '🇨🇰', '🇨🇷', '🇨🇮', '🇭🇷', '🇨🇺', '🇨🇼', '🇨🇾', '🇨🇿', '🇩🇰', '🇩🇯', '🇩🇲', '🇩🇴', '🇪🇨', '🇪🇬', '🇸🇻', '🇬🇶', '🇪🇷', '🇪🇪', '🇪🇹', '🇪🇺', '🇫🇰', '🇫🇴', '🇫🇯', '🇫🇮', '🇫🇷', '🇬🇫', '🇵🇫', '🇹🇫', '🇬🇦', '🇬🇲', '🇬🇪', '🇩🇪', '🇬🇭', '🇬🇮', '🇬🇷', '🇬🇱', '🇬🇩', '🇬🇵', '🇬🇺', '🇬🇹', '🇬🇬', '🇬🇳', '🇬🇼', '🇬🇾', '🇭🇹', '🇭🇳', '🇭🇰', '🇭🇺', '🇮🇸', '🇮🇳', '🇮🇩', '🇮🇷', '🇮🇶', '🇮🇪', '🇮🇲', '🇮🇱', '🇮🇹', '🇯🇲', '🇯🇵', '🎌', '🇯🇪', '🇯🇴', '🇰🇿', '🇰🇪', '🇰🇮', '🇽🇰', '🇰🇼', '🇰🇬', '🇱🇦', '🇱🇻', '🇱🇧', '🇱🇸', '🇱🇷', '🇱🇾', '🇱🇮', '🇱🇹', '🇱🇺', '🇲🇴', '🇲🇰', '🇲🇬', '🇲🇼', '🇲🇾', '🇲🇻', '🇲🇱', '🇲🇹', '🇲🇭', '🇲🇶', '🇲🇷', '🇲🇺', '🇾🇹', '🇲🇽', '🇫🇲', '🇲🇩', '🇲🇨', '🇲🇳', '🇲🇪', '🇲🇸', '🇲🇦', '🇲🇿', '🇲🇲', '🇳🇦', '🇳🇷', '🇳🇵', '🇳🇱', '🇳🇨', '🇳🇿', '🇳🇮', '🇳🇪', '🇳🇬', '🇳🇺', '🇳🇫', '🇰🇵', '🇲🇵', '🇳🇴', '🇴🇲', '🇵🇰', '🇵🇼', '🇵🇸', '🇵🇦', '🇵🇬', '🇵🇾', '🇵🇪', '🇵🇭', '🇵🇳', '🇵🇱', '🇵🇹', '🇵🇷', '🇶🇦', '🇷🇪', '🇷🇴', '🇷🇺', '🇷🇼', '🇼🇸', '🇸🇲', '🇸🇦', '🇸🇳', '🇷🇸', '🇸🇨', '🇸🇱', '🇸🇬', '🇸🇽', '🇸🇰', '🇸🇮', '🇬🇸', '🇸🇧', '🇸🇴', '🇿🇦', '🇰🇷', '🇸🇸', '🇪🇸', '🇱🇰', '🇧🇱', '🇸🇭', '🇰🇳', '🇱🇨', '🇵🇲', '🇻🇨', '🇸🇩', '🇸🇷', '🇸🇿', '🇸🇪', '🇨🇭', '🇸🇾', '🇹🇼', '🇹🇯', '🇹🇿', '🇹🇭', '🇹🇱', '🇹🇬', '🇹🇰', '🇹🇴', '🇹🇹', '🇹🇳', '🇹🇷', '🇹🇲', '🇹🇨', '🇹🇻', '🇺🇬', '🇺🇦', '🇦🇪', '🇬🇧', '🇺🇸', '🇺🇾', '🇺🇿', '🇻🇺', '🇻🇦', '🇻🇪', '🇻🇳', '🇼🇫', '🇪🇭', '🇾🇪', '🇿🇲', '🇿🇼']
};

function setupEmojiPicker() {
    const emojiBtn = document.getElementById('emojiBtn');
    const emojiPicker = document.getElementById('emojiPicker');
    const emojiGrid = document.getElementById('emojiGrid');
    const emojiTabs = document.querySelectorAll('.emoji-tab');

    if (!emojiBtn || !emojiPicker || !emojiGrid) return;

    // Toggle Picker
    emojiBtn.onclick = (e) => {
        e.stopPropagation();
        const rect = emojiBtn.getBoundingClientRect();
        
        // Posiciona o picker perto do botão
        // Ajuste conforme necessário (hardcoded offsets baseados no layout visual)
        emojiPicker.style.top = (rect.bottom + 10) + 'px';
        emojiPicker.style.left = rect.left + 'px';
        
        emojiPicker.classList.toggle('hidden');
    };

    // Close picker when clicking outside
    document.addEventListener('click', (e) => {
        if (!emojiPicker.contains(e.target) && e.target !== emojiBtn) {
            emojiPicker.classList.add('hidden');
        }
    });

    // Populate Grid
    function populateGrid(category) {
        emojiGrid.innerHTML = '';
        const emojis = emojiData[category] || [];
        
        emojis.forEach(emoji => {
            const btn = document.createElement('button');
            btn.className = 'emoji-btn';
            btn.textContent = emoji;
            btn.onclick = (e) => {
                e.stopPropagation();
                // Insert emoji
                if (activeOverlay) {
                    const inner = activeOverlay.querySelector('.text-content-inner');
                    
                    // Ensure it's editable
                    if (inner && !inner.isContentEditable) {
                         console.log('Re-enabling editing for emoji insertion');
                         inner.contentEditable = "true";
                         editing = true;
                         // Also update cursor
                         activeOverlay.style.cursor = "text";
                         inner.style.cursor = "text";
                    }

                    if (inner) inner.focus();
                    if (savedRange) {
                        const sel = window.getSelection();
                        sel.removeAllRanges();
                        sel.addRange(savedRange);
                    } else {
                        console.warn('No savedRange available for emoji insertion');
                    }
                    
                    const result = document.execCommand('insertText', false, emoji);
                    if (!result) {
                        console.error('Failed to insert emoji via execCommand');
                        // Fallback: append if failed? No, execCommand usually works or does nothing.
                    }
                    saveSelection();
                } else {
                    console.warn('No active overlay to insert emoji');
                }
                // Optional: Close picker after selection? User might want to insert multiple.
                // emojiPicker.classList.add('hidden');
            };
            emojiGrid.appendChild(btn);
        });
    }

    // Tab Switching
    emojiTabs.forEach(tab => {
        tab.onclick = (e) => {
            e.stopPropagation();
            emojiTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const cat = tab.dataset.category;
            populateGrid(cat);
        };
    });

    // Initial Population
    populateGrid('smileys');
}


// ===================================================================
// 10. INICIALIZAÇÃO
// ===================================================================

function setupCollapsibleSections() {
    const sections = [
        { toggle: 'toggleTitleStyle', content: 'titleStyleContent' },
        { toggle: 'toggleAudio', content: 'audioContent' },
        { toggle: 'toggleSubtitle', content: 'subtitleContent' }
    ];

    sections.forEach(section => {
        const toggleBtn = document.getElementById(section.toggle);
        const contentDiv = document.getElementById(section.content);

        if (toggleBtn && contentDiv) {
            // Apply click listener to the header (parent) for better UX
            const header = toggleBtn.parentElement;
            if (header) {
                header.style.cursor = 'pointer';
                header.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const isHidden = contentDiv.classList.contains('hidden');
                    if (isHidden) {
                        contentDiv.classList.remove('hidden');
                        toggleBtn.innerHTML = 'v';
                    } else {
                        contentDiv.classList.add('hidden');
                        toggleBtn.innerHTML = '&gt;';
                    }
                });
            }
        }
    });
}

function updateAudioTimelineUI() {
    if (!audioPreview || !audioPreview.duration) return;
    
    const start = parseFloat(audioStartRange.value);
    const end = parseFloat(audioEndRange.value);
    const duration = audioPreview.duration;
    
    if (audioStartTimeLabel) audioStartTimeLabel.textContent = formatTime(start);
    if (audioEndTimeLabel) audioEndTimeLabel.textContent = formatTime(end);
    
    if (audioSelected) {
        const left = (start / duration) * 100;
        const width = ((end - start) / duration) * 100;
        audioSelected.style.left = `${left}%`;
        audioSelected.style.width = `${width}%`;
    }
}

function setupAudioControls() {
    // 1. Mute Button
    if (muteBtn) {
        muteBtn.addEventListener('click', () => {
            isMuted = !isMuted;
            
            // Visual update
            if (isMuted) {
                muteBtn.innerHTML = '🔇 Mudo';
                muteBtn.classList.add('active-state');
                muteBtn.style.backgroundColor = '#ff4444'; 
                muteBtn.style.color = '#fff';
            } else {
                muteBtn.innerHTML = '🔊 Orig';
                muteBtn.classList.remove('active-state');
                muteBtn.style.backgroundColor = ''; 
                muteBtn.style.color = '';
            }
            
            // Reflect in video preview
            if (video) video.muted = isMuted;
        });
    }

    // 2. Audio Select Button
    if (audioSelectBtn && audioInput) {
        audioSelectBtn.addEventListener('click', () => {
            audioInput.click();
        });

        audioInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;
            
            // Store path
            externalAudioPath = file.path; // Electron
            
            // Update UI
            if (audioName) audioName.textContent = file.name;
            if (audioName) audioName.title = file.name;
            
            if (audioVolumeContainer) audioVolumeContainer.classList.remove('hidden');
            if (audioCutControl) audioCutControl.classList.remove('hidden');
            
            // Load Preview
            if (audioPreview) {
                audioPreview.src = URL.createObjectURL(file);
                audioPreview.onloadedmetadata = () => {
                    if (audioTotalTimeLabel) audioTotalTimeLabel.textContent = formatTime(audioPreview.duration);
                    
                    // Init ranges
                    if (audioStartRange) {
                        audioStartRange.max = audioPreview.duration;
                        audioStartRange.value = 0;
                    }
                    if (audioEndRange) {
                        audioEndRange.max = audioPreview.duration;
                        audioEndRange.value = audioPreview.duration;
                    }
                    updateAudioTimelineUI();
                };
            }
        });
    }

    // 3. Audio Timeline Range Listeners
    if (audioStartRange && audioEndRange) {
        audioStartRange.addEventListener('input', () => {
            let val = parseFloat(audioStartRange.value);
            let end = parseFloat(audioEndRange.value);
            if (val >= end) {
                val = end - 0.1;
                audioStartRange.value = val;
            }
            updateAudioTimelineUI();
        });

        audioEndRange.addEventListener('input', () => {
            let val = parseFloat(audioEndRange.value);
            let start = parseFloat(audioStartRange.value);
            if (val <= start) {
                val = start + 0.1;
                audioEndRange.value = val;
            }
            updateAudioTimelineUI();
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    setupCollapsibleSections();
    setupAudioControls();
    // Initialize Emoji Picker
    setupEmojiPicker();

    if (window.MemeController) {
        const audioControlGroup = document.querySelector('.audio-control-group');
        const parent = audioControlGroup ? audioControlGroup.parentNode : document.querySelector('.tools-panel');
        
        window.memeController = window.MemeController.init({
            videoElement: video,
            parentContainer: parent
        });
        console.log('MemeController initialized');
    } else {
        console.warn('MemeController not found');
    }

    // Video Progress Listener
    if (window.api && window.api.onVideoProgress) {
        let lastUpdate = 0;
        window.api.onVideoProgress((percent) => {
            const now = Date.now();
            // Throttle updates to ~10fps (100ms) to prevent UI flickering and excessive repaints
            if (now - lastUpdate < 100 && percent < 100) return;
            lastUpdate = now;

            // Use requestAnimationFrame for smoother UI updates
            requestAnimationFrame(() => {
                if (progressBarFill) progressBarFill.style.width = `${percent}%`;
                if (progressPercent) {
                    if (percent > 0 && percent < 10) {
                        progressPercent.textContent = `${Math.round(percent)}% (Iniciando...)`;
                    } else if (percent > 10 && percent < 50) {
                        progressPercent.textContent = `${Math.round(percent)}% (Processando...)`;
                    } else if (percent >= 50 && percent < 90) {
                         progressPercent.textContent = `${Math.round(percent)}% (Quase lá...)`;
                    } else {
                        progressPercent.textContent = `${Math.round(percent)}%`;
                    }
                    progressPercent.style.display = 'block';
                }
            });
        });

        // Error Listener
        if (window.api.onVideoError) {
            window.api.onVideoError((msg) => {
                alert('Erro durante o processamento: ' + msg);
                if (loading) loading.classList.add('hidden');
            });
        }
    }
});

// ===================================================================
// INTELLIGENT SELECTION (HOVER DEPTH)
// ===================================================================
let hoverRaisedOverlay = null;

if (typeof videoWrapper !== 'undefined' && videoWrapper) {
    videoWrapper.addEventListener('mousemove', (e) => {
        // Prevent interference during resize/drag
        if (typeof resizing !== 'undefined' && resizing) return;
        if (typeof dragging !== 'undefined' && dragging) return;

        // Find all text overlays under the cursor
        const elements = document.elementsFromPoint(e.clientX, e.clientY);
        const overlays = elements.filter(el => el.classList.contains('text-overlay'));
        
        if (overlays.length > 0) {
            // Sort by area (smallest first) to prioritize smaller elements
            overlays.sort((a, b) => {
                const areaA = a.offsetWidth * a.offsetHeight;
                const areaB = b.offsetWidth * b.offsetHeight;
                return areaA - areaB;
            });
            
            const smallest = overlays[0];
            
            // If the smallest is not the one currently raised
            if (smallest !== hoverRaisedOverlay) {
                // Reset the previous one
                if (hoverRaisedOverlay) {
                    const isActive = hoverRaisedOverlay.classList.contains('active');
                    hoverRaisedOverlay.style.zIndex = isActive ? '100' : '10';
                    // Restore outline based on active state
                    hoverRaisedOverlay.style.outline = isActive ? '2px dashed #00c3ff' : 'none';
                }
                
                // Raise the new one
                hoverRaisedOverlay = smallest;
                hoverRaisedOverlay.style.zIndex = '200'; // Bring to front temporarily
                
                // Visual feedback: Show outline if not already active
                if (!hoverRaisedOverlay.classList.contains('active')) {
                     hoverRaisedOverlay.style.outline = '2px dashed #00c3ff'; 
                }
            }
        } else {
            // No overlays under cursor, reset everything
            if (hoverRaisedOverlay) {
                const isActive = hoverRaisedOverlay.classList.contains('active');
                hoverRaisedOverlay.style.zIndex = isActive ? '100' : '10';
                hoverRaisedOverlay.style.outline = isActive ? '2px dashed #00c3ff' : 'none';
                hoverRaisedOverlay = null;
            }
        }
    });
    
    videoWrapper.addEventListener('mouseleave', () => {
         if (hoverRaisedOverlay) {
            const isActive = hoverRaisedOverlay.classList.contains('active');
            hoverRaisedOverlay.style.zIndex = isActive ? '100' : '10';
            hoverRaisedOverlay.style.outline = isActive ? '2px dashed #00c3ff' : 'none';
            hoverRaisedOverlay = null;
        }
    });
}

// ===================================================================

function showOnlyCutVideoUI() {
    try {
        if (typeof video !== 'undefined' && video) {
            video.pause();
            video.removeAttribute('src');
            video.load();
        }
    } catch (_) {}
    const hideIds = ['videoWrapper', 'timelineContainer', 'videoManagementPanel', 'textStep'];
    hideIds.forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
    });
    if (typeof videoWrapper !== 'undefined' && videoWrapper) videoWrapper.classList.add('hidden');
    if (typeof timelineContainer !== 'undefined' && timelineContainer) timelineContainer.classList.add('hidden');
}

function openPublishedUrlInBrowser(url) {
    if (!url) return;
    if (window.api && typeof window.api.openExternal === 'function') {
        window.api.openExternal(url);
    } else if (typeof require === 'function') {
        try {
            const { shell } = require('electron');
            shell.openExternal(url);
        } catch (_) {
            window.open(url, '_blank', 'noopener,noreferrer');
        }
    } else {
        window.open(url, '_blank', 'noopener,noreferrer');
    }
}

// PUBLICAÇÃO NO CDN (R2 / API) E HISTÓRICO NA COLUNA ESQUERDA
const SOS_PUBLISHED_STORAGE_KEY = 'sos_published_videos_v1';

function loadPublishedVideos() {
try {
    const raw = localStorage.getItem(SOS_PUBLISHED_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
} catch (_) {
    return [];
}
}

function savePublishedVideoItem(item) {
const current = loadPublishedVideos();
const filtered = current.filter(v => v.url !== item.url);
const updated = [item, ...filtered].slice(0, 50);
try {
    localStorage.setItem(SOS_PUBLISHED_STORAGE_KEY, JSON.stringify(updated));
} catch (_) {}
renderPublishedVideosSidebar(updated);
}

function deletePublishedVideoItem(url) {
const current = loadPublishedVideos();
const updated = current.filter(v => v.url !== url);
try {
    localStorage.setItem(SOS_PUBLISHED_STORAGE_KEY, JSON.stringify(updated));
} catch (_) {}
renderPublishedVideosSidebar(updated);
}

function renamePublishedVideoItem(url, newTitle) {
const cleanTitle = String(newTitle || '').trim();
if (!cleanTitle) return;
const current = loadPublishedVideos();
const updated = current.map(v => v.url === url ? Object.assign({}, v, { title: cleanTitle }) : v);
try {
    localStorage.setItem(SOS_PUBLISHED_STORAGE_KEY, JSON.stringify(updated));
} catch (_) {}
renderPublishedVideosSidebar(updated);
}

function formatPublishedDateTime(isoStr) {
try {
    const d = isoStr ? new Date(isoStr) : new Date();
    if (isNaN(d.getTime())) return '';
    return d.toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
} catch (_) {
    return '';
}
}

function renderPublishedVideosSidebar(items = loadPublishedVideos()) {
const container = document.getElementById('publishedVideoList');
if (!container) return;

container.style.maxHeight = 'none';
container.style.overflowY = 'visible';
container.innerHTML = '';

if (!items.length) {
    const empty = document.createElement('div');
    empty.style.fontSize = '11px';
    empty.style.color = '#888';
    empty.textContent = 'Nenhum vídeo publicado ainda.';
    container.appendChild(empty);
    return;
}

items.forEach((vid) => {
    const card = document.createElement('div');
    card.style.cssText = 'padding: 8px; border-radius: 6px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); display: flex; flex-direction: column; gap: 6px;';

    const headerRow = document.createElement('div');
    headerRow.style.cssText = 'display: flex; align-items: center; justify-content: space-between; gap: 6px;';

    const titleEl = document.createElement('div');
    titleEl.style.cssText = 'font-size: 12px; font-weight: bold; color: #fff; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;';
    titleEl.textContent = vid.title || 'Vídeo Publicado';
    titleEl.title = vid.title || '';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.title = 'Editar nome do vídeo';
    editBtn.style.cssText = 'font-size: 11px; padding: 2px 6px; margin-top: -2px; transform: translateY(-1px); cursor: pointer; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.14); border-radius: 4px; color: #fff; flex-shrink: 0;';
    editBtn.textContent = '✏️';
    editBtn.onclick = () => {
        if (headerRow.querySelector('input')) return;
        const input = document.createElement('input');
        input.type = 'text';
        input.value = vid.title || '';
        input.style.cssText = 'font-size: 12px; padding: 3px 6px; border-radius: 4px; border: 1px solid #38bdf8; background: rgba(0,0,0,0.45); color: #fff; flex: 1; min-width: 0;';

        let saved = false;
        const commit = () => {
            if (saved) return;
            saved = true;
            const val = input.value.trim();
            if (val && val !== vid.title) {
                renamePublishedVideoItem(vid.url, val);
            } else {
                renderPublishedVideosSidebar();
            }
        };

        input.onkeydown = (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                commit();
            } else if (e.key === 'Escape') {
                saved = true;
                renderPublishedVideosSidebar();
            }
        };
        input.onblur = commit;

        headerRow.replaceChild(input, titleEl);
        input.focus();
        input.select();
    };

    headerRow.appendChild(titleEl);
    headerRow.appendChild(editBtn);

    const linkEl = document.createElement('a');
    linkEl.href = '#';
    linkEl.style.cssText = 'font-size: 11px; color: #38bdf8; word-break: break-all; text-decoration: underline;';
    linkEl.textContent = vid.url;
    linkEl.onclick = (e) => {
        e.preventDefault();
        openPublishedUrlInBrowser(vid.url);
    };

    const actionRow = document.createElement('div');
    actionRow.style.cssText = 'display: flex; gap: 5px; align-items: center;';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.style.cssText = 'font-size: 11px; padding: 3px 7px; cursor: pointer;';
    copyBtn.textContent = 'Copiar link';
    copyBtn.onclick = async () => {
        try {
            await navigator.clipboard.writeText(vid.url);
            copyBtn.textContent = 'Copiado!';
            setTimeout(() => { copyBtn.textContent = 'Copiar link'; }, 1500);
        } catch (_) {}
    };

    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.style.cssText = 'font-size: 11px; padding: 3px 7px; cursor: pointer;';
    openBtn.textContent = 'Abrir';
    openBtn.onclick = () => {
        openPublishedUrlInBrowser(vid.url);
    };

    actionRow.appendChild(copyBtn);
    actionRow.appendChild(openBtn);

    const footerRow = document.createElement('div');
    footerRow.style.cssText = 'display: grid; grid-template-columns: 32px 1fr 32px; align-items: center; justify-items: center; gap: 6px; margin-top: 6px; padding-top: 6px; border-top: 1px solid rgba(255,255,255,0.08); width: 100%;';

    const dlLink = document.createElement('a');
    dlLink.href = vid.url;
    dlLink.download = (vid.title || 'video_publicado') + '.mp4';
    dlLink.title = 'Baixar vídeo';
    dlLink.style.cssText = 'font-size: 15px; padding: 5px 10px; min-width: 34px; min-height: 28px; border-radius: 5px; background: rgba(255,255,255,0.12); text-decoration: none; color: #fff; display: inline-flex; align-items: center; justify-content: center;';
    dlLink.textContent = '⬇️';

    const dateEl = document.createElement('span');
    dateEl.style.cssText = 'font-size: 10px; color: #b8c2cc; text-align: center; white-space: nowrap;';
    dateEl.textContent = formatPublishedDateTime(vid.created_at);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.title = 'Apagar publicação da lista';
    delBtn.style.cssText = 'padding: 3px 7px; cursor: pointer; background: rgba(239,68,68,0.16); border: 1px solid rgba(239,68,68,0.45); border-radius: 4px; color: #ef4444; display: inline-flex; align-items: center; justify-content: center;';
    delBtn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg>';
    delBtn.onclick = () => {
        deletePublishedVideoItem(vid.url);
    };

    footerRow.appendChild(dlLink);
    footerRow.appendChild(dateEl);
    footerRow.appendChild(delBtn);

    card.appendChild(headerRow);
    card.appendChild(linkEl);
    card.appendChild(actionRow);
    card.appendChild(footerRow);
    container.appendChild(card);
});
}
function bindPublishCutButton() {
const publishBtn = document.getElementById('publishCutBtn');
const statusBox = document.getElementById('publishStatusBox');
if (!publishBtn || publishBtn.dataset.bound === '1') return;
publishBtn.dataset.bound = '1';

publishBtn.addEventListener('click', async () => {
    const targetPath = croppedVideoPath || videoPath;
    if (!targetPath) {
        if (statusBox) {
            statusBox.classList.remove('hidden');
            statusBox.textContent = 'Nenhum vídeo cortado disponível para publicar.';
        }
        return;
    }
    if (!window.api || typeof window.api.publishVideo !== 'function') {
        if (statusBox) {
            statusBox.classList.remove('hidden');
            statusBox.textContent = 'API publishVideo não disponível no preload.';
        }
        return;
    }

    publishBtn.disabled = true;
    const originalLabel = publishBtn.textContent;
    publishBtn.textContent = '⏳ Publicando...';
    if (statusBox) {
        statusBox.classList.remove('hidden');
        statusBox.textContent = 'Enviando vídeo para o CDN (api.soseditor.com.br)...';
    }

    const baseName = targetPath.split(/[\\/]/).pop().replace(/\.[^.]+$/, '');
    const result = await window.api.publishVideo({
        filePath: targetPath,
        title: baseName,
        apiBase: 'https://api.soseditor.com.br'
    });

    publishBtn.disabled = false;
    publishBtn.textContent = originalLabel;

    if (!result || !result.ok || !result.url) {
        if (statusBox) {
            statusBox.classList.remove('hidden');
            statusBox.textContent = 'Erro ao publicar: ' + (result && result.error ? result.error : 'Falha desconhecida.');
        }
        return;
    }

    savePublishedVideoItem({
        id: result.video_id || String(Date.now()),
        title: result.title || baseName,
        url: result.url,
        created_at: result.created_at || new Date().toISOString()
    });

    if (statusBox) {
        statusBox.classList.remove('hidden');
        statusBox.innerHTML = '';
        const okSpan = document.createElement('span');
        okSpan.textContent = 'Publicado com sucesso! Link público: ';
        const pubLink = document.createElement('a');
        pubLink.href = '#';
        pubLink.style.color = '#38bdf8';
        pubLink.style.textDecoration = 'underline';
        pubLink.textContent = result.url;
        pubLink.onclick = (e) => {
            e.preventDefault();
            openPublishedUrlInBrowser(result.url);
        };
        statusBox.appendChild(okSpan);
        statusBox.appendChild(pubLink);
        openPublishedUrlInBrowser(result.url);
    }
});
}

if (document.readyState === 'loading') {
document.addEventListener('DOMContentLoaded', () => {
    renderPublishedVideosSidebar();
    bindPublishCutButton();
});
} else {
renderPublishedVideosSidebar();
bindPublishCutButton();
}


function formatBrlAmount(val) {
    const num = Number(val || 0);
    return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 });
}

function formatValidityDate(isoStr) {
    if (!isoStr) return '';
    try {
        return new Date(isoStr).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
    } catch (_) {
        return String(isoStr);
    }
}

function getPlanPaymentMethodsLabel(plan, compact = false) {
    if (!plan) return '';
    const hasExplicitCardFlags = (typeof plan.debitEnabled === 'boolean') || (typeof plan.creditEnabled === 'boolean');
    const parts = [];
    if (plan.pixEnabled) parts.push('PIX');
    if (hasExplicitCardFlags) {
        if (plan.debitEnabled) parts.push(compact ? 'Débito' : 'Cartão Débito');
        if (plan.creditEnabled) parts.push(compact ? 'Crédito' : 'Cartão Crédito');
    } else if (plan.cardEnabled) {
        parts.push('Cartão');
    }
    return parts.join(compact ? '/' : ' · ');
}

function resolvePlanCheckoutUrl(plan) {
    const rawUrl = (plan && (plan.checkoutUrl || plan.checkout_url || plan.url || plan.paymentUrl || plan.payment_url)) || '';
    const trimmed = String(rawUrl || '').trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return '';
}

function openPlanPaymentLink(plan, billingContext = {}) {
    const targetUrl = resolvePlanCheckoutUrl(plan);
    const planTitle = String((plan && plan.name) || 'Plano');
    const priceLabel = formatBrlAmount(plan && plan.price);
    const monthsCount = Number((plan && plan.months) || 1);
    const periodLabel = monthsCount === 1 ? '1 mês' : (monthsCount + ' meses');
    const methodsText = getPlanPaymentMethodsLabel(plan, false) || 'A configurar';
    const pixKey = String(billingContext.pixKey || '').trim();
    const retDays = Number(billingContext.retentionDaysAfterExpiry || 30);

    let modal = document.getElementById('planCheckoutInfoModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'planCheckoutInfoModal';
        modal.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(2,6,23,0.82);padding:16px;';
        document.body.appendChild(modal);
    }

    const pixSectionHtml = (plan && plan.pixEnabled)
        ? '<div style="margin-top:12px;padding:10px 12px;border-radius:10px;background:rgba(15,23,42,0.92);border:1px solid rgba(56,189,248,0.35);font-size:12px;color:#e2e8f0;">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">' +
          '<span style="font-weight:700;color:#38bdf8;">PIX (ambiente de teste)</span>' +
          (pixKey ? '<button type="button" id="copyPixKeyBtn" style="cursor:pointer;padding:3px 8px;border-radius:6px;border:1px solid rgba(56,189,248,0.45);background:rgba(56,189,248,0.16);color:#e0f2fe;font-size:11px;font-weight:700;">Copiar chave PIX</button>' : '') +
          '</div>' +
          '<div style="margin-top:4px;word-break:break-all;">' +
          (pixKey ? ('Chave PIX: <strong id="pixKeyValueText">' + pixKey + '</strong>') : 'Chave PIX de teste ainda não configurada.') +
          '</div>' +
          '</div>'
        : '';

    const urlStatusHtml = targetUrl
        ? '<div style="margin-top:10px;font-size:11px;color:#86efac;">Link de pagamento configurado para este plano. Ao aceitar os termos e clicar em prosseguir, o checkout será aberto.</div>'
        : '<div style="margin-top:10px;font-size:11px;color:#cbd5e1;">Checkout externo ainda não vinculado a este plano. Utilize a chave PIX de teste exibida acima ou cadastre a URL do plano no painel.</div>';

    const legalTermsUrl = 'https://www.soseditor.com.br/termos.html';

    const legalTermsHtml = '';
    modal.style.display = 'flex';
    modal.innerHTML =
        '<div style="width:100%;max-width:460px;background:#0f172a;border:1px solid rgba(56,189,248,0.45);border-radius:16px;padding:20px;color:#f8fafc;box-shadow:0 24px 60px rgba(0,0,0,0.65);">' +
          '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;">' +
            '<div>' +
              '<div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#38bdf8;">Assinatura S.O.S Editor</div>' +
              '<div style="font-size:18px;font-weight:800;margin-top:2px;">' + planTitle + ' — ' + priceLabel + '</div>' +
              '<div style="font-size:12px;color:#94a3b8;margin-top:2px;">Período: ' + periodLabel + ' · Pagamento: ' + methodsText + '</div>' +
            '</div>' +
            '<button type="button" id="closePlanCheckoutModalBtn" aria-label="Fechar" style="cursor:pointer;background:rgba(148,163,184,0.15);border:1px solid rgba(148,163,184,0.3);color:#f8fafc;border-radius:8px;width:30px;height:30px;font-size:16px;line-height:1;">×</button>' +
          '</div>' +
          pixSectionHtml +
          urlStatusHtml +
          '<div style="margin-top:14px;padding-top:12px;border-top:1px solid rgba(148,163,184,0.2);font-size:12px;color:#cbd5e1;">' +
            '<label style="display:flex;align-items:flex-start;gap:8px;cursor:pointer;">' +
              '<input type="checkbox" id="acceptPlanTermsCheckbox" style="margin-top:2px;cursor:pointer;" />' +
              '<span>Li e aceito os <a href="#" id="openBrTermsSiteBtn" style="color:#38bdf8;text-decoration:underline;">termos de uso e contratação</a>.</span>' +
            '</label>' +
          '</div>' +
          '<div id="planCheckoutFeedback" style="display:none;margin-top:10px;padding:9px 11px;border-radius:8px;background:rgba(30,41,59,0.95);font-size:12px;line-height:1.45;color:#fca5a5;">Marque a caixa de aceite dos termos para prosseguir.</div>' +
          '<div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px;">' +
            '<button type="button" id="cancelPlanCheckoutBtn" style="cursor:pointer;padding:8px 14px;border-radius:8px;border:1px solid rgba(148,163,184,0.35);background:transparent;color:#cbd5e1;font-weight:700;font-size:12px;">Fechar</button>' +
            '<button type="button" id="proceedPlanCheckoutBtn" disabled style="cursor:not-allowed;opacity:0.5;padding:8px 16px;border-radius:8px;border:none;background:#0284c7;color:#ffffff;font-weight:800;font-size:12px;">Prosseguir →</button>' +
          '</div>' +
        '</div>';

    const checkbox = document.getElementById('acceptPlanTermsCheckbox');
    const proceedBtn = document.getElementById('proceedPlanCheckoutBtn');
    const closeBtn = document.getElementById('closePlanCheckoutModalBtn');
    const cancelBtn = document.getElementById('cancelPlanCheckoutBtn');
    const copyPixBtn = document.getElementById('copyPixKeyBtn');
    const feedbackEl = document.getElementById('planCheckoutFeedback');

    if (cancelBtn) {
        cancelBtn.onclick = () => { modal.style.display = 'none'; };
    }
function syncProceedState() {
        const checked = Boolean(checkbox && checkbox.checked);
        if (proceedBtn) {
            proceedBtn.disabled = !checked;
            proceedBtn.style.cursor = checked ? 'pointer' : 'not-allowed';
            proceedBtn.style.opacity = checked ? '1' : '0.5';
        }
        if (feedbackEl && checked) {
            feedbackEl.style.display = 'none';
        }
    }

    if (checkbox) {
        checkbox.addEventListener('change', syncProceedState);
    }

    const openTermsSiteBtn = document.getElementById('openBrTermsSiteBtn');
    if (openTermsSiteBtn) {
        openTermsSiteBtn.addEventListener('click', (ev) => {
            ev.preventDefault();
            const targetUrl = 'https://www.soseditor.com.br/termos.html';
            if (window.api && typeof window.api.openExternal === 'function') {
                window.api.openExternal(targetUrl);
                return;
            }
            window.open(targetUrl, '_blank', 'noopener,noreferrer');
        });
    }

    if (copyPixBtn && pixKey) {
        copyPixBtn.addEventListener('click', () => {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(pixKey).catch(() => {});
            }
            copyPixBtn.textContent = 'Chave copiada!';
            setTimeout(() => { copyPixBtn.textContent = 'Copiar chave PIX'; }, 1800);
        });
    }

    if (proceedBtn) {
        proceedBtn.addEventListener('click', () => {
            if (!checkbox || !checkbox.checked) {
                if (feedbackEl) feedbackEl.style.display = 'block';
                return;
            }
            if (targetUrl) {
                try {
                    if (window.api && typeof window.api.openExternal === 'function') {
                        window.api.openExternal(targetUrl);
                    } else {
                        window.open(targetUrl, '_blank', 'noopener,noreferrer');
                    }
                } catch (_) {
                    window.open(targetUrl, '_blank', 'noopener,noreferrer');
                }
                modal.style.display = 'none';
                return;
            }
            if (feedbackEl) {
                const clientCode = (billingContext && (billingContext.clientCode || billingContext.client_code || (billingContext.remoteUser && (billingContext.remoteUser.client_code || billingContext.remoteUser.clientCode)))) || '';
                const idHint = clientCode ? (' Guarde bem o seu ID (' + clientCode + ') e seu e-mail.') : ' Guarde bem o seu ID (SOS-XXXX-XXXX) e seu e-mail.';
                feedbackEl.style.display = 'block';
                feedbackEl.style.color = '#86efac';
                feedbackEl.textContent =
                    'Termos aceitos para ' + planTitle + ' (' + priceLabel + '). O pagamento PIX não libera sozinho na hora sem confirmação: após realizar o pagamento ou receber sua chave, insira a chave de ativação na tela de licença.' + idHint;
            }
        });
    }

    if (closeBtn) {
        closeBtn.onclick = () => { modal.style.display = 'none'; };
    }
}

function renderBillingUi(status) {
    const topBar = document.getElementById('billingTopBar');
    const summaryEl = document.getElementById('billingTopSummary');
    const plansEl = document.getElementById('billingTopPlans');
    const emailModal = document.getElementById('emailGateModal');
    const lockOverlay = document.getElementById('licenseLockOverlay');
    const lockRetentionEl = document.getElementById('licenseLockRetentionInfo');
    const lockPlansEl = document.getElementById('licenseLockPlans');

    if (!status) return;

    if (emailModal) {
        emailModal.style.display = status.requiresEmail || status.mode === 'email_required' ? 'flex' : 'none';
    }

    if (topBar && summaryEl && plansEl) {
        summaryEl.innerHTML = '';
        plansEl.innerHTML = '';

        if (status.mode === 'licensed') {
            topBar.style.display = 'flex';
            const activePlanLabel = status.planName || (status.plan && status.plan.name) || 'Plano Ativo';
            const validLabel = status.expiresAt ? 'Validade até ' + formatValidityDate(status.expiresAt) : 'Ativo';
            summaryEl.textContent = 'Plano assinado: ' + activePlanLabel + ' · ' + validLabel;
        } else if (status.mode === 'trial') {
            topBar.style.display = 'flex';
            topBar.style.alignItems = 'center';
            topBar.style.flexWrap = 'wrap';
            topBar.style.gap = '10px';
            const days = Number(status.trialRemainingDays || 0);
            summaryEl.style.fontSize = '15px';
            summaryEl.style.fontWeight = '800';
            summaryEl.style.color = '#f8fafc';
            summaryEl.style.lineHeight = '1.35';
            summaryEl.textContent = 'Período de teste: ' + days + (days === 1 ? ' dia restante' : ' dias restantes') + ' — clique no plano para assinar:';
            plansEl.style.display = 'flex';
            plansEl.style.alignItems = 'center';
            plansEl.style.flexWrap = 'wrap';
            plansEl.style.gap = '8px';

            const planPalettes = [
                {
                    bg: 'rgba(2, 132, 199, 0.28)',
                    hoverBg: 'rgba(2, 132, 199, 0.45)',
                    border: 'rgba(56, 189, 248, 0.75)',
                    color: '#e0f2fe'
                },
                {
                    bg: 'rgba(5, 150, 105, 0.28)',
                    hoverBg: 'rgba(5, 150, 105, 0.45)',
                    border: 'rgba(52, 211, 153, 0.75)',
                    color: '#d1fae5'
                },
                {
                    bg: 'rgba(217, 119, 6, 0.30)',
                    hoverBg: 'rgba(217, 119, 6, 0.48)',
                    border: 'rgba(251, 191, 36, 0.85)',
                    color: '#fef3c7'
                }
            ];

            const plans = Array.isArray(status.plans) ? status.plans : [];
            plans.forEach((p, idx) => {
                const palette = planPalettes[idx % planPalettes.length];
                const btn = document.createElement('button');
                btn.type = 'button';
                const methods = getPlanPaymentMethodsLabel(p, true);
                const planTitle = String(p.name || 'Plano');
                btn.textContent = planTitle + ' ' + formatBrlAmount(p.price) + (methods ? ' (' + methods + ')' : '') + ' →';
                btn.title = 'Assinar ' + planTitle;
                btn.style.cssText = 'cursor:pointer;padding:7px 15px;border-radius:999px;background:' + palette.bg + ';border:1px solid ' + palette.border + ';color:' + palette.color + ';font-weight:800;font-size:13px;line-height:1.25;transition:transform 0.12s ease,background 0.12s ease;';
                btn.addEventListener('mouseenter', () => {
                    btn.style.background = palette.hoverBg;
                    btn.style.transform = 'translateY(-1px)';
                });
                btn.addEventListener('mouseleave', () => {
                    btn.style.background = palette.bg;
                    btn.style.transform = 'none';
                });
                btn.addEventListener('click', (ev) => {
                    ev.preventDefault();
                    openPlanPaymentLink(p, status);
                });
                plansEl.appendChild(btn);
            });
        } else {
            topBar.style.display = 'none';
        }
    }

    if (lockOverlay) {
        const shouldLock = status.allowed === false && status.mode === 'blocked';
        lockOverlay.style.display = shouldLock ? 'flex' : 'none';
        if (shouldLock) {
            const retDays = Number(status.retentionDaysAfterExpiry || 30);
            if (lockRetentionEl) {
                lockRetentionEl.textContent =
                    'Seu período encerrou. Seus vídeos cortados e publicações permanecem salvos por ' +
                    retDays +
                    ' dias após o vencimento antes da exclusão automática caso não haja renovação.';
            }
            if (lockPlansEl) {
                lockPlansEl.innerHTML = '';
                const plans = Array.isArray(status.plans) ? status.plans : [];
                plans.forEach((p) => {
                    const card = document.createElement('button');
                    card.type = 'button';
                    const planTitle = String(p.name || 'Plano');
                    card.style.cssText = 'cursor:pointer;text-align:left;padding:12px;border-radius:12px;background:rgba(15,23,42,0.92);border:1px solid rgba(56,189,248,0.35);color:#f8fafc;display:block;width:100%;transition:border-color 0.15s ease,transform 0.12s ease;';
                    const methods = getPlanPaymentMethodsLabel(p, false);
                    const monthsCount = Number(p.months || 1);
                    card.innerHTML =
                        '<div style="font-weight:800;font-size:13px;color:#f8fafc;">' + planTitle + '</div>' +
                        '<div style="font-weight:800;font-size:16px;color:#38bdf8;margin:4px 0;">' + formatBrlAmount(p.price) + '</div>' +
                        '<div style="font-size:11px;color:#94a3b8;">' + monthsCount + (monthsCount === 1 ? ' mês' : ' meses') + (methods ? ' · ' + methods : '') + ' · Clique para pagar →</div>';
                    card.addEventListener('mouseenter', () => {
                        card.style.borderColor = '#38bdf8';
                    });
                    card.addEventListener('mouseleave', () => {
                        card.style.borderColor = 'rgba(56,189,248,0.35)';
                    });
                    card.addEventListener('click', (ev) => {
                        ev.preventDefault();
                        openPlanPaymentLink(p, status);
                    });
                    lockPlansEl.appendChild(card);
                });
            }
        }
    }
}

async function initBillingAndLicenseUi() {
    if (!window.api || typeof window.api.getLicenseStatus !== 'function') return;

    const emailBtn = document.getElementById('gateEmailSubmitBtn');
    const emailInput = document.getElementById('gateEmailInput');
    const nameInput = document.getElementById('gateFullNameInput');
    const emailErr = document.getElementById('gateEmailError');

    if (emailBtn && !emailBtn.dataset.bound) {
        emailBtn.dataset.bound = '1';
        emailBtn.addEventListener('click', async () => {
            const emailVal = emailInput ? emailInput.value.trim() : '';
            const nameVal = nameInput ? nameInput.value.trim() : '';
            if (!window.api.registerUserEmail) return;
            emailBtn.disabled = true;
            if (emailErr) emailErr.style.display = 'none';
            const res = await window.api.registerUserEmail({ email: emailVal, fullName: nameVal });
            emailBtn.disabled = false;
            if (!res || !res.success) {
                if (emailErr) {
                    emailErr.textContent = (res && res.message) || 'Informe um e-mail válido.';
                    emailErr.style.display = 'block';
                }
                return;
            }
            const nextStatus = await window.api.getLicenseStatus();
            renderBillingUi(nextStatus);
        });
    }

    const keyBtn = document.getElementById('activateKeyBtn');
    const keyInput = document.getElementById('licenseKeyInput');
    const keyMsg = document.getElementById('licenseActivateMsg');

    if (keyBtn && !keyBtn.dataset.bound) {
        keyBtn.dataset.bound = '1';
        keyBtn.addEventListener('click', async () => {
            const keyVal = keyInput ? keyInput.value.trim() : '';
            if (!keyVal || !window.api.activateLicenseKey) return;
            keyBtn.disabled = true;
            const res = await window.api.activateLicenseKey({ licenseKey: keyVal });
            keyBtn.disabled = false;
            if (!res || !res.success) {
                if (keyMsg) keyMsg.textContent = 'Chave inválida ou não reconhecida.';
                return;
            }
            if (keyMsg) keyMsg.textContent = 'Licença ativada com sucesso!';
            const nextStatus = await window.api.getLicenseStatus();
            renderBillingUi(nextStatus);
        });
    }

    const initialStatus = await window.api.getLicenseStatus();
    renderBillingUi(initialStatus);
}


if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        initBillingAndLicenseUi();
    });
} else {
    initBillingAndLicenseUi();
}







// === SOS EDITOR ATUALIZACAO E TEMAS ===
(() => {
  const STORAGE_KEY = "sosEditorActiveTheme";
  const THEMES = {
    "padrao": "Padrão (Transparente)",
    "carvao-solido": "Carvão Sólido",
    "laranja": "Laranja",
    "preto": "Preto",
    "azul-marinho-claro": "Azul Marinho Claro"
  };

  function applyTheme(themeId) {
    const active = Object.prototype.hasOwnProperty.call(THEMES, themeId) ? themeId : "padrao";
    const root = document.documentElement;
    const body = document.body;

    if (active === "padrao") {
      root.removeAttribute("data-theme");
      if (body) body.removeAttribute("data-theme");
    } else {
      root.setAttribute("data-theme", active);
      if (body) body.setAttribute("data-theme", active);
    }

    if (active === "azul-marinho-claro") {
      [root, body].forEach((el) => {
        if (!el) return;
        el.style.setProperty("background-image", "none", "important");
        el.style.setProperty("background-color", "#284b7a", "important");
        el.style.setProperty("color", "#f4f8ff", "important");
        el.style.setProperty("backdrop-filter", "none", "important");
      });
    } else if (active === "preto") {
      [root, body].forEach((el) => {
        if (!el) return;
        el.style.setProperty("background-image", "none", "important");
        el.style.setProperty("background-color", "#07080a", "important");
        el.style.setProperty("color", "#f1f5f9", "important");
        el.style.setProperty("backdrop-filter", "none", "important");
      });
    } else if (active === "laranja") {
      [root, body].forEach((el) => {
        if (!el) return;
        el.style.setProperty("background-image", "none", "important");
        el.style.setProperty("background-color", "#e59858", "important");
        el.style.setProperty("color", "#1e140c", "important");
        el.style.setProperty("backdrop-filter", "none", "important");
      });
    } else if (active === "carvao-solido") {
      [root, body].forEach((el) => {
        if (!el) return;
        el.style.setProperty("background-image", "none", "important");
        el.style.setProperty("background-color", "#0e1116", "important");
        el.style.setProperty("color", "#e6edf3", "important");
        el.style.setProperty("backdrop-filter", "none", "important");
      });
    } else {
      [root, body].forEach((el) => {
        if (!el) return;
        el.style.removeProperty("background-image");
        el.style.removeProperty("background-color");
        el.style.removeProperty("color");
        el.style.removeProperty("backdrop-filter");
      });
    }

    try {
      localStorage.setItem(STORAGE_KEY, active);
    } catch (_) {}

    const btn = document.getElementById("themeToggleBtn");
    if (btn) {
      btn.setAttribute("data-active-theme", active);
      btn.title = "Tema ativo: " + THEMES[active];
    }

    document.querySelectorAll(".sos-theme-option").forEach((opt) => {
      const selected = opt.getAttribute("data-theme-value") === active;
      opt.classList.toggle("active", selected);
      const check = opt.querySelector(".sos-theme-check");
      if (check) check.textContent = selected ? "\u2713" : "";
    });
  }

  function initThemeUI() {
    let saved = "padrao";
    try {
      saved = localStorage.getItem(STORAGE_KEY) || "padrao";
    } catch (_) {}
    applyTheme(saved);

    const wrap = document.getElementById("sosThemeWrap");
    const btn = document.getElementById("themeToggleBtn");
    const menu = document.getElementById("sosThemeMenu");
    if (btn && menu && !btn.dataset.bound) {
      btn.dataset.bound = "1";
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        menu.classList.toggle("open");
      });
      menu.querySelectorAll(".sos-theme-option").forEach((opt) => {
        opt.addEventListener("click", (e) => {
          e.stopPropagation();
          applyTheme(opt.getAttribute("data-theme-value") || "padrao");
          menu.classList.remove("open");
        });
      });
      document.addEventListener("click", (e) => {
        if (wrap && !wrap.contains(e.target)) {
          menu.classList.remove("open");
        }
      });
    }
  }

  function initUpdateUI() {
    const openBtn = document.getElementById("checkUpdateBtn");
    const modal = document.getElementById("sosUpdateModal");
    const closeBtn = document.getElementById("sosUpdateCloseBtn");
    const okBtn = document.getElementById("sosUpdateOkBtn");
    const dlBtn = document.getElementById("sosUpdateDownloadBtn");
    const statusEl = document.getElementById("sosUpdateStatusText");

    if (!openBtn || !modal || !statusEl) return;

    const closeModal = () => modal.classList.remove("open");
    const openModal = (msg) => {
      if (msg) statusEl.textContent = msg;
      modal.classList.add("open");
    };

    if (closeBtn && !closeBtn.dataset.bound) {
      closeBtn.dataset.bound = "1";
      closeBtn.addEventListener("click", closeModal);
    }
    if (okBtn && !okBtn.dataset.bound) {
      okBtn.dataset.bound = "1";
      okBtn.addEventListener("click", closeModal);
    }
    if (!modal.dataset.bound) {
      modal.dataset.bound = "1";
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeModal();
      });
    }

    const api = window.electronAPI || window.api || null;
    const subscribeStatus = api && typeof api.onUpdaterStatus === "function"
      ? api.onUpdaterStatus.bind(api)
      : (api && typeof api.onUpdateStatus === "function" ? api.onUpdateStatus.bind(api) : null);
    if (subscribeStatus && !modal.dataset.statusBound) {
      modal.dataset.statusBound = "1";
      subscribeStatus((payload) => {
        const text = typeof payload === "string"
          ? payload
          : (payload && (payload.message || payload.status || payload.text)) || "Status de atualiza\u00e7\u00e3o atualizado.";
        statusEl.textContent = text;
        if (dlBtn && payload && (payload.updateAvailable || payload.state === "available" || /dispon\u00edvel|available/i.test(text))) {
          dlBtn.style.display = "inline-block";
        }
      });
    }

    if (dlBtn && !dlBtn.dataset.bound) {
      dlBtn.dataset.bound = "1";
      dlBtn.addEventListener("click", async () => {
        statusEl.textContent = "Baixando atualiza\u00e7\u00e3o...";
        try {
          if (api && typeof api.downloadUpdate === "function") {
            await api.downloadUpdate();
          } else if (api && typeof api.installUpdate === "function") {
            await api.installUpdate();
          }
        } catch (err) {
          statusEl.textContent = "Erro ao baixar: " + (err && err.message ? err.message : String(err));
        }
      });
    }

    if (!openBtn.dataset.bound) {
      openBtn.dataset.bound = "1";
      openBtn.addEventListener("click", async () => {
        if (dlBtn) dlBtn.style.display = "none";
        openModal("Verificando atualiza\u00e7\u00f5es no GitHub...");
        try {
          if (api && typeof api.checkForUpdate === "function") {
            const res = await api.checkForUpdate();
            if (res && typeof res === "string") statusEl.textContent = res;
            else if (res && res.message) statusEl.textContent = res.message;
            else if (!res && statusEl.textContent === "Verificando atualiza\u00e7\u00f5es no GitHub...") {
              statusEl.textContent = "Verifica??o conclu?da sem retorno no modo atual (gere o instalador .exe para testar o GitHub Releases).";
            }
          } else {
            statusEl.textContent = "API de atualiza\u00e7\u00e3o n\u00e3o exposta no preload.";
          }
        } catch (err) {
          statusEl.textContent = "Falha ao verificar: " + (err && err.message ? err.message : String(err));
        }
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      initThemeUI();
      initUpdateUI();
    }, { once: true });
  } else {
    initThemeUI();
    initUpdateUI();
  }
})();


(() => {
  if (window.__sosBiggerActionButtonsApplied) return;
  window.__sosBiggerActionButtonsApplied = true;
  function boostButtons() {
    const candidates = new Set();
    document.querySelectorAll("#sosTopControls button, #sosTopControls [role='button'], #themeToggleBtn, #checkUpdateBtn, #updateBtn").forEach((el) => {
      const txt = (el.textContent || "").toLowerCase();
      const id = (el.id || "").toLowerCase();
      if (id.includes("theme") || id.includes("update") || txt.includes("tema") || txt.includes("atualiz")) {
        candidates.add(el);
      }
    });
    candidates.forEach((btn) => {
      btn.style.setProperty("min-height", "36px", "important");
      btn.style.setProperty("padding", "8px 14px", "important");
      btn.style.setProperty("font-size", "13px", "important");
      btn.style.setProperty("line-height", "1.2", "important");
      btn.style.setProperty("border-radius", "8px", "important");
    });
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boostButtons, { once: true });
  } else {
    boostButtons();
  }
})();


(() => {
  if (window.__sosLiftUpdateThemeButtonsApplied) return;
  window.__sosLiftUpdateThemeButtonsApplied = true;
  function liftButtons() {
    document.querySelectorAll("#sosTopControls button, #sosTopControls [role='button'], #themeToggleBtn, #checkUpdateBtn, #updateBtn").forEach((el) => {
      const txt = (el.textContent || "").toLowerCase();
      const id = (el.id || "").toLowerCase();
      if (id.includes("theme") || id.includes("update") || txt.includes("tema") || txt.includes("atualiz")) {
        el.style.setProperty("transform", "translateY(-3px)", "important");
      }
    });
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", liftButtons, { once: true });
  } else {
    liftButtons();
  }
})();


// [SOS_COMPACT_PUB_DL_START]
(() => {
  function syncActionButtons() {
    const row = document.getElementById("outputActionsRow");
    const pub = document.getElementById("publishCutBtn");
    const dl = document.getElementById("downloadBtn");
    if (!pub || !dl) return;

    const targetRow = row || pub.parentElement;
    if (targetRow) {
      targetRow.style.setProperty("display", "flex", "important");
      targetRow.style.setProperty("flex-direction", "row", "important");
      targetRow.style.setProperty("align-items", "center", "important");
      targetRow.style.setProperty("justify-content", "center", "important");
      targetRow.style.setProperty("flex-wrap", "nowrap", "important");
      targetRow.style.setProperty("gap", "10px", "important");
      targetRow.style.setProperty("padding-left", "0px", "important");
      targetRow.style.setProperty("transform", "none", "important");
    }

    pub.style.setProperty("display", "inline-flex", "important");
    pub.style.setProperty("flex-direction", "row", "important");
    pub.style.setProperty("align-items", "center", "important");
    pub.style.setProperty("justify-content", "center", "important");
    pub.style.setProperty("width", "auto", "important");
    pub.style.setProperty("min-width", "unset", "important");
    pub.style.setProperty("max-width", "none", "important");
    pub.style.setProperty("height", "36px", "important");
    pub.style.setProperty("min-height", "36px", "important");
    pub.style.setProperty("padding", "0px 14px", "important");
    pub.style.setProperty("margin", "0px", "important");
    pub.style.setProperty("transform", "none", "important");
    pub.style.setProperty("font-size", "13px", "important");
    pub.style.setProperty("white-space", "nowrap", "important");
    pub.style.setProperty("box-sizing", "border-box", "important");

    dl.style.setProperty("display", "inline-flex", "important");
    dl.style.setProperty("flex-direction", "row", "important");
    dl.style.setProperty("align-items", "center", "important");
    dl.style.setProperty("justify-content", "center", "important");
    dl.style.setProperty("width", "auto", "important");
    dl.style.setProperty("min-width", "unset", "important");
    dl.style.setProperty("max-width", "none", "important");
    dl.style.setProperty("height", "36px", "important");
    dl.style.setProperty("min-height", "36px", "important");
    dl.style.setProperty("padding", "0px", "important");
    dl.style.setProperty("margin", "0px", "important");
    dl.style.setProperty("transform", "none", "important");
    dl.style.setProperty("font-size", "13px", "important");
    dl.style.setProperty("white-space", "nowrap", "important");
    dl.style.setProperty("box-sizing", "border-box", "important");

    const innerBtn = dl.querySelector("button");
    if (innerBtn) {
      innerBtn.style.setProperty("display", "inline-flex", "important");
      innerBtn.style.setProperty("align-items", "center", "important");
      innerBtn.style.setProperty("justify-content", "center", "important");
      innerBtn.style.setProperty("width", "100%", "important");
      innerBtn.style.setProperty("min-width", "unset", "important");
      innerBtn.style.setProperty("max-width", "none", "important");
      innerBtn.style.setProperty("height", "100%", "important");
      innerBtn.style.setProperty("min-height", "100%", "important");
      innerBtn.style.setProperty("padding", "0px 14px", "important");
      innerBtn.style.setProperty("margin", "0px", "important");
      innerBtn.style.setProperty("transform", "none", "important");
      innerBtn.style.setProperty("font-size", "13px", "important");
      innerBtn.style.setProperty("white-space", "nowrap", "important");
      innerBtn.style.setProperty("box-sizing", "border-box", "important");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", syncActionButtons, { once: true });
  } else {
    syncActionButtons();
  }

  window.addEventListener("load", syncActionButtons);
  window.addEventListener("resize", syncActionButtons);
  setInterval(syncActionButtons, 500);
})();
// [SOS_COMPACT_PUB_DL_END]