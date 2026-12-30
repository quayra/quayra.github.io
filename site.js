// The demos and the Dock of the website. They follow the program: sizes from ui/components/dock_icon.slint and
// dock_window.slint, texts from src/features/system_commands, the calculator from src/features/calculator.
// tests/website.mjs checks the parts without a page.

/* Launcher */

const APPS = [
  "File Explorer", "Microsoft Edge", "Terminal", "Notepad", "Calculator", "Paint", "Snipping Tool",
  "Camera", "Character Map", "Clock", "Command Prompt", "Control Panel", "Disk Cleanup", "Live captions",
  "Magnifier", "Media Player", "Microsoft Store", "Narrator", "On-Screen Keyboard", "Remote Desktop",
  "Services", "Settings", "Sound Recorder", "Sticky Notes", "System Information", "Voice access",
  "Weather", "Windows Security",
];

// Title, subtitle, keywords, and whether it needs a second Enter.
const COMMANDS = [
  ["Clipboard history", "Find and paste something you copied", "copy paste"],
  ["Search files", "Find files and folders by name", "find file folder document"],
  ["Quayra settings", "Appearance, wallpaper, Dock, top bar, and Start", "preferences options configuration dock bar theme wallpaper startup"],
  ["Lock", "Your apps keep running", "lock screen workstation"],
  ["Sleep", "Save power and keep apps open", "suspend standby", true],
  ["Restart Windows", "Close all apps and restart the PC", "reboot", true],
  ["Switch between light and dark mode", "Change how Quayra looks", "theme appearance dark mode light mode"],
  ["Reload configuration", "Read config.toml and the app list again", "refresh"],
  ["Quit Quayra", "Brings the Windows taskbar back", "exit close quayra", true],
  ["Move window to left half", "Fill the left half of the screen with the active window", "left half snap left"],
  ["Move window to right half", "Fill the right half of the screen with the active window", "right half snap right"],
  ["Move window to top half", "Fill the top half of the screen with the active window", "top half snap top"],
  ["Move window to bottom half", "Fill the bottom half of the screen with the active window", "bottom half snap bottom"],
  ["Maximize window", "Fill the screen with the active window", "full screen"],
  ["Center window", "Move the active window to the center of the screen", "middle"],
  ["Restore window", "Return to the size before maximizing", "unmaximize"],
  ["Open configuration file", "For shortcuts, quicklinks, and snippets", "edit config toml quicklink snippet"],
  ["Clear clipboard history", "Delete all saved text, images, and file paths", "delete clipboard", true],
  ["Quick controls", "Wi-Fi, Bluetooth, volume, brightness, and media", "wifi bluetooth volume brightness media"],
  ["Notifications", "Messages from your apps", "messages alerts"],
  ["Calendar", "Weather, prayer times, and agenda", "weather prayer times agenda date"],
  ["Tray icons", "Apps running in the background", "background apps"],
  ["Shelf", "Files you parked on the top bar", "files"],
  ["System menu", "Lock, sleep, restart, shut down, and sign out", "power shut down sign out log off"],
];

// Windows that would be open, with the place of their app in APPS.
const WINDOWS = [["Holiday plan - Notepad", 3], ["Ferry timetable - Microsoft Edge", 1], ["Downloads", 0]]
  .map(([title, icon]) => ({ title, subtitle: APPS[icon], kind: "Open window", icon }));

// Every row with its place in img/launcher-icons.webp, 14 in a line; the commands start on the third.
const ROWS = [
  ...APPS.map((title, icon) => ({ title, subtitle: "App", kind: "App", icon })),
  ...COMMANDS.map(([title, subtitle, keywords, confirms], index) =>
    ({ title, subtitle, keywords, confirms, kind: "Command", icon: 28 + index })),
];

/** The result as text, or null if this is not a calculation. */
export function calculate(text) {
  const tokens = text.toLowerCase().match(/\d+\.?\d*|\.\d+|[a-z_]\w*|\S/g) ?? [];
  let at = 0;
  let operations = 0;
  const fail = () => { throw new SyntaxError(text); };
  const chain = (next, steps) => () => {
    let value = next();
    while (Object.hasOwn(steps, tokens[at])) {
      operations += 1;
      value = steps[tokens[at++]](value, next());
    }
    return value;
  };
  const inBrackets = () => {
    if (tokens[at++] !== "(") fail();
    const value = sum();
    if (tokens[at++] !== ")") fail();
    return value;
  };
  const unary = () => {
    const token = tokens[at];
    if (token === "(") return inBrackets();
    at += 1;
    if (token === "+") return unary();
    if (token === "-") return -unary();
    if (token === "pi") return Math.PI;
    if (token === "sqrt" || token === "abs") {
      operations += 1;
      return Math[token](inBrackets());
    }
    return /^[\d.]/.test(token) && token !== "." ? Number(token) : fail();
  };
  const power = () => {
    const base = unary();
    if (tokens[at] !== "^") return base;
    at += 1;
    operations += 1;
    return base ** power();
  };
  const product = chain(power, { "*": (a, b) => a * b, "/": (a, b) => (b ? a / b : NaN), "%": (a, b) => a % b });
  const sum = chain(product, { "+": (a, b) => a + b, "-": (a, b) => a - b });
  try {
    const value = sum();
    if (at !== tokens.length || !operations || !Number.isFinite(value)) return null;
    if (Math.abs(value) >= 1e15) return BigInt(Math.round(value)).toString();
    // Ten decimals at most, without zeros at the end.
    return value.toFixed(10).replace(/\.?0+$/, "").replace(/^-0$/, "0");
  } catch {
    return null;
  }
}

/** How well a word fits a title: its letters in order, close together, and best from the start of a word. */
function fit(word, title) {
  let best = -Infinity;
  for (let start = title.indexOf(word[0]); start >= 0; start = title.indexOf(word[0], start + 1)) {
    let end = start;
    for (const letter of word.slice(1)) {
      end = title.indexOf(letter, end + 1);
      if (end < 0) return best;
    }
    const isWordStart = start === 0 || " -".includes(title[start - 1]);
    best = Math.max(best, (isWordStart ? 100 : 60) - (end - start + 1 - word.length));
  }
  return best;
}

/** What the launcher shows for this text, the best first. */
export function search(text, limit = 8) {
  const query = text.trim();
  if (!query) return ROWS.slice(APPS.length, APPS.length + limit);
  const words = query.toLowerCase().split(/\s+/);
  const rows = [];
  const result = calculate(query);
  if (result !== null) {
    rows.push({ title: `= ${result}`, subtitle: `${query} (press Enter to copy)`, kind: "Calculator", icon: 52, result });
  }
  if (words[0] === "gh") {
    const rest = query.slice(2).trim();
    rows.push({ title: rest ? `GitHub: ${rest}` : "GitHub", subtitle: "Open in browser", kind: "Link", icon: 53 });
  }
  const scored = ROWS.map((row) => {
    const title = row.title.toLowerCase();
    const inTitle = Math.min(...words.map((word) => fit(word, title)));
    const keywords = row.keywords?.split(" ") ?? [];
    const isKeyword = words.every((word) => keywords.some((keyword) => keyword.startsWith(word)));
    return { row, score: Math.max(inTitle, isKeyword ? 80 : -Infinity) };
  }).filter(({ score }) => score > -Infinity);
  // A window is found by the beginnings of words in its title and in the name of its app.
  if (query.length >= 2) {
    for (const row of WINDOWS) {
      const text = `${row.title} ${row.subtitle}`.toLowerCase();
      if (words.every((word) => text.split(/[^\p{L}\p{N}]+/u).some((part) => part.startsWith(word)))) {
        scored.push({ row, score: Math.min(...words.map((word) => fit(word, text))) });
      }
    }
  }
  scored.sort((a, b) => b.score - a.score || a.row.title.length - b.row.title.length || a.row.title.localeCompare(b.row.title));
  return [...rows, ...scored.map(({ row }) => row)].slice(0, limit);
}

/* Configuration */

/** A TOML string. JSON has the same escapes, except that it leaves U+007F alone. */
const quoted = (text) => JSON.stringify(text).replaceAll("\u007f", "\\u007F");
const decimal = (text) => (Number.isInteger(Number(text)) ? Number(text).toFixed(1) : String(Number(text)));

/** Lines for config.toml. */
export function configLines(kind, values) {
  switch (kind) {
    case "quicklink":
      return `[[quicklinks]]\nname = ${quoted(values.name)}\nkeyword = ${quoted(values.keyword)}\nurl = ${quoted(values.url)}`;
    case "snippet":
      return `[[snippets]]\nname = ${quoted(values.name)}\nkeyword = ${quoted(values.keyword)}\ntext = ${quoted(values.text)}`;
    case "folders": {
      const folders = values.folders.split("\n").map((line) => line.trim()).filter(Boolean);
      return `folders = [${folders.map(quoted).join(", ")}]`;
    }
    case "city":
      return `city = ${quoted(values.city)}\nlatitude = ${decimal(values.latitude)}\nlongitude = ${decimal(values.longitude)}`;
  }
}

/* Dock */

/** The size of every place in the Dock for a pointer at `x` from the middle of the Dock. */
export function dockSizes(count, box, enlarged, x, zoom, behindLine = 2) {
  const rest = 32 + count * (box + 4) + (count - 1) * 3 + 13;
  const growth = (enlarged - box) * 2.5 * zoom;
  const pointer = rest / 2 + x * (rest / (rest + growth));
  const sizes = Array.from({ length: count }, (_, index) => {
    // The last places stand behind a line.
    const center = 18 + index * (box + 7) + box / 2 + (index >= count - behindLine ? 13 : 0);
    const closeness = Math.cos(Math.min(1, Math.abs(pointer - center) / ((box + 7) * 2.5)) * Math.PI / 2);
    return box + (enlarged - box) * zoom * closeness ** 2;
  });
  return { sizes, strip: rest + growth - 16, height: box + 14 };
}

/* The page */

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function make(tag, properties = {}, ...children) {
  const element = Object.assign(document.createElement(tag), properties);
  element.append(...children);
  return element;
}

const isStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = globalThis.document?.documentElement;
const isDark = () => root.dataset.theme !== "light";

/** The dark or the light look, for the page and the windows of Quayra on it. */
function setTheme(theme) {
  root.dataset.theme = theme;
  // The dark picture is in the page, and the light one beside it.
  $$("source[media]").forEach((source) => { source.media = theme === "light" ? "all" : "not all"; });
  dispatchEvent(new Event("themechange"));
}

async function copy(text, button) {
  const label = button.textContent;
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = "Copied";
  } catch {
    button.textContent = "Select the text and press Ctrl+C";
  }
  setTimeout(() => { button.textContent = label; }, 1800);
}

function addCopyButtons() {
  for (const code of $$("pre > code")) {
    const button = make("button", { type: "button", className: "copy", textContent: "Copy" });
    button.addEventListener("click", () => copy(code.textContent, button));
    const frame = make("div", { className: "code" });
    code.parentElement.replaceWith(frame);
    frame.append(code.parentElement, button);
  }
}

function followReading() {
  const links = new Map($$(".docs > nav a").map((link) => [link.hash.slice(1), link]));
  const watcher = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      links.forEach((link) => link.removeAttribute("aria-current"));
      links.get(target.id)?.setAttribute("aria-current", "true");
    }
  }, { rootMargin: "-15% 0px -70% 0px" });
  $$("main section[id]").forEach((section) => watcher.observe(section));
}

/** A picture with places in it. The list below the picture becomes a row of buttons and one text. */
function explorer(demo) {
  const stage = $(".stage", demo);
  const list = $("dl", demo);
  const entries = $$("dl > div", demo);
  const buttons = make("div", { className: "choices" });
  const spot = make("div", { className: "spot" });
  const panel = make("img", { className: "panel window", alt: "" });
  let current;
  stage.append(spot, panel);
  list.before(buttons);
  list.setAttribute("aria-live", "polite");

  // The picture is 1040 wide in the units of Quayra; the positions are what its windows reported.
  const place = (element, [x, y, width, height]) => {
    const [full, tall] = stage.dataset.size.split(" ").map(Number);
    element.style.cssText = `left:${x / full * 100}%;top:${y / tall * 100}%;width:${width / full * 100}%;height:${height / tall * 100}%`;
  };
  const numbers = (text) => text.split(" ").map(Number);

  function show(entry) {
    current = entry;
    entries.forEach((other) => {
      other.hidden = other !== entry;
      other.button.setAttribute("aria-pressed", other === entry);
    });
    place(spot, numbers(entry.dataset.spot));
    const { panel: name, at } = entry.dataset;
    demo.classList.toggle("has-panel", Boolean(name));
    if (name) {
      place(panel, numbers(at));
      panel.src = `img/${name}-${isDark() ? "dark" : "light"}.webp`;
      panel.alt = entry.dataset.alt;
    }
    stage.style.setProperty("--backdrop", `url("img/dock-stage-${isDark() ? "dark" : "light"}.webp")`);
    $$(".inner", stage).forEach((area) => { area.hidden = area.dataset.inside !== name; });
  }

  for (const entry of entries) {
    entry.button = make("button", { type: "button", textContent: $("dt", entry).textContent });
    entry.button.addEventListener("click", () => show(entry));
    buttons.append(entry.button);
    // The same with the mouse, in the picture itself. The buttons are there for everyone else.
    for (const [area, inside] of [[entry.dataset.spot], [entry.dataset.also], [entry.dataset.inside, "controls"]]) {
      if (!area) continue;
      const target = make("span", { className: inside ? "area inner" : "area", title: $("dt", entry).textContent });
      if (inside) target.dataset.inside = inside;
      place(target, numbers(area));
      target.addEventListener("click", () => show(entry));
      // Several entries can share one item of the bar; the first one answers there.
      if (inside || !entries.some((other) => other !== entry && other.button && other.dataset.spot === entry.dataset.spot)) stage.append(target);
    }
  }
  addEventListener("themechange", () => show(current));
  demo.classList.add("is-live");
  show(entries[0]);
}

function launcher(root) {
  const input = $("input", root);
  const list = $("ul", root);
  const status = $("output", root);
  let rows = [];
  let chosen = 0;
  let asked = null;

  function draw() {
    list.replaceChildren(...rows.map((row, index) => {
      const icon = make("span", { className: "icon" });
      icon.style.backgroundPosition = `${(row.icon % 14) / 13 * 100}% ${Math.floor(row.icon / 14) / 3 * 100}%`;
      const item = make("li", { id: `result-${index}`, role: "option" },
        icon,
        make("span", { className: "names" },
          make("b", { textContent: row.title }),
          make("small", { textContent: asked === row ? "Press Enter again to confirm, or Esc to cancel" : row.subtitle })),
        make("small", { textContent: row.kind }));
      item.setAttribute("aria-selected", index === chosen);
      item.addEventListener("click", () => { chosen = index; run(); input.focus({ preventScroll: true }); });
      return item;
    }));
    if (rows.length) input.setAttribute("aria-activedescendant", `result-${chosen}`);
    else input.removeAttribute("aria-activedescendant");
  }

  function update() {
    rows = search(input.value);
    chosen = 0;
    asked = null;
    status.textContent = rows.length ? "" : "No results. Try another word, or a calculation such as 125 * 48.";
    draw();
  }

  async function run() {
    const row = rows[chosen];
    if (!row) return;
    if (row.confirms && asked !== row) {
      asked = row;
      status.textContent = "This interrupts your work, so Quayra asks for a second Enter.";
    } else {
      asked = null;
      if (row.result !== undefined) {
        const copied = await navigator.clipboard?.writeText(row.result).then(() => true, () => false);
        status.textContent = copied ? `${row.result} is in your clipboard now.` : `Quayra would copy ${row.result}.`;
      } else if (row.kind === "App") status.textContent = `Quayra would open ${row.title}.`;
      else if (row.kind === "Open window") status.textContent = `Quayra would switch to “${row.title}”.`;
      else if (row.kind === "Link") status.textContent = "Quayra would search GitHub in your browser. This is a quicklink; make your own below.";
      else status.textContent = `Quayra would run “${row.title}”: ${row.subtitle}.`;
    }
    draw();
  }

  input.addEventListener("input", update);
  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const step = event.key === "ArrowDown" ? 1 : -1;
      chosen = Math.min(Math.max(chosen + step, 0), Math.max(rows.length - 1, 0));
      asked = null;
      draw();
    } else if (event.key === "Enter") run();
    else if (event.key === "Escape" && asked) { asked = null; status.textContent = ""; draw(); }
    else if (event.key === "Escape" && input.value) { input.value = ""; update(); }
    else return;
    event.preventDefault();
  });
  $$("[data-try]", root.closest(".block") ?? root).forEach((button) => button.addEventListener("click", () => {
    input.value = button.dataset.try;
    update();
    input.focus({ preventScroll: true });
  }));
  root.hidden = false;
  update();
}

function configuration(root) {
  const form = $("form", root);
  const output = $("code", root);
  function update() {
    const values = Object.fromEntries(new FormData(form));
    $$("[data-kind]", root).forEach((part) => { part.hidden = part.dataset.kind !== values.kind; });
    const fields = $(`fieldset[data-kind=${values.kind}]`, form);
    const wrong = $$("input, textarea", fields).find((field) => !field.checkValidity());
    const read = (name) => $(`[name=${name}]`, fields)?.value ?? "";
    const lines = wrong ? null : configLines(values.kind, Object.fromEntries($$("[name]", fields).map(({ name }) => [name, read(name)])));
    output.textContent = lines ?? `# ${wrong.labels[0].firstChild.textContent.trim()}: ${wrong.validationMessage}`;
    $(".copy", root).disabled = !lines;
  }
  form.addEventListener("input", update);
  form.addEventListener("submit", (event) => event.preventDefault());
  root.hidden = false;
  update();
}

function dock(root) {
  const stage = $(".dock-stage", root);
  const strip = $(".strip", stage);
  const row = $(".places", stage);
  const menu = $(".menu", root);
  const status = $("output", root);
  const form = $("form", root);
  const app = (name, icon, running = false, more = {}) => ({ name, icon, running, kind: "app", ...more });
  function initial() {
    const all = [
      app("File Explorer", 1, true), app("Microsoft Edge", 2, true), app("Terminal", 3, true, { attention: true }),
      app("Notepad", 4, true), app("Calculator", 5), app("Paint", 6), app("Snipping Tool", 7, true, { count: 3 }),
    ];
    // On a phone, fewer icons stay large enough for a finger.
    return stage.clientWidth < 560 ? [all[1], all[5], all[6]] : all;
  }
  const start = { name: "Start", icon: 0, kind: "start" };
  const extras = [{ name: "Downloads", icon: 8, kind: "place" }, { name: "Recycle Bin", icon: 9, kind: "place" }];
  let pins = initial();
  const edge = () => pins.find((pin) => pin.name === "Microsoft Edge");
  let active = edge();
  let look = {};
  let elements = new Map();
  let pointer = null;
  let zoom = 0;
  let frame = 0;
  let drag = null;
  let wasDragged = false;
  let isTouched = false;

  const places = () => [start, ...pins, ...extras];
  const isRunning = (item) => item.items ? item.items.some((one) => one.running) : Boolean(item.running);
  const say = (text) => { status.textContent = text; };

  function picture(item) {
    if (!item.items) {
      const icon = make("span", { className: "icon" });
      icon.style.backgroundPosition = `${item.icon / 9 * 100}% 0`;
      return icon;
    }
    return make("span", { className: "icon folder" }, ...item.items.slice(0, 4).map(picture));
  }

  function build() {
    const old = elements;
    elements = new Map(places().map((item) => {
      const button = old.get(item) ?? make("button", { type: "button" });
      button.replaceChildren(make("span", { className: "tip", textContent: item.name }), picture(item),
        make("span", { className: "news-count", hidden: true }), make("span", { className: "mark" }));
      button.className = item === extras[0] ? "place behind-line" : "place";
      if (!old.has(item)) wire(button, item);
      return [item, button];
    }));
    row.replaceChildren(...elements.values());
    mark();
  }

  function mark() {
    for (const [item, button] of elements) {
      const running = isRunning(item);
      const isActive = item === active || Boolean(item.items?.includes(active));
      button.classList.toggle("is-running", running);
      button.classList.toggle("is-active", isActive);
      const count = item.items ? item.items.reduce((sum, one) => sum + (one.count ?? 0), 0) : item.count;
      const news = $(".news-count", button);
      news.hidden = !count && !item.attention;
      news.textContent = count || "";
      button.setAttribute("aria-label", `${item.name}${item.items ? ", folder" : ""}${isActive ? ", active" : running ? ", open" : ""}`
        + `${count ? `, new notifications: ${count}` : ""}${item.attention ? ", needs attention" : ""}`);
    }
  }

  function layout() {
    const count = elements.size;
    const wanted = dockSizes(count, look.size, look.enlarged, 0, 1).strip + 16;
    // A narrow screen shows the same Dock smaller.
    const unit = Math.min(1, stage.clientWidth / wanted);
    const x = pointer === null ? 0 : pointer / unit;
    const { sizes, strip: width, height } = dockSizes(count, look.size, look.enlarged, x, zoom);
    stage.style.setProperty("--unit", `${unit}px`);
    stage.style.setProperty("--box", look.size);
    strip.style.width = look.style === "panel" ? "100%" : `${width * unit}px`;
    strip.style.height = `${(look.style === "panel" ? height + 8 : height) * unit}px`;
    [...elements.values()].forEach((button, index) => button.style.setProperty("--size", sizes[index]));
  }

  // The icons grow and shrink within 220 ms, and follow the pointer without delay.
  function animate() {
    if (frame) return;
    let before = performance.now();
    const step = (now) => {
      const target = pointer === null || drag ? 0 : 1;
      const way = isStill() ? 1 : (now - before) / 220;
      before = now;
      zoom = target > zoom ? Math.min(target, zoom + way) : Math.max(target, zoom - way);
      layout();
      frame = zoom === target ? 0 : requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }

  function open(item) {
    if (item.kind === "start") return say("Opens Start on the whole screen.");
    if (item.kind === "place") return say(`Opens ${item.name === "Downloads" ? "the Downloads folder" : "the Recycle Bin"}.`);
    if (item.items) return showMenu(item, item.items.map((one) => [one.name, () => open(one)]));
    if (active === item) {
      active = null;
      say(`${item.name} was active, so a click minimizes it.`);
    } else {
      say(item.running ? `Shows the window of ${item.name}.` : `${item.name} starts. The mark below means that it is open.`);
      use(item);
    }
    mark();
  }

  /** The app comes to the front, so its news are seen. */
  function use(item) {
    const button = elements.get(item);
    if (!item.running && button && !isStill()) {
      button.classList.add("is-jumping");
      button.addEventListener("animationend", () => button.classList.remove("is-jumping"), { once: true });
    }
    Object.assign(item, { running: true, attention: false, count: 0 });
    active = item;
  }

  /** A file to drag onto an app. A click or Enter drops it on the first app that fits. */
  function wireFile(chip) {
    const name = chip.textContent;
    let from = null;
    let target = null;
    let isHeld = false;
    const drop = (item) => {
      if (item.kind !== "app" || item.items) return say(`Files dropped on ${item.items ? "a folder in the Dock" : item.name} are ignored.`);
      use(item);
      mark();
      say(`${item.name} opens ${name}.`);
    };
    chip.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      chip.setPointerCapture(event.pointerId);
      from = event;
      isHeld = false;
    });
    chip.addEventListener("pointermove", ({ clientX, clientY }) => {
      if (!from) return;
      const [x, y] = [clientX - from.clientX, clientY - from.clientY];
      if (!isHeld && Math.hypot(x, y) < 8) return;
      isHeld = true;
      chip.classList.add("is-held");
      chip.style.translate = `${x}px ${y}px`;
      const below = document.elementFromPoint(clientX, clientY)?.closest(".place");
      target = null;
      elements.forEach((button, item) => {
        if (button === below) target = item;
        button.classList.toggle("is-target", button === below && item.kind === "app" && !item.items);
      });
    });
    const end = ({ type }) => {
      from = null;
      chip.classList.remove("is-held");
      chip.style.translate = "";
      elements.forEach((button) => button.classList.remove("is-target"));
      if (isHeld && type === "pointerup" && target && target !== start) drop(target);
      target = null;
    };
    chip.addEventListener("pointerup", end);
    chip.addEventListener("pointercancel", end);
    chip.addEventListener("click", () => {
      if (isHeld) { isHeld = false; return; }
      const wanted = chip.dataset.file === "0" ? "Paint" : "Notepad";
      drop(pins.find((pin) => pin.name === wanted) ?? pins.find((pin) => pin.kind === "app" && !pin.items));
    });
  }

  function close(item) {
    item.running = false;
    if (active === item) active = null;
    say(`${item.name} is closed.`);
    mark();
  }

  function entriesOf(item) {
    if (item.kind === "start") {
      return [["Open Start", () => open(item)], ["Quayra settings", () => say("Opens Quayra settings.")],
        ["Quit Quayra", () => say("Quits Quayra and brings the Windows taskbar back.")]];
    }
    if (item.kind === "place") return [["Open", () => open(item)]];
    if (item.items) {
      return [["Open folder", () => open(item)], ["Ungroup", () => {
        pins.splice(pins.indexOf(item), 1, ...item.items);
        say("The apps are on their own again.");
        rebuild();
      }]];
    }
    return [
      [item.running ? "Open new window" : "Open", () => { if (active === item) active = null; open(item); }],
      ["Unpin from Dock", () => {
        pins = pins.filter((pin) => pin !== item);
        say(`${item.name} is no longer pinned. “Start over” brings it back.`);
        rebuild();
      }],
      ...(item.running ? [["Close window", () => close(item)]] : []),
    ];
  }

  function showMenu(item, entries) {
    const button = elements.get(item);
    menu.replaceChildren(...entries.map(([text, action]) => {
      const entry = make("button", { type: "button", textContent: text });
      entry.addEventListener("click", () => { menu.hidePopover(); button.focus({ preventScroll: true }); action(); });
      return entry;
    }));
    menu.showPopover();
    const from = button.getBoundingClientRect();
    menu.style.left = `${Math.min(Math.max(8, from.left + from.width / 2 - menu.offsetWidth / 2), innerWidth - menu.offsetWidth - 8)}px`;
    menu.style.top = `${Math.max(8, from.top - menu.offsetHeight - 8)}px`;
    menu.firstElementChild.focus({ preventScroll: true });
  }

  function rebuild() { build(); layout(); }

  /** Where a dragged pin would land, and whether it would go into the pin there. */
  function landing() {
    const place = drag.from + drag.moved / drag.pitch;
    const to = Math.min(Math.max(Math.round(place), 0), pins.length - 1);
    return { to, merges: to !== drag.from && Math.abs(place - to) < 0.22 && !drag.item.items };
  }

  function wire(button, item) {
    button.addEventListener("click", () => { if (!wasDragged) open(item); });
    button.addEventListener("contextmenu", (event) => { event.preventDefault(); showMenu(item, entriesOf(item)); });
    if (item.kind !== "app") return;
    button.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || event.pointerType === "touch") return;
      const from = event.clientX;
      // At once, or a fast pointer is over another icon before the first move arrives.
      button.setPointerCapture(event.pointerId);
      const move = ({ clientX }) => {
        if (!drag && Math.abs(clientX - from) <= 8) return;
        if (!drag) {
          drag = { item, from: pins.indexOf(item), pitch: (look.size + 7) * parseFloat(stage.style.getPropertyValue("--unit")) };
          button.classList.add("is-dragged");
          animate();
        }
        drag.moved = clientX - from;
        const { to, merges } = landing();
        pins.forEach((pin, index) => {
          const element = elements.get(pin);
          const isPassed = !merges && (index > drag.from ? index <= to : index >= to && index < drag.from);
          const shift = pin === item ? drag.moved : isPassed ? Math.sign(drag.from - index) * drag.pitch : 0;
          element.style.translate = `${shift}px`;
          element.classList.toggle("is-target", merges && index === to);
        });
      };
      const end = ({ type }) => {
        button.removeEventListener("pointermove", move);
        button.removeEventListener("pointerup", end);
        button.removeEventListener("pointercancel", end);
        if (!drag) return;
        const { to, merges } = landing();
        elements.forEach((element) => { element.style.translate = ""; element.classList.remove("is-target", "is-dragged"); });
        // The click that ends the drag is not meant for the app.
        wasDragged = true;
        setTimeout(() => { wasDragged = false; });
        if (type === "pointerup" && merges) {
          const other = pins[to];
          pins[to] = { name: other.items ? other.name : "Folder", kind: "app", items: [...(other.items ?? [other]), item] };
          pins.splice(drag.from, 1);
          say("Both are in a folder now. Click it to see them, or right-click to ungroup.");
        } else if (type === "pointerup" && to !== drag.from) {
          pins.splice(to, 0, ...pins.splice(drag.from, 1));
          say(`${item.name} has a new place.`);
        }
        drag = null;
        rebuild();
        animate();
      };
      button.addEventListener("pointermove", move);
      button.addEventListener("pointerup", end);
      button.addEventListener("pointercancel", end);
    });
  }

  stage.addEventListener("pointermove", (event) => {
    const box = stage.getBoundingClientRect();
    const isNear = event.clientY > strip.getBoundingClientRect().top - 24;
    const x = event.clientX - box.left - box.width / 2;
    const isInside = Math.abs(x) < strip.offsetWidth / 2 + 8 && look.style !== "panel" || look.style === "panel";
    pointer = event.pointerType !== "touch" && isNear && isInside ? x : null;
    if (frame) return;
    if (zoom === (pointer === null || drag ? 0 : 1)) layout();
    else animate();
  });
  stage.addEventListener("pointerleave", () => { pointer = null; animate(); });

  function restyle() {
    const values = Object.fromEntries(new FormData(form));
    look = { theme: isDark() ? "dark" : "light", ...values, size: Number(values.size), enlarged: Math.max(Number(values.enlarged), Number(values.size)) };
    stage.className = `dock-stage is-${look.theme} style-${look.style} marks-${look.marks}`;
    const themed = ["glass", "mono", "accent"].includes(look.icons);
    stage.style.setProperty("--icons", `url("img/icons-${look.icons}${themed ? `-${look.theme}` : ""}.webp")`);
    $$("input[type=range]", form).forEach((range) => { range.nextElementSibling.textContent = `${range.value} px`; });
    layout();
  }
  form.addEventListener("input", restyle);
  // The Dock starts in the theme of the page, and can have the other one after that.
  function followTheme() {
    const theme = $(`[type=radio][name=theme][value=${isDark() ? "dark" : "light"}]`, form);
    if (theme) theme.checked = true;
  }
  addEventListener("themechange", () => { followTheme(); restyle(); });
  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("reset", () => setTimeout(() => {
    pins = initial();
    active = edge();
    followTheme();
    if (isTouched) say("");
    isTouched = true;
    build();
    restyle();
  }));
  $$(".file", root).forEach(wireFile);
  new ResizeObserver(layout).observe(stage);
  root.hidden = false;
  look = { size: 44, enlarged: 60 };
  form.reset();
}

/* Every page */

/** Changes the page at once, or with a crossfade where the browser has one. */
function change(action) {
  if (!document.startViewTransition || isStill()) return action();
  // A second change ends the first crossfade early. That is no error here.
  const { ready, finished } = document.startViewTransition(action);
  Promise.allSettled([ready, finished]);
}

function accents(form) {
  const apply = () => { root.dataset.accent = new FormData(form).get("accent"); };
  form.addEventListener("input", () => { if (new FormData(form).get("accent") !== root.dataset.accent) change(apply); });
  form.addEventListener("reset", () => setTimeout(apply));
  apply();
}

/** The chosen wallpaper appears on the desktop. */
function wallpapers(gallery) {
  const buttons = $$("[data-wall]", gallery);
  const backdrop = $(".backdrop");
  // Until one is chosen, the light and the dark look each have their own.
  const mark = () => {
    if (!$("source", backdrop.parentElement)) return;
    const name = isDark() ? "matterhorn" : "above-the-clouds";
    buttons.forEach((button) => button.setAttribute("aria-pressed", button.dataset.wall === name));
  };
  addEventListener("themechange", mark);
  mark();
  buttons.forEach((button) => button.addEventListener("click", async () => {
    const picture = new Image();
    picture.src = `img/wall-${button.dataset.wall}.webp`;
    buttons.forEach((other) => other.setAttribute("aria-pressed", other === button));
    await picture.decode().catch(() => {});
    // The last click wins, whatever arrives first.
    if (button.ariaPressed !== "true") return;
    change(() => {
      $("source", backdrop.parentElement)?.remove();
      backdrop.src = picture.src;
    });
  }));
}

// The items of the bar: name, where they are in its picture of 1200 pixels, the panel they open, and its size.
const BAR = [
  ["System menu", 5, 38, "system", 264, 408], ["Next prayer", 537, 126, "calendar", 368, 647], ["Shelf", 751, 44, "shelf", 320, 132],
  ["Search", 795, 32, "search", 700, 516], ["Task View", 827, 32], ["Tray icons", 859, 32, "tray", 280, 90],
  ["Quick controls", 891, 112, "controls", 340, 453], ["Weather", 1003, 56, "calendar", 368, 647],
  ["Notifications", 1059, 32, "notifications", 368, 364], ["Calendar", 1091, 104, "calendar", 368, 647],
];

/** A desktop to play with: first with the Windows taskbar, then with Quayra in its place. */
function desktop(playground) {
  const screen = $(".desktop", playground);
  const bar = $(".quayra-bar", screen);
  const stage = $(".dock-stage", screen);
  const taskbar = $(".taskbar", screen);
  const status = $("output", playground);
  const flip = $(".flip", playground);
  const [thumb, ...sides] = [$("span", flip), ...$$("button", flip)];
  const panel = make("img", { className: "window flyout", alt: "", hidden: true });
  let opened = null;
  let timers = [];

  screen.append(panel);
  taskbar.append(...Array.from({ length: 8 }, (_, index) => {
    const icon = make("span", { className: "icon" });
    icon.style.backgroundPosition = `${index / 9 * 100}% 0`;
    return icon;
  }), make("small", { innerText: "11:52\n05/03/2027" }));

  function place(item, button) {
    const [, , , name, width, height] = item;
    const room = { width: screen.clientWidth - 16, height: screen.clientHeight - 52 };
    const scale = Math.min(1, room.width / width, room.height / height);
    const from = screen.getBoundingClientRect().left;
    const box = button.getBoundingClientRect();
    const left = Math.min(Math.max(box.left - from + box.width / 2 - width * scale / 2, 8), screen.clientWidth - 8 - width * scale);
    panel.style.cssText = `left:${left}px;width:${width * scale}px;height:${height * scale}px`;
    panel.src = `img/${name}-${isDark() ? "dark" : "light"}.webp`;
    panel.alt = `The panel of ${item[0]}`;
  }

  function show(item, button) {
    const isSame = opened?.button === button;
    opened?.button.setAttribute("aria-expanded", "false");
    panel.hidden = true;
    opened = null;
    if (isSame || !item) return;
    if (!item[3]) { status.textContent = "Task View shows all windows and virtual desktops of Windows."; return; }
    opened = { item, button };
    button.setAttribute("aria-expanded", "true");
    place(item, button);
    // Starts the animation again for the next panel.
    panel.offsetWidth;
    panel.hidden = false;
  }

  const buttons = BAR.map((item) => {
    const [name, left, width, picture] = item;
    const button = make("button", { type: "button", ariaLabel: name, title: name });
    button.style.cssText = `left:${left / 12}%;width:${width / 12}%`;
    if (picture) button.setAttribute("aria-expanded", "false");
    button.addEventListener("click", () => { stop(); show(item, button); });
    return button;
  });
  bar.append(...buttons);

  const stop = () => { timers.forEach(clearTimeout); timers = []; };
  // A narrow desktop shows only the right end of the bar.
  const fit = () => buttons.forEach((button, index) => { button.hidden = bar.offsetLeft + bar.offsetWidth * BAR[index][1] / 1200 < 0; });

  function become(mode) {
    screen.dataset.mode = mode;
    const isQuayra = mode === "quayra";
    bar.inert = !isQuayra;
    stage.inert = !isQuayra;
    if (!isQuayra) show(null);
    sides.forEach((side) => {
      const isOn = side.dataset.show === mode;
      side.setAttribute("aria-pressed", isOn);
      if (isOn) thumb.style.cssText = `width:${side.offsetWidth}px;translate:${side.offsetLeft}px 0`;
    });
  }
  const openControls = () => show(BAR[6], buttons[6]);

  sides.forEach((side) => side.addEventListener("click", () => {
    stop();
    if (screen.dataset.mode === side.dataset.show) return;
    become(side.dataset.show);
    status.textContent = side.dataset.show === "quayra" ? "Click an item of the bar, use the Dock, or drop a file on an app." : "This is where you start from.";
  }));
  screen.addEventListener("click", ({ target }) => { if (target.matches(".backdrop, .desktop")) show(null); });
  screen.addEventListener("keydown", ({ key }) => {
    if (key !== "Escape" || !opened) return;
    const { button } = opened;
    show(null);
    button.focus();
  });
  addEventListener("resize", () => {
    fit();
    if (opened?.button.hidden) show(null);
    if (opened) place(opened.item, opened.button);
    become(screen.dataset.mode);
  });
  addEventListener("themechange", () => { if (opened) place(opened.item, opened.button); });

  flip.hidden = false;
  fit();
  if (isStill()) {
    become("quayra");
    openControls();
    return;
  }
  // The change happens once, when most of the desktop is in view.
  screen.dataset.still = "";
  become("windows");
  screen.offsetWidth;
  delete screen.dataset.still;
  new IntersectionObserver(([entry], watcher) => {
    if (!entry.isIntersecting) return;
    watcher.disconnect();
    timers = [setTimeout(() => become("quayra"), 1100), setTimeout(openControls, 2000)];
  }, { threshold: 0.5 }).observe(screen);
}

/** Counts up to a number when it comes into view. The page holds the number itself, so nothing is lost without this. */
function countUp(element) {
  const text = element.textContent;
  const decimals = text.split(".")[1]?.length ?? 0;
  if (isStill()) return;
  new IntersectionObserver(([entry], watcher) => {
    if (!entry.isIntersecting) return;
    watcher.disconnect();
    const begin = performance.now();
    const step = (now) => {
      const part = Math.min(1, (now - begin) / 900);
      element.textContent = part === 1 ? text : (Number(text) * (1 - (1 - part) ** 4)).toFixed(decimals);
      if (part < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, { threshold: 0.6 }).observe(element);
}

/** A light follows the pointer over the blocks. */
function lights(block) {
  block.addEventListener("pointermove", ({ clientX, clientY }) => {
    const box = block.getBoundingClientRect();
    block.style.setProperty("--x", `${clientX - box.left}px`);
    block.style.setProperty("--y", `${clientY - box.top}px`);
  });
}

function themeButton(button) {
  button.innerHTML = '<svg viewBox="0 0 20 20" class="sun-moon" aria-hidden="true"><mask id="moon"><rect width="20" height="20" fill="#fff"/><circle style="fill:#000" cx="17" cy="4" r="0"/></mask>'
    + '<circle cx="10" cy="10" r="4" mask="url(#moon)"/><path class="rays" d="M10 1.500v1.800M10 16.700v1.800M1.500 10h1.800M16.700 10h1.800M4 4l1.300 1.300M14.700 14.700L16 16M4 16l1.300-1.300M14.700 5.300L16 4"/></svg>';
  const [bite, disc] = $$("circle", button);
  const show = () => {
    const isMoon = isDark();
    $("svg", button).classList.toggle("is-moon", isMoon);
    disc.style.r = isMoon ? "7px" : "4px";
    bite.style.r = isMoon ? "6px" : "0px";
    bite.style.cx = isMoon ? "13.5px" : "17px";
    bite.style.cy = isMoon ? "7px" : "4px";
    button.ariaLabel = button.title = isMoon ? "Light mode" : "Dark mode";
  };
  button.addEventListener("click", () => {
    setTheme(isDark() ? "light" : "dark");
    localStorage.setItem("theme", root.dataset.theme);
  });
  addEventListener("themechange", show);
  button.hidden = false;
  show();
}

/* The menu in the middle of the top bar */

const REPOSITORY = "https://github.com/mcilhm/quayra";
// Part of the start page, what it shows, the colors of its tile, its symbol, and its picture.
const FEATURES = [
  ["search", "Launcher", "Apps, windows, files, and sums", "#f0703c", "#c9441a", "M10.5 4a6.500 6.500 0 1 0 3.900 11.700l4 4 1.800-1.800-4-4A6.500 6.500 0 0 0 10.500 4m0 2.500a4 4 0 1 1 0 8 4 4 0 0 1 0-8", "search"],
  ["bar", "Top bar", "A panel for each of its items", "#1aa0a4", "#0b7478", "M4 5h16v14H4zm2 5v7h12v-7z", "controls"],
  ["start", "Start", "All your apps on one screen", "#4c8df6", "#1f63d9", "M5 5h4v4H5zm5 0h4v4h-4zm5 0h4v4h-4zM5 10h4v4H5zm5 0h4v4h-4zm5 0h4v4h-4zM5 15h4v4H5zm5 0h4v4h-4zm5 0h4v4h-4z", "start"],
  ["look", "Dock", "Six styles, and it works on this page", "#9678f2", "#6a45d6", "M3 9h18v9H3zm2.500 2.500v4h3.500v-4zm4.750 0v4h3.500v-4zm4.750 0v4h3.500v-4z", "stage"],
  ["wallpapers", "Wallpapers", "16 photos in 4K", "#ee5f93", "#c62c64", "M4 5h16v14H4zm2 11.500h12l-4-6-3 4-1.500-2zM8.500 7.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3", "photo-lake-ridges"],
];
const CHAPTERS = {
  "Use it": { install: "Install", updates: "Updates", dock: "Dock", start: "Start", launcher: "Launcher", "top-bar": "Top bar", calendar: "Calendar" },
  "Set it up": { appearance: "Appearance", "hot-corners": "Hot corners", keyboard: "Keyboard", configuration: "Configuration file" },
  "Look it up": { privacy: "Privacy", problems: "Problems", build: "Build it yourself", credits: "Licenses and credits" },
};
const NOVELTIES = [
  ["Update with one click", "Quayra downloads, checks, and installs it."],
  ["A new settings window", "Larger titles, more room, and rows you can click."],
  ["Find a setting", "The search opens its page and marks it there."],
  ["Open windows in the search", "Type a word from the title, and switch to it."],
];

function menu(nav) {
  // The whole bar grows, not only the part with the items.
  const bar = nav.closest(".top");
  const home = $(".home") ? "" : "./";
  const docs = $(".docs") ? "" : "docs.html";
  const link = (href, ...children) => make("a", { href }, ...children);
  const footer = (...links) => make("div", { className: "foot-links" }, ...links.map(([href, text]) => link(href, text)));

  const pictures = FEATURES.map(([, , , , , , name]) => make("img", { alt: "", className: { search: "is-panel is-wide", controls: "is-panel" }[name] ?? "" }));
  const showPicture = (chosen) => pictures.forEach((picture, index) => picture.classList.toggle("is-shown", index === chosen));
  // Only when the menu opens for the first time. The menu is black, so the windows in it are dark.
  const loadPictures = () => FEATURES.forEach(([, , , , , , name], index) => {
    if (!pictures[index].src) pictures[index].src = `img/${name}${name.startsWith("photo") ? "" : "-dark"}.webp`;
  });
  const features = make("div", { className: "sheet features" },
    make("div", {}, ...FEATURES.map(([id, title, text, from, to, path], index) => {
      const entry = link(`${home}#${id}`, make("b", { textContent: title }), make("small", { textContent: text }));
      entry.insertAdjacentHTML("afterbegin", `<svg class="tile" viewBox="0 0 24 24" aria-hidden="true" style="--from:${from};--to:${to}"><path fill-rule="evenodd" d="${path}"/></svg>`);
      for (const type of ["pointerenter", "focus"]) entry.addEventListener(type, () => showPicture(index));
      return entry;
    }), footer([`${home}#benchmark`, "Size, memory, and speed"])),
    make("figure", {}, ...pictures));
  showPicture(0);
  const documentation = make("div", { className: "sheet" },
    make("div", { className: "chapters" }, ...Object.entries(CHAPTERS).map(([title, parts]) =>
      make("div", {}, make("strong", { textContent: title }), ...Object.entries(parts).map(([id, text]) => link(`${docs}#${id}`, text))))),
    footer(["docs.html", "Open the documentation"]));
  const news = make("div", { className: "sheet" },
    make("div", { className: "novelties" }, ...NOVELTIES.map(([title, text]) => link(`${home}#new`, make("b", { textContent: title }), make("small", { textContent: text })))),
    footer([`${home}#new`, "Everything new in 0.4.0"], [`${REPOSITORY}/blob/main/CHANGELOG.md`, "Changelog"]));

  const sheets = make("div", { className: "sheets", id: "menu-sheets" }, features, documentation, news);
  const all = [features, documentation, news];
  const glider = make("span", { className: "glider" });
  const tabs = make("div", { className: "tabs" }, glider);
  const buttons = new Map();
  const addTab = (text, shown, extra = {}) => {
    const button = make("button", { type: "button", textContent: text, ...extra });
    button.setAttribute("aria-controls", sheets.id);
    button.setAttribute("aria-expanded", "false");
    button.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1.500 3.300L5 6.800l3.500-3.500"/></svg>');
    buttons.set(button, shown);
    tabs.append(button);
  };
  $$("a", nav).forEach((old, index) => addTab(old.textContent, [all[index]], { className: old.ariaCurrent ? "is-current" : "" }));
  addTab("Menu", all, { className: "only-narrow" });
  nav.replaceChildren(tabs, sheets);
  nav.classList.add("is-live");

  let opened = null;
  let isPinned = false;
  let timer = 0;

  function glideTo(button) {
    glider.classList.toggle("is-on", Boolean(button));
    if (!button) return;
    glider.style.width = `${button.offsetWidth}px`;
    glider.style.translate = `${button.offsetLeft}px 0`;
  }

  function open(button) {
    clearTimeout(timer);
    if (opened === button) return;
    opened = button;
    loadPictures();
    const shown = buttons.get(button);
    all.forEach((sheet) => sheet.classList.toggle("is-shown", shown.includes(sheet)));
    buttons.forEach((_, other) => other.setAttribute("aria-expanded", other === button));
    glideTo(button);
    bar.style.height = `${56 + (shown.length > 1 ? sheets : shown[0]).offsetHeight}px`;
  }

  function close() {
    clearTimeout(timer);
    if (!opened) return;
    opened = null;
    isPinned = false;
    all.forEach((sheet) => sheet.classList.remove("is-shown"));
    buttons.forEach((_, other) => other.setAttribute("aria-expanded", "false"));
    glideTo(null);
    bar.style.height = "";
  }

  addEventListener("resize", close);

  for (const button of buttons.keys()) {
    button.addEventListener("click", () => {
      // The pointer has already opened it, so the first click only keeps it open.
      if (opened === button && isPinned) return close();
      open(button);
      isPinned = true;
    });
    button.addEventListener("pointerenter", ({ pointerType }) => {
      if (pointerType === "touch") return;
      clearTimeout(timer);
      glideTo(button);
      timer = setTimeout(() => open(button), opened ? 40 : 130);
    });
  }
  bar.addEventListener("pointerenter", () => { if (opened) clearTimeout(timer); });
  tabs.addEventListener("pointerleave", () => { if (!opened) { clearTimeout(timer); glideTo(null); } });
  bar.addEventListener("pointerleave", ({ pointerType }) => {
    if (pointerType === "touch") return;
    clearTimeout(timer);
    if (!opened) glideTo(null);
    else timer = setTimeout(close, 260);
  });
  nav.addEventListener("focusout", ({ relatedTarget }) => { if (relatedTarget && !nav.contains(relatedTarget)) close(); });
  nav.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !opened) return;
    const button = opened;
    close();
    button.focus();
  });
  sheets.addEventListener("click", (event) => { if (event.target.closest("a")) close(); });
  document.addEventListener("pointerdown", (event) => { if (!bar.contains(event.target)) close(); });
}

/* Search in the documentation */

const PARTS = "h2, h3, tbody tr, dl > div, section > p, li";

/** What can be found in the documentation: headings, rows of tables, places in pictures, and text. */
function indexOf(page) {
  return $$("main section[id]", page).flatMap((section) => {
    const chapter = $("h2", section).textContent;
    let heading = chapter;
    return $$(PARTS, section).map((part, number) => {
      const text = (element) => element?.textContent.replace(/\s+/g, " ").trim() ?? "";
      if (part.matches("h2, h3")) heading = text(part);
      const [title, detail] = part.matches("tr") ? [...part.cells].map(text)
        : part.matches("div") ? [text($("dt", part)), text($("dd", part))]
          : part.matches("h2, h3") ? [heading, part.matches("h2") ? text(part.nextElementSibling?.closest("p")) : text(part.nextElementSibling)]
            : [heading, text(part)];
      return { title, detail, chapter, place: `${section.id}:${number}` };
    });
  });
}

export function rank(entries, text, limit = 8) {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return entries.filter(({ title, chapter }, index) => title === chapter && entries[index - 1]?.chapter !== chapter);
  const score = ({ title, detail, chapter }) => Math.min(...words.map((word) => {
    // "wifi" finds "Wi-Fi", and "click" still finds "right-click".
    const starts = (part) => ` ${part.toLowerCase()} ${part.toLowerCase().replaceAll("-", "")}`.search(new RegExp(`[^\\p{L}\\p{N}]${RegExp.escape?.(word) ?? word.replace(/[^\p{L}\p{N}]/gu, "\\$&")}`, "u")) >= 0;
    return starts(title) ? 3 : starts(chapter) ? 2 : starts(detail) ? 1 : 0;
  }));
  const seen = new Set();
  return entries.map((entry) => ({ entry, points: score(entry) }))
    .filter(({ entry, points }) => points && !seen.has(entry.title + entry.detail) && seen.add(entry.title + entry.detail))
    .sort((a, b) => b.points - a.points).map(({ entry }) => entry).slice(0, limit);
}

/** Goes to a part of the documentation, opens it if it belongs to a picture, and shows where it is. */
function visit(place) {
  const [id, number] = place.split(":");
  const part = $$(PARTS, document.getElementById(id))[number];
  if (!part) return;
  part.button?.click();
  part.scrollIntoView({ block: "center" });
  part.classList.remove("found");
  requestAnimationFrame(() => part.classList.add("found"));
}

function finder() {
  const isHere = Boolean($(".docs"));
  const input = make("input", { type: "text", placeholder: "Search the documentation", autocomplete: "off", spellcheck: false });
  const attributes = { role: "combobox", "aria-expanded": "true", "aria-controls": "finds", "aria-autocomplete": "list", "aria-label": "Search the documentation" };
  Object.entries(attributes).forEach(([name, value]) => input.setAttribute(name, value));
  const list = make("ul", { id: "finds", role: "listbox", ariaLabel: "Results" });
  const status = make("p", { role: "status" });
  const close = make("button", { type: "button", textContent: "Close" });
  const field = make("div", { className: "finder-field" }, input, close);
  field.insertAdjacentHTML("afterbegin", '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M13 13l5 5M14.500 8.500a6 6 0 1 1-12 0 6 6 0 0 1 12 0z"/></svg>');
  const dialog = make("dialog", { className: "finder", ariaLabel: "Search" }, field, list, status);
  let entries;
  let found = [];
  let chosen = 0;

  function draw() {
    list.replaceChildren(...found.map((entry, index) => {
      const item = make("li", { id: `find-${index}`, role: "option" }, make("b", { textContent: entry.title }),
        make("small", { textContent: entry.title === entry.chapter ? entry.detail : `${entry.chapter}: ${entry.detail}` }));
      item.setAttribute("aria-selected", index === chosen);
      item.addEventListener("click", () => { chosen = index; go(); });
      return item;
    }));
    list.children[chosen]?.scrollIntoView({ block: "nearest" });
    if (found.length) input.setAttribute("aria-activedescendant", `find-${chosen}`);
    else input.removeAttribute("aria-activedescendant");
  }

  function update() {
    found = rank(entries ?? [], input.value);
    chosen = 0;
    status.textContent = entries && !found.length ? "Nothing found. Try one word, such as holidays or shortcut." : "";
    draw();
  }

  async function open() {
    if (dialog.open) return;
    dialog.showModal();
    input.select();
    try {
      entries ??= indexOf(isHere ? document : new DOMParser().parseFromString(await (await fetch("docs.html")).text(), "text/html"));
      update();
    } catch {
      status.textContent = "The documentation did not load. Check your connection and try again.";
    }
  }

  function go() {
    const entry = found[chosen];
    if (!entry) return;
    dialog.close();
    if (isHere) return visit(entry.place);
    sessionStorage.setItem("visit", entry.place);
    location.href = `docs.html#${entry.place.split(":")[0]}`;
  }

  input.addEventListener("input", update);
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") go();
    else if (event.key === "ArrowDown") chosen = Math.min(chosen + 1, found.length - 1);
    else if (event.key === "ArrowUp") chosen = Math.max(chosen - 1, 0);
    else return;
    event.preventDefault();
    draw();
  });
  close.addEventListener("click", () => dialog.close());
  // A click next to the window closes it, like the launcher.
  dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
  addEventListener("keydown", (event) => {
    const isTyping = event.target.closest?.("input:not([type=radio], [type=range]), textarea");
    if ((event.key === "/" && !isTyping && !event.ctrlKey && !event.altKey) || (event.key === "k" && (event.ctrlKey || event.metaKey))) {
      event.preventDefault();
      open();
    }
  });
  document.body.append(dialog);
  $$("[data-find]").forEach((button) => {
    button.hidden = false;
    button.addEventListener("click", open);
  });
}

if (globalThis.document) {
  setTheme(isDark() ? "dark" : "light");
  addCopyButtons();
  $$("[data-explorer]").forEach(explorer);
  $$("[data-launcher]").forEach(launcher);
  $$("[data-configuration]").forEach(configuration);
  $$("[data-dock]").forEach(dock);
  $$("[data-desktop]").forEach(desktop);
  $$(".block").forEach(lights);
  $$("[data-count]").forEach(countUp);
  $$("[data-theme-button]").forEach(themeButton);
  $$("[data-menu]").forEach(menu);
  $$("[data-compare]").forEach((line) => {
    line.addEventListener("input", () => line.parentElement.style.setProperty("--at", `${line.value}%`));
  });
  $$("form:has([name=accent])").forEach(accents);
  $$("[data-wallpapers]").forEach(wallpapers);
  finder();
  followReading();
  const place = $(".docs") && sessionStorage.getItem("visit");
  if (place) {
    sessionStorage.removeItem("visit");
    visit(place);
  } else if (location.hash) {
    // The demos have just made the page longer, so the browser's own jump ended too early.
    document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({ behavior: "instant" });
  }
}
