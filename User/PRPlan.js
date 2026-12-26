/** PRPlan.js – PR plan panel on the submit page. Load AFTER User script.
 *  Server actions needed: getPrPlan {project} -> {success, items}; savePrPlan {project, items} -> {success}
 */
(function () {
  "use strict";
  // [days from the event day, title]
  const TEMPLATE = [[-11,"Coming Soon Post"],[-10,"Date Reveal Post"],[-3,"Happening in 3 Days"],[-2,"Happening in 2 Days"],
    [-1,"Happening Tomorrow Post"],[0,"Happening Today Post"],[0,"Happening Now Video"],[2,"Thank You Post"],
    [3,"OC Thank You Post"],[5,"Feedback Video"],[7,"After Movie"],[9,"Project Photo Album"]];
  let items = [], draft = [], project = "", canEdit = false, editing = false, box;

  const call = async (payload) => (await fetch(CONFIG.SCRIPT_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(Object.assign({ token: (getSession() || {}).token }, payload)) })).json();

  function el(tag, props, parent) { const e = Object.assign(document.createElement(tag), props); if (parent) parent.appendChild(e); return e; }
  const button = (text, cls, onclick, parent) => el("button", { type: "button", textContent: text, className: cls, onclick }, parent);
  const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const fmt = (d, o) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", Object.assign({ timeZone: "UTC" }, o));

  el("style", { textContent: `
#prPlan{background:#fff;border:1.5px solid #e0cfc8;border-radius:1rem;padding:1rem;margin-top:1rem;color:#3f2a1f;text-align:left}
#prPlan h3{margin:0;font-size:1.1rem}#prPlan p{margin:.25rem 0 .6rem;color:#8a6a5a;font-size:.85rem}
#prPlan .pr-row{display:flex;gap:.7rem;align-items:center;padding:.6rem 0;border-top:1px solid #f0e2d6}
#prPlan .pr-date{flex:none;width:3.2rem;text-align:center;font-size:.75rem;color:#8a6a5a}#prPlan .pr-date b{display:block;font-size:1.25rem;color:#b34e1a}
#prPlan .pr-main{flex:1;min-width:0;overflow-wrap:anywhere;font-weight:600;font-size:.92rem}
#prPlan .pr-main small{display:block;font-weight:400;color:#8a6a5a}#prPlan .pr-now small{color:#b34e1a;font-weight:700}
#prPlan .pr-tag{flex:none;font-size:.72rem;border-radius:1rem;padding:.2rem .6rem;background:#fff0e3;color:#8a4a1a}#prPlan .pr-tag.ok{background:#e4f5ea;color:#1f6e40}
#prPlan .pr-edit{display:grid;grid-template-columns:1fr auto;gap:.4rem;padding:.7rem 0;border-top:1px solid #f0e2d6}
#prPlan input{font:inherit;width:100%;margin:0;padding:.5rem .6rem;border:1px solid #e0cfc8;border-radius:.6rem;box-sizing:border-box}
#prPlan input[type=checkbox]{width:1.1rem;height:1.1rem;accent-color:#b34e1a}#prPlan label{display:flex;gap:.4rem;align-items:center;margin:0;font-size:.85rem}
#prPlan .pr-line{grid-column:1/-1;display:flex;gap:.6rem;align-items:center;flex-wrap:wrap}#prPlan .pr-line input[type=date]{width:auto;flex:1}
#prPlan button{font:inherit;font-weight:700;font-size:.85rem;width:auto;margin:0;padding:.55rem 1rem;border-radius:2rem;border:1.5px solid #e0cfc8;background:#fff;color:#7a5a4a;cursor:pointer}
#prPlan button.pr-main-btn{background:#b34e1a;border-color:#b34e1a;color:#fff}
#prPlan .pr-actions{display:flex;gap:.5rem;flex-wrap:wrap;margin-top:.7rem}` }, document.head);

  function startEdit() { draft = items.map(x => Object.assign({}, x)); editing = true; render(); }

  function render() {
    box.textContent = "";
    box.hidden = !items.length && !canEdit;        // no plan: others see nothing
    if (box.hidden) return;
    el("h3", { textContent: "PR plan: " + project }, box);
    if (editing) return renderEditor();
    if (!items.length) el("p", { textContent: "No plan yet. Only the Director and the Owner can see this box until you save one." }, box);
    else el("p", { textContent: items.filter(x => x.done).length + " of " + items.length + " designs done" }, box);
    const now = today(), next = new Date(Date.parse(now) + 86400000).toISOString().slice(0, 10);
    items.forEach(it => {
      const row = el("div", { className: "pr-row" + (it.date === now || it.date === next ? " pr-now" : "") }, box);
      const date = el("div", { className: "pr-date" }, row);
      el("b", { textContent: fmt(it.date, { day: "numeric" }) }, date);
      el("span", { textContent: fmt(it.date, { month: "short" }) }, date);
      const main = el("div", { className: "pr-main", textContent: it.title }, row);
      el("small", { textContent: it.date === now ? "Today" : it.date === next ? "Tomorrow" : fmt(it.date, { weekday: "long" }) }, main);
      el("span", { className: "pr-tag" + (it.done ? " ok" : ""), textContent: it.done ? "Design done" : "Design pending" }, row);
    });
    if (canEdit) button(items.length ? "Edit plan" : "Create PR plan", "pr-main-btn", startEdit, el("div", { className: "pr-actions" }, box));
  }

  function renderEditor() {
    el("p", { textContent: "Pick the event date to fill the usual posts, then change anything you need." }, box);
    const fill = el("div", { className: "pr-line" }, box);
    const day = el("input", { type: "date", ariaLabel: "Event date" }, fill);
    button("Fill from event date", "", () => {
      if (!day.value) return alert("Choose the event date first.");
      if (draft.length && !confirm("Replace the current posts?")) return;
      draft = TEMPLATE.map(([n, title]) => {
        const d = new Date(day.value + "T00:00:00Z");
        d.setUTCDate(d.getUTCDate() + n);
        return { date: d.toISOString().slice(0, 10), title, done: false };
      });
      render();
    }, fill);
    draft.forEach((it, i) => {
      const row = el("div", { className: "pr-edit" }, box);
      el("input", { type: "text", value: it.title, maxLength: 100, placeholder: "Post title", ariaLabel: "Post title",
        oninput: e => { it.title = e.target.value; } }, row);
      button("Remove", "", () => { draft.splice(i, 1); render(); }, row);
      const line = el("div", { className: "pr-line" }, row);
      el("input", { type: "date", value: it.date, ariaLabel: "Post date", onchange: e => { it.date = e.target.value; } }, line);
      const label = el("label", {}, line);
      el("input", { type: "checkbox", checked: !!it.done, onchange: e => { it.done = e.target.checked; } }, label);
      el("span", { textContent: "Design done" }, label);
    });
    const actions = el("div", { className: "pr-actions" }, box);
    button("Add post", "", () => { draft.push({ date: "", title: "", done: false }); render(); }, actions);
    button("Cancel", "", () => { editing = false; render(); }, actions);
    const save = button("Save plan", "pr-main-btn", async () => {
      if (draft.some(x => !x.date || !x.title.trim())) return alert("Every post needs a date and a title.");
      if (!draft.length && items.length && !confirm("Delete the whole PR plan?")) return;
      const list = draft.slice().sort((a, b) => a.date.localeCompare(b.date)), name = project;
      save.disabled = true;
      try {
        const r = await call({ action: "savePrPlan", project: name, items: list });
        if (!r.success) alert(r.error || "Could not save.");
        else if (project === name) { items = list; editing = false; return render(); }
      } catch (e) { alert("Network error. The plan was not saved."); }
      save.disabled = false;
    }, actions);
  }

  async function show() {
    const s = getSession(), active = s && s.activeProject, select = document.getElementById("projectSelect");
    if (!select) return;
    if (!box) {
      const host = select.closest("form") || select.parentElement;
      box = el("section", { id: "prPlan" });
      host.parentNode.insertBefore(box, host.nextSibling);   // below the form, so the form order stays
    }
    const name = active ? active.project : "";
    project = name; items = []; canEdit = false; editing = false;
    box.hidden = true;                              // stays hidden until there is something to show
    if (!name || name === CONFIG.BOD_PROJECT) return;
    try {
      const r = await call({ action: "getPrPlan", project: name });
      if (project !== name || !r.success) return;   // switched project meanwhile, or not available
      items = r.items || [];
      canEdit = r.canEdit === true;
      render();
    } catch (e) { console.error("PR plan", e); }
  }

  const open = window._showMainApp;
  window._showMainApp = function () { const out = open.apply(this, arguments); show(); return out; };
  if ((getSession() || {}).activeProject) show();   // page reload: the form may already be open
})();