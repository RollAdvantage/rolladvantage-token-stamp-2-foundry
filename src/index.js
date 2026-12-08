// Token Stamp 2 for Foundry VTT - RollAdvantage.com
// Foundry VTT v13+ (ApplicationV2) implementation.

const MODULE_ID = "rolladvantage-token-stamp-2-foundry";
const SAVE_PATH_KEY = "token-save-path";
const RA_ORIGIN = "https://rolladvantage.com";
const IFRAME_URL = "https://rolladvantage.com/tokenstamp/foundrywrapper/";
const APP_ID = "ra-ts2-app";
const BUTTON_CLASS = "ra-ts2-open-button";

const FP = () => foundry.applications.apps.FilePicker.implementation;
const getSavePath = () => game.settings.get(MODULE_ID, SAVE_PATH_KEY);

async function createDirectory() {
	if (!game.user.can("FILES_BROWSE") || !game.user.can("FILES_UPLOAD")) return;
	const path = getSavePath();
	try {
		await FP().createDirectory("data", path, {});
	} catch (err) {
		const msg = String(err?.message ?? err);
		if (!/exist/i.test(msg)) console.error(`${MODULE_ID} | Could not create ${path}:`, err);
	}
}

function dataUrlToFile(dataUrl, filename) {
	const bin = atob(dataUrl.split(",")[1]);
	const bytes = new Uint8Array(bin.length);
	for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
	return new File([bytes], filename, { type: "image/png" });
}

class TokenStampWrapper extends foundry.applications.api.ApplicationV2 {
	static DEFAULT_OPTIONS = {
		id: APP_ID,
		classes: ["ra-ts2-wrapper"],
		window: { title: "Token Stamp 2 - RollAdvantage.com", resizable: false },
		position: { width: 841, height: 678 }
	};

	/** @param {HTMLElement} target  The <file-picker> element that receives the image path. */
	constructor(target, options = {}) {
		super(options);
		this.target = target;
		this.sourceRegistered = false;
		this._onMessage = this._onMessage.bind(this);
	}

	async _renderHTML() {
		return `<div id="ra-ts2-app-window">
			<iframe id="ra-ts2-iframe" scrolling="no" src="${IFRAME_URL}" width="100%" height="100%"></iframe>
		</div>`;
	}

	_replaceHTML(result, content) {
		content.innerHTML = result;
	}

	async _onFirstRender(context, options) {
		await super._onFirstRender(context, options);
		window.addEventListener("message", this._onMessage, false);
		this._handshake();
	}

	/** Keep sending "registerSource" until the RollAdvantage iframe answers. */
	_handshake() {
		if (!this.rendered) return;
		const frame = this.element.querySelector("#ra-ts2-iframe")?.contentWindow;
		if (!frame) return;
		if (this.sourceRegistered) {
			console.log("Token Stamp Connected - Source Registered");
			frame.postMessage({ action: "uploadPermission", uploadPermission: game.user.can("FILES_UPLOAD") }, "*");
			return;
		}
		frame.postMessage({ action: "registerSource" }, "*");
		setTimeout(() => this._handshake(), 500);
	}

	_setTarget(path) {
		if (!this.target?.isConnected) {
			ui.notifications.warn(`Token Stamp: the token window was closed. Image saved to ${path}`);
			return;
		}
		this.target.value = path;
		this.target.dispatchEvent(new Event("change", { bubbles: true }));
	}

	async _onMessage(event) {
		if (event.origin !== RA_ORIGIN) return;
		const data = event.data ?? {};
		switch (data.action) {
			case "sourceRegistered":
				this.sourceRegistered = true;
				break;
			case "importToken": {
				const name = `${data.tokenName || "token"}-${Date.now().toString(36).slice(-6)}.png`;
				const file = dataUrlToFile(data.stampData, name);
				await createDirectory();
				const res = await FP().upload("data", getSavePath(), file, {}, { notify: true });
				if (res?.path) {
					this._setTarget(res.path);
					this.close();
				}
				break;
			}
			case "importTokenUrl":
				this._setTarget(data.tokenUrl);
				this.close();
				break;
		}
	}

	_onClose(options) {
		window.removeEventListener("message", this._onMessage, false);
		super._onClose(options);
	}
}

/** Add the Token Stamp button next to the token image field. */
function injectButton(app, html) {
	const root = html instanceof HTMLElement ? html : html?.[0];
	if (!root) return;
	const picker = root.querySelector('file-picker[name="texture.src"]');
	if (!picker || picker.parentElement.querySelector(`.${BUTTON_CLASS}`)) return;

	const button = document.createElement("button");
	button.type = "button";
	button.className = BUTTON_CLASS;
	button.dataset.tooltip = "Create Token with Token Stamp 2";
	button.tabIndex = -1;
	button.innerHTML = `<img src="modules/${MODULE_ID}/assets/icon.png" alt="Token Stamp">`;
	button.addEventListener("click", event => {
		event.preventDefault();
		const existing = foundry.applications.instances.get(APP_ID);
		if (existing) return existing.bringToFront();
		const stamp = new TokenStampWrapper(picker);
		stamp.render({ force: true });

		// Close Token Stamp when the token configuration window closes.
		const hookName = `close${app.constructor.name}`;
		const hookId = Hooks.on(hookName, closed => {
			if (closed !== app) return;
			Hooks.off(hookName, hookId);
			if (stamp.rendered) stamp.close();
		});
	});
	picker.insertAdjacentElement("afterend", button);
}

Hooks.once("init", () => {
	game.settings.register(MODULE_ID, SAVE_PATH_KEY, {
		name: "Token Stamp 2 Save Path",
		hint: "The path tokens are saved to when imported to Foundry.",
		scope: "world",
		config: true,
		type: String,
		default: `worlds/${game.world?.id ?? "shared"}/rolladvantage`,
		onChange: () => createDirectory()
	});
});

Hooks.once("ready", () => createDirectory());
Hooks.on("renderTokenConfig", injectButton);
Hooks.on("renderPrototypeTokenConfig", injectButton);
