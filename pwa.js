
(() => {
  const installButton = document.getElementById("installAppBtn");
  let deferredInstallPrompt = null;

  // Register service worker
  if (
    "serviceWorker" in navigator &&
    (location.protocol === "https:" || location.hostname === "localhost")
  ) {
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("./service-worker.js")
        .catch(error => {
          console.error("Service worker registration failed:", error);
        });
    });
  }

  // Detect when the app can be installed
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();

    deferredInstallPrompt = event;

    if (installButton) {
      installButton.hidden = false;
    }
  });

  // Install button
  if (installButton) {
    installButton.addEventListener("click", async () => {

      if (!deferredInstallPrompt) {
        const isAppleMobile = /iphone|ipad|ipod/i.test(
          navigator.userAgent
        );

        if (isAppleMobile) {
          alert(
            'To install: tap the Share button in Safari, then choose "Add to Home Screen".'
          );
        } else {
          alert(
            'Use your browser menu and choose "Install app" or "Add to Home screen" if available.'
          );
        }

        return;
      }

      deferredInstallPrompt.prompt();

      await deferredInstallPrompt.userChoice;

      deferredInstallPrompt = null;
      installButton.hidden = true;
    });
  }

  // Detect successful installation
  window.addEventListener("appinstalled", () => {
    if (installButton) {
      installButton.hidden = true;
    }

    deferredInstallPrompt = null;
  });

  function updateTodayDate() {
    const dateElement = document.getElementById("currentDate");

    if (!dateElement) {
        console.error("Today date element not found!");
        return;
    }

    const today = new Date();

    dateElement.textContent = today.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric"
    });
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", updateTodayDate);
} else {
    updateTodayDate();
}



})();
