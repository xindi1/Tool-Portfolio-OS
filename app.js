
const STORAGE_KEY = "toolPortfolioOS.v1";
let tools = [];
let currentView = "dashboard";

const $ = sel => document.querySelector(sel);
const $$ = sel => [...document.querySelectorAll(sel)];
const money = n => "$" + (Number(n || 0)).toLocaleString();

function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(tools)); }
function load(){
  const stored = localStorage.getItem(STORAGE_KEY);
  tools = stored ? JSON.parse(stored) : (window.STARTER_TOOLS || []);
  render();
}
function titleFor(view){
  return {dashboard:"Dashboard", catalog:"Catalog", push:"Push Next", add:"Add / Edit", data:"Data"}[view] || "Dashboard";
}
function nav(view){
  currentView = view;
  $$(".view").forEach(v=>v.classList.remove("active"));
  $("#" + view + "View").classList.add("active");
  $$(".navBtn").forEach(b=>b.classList.toggle("active", b.dataset.nav===view));
  $("#viewTitle").textContent = titleFor(view);
  if(view==="add" && $("#editIndex").value === "") resetForm(false);
  render();
}
function scorePush(t){
  const p = Number(t.priority || 5), s = Number(t.signal || 0);
  const tierScore = {A:4,B:3,C:2,D:1}[t.tier] || 0;
  const statusScore = ["Active","Waiting","Follow-up","Not Started"].includes(t.status) ? 2 : 0;
  const next = t.nextAction ? 2 : 0;
  return (6-p)*3 + s*2 + tierScore*2 + statusScore + next;
}
function card(t, i){
  return `
  <article class="toolCard">
    <div class="toolTop">
      <div>
        <div class="toolTitle">#${t.part ?? ""} · ${escapeHtml(t.name || "Untitled")}</div>
        <div class="toolMeta">${escapeHtml(t.category||"")} · ${escapeHtml(t.type||"")} · ${escapeHtml(t.persona||"")}</div>
      </div>
      <span class="badge gold">Tier ${escapeHtml(t.tier||"-")}</span>
    </div>
    <div class="badges">
      <span class="badge">P${escapeHtml(t.priority||"-")}</span>
      <span class="badge">S${escapeHtml(t.signal||"0")}</span>
      <span class="badge gray">${escapeHtml(t.status||"")}</span>
    </div>
    <div class="valueRow">
      <span>Now: <b>${money(t.estValue)}</b></span>
      <span>Upside: <b>${money(t.upsideLow)}–${money(t.upsideHigh)}</b></span>
    </div>
    ${t.play ? `<div class="actionText"><b>Play:</b> ${escapeHtml(t.play)}</div>` : ""}
    ${t.nextAction ? `<div class="actionText"><b>Next:</b> ${escapeHtml(t.nextAction)}</div>` : ""}
    <div class="cardBtns">
      <button onclick="editTool(${i})">Edit</button>
      <button onclick="duplicateTool(${i})">Duplicate</button>
    </div>
  </article>`;
}
function render(){
  renderDashboard();
  renderCatalog();
  renderPush();
}
function renderDashboard(){
  const total = tools.reduce((a,t)=>a+Number(t.estValue||0),0);
  const low = tools.reduce((a,t)=>a+Number(t.upsideLow||0),0);
  const high = tools.reduce((a,t)=>a+Number(t.upsideHigh||0),0);
  $("#totalCurrent").textContent = money(total);
  $("#totalUpside").textContent = `Upside: ${money(low)}–${money(high)}`;
  $("#toolCount").textContent = tools.length;
  $("#tierACount").textContent = tools.filter(t=>t.tier==="A").length;
  $("#priorityOneCount").textContent = tools.filter(t=>String(t.priority)==="1").length;
  $("#needsActionCount").textContent = tools.filter(t=>t.nextAction && ["Active","Waiting","Follow-up"].includes(t.status)).length;
  const top = [...tools].sort((a,b)=>Number(b.estValue||0)-Number(a.estValue||0)).slice(0,5);
  $("#topAssets").innerHTML = top.length ? top.map(t=>card(t, tools.indexOf(t))).join("") : `<div class="empty">No tools yet.</div>`;
  const push = [...tools].sort((a,b)=>scorePush(b)-scorePush(a)).slice(0,3);
  $("#pushPreview").innerHTML = push.length ? push.map(t=>card(t, tools.indexOf(t))).join("") : `<div class="empty">No push candidates yet.</div>`;
}
function filteredTools(){
  const q = $("#searchInput").value.toLowerCase();
  const pf = $("#priorityFilter").value;
  const tf = $("#tierFilter").value;
  const sf = $("#statusFilter").value;
  return tools.filter(t=>{
    const text = [t.name,t.category,t.persona,t.useCase,t.play,t.notes].join(" ").toLowerCase();
    return (!q || text.includes(q)) && (!pf || String(t.priority)===pf) && (!tf || t.tier===tf) && (!sf || t.status===sf);
  });
}
function renderCatalog(){
  if(!$("#catalogList")) return;
  const list = filteredTools();
  $("#catalogList").innerHTML = list.length ? list.map(t=>card(t, tools.indexOf(t))).join("") : `<div class="empty">No matches.</div>`;
}
function renderPush(){
  const list = [...tools].sort((a,b)=>scorePush(b)-scorePush(a)).slice(0,30);
  $("#pushList").innerHTML = list.length ? list.map(t=>card(t, tools.indexOf(t))).join("") : `<div class="empty">No tools yet.</div>`;
}
function getForm(){
  const val = id => $("#" + id).value;
  const num = id => Number(val(id)||0);
  return {
    part: val("part") ? Number(val("part")) : nextPart(),
    name: val("name"), type: val("type"), category: val("category"), persona: val("persona"),
    useCase: val("useCase"), play: val("play"), priority: val("priority"), signal: val("signal"),
    status: val("status"), estValue: num("estValue"), tier: val("tier"), upsideLow: num("upsideLow"), upsideHigh: num("upsideHigh"),
    lastTouch: val("lastTouch"), nextAction: val("nextAction"), source: val("source"), notes: val("notes")
  };
}
function setForm(t, i=""){
  $("#editIndex").value = i;
  ["part","name","type","category","persona","useCase","play","priority","signal","status","estValue","tier","upsideLow","upsideHigh","lastTouch","nextAction","source","notes"].forEach(k=>{
    if($("#"+k)) $("#"+k).value = t?.[k] ?? "";
  });
}
function resetForm(clearEdit=true){
  $("#toolForm").reset();
  $("#part").value = nextPart();
  $("#priority").value = "2"; $("#signal").value = "0"; $("#status").value = "Not Started"; $("#tier").value = "C";
  if(clearEdit) $("#editIndex").value = "";
}
function nextPart(){
  return Math.max(-1,...tools.map(t=>Number(t.part)).filter(n=>!isNaN(n))) + 1;
}
function editTool(i){ setForm(tools[i], i); nav("add"); }
function duplicateTool(i){
  const t = {...tools[i], part: nextPart(), name: tools[i].name + " Copy", status:"Not Started", signal:"0", lastTouch:"", nextAction:""};
  tools.push(t); save(); render(); editTool(tools.length-1);
}
function escapeHtml(s){ return String(s ?? "").replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m])); }
function download(filename, text, type="application/json"){
  const blob = new Blob([text], {type});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = filename; a.click();
  URL.revokeObjectURL(a.href);
}
function toCsv(){
  const keys = ["part","name","type","category","persona","useCase","play","priority","signal","status","lastTouch","nextAction","source","notes","estValue","tier","upsideLow","upsideHigh"];
  const rows = [keys.join(",")].concat(tools.map(t=>keys.map(k=>`"${String(t[k]??"").replace(/"/g,'""')}"`).join(",")));
  return rows.join("\n");
}
document.addEventListener("DOMContentLoaded", ()=>{
  load();
  $$(".navBtn,.miniBtn").forEach(b=>b.addEventListener("click",()=>nav(b.dataset.nav)));
  $("#fab").addEventListener("click",()=>{ resetForm(); nav("add"); });
  $("#themeBtn").addEventListener("click",()=>{
    const dark = document.documentElement.getAttribute("data-theme")==="dark";
    document.documentElement.setAttribute("data-theme", dark ? "" : "dark");
    localStorage.setItem("toolPortfolioTheme", dark ? "" : "dark");
  });
  const theme = localStorage.getItem("toolPortfolioTheme"); if(theme) document.documentElement.setAttribute("data-theme", theme);
  ["searchInput","priorityFilter","tierFilter","statusFilter"].forEach(id=>$("#"+id).addEventListener("input", renderCatalog));
  $("#toolForm").addEventListener("submit", e=>{
    e.preventDefault();
    const t = getForm();
    const i = $("#editIndex").value;
    if(i !== "") tools[Number(i)] = t; else tools.push(t);
    tools.sort((a,b)=>Number(a.part)-Number(b.part));
    save(); render(); resetForm(); nav("catalog");
  });
  $("#resetFormBtn").addEventListener("click",()=>resetForm());
  $("#exportJson").addEventListener("click",()=>download("tool-portfolio-os-export.json", JSON.stringify(tools,null,2)));
  $("#exportCsv").addEventListener("click",()=>download("tool-portfolio-os-export.csv", toCsv(), "text/csv"));
  $("#importBtn").addEventListener("click",()=>$("#importFile").click());
  $("#importFile").addEventListener("change", async e=>{
    const file = e.target.files[0]; if(!file) return;
    const text = await file.text();
    tools = JSON.parse(text);
    save(); render(); alert("Imported.");
  });
  $("#resetData").addEventListener("click",()=>{
    if(confirm("Reset to starter catalog? This replaces local data.")){
      tools = window.STARTER_TOOLS || []; save(); render(); nav("dashboard");
    }
  });
  if("serviceWorker" in navigator) navigator.serviceWorker.register("service-worker.js");
});
