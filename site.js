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
  const links = new Map($$(".docs nav a, .site-dock a[href^='#']").map((link) => [link.hash.slice(1), link]));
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
function explorer(root) {
  const stage = $(".stage", root);
  const list = $("dl", root);
  const entries = $$("dl > div", root);
  const buttons = make("div", { className: "choices" });
  const spot = make("div", { className: "spot" });
  const panel = make("img", { className: "panel", alt: "" });
  const isDark = matchMedia("(prefers-color-scheme: dark)");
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
    root.classList.toggle("has-panel", Boolean(name));
    if (name) {
      place(panel, numbers(at));
      panel.src = `img/${name}-${isDark.matches ? "dark" : "light"}.webp`;
      panel.alt = entry.dataset.alt;
    }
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
  isDark.addEventListener("change", () => show(current));
  root.classList.add("is-live");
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
  $$("[data-try]", root).forEach((button) => button.addEventListener("click", () => {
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
  const app = (name, icon, running = false) => ({ name, icon, running, kind: "app" });
  function initial() {
    const all = [
      app("File Explorer", 1, true), app("Microsoft Edge", 2, true), app("Terminal", 3), app("Notepad", 4, true),
      app("Calculator", 5), app("Paint", 6), app("Snipping Tool", 7),
    ];
    // On a phone, fewer icons stay large enough for a finger.
    return stage.clientWidth < 560 ? [all[0], all[1], all[3]] : all;
  }
  const start = { name: "Start", icon: 0, kind: "start" };
  const extras = [{ name: "Downloads", icon: 8, kind: "place" }, { name: "Recycle Bin", icon: 9, kind: "place" }];
  let pins = initial();
  let active = pins[1];
  let look = {};
  let elements = new Map();
  let pointer = null;
  let zoom = 0;
  let frame = 0;
  let drag = null;
  let wasDragged = false;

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
      button.replaceChildren(make("span", { className: "tip", textContent: item.name }), picture(item), make("span", { className: "mark" }));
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
      button.setAttribute("aria-label", `${item.name}${item.items ? ", folder" : ""}${isActive ? ", active" : running ? ", open" : ""}`);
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
      const button = elements.get(item);
      if (!item.running && button && !isStill()) {
        button.classList.add("is-jumping");
        button.addEventListener("animationend", () => button.classList.remove("is-jumping"), { once: true });
      }
      item.running = true;
      active = item;
    }
    mark();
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
    look = { ...values, size: Number(values.size), enlarged: Math.max(Number(values.enlarged), Number(values.size)) };
    stage.className = `dock-stage is-${look.theme} style-${look.style} marks-${look.marks}`;
    const themed = ["glass", "mono", "accent"].includes(look.icons);
    stage.style.setProperty("--icons", `url("img/icons-${look.icons}${themed ? `-${look.theme}` : ""}.webp")`);
    $$("input[type=range]", form).forEach((range) => { range.nextElementSibling.textContent = `${range.value} px`; });
    layout();
  }
  form.addEventListener("input", restyle);
  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("reset", () => setTimeout(() => {
    pins = initial();
    active = pins[1];
    $(`[name=theme][value=${matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"}]`, form).checked = true;
    say("");
    build();
    restyle();
  }));
  new ResizeObserver(layout).observe(stage);
  root.hidden = false;
  look = { size: 44, enlarged: 60 };
  form.reset();
}

/* Start page */

function clock(element) {
  const show = () => {
    const now = new Date();
    element.dateTime = now.toISOString();
    element.textContent = now.toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    setTimeout(show, 60_000 - now % 60_000);
  };
  show();
  element.hidden = false;
}

function siteDock(root) {
  const links = $$("a", root);
  // A finger has no pointer to follow.
  if (!matchMedia("(hover: hover)").matches) return;
  const show = (sizes) => links.forEach((link, index) => link.style.setProperty("--size", sizes[index]));
  root.addEventListener("pointermove", (event) => {
    const box = root.getBoundingClientRect();
    show(dockSizes(links.length, 44, 64, event.clientX - box.left - box.width / 2, 1).sizes);
  });
  root.addEventListener("pointerleave", () => show(links.map(() => 44)));
}

/** Changes the page at once, or with a crossfade where the browser has one. */
function change(action) {
  if (!document.startViewTransition || isStill()) return action();
  // A second change ends the first crossfade early. That is no error here.
  const { ready, finished } = document.startViewTransition(action);
  Promise.allSettled([ready, finished]);
}

function look(form) {
  const pictures = $$("source[media]");
  function apply() {
    const values = Object.fromEntries(new FormData(form));
    Object.assign(document.documentElement.dataset, values);
    // Pictures follow the system by themselves, so a theme chosen here has to tell them.
    const media = { light: "not all", dark: "all", auto: "(prefers-color-scheme: dark)" }[values.theme];
    pictures.forEach((source) => { source.media = media; });
  }
  form.addEventListener("input", () => change(apply));
  // Some browsers keep the choices when the page is loaded again.
  apply();
}

function wallpapers(root) {
  const buttons = $$("[data-wall]", root);
  buttons.forEach((button) => button.addEventListener("click", async () => {
    const file = `img/wall-${button.dataset.wall}.webp`;
    buttons.forEach((other) => other.setAttribute("aria-pressed", other === button));
    const picture = new Image();
    picture.src = file;
    await picture.decode().catch(() => {});
    // The last click wins, whatever arrives first.
    if (button.ariaPressed === "true") change(() => document.documentElement.style.setProperty("--wall", `url("${file}")`));
  }));
}

if (globalThis.document) {
  addCopyButtons();
  $$("[data-explorer]").forEach(explorer);
  $$("[data-launcher]").forEach(launcher);
  $$("[data-configuration]").forEach(configuration);
  $$("[data-dock]").forEach(dock);
  $$(".topbar time").forEach(clock);
  $$(".site-dock").forEach(siteDock);
  $$("[data-look]").forEach(look);
  $$("[data-wallpapers]").forEach(wallpapers);
  followReading();
}
