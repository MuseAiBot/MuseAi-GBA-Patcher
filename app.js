import { applyPatch, bpsInfo, crc32Hex, selfTest } from "./patcher.js";

const $ = (id) => document.getElementById(id);
let rom = null, patch = null, romName = "", patchName = "", patchInfo = null;

function logProof(entry) {
  const key = "museai-gba-patcher-proof";
  const rows = JSON.parse(localStorage.getItem(key) || "[]");
  rows.unshift({ at: new Date().toISOString(), ...entry });
  localStorage.setItem(key, JSON.stringify(rows.slice(0, 100)));
  renderProof();
}
function renderProof() {
  const rows = JSON.parse(localStorage.getItem("museai-gba-patcher-proof") || "[]");
  $("proofLog").innerHTML = rows.length
    ? rows.map((r) => `<div>${r.at} - ${r.result} - ${r.detail || ""}</div>`).join("")
    : "<div>No proof runs yet on this device.</div>";
}
async function sha1Hex(bytes) {
  if (!crypto?.subtle) return "unavailable";
  const digest = await crypto.subtle.digest("SHA-1", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function setStatus(text, kind = "") {
  $("status").textContent = text;
  $("status").className = `status ${kind}`;
}
function refresh() {
  const btn = $("applyBtn");
  $("romSlot").classList.toggle("ready", !!rom);
  $("patchSlot").classList.toggle("ready", !!patch);
  $("romSlot").classList.remove("bad");
  if (!rom || !patch) {
    btn.disabled = true;
    setStatus(rom ? "ROM loaded. Choose a patch." : patch ? "Patch loaded. Choose your exact ROM." : "Choose a ROM and a patch.");
    return;
  }
  if (patchInfo && crc32Hex(rom) !== patchInfo.requiredCrc32) {
    btn.disabled = true;
    $("romSlot").classList.add("bad");
    setStatus(`Source ROM checksum mismatch. ROM CRC32 ${crc32Hex(rom)}, patch requires ${patchInfo.requiredCrc32}. Blocked. This patch was made for a different game file.`, "bad");
    return;
  }
  btn.disabled = false;
  setStatus(patchInfo
    ? `Match. ROM CRC32 ${crc32Hex(rom)} equals required ${patchInfo.requiredCrc32}. Output will verify to ${patchInfo.targetCrc32}.`
    : "IPS patch loaded. IPS has no source checksum, so use the exact game the patch names.", "ok");
}
async function loadRom(file) {
  rom = new Uint8Array(await file.arrayBuffer());
  romName = file.name;
  $("romName").textContent = file.name;
  $("romHash").textContent = `CRC32 ${crc32Hex(rom)} - SHA1 ${await sha1Hex(rom)} - ${rom.length} bytes`;
  refresh();
}
async function loadPatch(file) {
  patch = new Uint8Array(await file.arrayBuffer());
  patchName = file.name;
  patchInfo = null;
  $("patchName").textContent = file.name;
  try {
    patchInfo = bpsInfo(patch);
    $("patchHash").textContent = `Required CRC32 ${patchInfo.requiredCrc32} - target ${patchInfo.targetCrc32} - ${patch.length} bytes`;
  } catch {
    $("patchHash").textContent = `IPS patch - ${patch.length} bytes - no source checksum`;
  }
  refresh();
}
$("romInput").addEventListener("change", (e) => e.target.files[0] && loadRom(e.target.files[0]));
$("patchInput").addEventListener("change", (e) => e.target.files[0] && loadPatch(e.target.files[0]));

$("applyBtn").addEventListener("click", () => {
  try {
    const { output, type } = applyPatch(rom, patch, patchName);
    const outCrc = crc32Hex(output);
    const blob = new Blob([output], { type: "application/octet-stream" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = romName.replace(/\.[^.]+$/, "") + "-patched.gba";
    a.click();
    URL.revokeObjectURL(a.href);
    setStatus(`Pass. ${type} applied. Output CRC32 ${outCrc}, ${output.length} bytes. Download started.`, "ok");
    logProof({ result: "pass", detail: `${type} ${patchName} on ${romName}, output CRC32 ${outCrc}` });
  } catch (err) {
    setStatus(`Blocked. ${err.message}`, "bad");
    logProof({ result: "blocked", detail: err.message });
  }
});
$("selfTestBtn").addEventListener("click", () => {
  const r = selfTest();
  setStatus(r.pass
    ? `Self-test pass. BPS output CRC32 ${r.bpsOutputCrc32}, IPS output CRC32 ${r.ipsOutputCrc32}, mismatch blocked.`
    : "Self-test failed. Do not trust this build.", r.pass ? "ok" : "bad");
  logProof({ result: r.pass ? "self-test-pass" : "self-test-fail", detail: `BPS ${r.bpsOutputCrc32}, IPS ${r.ipsOutputCrc32}` });
});
$("exportBtn").addEventListener("click", () => {
  const blob = new Blob([localStorage.getItem("museai-gba-patcher-proof") || "[]"], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "museai-gba-patcher-proof.json";
  a.click();
  URL.revokeObjectURL(a.href);
});
renderProof();
refresh();
