import design from "./design.json";
import "./style.css";

const stage = document.querySelector("main");
const { pages, items } = design;
const drafts = new Map();
const svgNS = "http://www.w3.org/2000/svg";
function resize() {
  stage.style.zoom = Math.max(
    0.65,
    Math.min(innerWidth / 1440, innerHeight / 900),
  );
}
function go(id) {
  if (location.hash === "#" + id) render();
  else location.hash = id;
}
function input(label, key, value = "", placeholder = label) {
  const field = document.createElement("textarea");
  field.setAttribute("aria-label", label);
  field.placeholder = placeholder;
  field.value = drafts.get(key) ?? value;
  field.oninput = () => drafts.set(key, field.value);
  return field;
}
function render() {
  const id = Number(location.hash.slice(1)) || 3;
  const page = pages[id] ?? pages[3];
  document.title = page.name + " | 并肩";
  stage.replaceChildren();
  const layers = page.list.map((i) => items[i]);
  const links = layers.filter((a) => a[4] === "link");
  const composer = links.some((a) => a[5] === "发送");
  const back = links.find((a) => a[5] === "返回");
  const content = document.createDocumentFragment();
  for (let [x, y, width, height, type, a, b, c, d, e, align] of layers) {
    let el = document.createElement("div");
    if (type === "box") {
      Object.assign(el.style, {
        background: a,
        borderRadius: b + "px",
        border: c ? d + "px solid " + c : "",
        boxShadow: e,
      });
    } else if (type === "path") {
      el = document.createElementNS(svgNS, "svg");
      // Horizontal and vertical icon strokes still need a nonempty SVG viewport.
      width = Math.max(1, width);
      height = Math.max(1, height);
      const path = document.createElementNS(svgNS, "path");
      for (const [key, v] of Object.entries({
        d: a,
        fill: b || "none",
        stroke: c || "none",
        "stroke-width": d,
        "stroke-linejoin": "round",
        "stroke-linecap": "round",
      }))
        path.setAttribute(key, v);
      el.append(path);
    } else if (type === "text") {
      if (composer && x === 403 && y === 471) {
        el = input(
          "对话内容",
          "chat",
          a.startsWith("描述") ? "" : a,
          "描述你想完成的工作，输入 @ 引用上下文…",
        );
        height = 80;
        el.onkeydown = (event) => {
          if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
            event.preventDefault();
            go(11);
          }
        };
      } else if (a.startsWith("请输入")) {
        el = input(a, page.name.split(" · ")[0] + a);
        const frame = layers.findLast(
          (l) => l[4] === "box" && l[0] === x - 13 && Math.abs(l[1] - y) < 16,
        );
        if (frame) {
          height = frame[3] - 20;
          width = frame[2] - 26;
        }
      } else {
        el.textContent = a;
      }
      Object.assign(el.style, {
        color: b,
        fontSize: c + "px",
        fontWeight: d,
        lineHeight: e + "px",
        textAlign: align.toLowerCase(),
      });
    } else {
      if (a === "对话内容") continue;
      el = document.createElement("button");
      el.setAttribute("aria-label", a);
      el.onclick = () => {
        if (a === "新对话") drafts.delete("chat");
        if (b === 10) drafts.delete("chat");
        go(b);
      };
    }
    Object.assign(el.style, {
      left: x + "px",
      top: y + "px",
      width: width + "px",
      height: height + "px",
    });
    content.append(el);
  }
  stage.append(content);
  document.onkeydown = (event) => {
    if (event.key === "Escape" && back) go(back[6]);
  };
}
window.addEventListener("resize", resize);
window.addEventListener("hashchange", render);
resize();
render();
