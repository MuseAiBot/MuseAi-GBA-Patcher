// MuseAi GBA Patcher engine: BPS + IPS, pure JavaScript, no uploads.
// Works in browser, Electron desktop, Capacitor Android, and Node tests.
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
export function crc32Hex(bytes) {
  return crc32(bytes).toString(16).padStart(8, "0");
}

function readVarint(buf, pos) {
  let result = 0, shift = 1;
  while (true) {
    if (pos >= buf.length) throw new Error("Truncated BPS varint");
    const b = buf[pos++];
    result += (b & 0x7f) * shift;
    if (b & 0x80) break;
    shift <<= 7;
    result += shift;
  }
  return [result, pos];
}
function writeVarint(value) {
  const out = [];
  while (true) {
    const b = value & 0x7f;
    value >>= 7;
    if (value === 0) { out.push(0x80 | b); break; }
    out.push(b);
    value -= 1;
  }
  return out;
}
function u32le(buf, pos) {
  return (buf[pos] | (buf[pos + 1] << 8) | (buf[pos + 2] << 16) | (buf[pos + 3] << 24)) >>> 0;
}
function hex32(n) { return n.toString(16).padStart(8, "0"); }

export function bpsInfo(patch) {
  if (patch.length < 16 || String.fromCharCode(...patch.slice(0, 4)) !== "BPS1") {
    throw new Error("Not a BPS patch");
  }
  let pos = 4, sourceSize, targetSize, metaSize;
  [sourceSize, pos] = readVarint(patch, pos);
  [targetSize, pos] = readVarint(patch, pos);
  [metaSize, pos] = readVarint(patch, pos);
  return {
    sourceSize, targetSize, metadataSize: metaSize,
    requiredCrc32: hex32(u32le(patch, patch.length - 12)),
    targetCrc32: hex32(u32le(patch, patch.length - 8)),
    patchCrc32: hex32(u32le(patch, patch.length - 4)),
  };
}

export function applyBps(source, patch) {
  const info = bpsInfo(patch);
  if (crc32(patch.slice(0, -4)) !== parseInt(info.patchCrc32, 16)) {
    throw new Error("BPS patch CRC32 mismatch, patch file is corrupt");
  }
  if (source.length !== info.sourceSize) {
    throw new Error(`BPS source size mismatch: ROM is ${source.length} bytes, patch requires ${info.sourceSize}`);
  }
  if (crc32Hex(source) !== info.requiredCrc32) {
    throw new Error(`Source ROM checksum mismatch: ROM CRC32 ${crc32Hex(source)}, patch requires ${info.requiredCrc32}. Blocked, never force-apply.`);
  }
  let pos = 4, metaSize;
  [, pos] = readVarint(patch, pos);
  [, pos] = readVarint(patch, pos);
  [metaSize, pos] = readVarint(patch, pos);
  pos += metaSize;
  const end = patch.length - 12;
  const target = new Uint8Array(info.targetSize);
  let out = 0, sourceRel = 0, targetRel = 0;
  while (pos < end) {
    let action;
    [action, pos] = readVarint(patch, pos);
    const length = (action >> 2) + 1;
    const kind = action & 3;
    if (kind === 0) {
      target.set(source.slice(out, out + length), out);
      out += length;
    } else if (kind === 1) {
      target.set(patch.slice(pos, pos + length), out);
      pos += length; out += length;
    } else if (kind === 2) {
      let offset;
      [offset, pos] = readVarint(patch, pos);
      sourceRel += (offset >> 1) * (offset & 1 ? -1 : 1);
      target.set(source.slice(sourceRel, sourceRel + length), out);
      sourceRel += length; out += length;
    } else {
      let offset;
      [offset, pos] = readVarint(patch, pos);
      targetRel += (offset >> 1) * (offset & 1 ? -1 : 1);
      for (let i = 0; i < length; i++) target[out++] = target[targetRel++];
    }
  }
  if (out !== info.targetSize) throw new Error(`BPS output size ${out} != target ${info.targetSize}`);
  if (crc32Hex(target) !== info.targetCrc32) throw new Error("BPS output CRC32 mismatch after applying");
  return target;
}

export function createBpsSimple(source, target) {
  const out = [0x42, 0x50, 0x53, 0x31];
  out.push(...writeVarint(source.length), ...writeVarint(target.length), ...writeVarint(0));
  if (target.length) {
    out.push(...writeVarint(((target.length - 1) << 2) | 1), ...target);
  }
  const push32 = (n) => out.push(n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >> 24) & 255);
  push32(crc32(source)); push32(crc32(target));
  push32(crc32(new Uint8Array(out)));
  return new Uint8Array(out);
}

export function applyIps(source, patch) {
  if (String.fromCharCode(...patch.slice(0, 5)) !== "PATCH") throw new Error("Not an IPS patch");
  let target = new Uint8Array(source);
  let pos = 5, truncate = null;
  const ensure = (end) => {
    if (end > target.length) {
      const next = new Uint8Array(end);
      next.set(target);
      target = next;
    }
  };
  while (true) {
    if (String.fromCharCode(...patch.slice(pos, pos + 3)) === "EOF") {
      pos += 3;
      if (pos + 3 <= patch.length) truncate = (patch[pos] << 16) | (patch[pos + 1] << 8) | patch[pos + 2];
      break;
    }
    if (pos + 5 > patch.length) throw new Error("Truncated IPS record");
    const offset = (patch[pos] << 16) | (patch[pos + 1] << 8) | patch[pos + 2]; pos += 3;
    const size = (patch[pos] << 8) | patch[pos + 1]; pos += 2;
    let data;
    if (size === 0) {
      const rleSize = (patch[pos] << 8) | patch[pos + 1]; pos += 2;
      data = new Uint8Array(rleSize).fill(patch[pos]); pos += 1;
    } else {
      data = patch.slice(pos, pos + size); pos += size;
      if (data.length !== size) throw new Error("Truncated IPS data");
    }
    ensure(offset + data.length);
    target.set(data, offset);
  }
  return truncate === null ? target : target.slice(0, truncate);
}

export function applyPatch(source, patch, patchName = "") {
  const name = patchName.toLowerCase();
  if (String.fromCharCode(...patch.slice(0, 4)) === "BPS1" || name.endsWith(".bps")) {
    return { output: applyBps(source, patch), type: "BPS" };
  }
  if (String.fromCharCode(...patch.slice(0, 5)) === "PATCH" || name.endsWith(".ips")) {
    return { output: applyIps(source, patch), type: "IPS" };
  }
  throw new Error("Unknown patch type, expected BPS or IPS");
}

export function selfTest() {
  const source = new Uint8Array(2048);
  for (let i = 0; i < source.length; i++) source[i] = i & 255;
  const target = new Uint8Array(source);
  target.set([68, 69, 77, 79, 84, 69, 68], 100);
  const bps = createBpsSimple(source, target);
  const bpsOut = applyBps(source, bps);
  const bpsPass = crc32Hex(bpsOut) === crc32Hex(target);
  let mismatchBlocked = false;
  try { applyBps(new Uint8Array(2048).fill(7), bps); } catch { mismatchBlocked = true; }
  const ips = new Uint8Array([
    ...[80, 65, 84, 67, 72],
    0, 0, 2, 0, 3, 65, 66, 67,
    0, 0, 8, 0, 0, 0, 4, 90,
    ...[69, 79, 70],
  ]);
  const ipsOut = applyIps(new Uint8Array(16), ips);
  const ipsPass = ipsOut[2] === 65 && ipsOut[8] === 90 && ipsOut[11] === 90;
  return {
    pass: bpsPass && ipsPass && mismatchBlocked,
    bpsOutputCrc32: crc32Hex(bpsOut),
    ipsOutputCrc32: crc32Hex(ipsOut),
    mismatchBlocked,
  };
}
