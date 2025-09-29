import {
    allowedToInteractInWebview,
    isEligibleEnvironmentForServiceWorker,
    isIntentExcluded, isIntentSupported,
    isWebview, onDOMContentLoaded,
    sendInstallEvent, getLaunchUrl, setupInstallButton,
} from 'app';
class ChickenRoadGame {
    constructor() {
        this.game = document.getElementById("game"),
        this.char = document.getElementById("game-char"),
        this.field = document.getElementById("game-field"),
        this.sectors = document.querySelectorAll(".game__sector"),
        this.spinButton = document.getElementById("spin-button"),
        this.cashButton = document.getElementById("cash-btn"),
        this.modal = document.getElementById("modal"),
        this.controls = document.getElementById("game-controls"),
        this.balance = document.getElementById("balance"),
        this.modalBalance = document.getElementById("modal-balance"),
        this.modalMultiplier = document.getElementById("modal-multiplier"),
        this.effectsContainer = document.getElementById("effects"),
        this.effectsImage = document.getElementById("effects-image"),
        this.rate = document.getElementById("rate").dataset.rate,
        this.multipliers = document.getElementById("rate").dataset.multipliers,
        this.sectorWidth = this.sectors[0].offsetWidth,
        this.charMoves = 0,
        this.currentStep = 0,
        this.firstStepIndex = 1,
        this.lastStepIndex = 7,
        this.stepTime = 700,
        this.spaceScrolled = window.innerWidth,
        this.isDesktop = window.innerWidth > 768

        if (winType !== 'multiplier') {
            document.querySelector('.game-controls__block.is--first').style.display = 'none';
        }
    }
    initGame(allowToPlay = true) {
        this.showNextSector(this.currentStep),
        window.addEventListener("placementOpenModal", () => {
            this.showModal()
        }
        ),
        this.spinButton.addEventListener("click", () => {
            if(allowToPlay) {
                this.initSpin()
            }
        }
        ),
        this.cashButton.addEventListener("click", () => {
            this.showEffects(),
            this.triggerShowModal(),
            this.disableControls(1e4)
        }
        )
    }
    initSpin() {
        window.isMobile && window.pushPlacement && !window.firstClick && 0 === this.currentStep ? window.dispatchEvent(new CustomEvent("placementFirstClick",{
            detail: [this.spin.bind(this)]
        })) : this.spin()
    }
    spin() {
        this.currentStep += 1,
        this.isDesktop && (this.currentStep === this.firstStepIndex || this.currentStep === this.lastStepIndex || this.spaceScrolled > this.field.offsetWidth) && (this.charMoves += 1),
        this.moveChar(this.currentStep),
        this.moveField(this.currentStep),
        this.disableControls(this.stepTime),
        setTimeout( () => {
            this.showNextSector(this.currentStep),
            this.showActiveSector(this.currentStep),
            this.showActiveSector(this.currentStep),
            this.showFinishedSector(this.currentStep),
            this.updateBalance(this.currentStep),
            this.updateMultiplier(this.currentStep)
        }
        , this.stepTime / 2),
        this.currentStep === this.firstStepIndex && this.setControlPanelActivated(),
        this.currentStep === this.lastStepIndex && (this.showEffects(1e3),
        this.triggerShowModal(1e3),
        this.disableControls(1e4))
    }
    showNextSector(t) {
        const e = this.sectors[t];
        e && e.classList.add("is--next")
    }
    showActiveSector(t) {
        const e = this.sectors[t - 1];
        e && (e.classList.add("is--active"),
        e.classList.remove("is--next"))
    }
    showFinishedSector(t) {
        const e = this.sectors[t - 2];
        e && (e.classList.add("is--finished"),
        e.classList.remove("is--next"),
        e.classList.remove("is--active"))
    }
    moveField(t) {
        const e = this.sectorWidth * (t - this.charMoves);
        this.field.style.transform = `translateX(-${e}px)`,
        this.spaceScrolled += e
    }
    moveChar(t) {
        if (this.char.classList.add("is--active"),
        this.isDesktop && (1 === t || 7 === t || this.spaceScrolled > this.field.offsetWidth)) {
            const t = this.sectorWidth * this.charMoves;
            this.char.style.transform = `translateX(${t}px)`
        }
        setTimeout( () => {
            this.char.classList.remove("is--active")
        }
        , this.stepTime)
    }
    setControlPanelActivated() {
        this.controls.classList.add("is--active")
    }
    updateBalance(t) {
        if(winType === 'multiplier') {
            this.updateMultiplierBalance(t);
        } else {
            this.updateTextBalance(t);
        }

        // const e = this.multipliers.split(",")
        //   , s = (this.rate * e[t - 1]).toFixed(0);
        // this.balance.innerText = s,
        // this.modalBalance.innerText = s
    }

    updateMultiplierBalance(t) {
        const e = this.multipliers.split(",")
            , s = (this.rate * e[t - 1]).toFixed(0);
        this.balance.innerText = s,
            this.modalBalance.innerText = s
    }

    updateTextBalance(t) {
        const e = this.multipliers.split(",")
        const s = e[t - 1];

        this.balance.innerText = s,
            this.modalBalance.innerText = s
    }

    updateMultiplier(t) {
        const e = this.multipliers.split(",");
        this.modalMultiplier.innerText = e[t - 1]
    }
    disableControls(t) {
        this.spinButton.setAttribute("disabled", ""),
        t && setTimeout( () => {
            this.spinButton.removeAttribute("disabled")
        }
        , t)
    }
    showEffects(t=0, e=1500) {
        this.effectsContainer.classList.add("visible"),
        setTimeout( () => {
            const t = document.createElement("div");
            t.style.backgroundImage = `url(${this.effectsImage.src})`,
            t.classList.add("effects__block"),
            this.effectsContainer.appendChild(t),
            setTimeout( () => {
                this.effectsContainer.classList.remove("visible"),
                this.effectsContainer.classList.add("hidden")
            }
            , e)
        }
        , t)
    }
    showModal() {
        document.body.classList.add("is--modal-open"),
        this.modal.classList.add("is--active")
    }
    triggerShowModal(t=0) {
        setTimeout( () => {
            window.dispatchEvent(new Event("placementOpenModal"))
        }
        , t)
    }
}

let progressInterval = null;
const progressLine = document.querySelector('.loader__progress-line');
const loader = document.querySelector('.loader');

let deferredPrompt;
const installButton = document.getElementById("install_button");

let appInstalled = false;

if (isEligibleEnvironmentForServiceWorker()) {

    window.addEventListener("beforeinstallprompt", e => {
        e.preventDefault();
        deferredPrompt = e;
    });
    window.addEventListener("appinstalled", evt => {
        if(appInstalled) return;
        appInstalled = true;

        var spanElement = document.querySelector('#win-button-modal span');

        installButton.disabled = true;
        sendInstallEvent();

        // if (!document.cookie.includes('isInstalled=1')) {
        //     document.cookie = 'isInstalled=1; max-age=' + 60 * 60 * 24 * 365;
        // }

        spanElement.textContent = '';

        setTimeout(() => {
            // const openButton = document.getElementById('install_button');
            // const buttonText = openButton.querySelector("span");
            // buttonText.innerHTML = "Open";

            if (spanElement) {
                spanElement.textContent = 'Open';
            }

            installButton.addEventListener("click", () => {
                const launchUrl = getLaunchUrl();
                window.open(launchUrl, '_blank');
            });
        }, 8000);
    });

    // if ('serviceWorker' in navigator) {
    //     navigator.serviceWorker.register('/app/' + bundle + '/service-worker.js', {
    //         scope: `/app/` + bundle + `/`}
    //     )
    //         .then(() => {
    //             installButton.disabled = false;

    //         })
    //         .catch(err => {
    //             console.error("Service Worker registration failed:", err);
    //         });
    // }
}

function install() {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    installButton.disabled = true;

    deferredPrompt.userChoice.then(choiceResult => {
        installButton.disabled = false;
        if (choiceResult.outcome === "accepted") {
            // const openButton = document.getElementById('install_button');
            // const buttonText = openButton.querySelector("span");
            // buttonText.innerHTML = "";
            //
            // const spinner = document.getElementById("spinner");
            // spinner.style.display = "flex";
            //
            //
            // setTimeout(() => {
            //     spinner.style.display = "none";
            // }, 8000);

            const installLoader = document.getElementById("install-loader");
            installLoader.style.display = "flex";

            setTimeout(() => {
                installLoader.style.display = "none";
            }, 8000);

            console.log('User accepted the install prompt');
            window.dispatchEvent(new Event("appinstalled"));

        } else {
            console.log('User dismissed the install prompt');
        }
        deferredPrompt = null;
    }).catch(error => {
        alert('Error during installation:', error);
    });
}

function increaseLoaderProgress() {
    let width = 0;
    progressInterval = setInterval(() => {
        if (width >= 99) {
            progressLine.style.width = '100%';
        } else {
            width += 2;
            progressLine.style.width = width + '%';
        }
    }, 1000);
}

increaseLoaderProgress();

function addLoadedClass() {
    loader.classList.add('is--loaded');
}

function setLoaderProgressTo100() {
    setTimeout(() => {
        progressLine.style.width = '100%';
        clearInterval(progressInterval);
        setTimeout(() => {
            addLoadedClass();
        }, 800)
    }, 600)
}

window.addEventListener('load', setLoaderProgressTo100);

onDOMContentLoaded(() => {
    const slotMachineContainer = document.getElementById('slot');

    if (!isWebview ||
        (isWebview && allowedToInteractInWebview()) ||
        (isWebview && isIntentExcluded())
        || (isWebview && !isIntentSupported())) {
        (new ChickenRoadGame).initGame()
    } else {
        (new ChickenRoadGame).initGame(false)
    }


    setupInstallButton(install);

});
