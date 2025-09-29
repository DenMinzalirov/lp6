import {UAParser} from "ua-parser-js";
import versionCompare from 'version-compare';

const parser = new UAParser();
const os = parser.getResult().os.name;
const osVersion = parseFloat(parser.getResult().os.version);
const browser = parser.getResult().browser.name;
const browserVersion = function (){
    const versionString = parser.getResult().browser.version;
    const versionParts = versionString.split('.');
    return `${versionParts[0]}.${versionParts[1]}`;
}
const webviewBrowsers = ["Chrome WebView", "Facebook", "Instagram"];
const isWebview = webviewBrowsers.includes(browser);

const maxClicks = 3;
let clickCounter = 0;
let installEventSent = false;


export {os, osVersion, browser, browserVersion, isWebview};

export function isEligibleEnvironmentForServiceWorker() {
    if(os === 'iOS' || os === 'MacOS') return false;
    return !isWebview;
}
export function sendCustomEvent(event) {
    fetch('/api/event/custom', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({event})
    }).catch(error => console.error('Error sending custom event:', error));
}
export async function sendInstallEvent() {
    if (installEventSent) return;

    try {
        const response = await fetch('/api/event/install', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                message: 'PWA installed',
                appid: appid,
                uuid: externalUserId,
            })
        });

        if (!response.ok) throw new Error('Network response was not ok');

        installEventSent = true;
    } catch (error) {
        console.error('There has been a problem with the fetch operation:', error);
    }
}
async function sendOneLinkRedirectEvent() {
    try {
        const response = await fetch('/api/event/onelink_redirect', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                message: 'Redirect to Onelink',
                appid: appid,
                uuid: externalUserId,
            })
        });

        if (!response.ok) throw new Error('Network response was not ok');
    } catch (error) {
        console.error('There has been a problem with the fetch operation:', error);
    }
}
export function redirectToIntent(intentUrl, delay = 100) {
    setTimeout(() => {
        let anchor = document.getElementById("_redirectAnchor") || document.createElement("a");
        anchor.id = "_redirectAnchor";
        anchor.style.display = "none";
        document.body.appendChild(anchor);
        anchor.href = intentUrl;
        anchor.click();
    }, delay);
}
function handleButtonClick(intentUrl, redirectUrl) {
    clickCounter++;
    if (clickCounter > maxClicks) {
        sendCustomEvent("User clicked button >3 times, force redirect");
        console.info('User clicked button >3 times, redirecting to:', redirectUrl);
        sendInstallEvent();
        window.location.href = redirectUrl;
    } else {
        sendCustomEvent("User clicked button, show redirect prompt");
        console.info('User clicked button, redirecting to intent:', intentUrl);
        redirectToIntent(intentUrl);
    }
}
function forceRedirectToOffer(redirectUrl) {
    sendCustomEvent("reject go to external browser, force redirect");
    sendInstallEvent();
    window.location.href = redirectUrl;
}
function showInstructionPopup() {
    const instructionPopup = document.getElementById("browser-instruction");

    document.getElementById("arrow-overlay").style.display = "block";
    instructionPopup.style.display = "flex";

    document.getElementById("reject-instruction").addEventListener("click", function () {
        forceRedirectToOffer('/launch');
    });
}
function getIntentUnsupportedList() {
    return [
        {os: 'Android', browser: ['Facebook'], version: '=488.0', osVersion: '*'},
        {os: 'iOS', browser: '*', version: '*', osVersion: '<17.3'},
    ];
}
function compareVersionsWithOperator(currentVersion, requiredVersion) {
    if (requiredVersion === '*') return true;

    const match = requiredVersion.match(/(<=?|>=?|=)([\d.]+)/);
    if (!match) return false;

    const operator = match[1];
    const targetVersion = match[2];

    const comparisonResult = versionCompare(currentVersion, targetVersion);

    switch (operator) {
        case '<':
            return comparisonResult === -1;
        case '<=':
            return comparisonResult <= 0;
        case '>':
            return comparisonResult === 1;
        case '>=':
            return comparisonResult >= 0;
        case '=':
            return comparisonResult === 0;
        default:
            return false;
    }
}
export function isIntentSupported() {
    if (!isWebview) return false;
    return true;
    const unsupportedList = getIntentUnsupportedList().filter(config => config.os === os);
    const currentConfig = {os, browser: browser, version: browserVersion(), osVersion};

    const result = unsupportedList.some(config => {
        const browserMatch = config.browser.includes('*') || config.browser.includes(currentConfig.browser);
        const versionMatch = config.version === '*' || compareVersionsWithOperator(currentConfig.version, config.version);
        const osVersionMatch = config.osVersion === '*' || compareVersionsWithOperator(currentConfig.osVersion, config.osVersion);


        return browserMatch && versionMatch && osVersionMatch;
    });

    return !result;
}
export function allowedToInteractInWebview() {
    const interactionMap = {
        iOS: {
            direct: true,
            onelink: true,
            landing: false,
        },
        Android: {
            direct: true,
            install: false,
        },
    };

    const redirectType = os === 'iOS' ? iosRedirectType : androidRedirectType;

    const osInteractions = interactionMap[os] || {};
    return osInteractions[redirectType] ?? false;
}
export function isIntentExcluded(redirectType) {
    const noIntentRedirectTypes = ["onelink"];
    return noIntentRedirectTypes.includes(redirectType);
}
function isInstructionNeeded(manuallyEnabled = false) {
    return manuallyEnabled;
}
export function onDOMContentLoaded(callback) {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', callback);
    } else {
        callback();
    }
}
export function setupInstallButton(installFunction) {
    const installButton = document.getElementById("install_button");
    if (!installButton) return;

    if (!installButton.hasAttribute('href')) {
        if (isEligibleEnvironmentForServiceWorker()) {
            installButton.addEventListener("click", installFunction);
        }
    } else if(os === 'iOS' && iosRedirectType === 'onelink'){
        installButton.addEventListener("click", sendOneLinkRedirectEvent);
    } else {
        installButton.addEventListener("click", sendInstallEvent);
    }
}
function setupWebviewEnvironment() {
    const installButton = document.getElementById("install_button");
    const spinWheelElement = document.getElementById("spin-button");
    const spinCenterWheelElement = document.getElementById("spin-center-button");
    const dropButtonElement = document.getElementById("drop-button");
    const scratchCards = document.querySelectorAll('.sc__wrapper');

    const currentPath = window.location.pathname;
    const searchParams = window.location.search;
    let baseUrl;

    if (currentPath.includes('/app/')) {
        baseUrl = `${window.location.hostname}${currentPath}${searchParams}`;
    } else if (searchParams.includes('bundle=')) {
        baseUrl = `${window.location.hostname}${searchParams}`;
    }

    const redirectUrl = `${baseUrl}&isRedirected=1&uuid=${externalUserId}&ts=${Date.now()}`;

    const intentUrl =
        os === "Android"
            ? `intent://navigate?url=${redirectUrl}#Intent;scheme=googlechrome;end;`
            : `x-safari-https://${redirectUrl}`;

    const redirectType = os === "iOS" ? iosRedirectType : androidRedirectType;
    const attachClickHandler = (button) => {
        if (button) {
            button.addEventListener("click", () => handleButtonClick(intentUrl, getLaunchUrl()));
        }
    };

    if (isInstructionNeeded()) {
        showInstructionPopup();
    }

    if (isIntentSupported() && !isIntentExcluded(redirectType)) {
        sendCustomEvent("Intent supported");
        installButton.removeAttribute("href");
        redirectToIntent(intentUrl);

        attachClickHandler(installButton);

        if (!allowedToInteractInWebview()) {
            [spinWheelElement, spinCenterWheelElement, dropButtonElement].forEach(element => {
                if (element) {
                    attachClickHandler(element);
                }
            });

            scratchCards.forEach(element => {
                element.style.pointerEvents = 'auto';

                element.addEventListener('touchstart', function(event) {
                    handleButtonClick(intentUrl, "/launch");
                });
            });
        }
    } else if(isIntentExcluded(redirectType)){
        if (os === "iOS" && iosRedirectType === "onelink") {
            let url = oneLinkUrl;

            url = url.replace(/&amp;/g, '&');

            if (fbclid) {
                url = new URL(url);
                url.searchParams.append('fbclid', fbclid);
            }

            installButton.href = url.toString();
        }

    } else {
        installButton.href = getLaunchUrl();
        installButton.addEventListener("click", sendInstallEvent);
    }
}
function initializeApp() {
    if (isWebview) {
        setupWebviewEnvironment();
    }
}
export function getLaunchUrl() {
    const { protocol, host } = window.location;

    return bundle ? `${protocol}//${host}/app/${bundle}/launch` : '/launch?uuid=' + externalUserId;
}

onDOMContentLoaded(initializeApp);