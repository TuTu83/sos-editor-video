const { autoUpdater } = require("electron-updater");
const { ipcMain, app } = require("electron");

function setupUpdater(getMainWindow) {
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = false;
  autoUpdater.allowDowngrade = false;
  if (!app.isPackaged) {
    autoUpdater.forceDevUpdateConfig = true;
  }

  const sendStatus = (payload) => {
    const win = getMainWindow && getMainWindow();
    if (win && !win.isDestroyed() && win.webContents) {
      win.webContents.send("updater:status", payload);
    }
  };

  autoUpdater.on("checking-for-update", () => {
    sendStatus({ state: "checking", message: "Verificando atualizações..." });
  });

  autoUpdater.on("update-available", (info) => {
    sendStatus({
      state: "available",
      version: info && info.version ? info.version : "",
      releaseNotes: info && info.releaseNotes ? info.releaseNotes : "",
      message: `Nova atualização disponível (v${info && info.version ? info.version : ""}).`
    });
  });

  autoUpdater.on("update-not-available", (info) => {
    sendStatus({
      state: "not-available",
      version: info && info.version ? info.version : "",
      message: "Você já está na versão mais recente."
    });
  });

  autoUpdater.on("download-progress", (progress) => {
    sendStatus({
      state: "downloading",
      percent: progress ? Math.round(progress.percent || 0) : 0,
      transferred: progress ? progress.transferred || 0 : 0,
      total: progress ? progress.total || 0 : 0,
      message: `Baixando atualização... ${progress ? Math.round(progress.percent || 0) : 0}%`
    });
  });

  autoUpdater.on("update-downloaded", (info) => {
    sendStatus({
      state: "downloaded",
      version: info && info.version ? info.version : "",
      message: "Download concluído. Pronto para instalar."
    });
  });

  autoUpdater.on("error", (err) => {
    const msg = err && err.message ? err.message : "Erro ao verificar ou baixar atualização.";
    sendStatus({
      state: "error",
      message: !app.isPackaged ? `Modo dev: ${msg}` : msg
    });
  });

  ipcMain.handle("updater:check", async () => {
    try {
      const res = await autoUpdater.checkForUpdates();
      if (!res && !app.isPackaged) {
        sendStatus({
          state: "error",
          message: "Modo de desenvolvimento sem dev-app-update.yml ou repositório configurado. Gere o build (.exe) para testar a atualização real."
        });
      }
      return res;
    } catch (err) {
      sendStatus({
        state: "error",
        message: err && err.message ? err.message : "Falha ao consultar servidor de atualização."
      });
      return null;
    }
  });

  ipcMain.handle("updater:download", async () => {
    try {
      return await autoUpdater.downloadUpdate();
    } catch (err) {
      sendStatus({
        state: "error",
        message: err && err.message ? err.message : "Falha ao baixar o pacote de atualização."
      });
      return null;
    }
  });

  ipcMain.handle("updater:install", () => {
    setImmediate(() => {
      autoUpdater.quitAndInstall(false, true);
    });
    return true;
  });
}

module.exports = { setupUpdater };
