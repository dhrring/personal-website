const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();

// 允许网站域名和本地开发访问
const ALLOWED_ORIGINS = [
  "https://haorui.xyz",
  "https://www.haorui.xyz",
  "http://localhost:3000",
  "http://localhost:5173"
];
app.use(cors({
  origin(origin, cb) {
    if (!origin) return cb(null, true);
    if (ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
    if (/^https:\/\/[a-z0-9-]+\.haorui\.xyz$/i.test(origin)) return cb(null, true);
    if (/^https:\/\/personal-website[a-z0-9-]*\.vercel\.app$/i.test(origin)) return cb(null, true);
    return cb(null, false);
  }
}));
// 文档（PPT/PDF 等）经 base64 编码后体积增大约 1/3，放宽请求体上限
app.use(express.json({ limit: "30mb" }));

// ========== 管理口令 ==========
// 优先 ADMIN_KEY，其次 XMAS_ADMIN_KEY，都没配则用默认值
function adminKey() {
  return process.env.ADMIN_KEY || process.env.XMAS_ADMIN_KEY || 'Hori1224';
}
function keyOk(v) {
  const k = String(v || '');
  return !!k && k === adminKey();
}

// 北京时间字符串 YYYY-MM-DD HH:mm（不依赖 Node 的 ICU 数据）
function beijingTime(ts) {
  const d = new Date((ts || Date.now()) + 8 * 3600 * 1000);
  const p = n => String(n).padStart(2, '0');
  return d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate()) +
         ' ' + p(d.getUTCHours()) + ':' + p(d.getUTCMinutes());
}

// 取真实客户端 IP：Vercel/Cloudflare 会把来源写在 x-forwarded-for 里
function clientIp(req) {
  const h = req.headers || {};
  let raw = h['x-forwarded-for'] || h['x-real-ip'] || h['cf-connecting-ip'] || '';
  if (Array.isArray(raw)) raw = raw[0];
  let ip = String(raw).split(',')[0].trim();
  if (!ip && req.socket && req.socket.remoteAddress) ip = req.socket.remoteAddress;
  ip = ip.replace(/^::ffff:/i, '');
  if (ip === '::1') ip = '127.0.0.1';
  return ip || 'unknown';
}

// ========== 数据存储层（多频道隔离，存于私有 GitHub 仓库） ==========
// 悄悄话数据以 JSON 文件形式存放在私有仓库 whisper-data（仅本人可见）。
// 读取/写入走 GitHub Contents API（全量读-改-写）；并发提交导致 sha 过期时自动重试。
//
// 频道隔离规则：
//   默认频道 (default / 不传) → whispers.json（兼容原有数据）
//   命名频道 (如 mahong)      → whispers-mahong.json

const DATA_OWNER = "dhrring";
const DATA_REPO = "whisper-data";
const DATA_BRANCH = "main";

// 根据频道返回数据文件路径
function getDataPath(channel) {
  if (!channel || channel === 'default') return "whispers.json";
  return `whispers-${channel}.json`;
}

// 读取数据文件：返回 { list, sha }；文件不存在时返回 { list: [], sha: null }
async function readDataFile(channel) {
  const filePath = getDataPath(channel);
  const url = `https://api.github.com/repos/${DATA_OWNER}/${DATA_REPO}/contents/${filePath}?ref=${DATA_BRANCH}`;
  const r = await ghFetch(url);
  if (r.status === 404) return { list: [], sha: null };
  if (!r.ok) throw new Error(`读取数据失败 (${r.status})`);
  const j = await r.json();
  const text = Buffer.from(j.content, 'base64').toString('utf8');
  return { list: JSON.parse(text), sha: j.sha };
}

// 写入数据文件（全量覆盖，带 sha）。sha 冲突时由上层捕获状态码并重试
async function writeDataFile(channel, list, sha) {
  const filePath = getDataPath(channel);
  const url = `https://api.github.com/repos/${DATA_OWNER}/${DATA_REPO}/contents/${filePath}`;
  const content = Buffer.from(JSON.stringify(list, null, 2), 'utf8').toString('base64');
  const r = await ghFetch(url, {
    method: 'PUT',
    body: JSON.stringify({
      message: `whisper: update ${filePath}`,
      content,
      branch: DATA_BRANCH,
      ...(sha ? { sha } : {})
    })
  });
  if (!r.ok) {
    const t = await r.text();
    const err = new Error(`写入数据失败 (${r.status}): ${t.substring(0, 120)}`);
    err.status = r.status;
    throw err;
  }
  return r.json();
}

// 读取指定频道的所有留言
async function readWhispers(channel) {
  try {
    const { list } = await readDataFile(channel);
    return Array.isArray(list) ? list : [];
  } catch (e) {
    console.error("读取悄悄话失败:", e.message);
    return [];
  }
}

// 写入指定频道的留言：读最新 sha → 全量覆盖；并发冲突(409/422)时重新读 sha 重试，最多 3 次
async function writeWhispers(channel, list, attempt = 1) {
  let sha;
  try {
    sha = (await readDataFile(channel)).sha;
  } catch (e) {
    sha = null;
  }
  try {
    await writeDataFile(channel, list, sha);
  } catch (e) {
    if ((e.status === 409 || e.status === 422) && attempt < 3) {
      return writeWhispers(channel, list, attempt + 1);
    }
    throw e;
  }
}

// ========== 文件上传到 GitHub 图床（图片 + 文档） ==========
const GITHUB_OWNER = "dhrring";
const GITHUB_REPO = "img-host";
const GITHUB_BRANCH = "main";
const CDN_PREFIX = "https://cdn.jsdelivr.net/gh/dhrring/img-host@main/";

// 生成按日期分目录的文件路径
function buildFilePath(filename) {
  const now = new Date();
  const datePath = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')}`;
  const randomStr = Math.random().toString(36).substring(2, 8);
  // 保留原始扩展名（图片 .jpg/.png，文档 .pdf/.docx/.pptx 等），统一转小写
  let ext = path.extname(filename) || '.bin';
  ext = ext.toLowerCase();
  const baseName = path.basename(filename, ext).replace(/[^a-zA-Z0-9_-]/g, '_').substring(0, 30) || 'file';
  return `${datePath}/${Date.now()}-${randomStr}-${baseName}${ext}`;
}

async function ghFetch(url, options) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error("GITHUB_TOKEN 未配置");
  return fetch(url, {
    ...options,
    headers: {
      'Authorization': `token ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'personal-website',
      ...(options && options.headers ? options.headers : {})
    }
  });
}

// 通过 Git Data API（blob → tree → commit → ref）上传，单文件最大约 100MB
// Contents API 仅支持 1MB 以内文件，无法满足文档上传需求
async function commitFileToGitHub(filePath, base64Data, attempt = 1) {
  const base = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}`;

  // 1. 获取分支最新 commit
  const refRes = await ghFetch(`${base}/git/ref/heads/${GITHUB_BRANCH}`);
  if (!refRes.ok) throw new Error(`获取分支引用失败 (${refRes.status})`);
  const refData = await refRes.json();
  const parentCommitSha = refData.object.sha;

  // 2. 获取父 commit 的 tree
  const commitRes = await ghFetch(`${base}/git/commits/${parentCommitSha}`);
  if (!commitRes.ok) throw new Error(`获取提交信息失败 (${commitRes.status})`);
  const commitData = await commitRes.json();
  const baseTreeSha = commitData.tree.sha;

  // 3. 创建 blob（base64）
  const blobRes = await ghFetch(`${base}/git/blobs`, {
    method: 'POST',
    body: JSON.stringify({ content: base64Data, encoding: 'base64' })
  });
  if (!blobRes.ok) {
    const t = await blobRes.text();
    throw new Error(`创建文件块失败 (${blobRes.status}): ${t.substring(0, 150)}`);
  }
  const blobData = await blobRes.json();

  // 4. 基于原 tree 创建新 tree
  const treeRes = await ghFetch(`${base}/git/trees`, {
    method: 'POST',
    body: JSON.stringify({
      base_tree: baseTreeSha,
      tree: [{ path: filePath, mode: '100644', type: 'blob', sha: blobData.sha }]
    })
  });
  if (!treeRes.ok) throw new Error(`创建目录树失败 (${treeRes.status})`);
  const treeData = await treeRes.json();

  // 5. 创建 commit
  const newCommitRes = await ghFetch(`${base}/git/commits`, {
    method: 'POST',
    body: JSON.stringify({
      message: `upload: ${filePath}`,
      tree: treeData.sha,
      parents: [parentCommitSha]
    })
  });
  if (!newCommitRes.ok) throw new Error(`创建提交失败 (${newCommitRes.status})`);
  const newCommitData = await newCommitRes.json();

  // 6. 更新分支引用（fast-forward）。并发冲突时有限重试
  const updateRes = await ghFetch(`${base}/git/refs/heads/${GITHUB_BRANCH}`, {
    method: 'PATCH',
    body: JSON.stringify({ sha: newCommitData.sha, force: false })
  });
  if (!updateRes.ok) {
    if (attempt < 3) {
      // 引用过期（并发上传），重新基于最新提交再走一遍
      return commitFileToGitHub(filePath, base64Data, attempt + 1);
    }
    throw new Error(`更新分支引用失败 (${updateRes.status})`);
  }
  return newCommitData.sha;
}

// 上传并返回 jsDelivr CDN 地址
async function uploadToGitHub(base64Data, filename) {
  if (!process.env.GITHUB_TOKEN) throw new Error("GITHUB_TOKEN 未配置");
  const filePath = buildFilePath(filename);
  await commitFileToGitHub(filePath, base64Data);
  return `${CDN_PREFIX}${filePath}`;
}

// 只接受本图床的地址，避免被塞外链
function safeImg(u) {
  const s = String(u || '').trim();
  if (s.length > 300) return '';
  return s.indexOf(CDN_PREFIX) === 0 ? s : '';
}

// jsDelivr 会对 .docx/.pptx/.pdf 等文档返回 403，图片正常。
// 图片继续走 CDN；文档统一换成本站同源代理 /api/file，这样不管用哪个域名打开后台都能下。
const IMG_EXT = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp', '.ico'];

// 把图床地址还原成仓库内的相对路径
function cdnRelative(u) {
  const s = String(u || '').trim();
  if (s.indexOf(CDN_PREFIX) === 0) return s.slice(CDN_PREFIX.length);
  const m = s.match(/^https?:\/\/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/[^/]+\/(.+)$/i);
  return m ? m[1] : '';
}

// 文档地址 → 站内代理地址；图片或非本图床地址原样返回
function docProxyUrl(u) {
  const p = cdnRelative(u);
  if (!p) return u;
  const ext = path.extname(p.split('?')[0]).toLowerCase();
  if (IMG_EXT.indexOf(ext) !== -1) return u;
  return `/api/file?p=${encodeURIComponent(p)}`;
}

// 复制一条留言，只替换其中的文档地址（图片不动）
function proxifyFiles(w) {
  const o = Object.assign({}, w);
  if (Array.isArray(o.files)) {
    o.files = o.files.map(f => Object.assign({}, f, { url: docProxyUrl(f && f.url) }));
  }
  return o;
}

// ========== API 接口 ==========

// 【诊断】检查存储（私有 GitHub 仓库）与出站网络状态
app.get("/api/diag", async (req, res) => {
  const result = { time: new Date().toISOString(), storage: "github-private-repo" };
  result.githubTokenSet = !!process.env.GITHUB_TOKEN;
  result.dataRepo = `${DATA_OWNER}/${DATA_REPO}`;
  // 实测读取数据仓库默认频道
  try {
    const start = Date.now();
    const { list, sha } = await readDataFile('default');
    result.dataReadOk = true;
    result.dataCount = Array.isArray(list) ? list.length : -1;
    result.dataReadMs = Date.now() - start;
    result.dataSha = sha ? sha.slice(0, 7) : null;
  } catch (e) {
    result.dataReadOk = false;
    result.dataReadError = e.message;
  }
  // 对照：出站网络与 DNS（访问 GitHub API）
  try {
    const cr = await fetch("https://api.github.com/zen", {
      signal: AbortSignal.timeout(6000),
      headers: { "User-Agent": "diag" }
    });
    result.controlGithubStatus = cr.status;
  } catch (e) {
    result.controlGithubError = e.name + ": " + e.message;
  }
  res.json(result);
});

// 【接口 1】获取指定频道的悄悄话
//   GET /api/whispers?channel=mahong        公开：不含 IP / UA
//   GET /api/whispers?key=口令              树主：含 IP / UA / 昵称
app.get("/api/whispers", async (req, res) => {
  const channel = req.query.channel || 'default';
  const list = await readWhispers(channel);
  const key = String(req.query.key || req.headers['x-admin-key'] || '');

  if (key && keyOk(key)) {
    return res.json(list.map(proxifyFiles));
  }
  res.json(list.map(w => {
    const o = Object.assign({}, w);
    delete o.ip;
    delete o.ua;
    return proxifyFiles(o);
  }));
});

// 【接口 2】提交新悄悄话到指定频道（自动记录昵称 / IP / UA / 北京时间）
app.post("/api/whispers", async (req, res) => {
  try {
    const channel = req.body.channel || req.query.channel || 'default';
    const list = await readWhispers(channel);
    const newMsg = req.body;

    // 不把 channel 字段存进留言数据
    delete newMsg.channel;

    newMsg.name = String(newMsg.name || '').replace(/\s+/g, ' ').trim().slice(0, 20) || '匿名朋友';
    newMsg.ip = clientIp(req);
    newMsg.ua = String(req.headers['user-agent'] || '').slice(0, 220);
    newMsg.time = beijingTime(Date.now());

    if (!newMsg.id) {
      newMsg.id = Date.now();
    }
    // 确保 images 是数组
    if (!Array.isArray(newMsg.images)) {
      newMsg.images = [];
    }
    // 确保 files 是数组（文档附件）
    if (!Array.isArray(newMsg.files)) {
      newMsg.files = [];
    }

    list.push(newMsg);
    await writeWhispers(channel, list);
    res.json({ success: true });
  } catch (e) {
    console.error("写入留言失败:", e);
    res.status(500).json({ success: false, error: e.message });
  }
});

// 【接口 3】删除一条悄悄话（需口令）
app.post("/api/whispers/delete", async (req, res) => {
  const body = req.body || {};
  if (!keyOk(body.key)) {
    return res.status(401).json({ success: false, error: '口令不对' });
  }
  try {
    const channel = body.channel || 'default';
    const id = String(body.id || '');
    const list = await readWhispers(channel);
    const next = list.filter(w => String(w.id) !== id);
    if (next.length === list.length) {
      return res.status(404).json({ success: false, error: '这条不在了' });
    }
    await writeWhispers(channel, next);
    res.json({ success: true, total: next.length });
  } catch (e) {
    console.error("删除留言失败:", e);
    res.status(500).json({ success: false, error: e.message });
  }
});

// 【接口 4】通用文件上传（图片压缩后 / 文档原始 base64，后端转存到 GitHub 图床）
// 所有频道共用同一个图床，文件本身不涉及隐私隔离
// 兼容字段：data（新，通用）或 image（旧，图片）
app.post("/api/upload", async (req, res) => {
  try {
    const data = req.body.data || req.body.image;
    const { filename } = req.body;
    if (!data) {
      return res.status(400).json({ success: false, error: "缺少文件数据" });
    }

    const safeName = (filename || "file.bin").replace(/[^a-zA-Z0-9._-]/g, '_');
    const url = await uploadToGitHub(data, safeName);
    res.json({ success: true, url });
  } catch (e) {
    console.error("上传文件失败:", e);
    res.status(500).json({ success: false, error: e.message });
  }
});

// 【接口 4-2】文档同源下载代理
// jsDelivr 对 .docx/.pptx 等文档直接返回 403（图片没事），这里从图床仓库取原始字节回传给浏览器。
// 路径限定在 yyyy/mm/dd/文件名，避免被拿来当任意代理。
app.get("/api/file", async (req, res) => {
  try {
    const p = String(req.query.p || '').replace(/^\/+/, '');
    if (!/^\d{4}\/\d{2}\/\d{2}\/[A-Za-z0-9._-]+$/.test(p)) {
      return res.status(400).json({ success: false, error: '路径不合法' });
    }
    const api = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${p}?ref=${GITHUB_BRANCH}`;
    const token = process.env.GITHUB_TOKEN;
    const r = await fetch(api, {
      headers: {
        'Accept': 'application/vnd.github.raw',
        'User-Agent': 'personal-website',
        ...(token ? { 'Authorization': `token ${token}` } : {})
      }
    });
    if (!r.ok) {
      console.error('文档代理失败:', r.status, p);
      return res.status(502).json({ success: false, error: `取文件失败 (${r.status})` });
    }
    const buf = Buffer.from(await r.arrayBuffer());
    const ext = path.extname(p).toLowerCase();
    const name = path.basename(p);
    const TYPES = {
      '.pdf': 'application/pdf',
      '.doc': 'application/msword',
      '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      '.ppt': 'application/vnd.ms-powerpoint',
      '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      '.xls': 'application/vnd.ms-excel',
      '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      '.csv': 'text/csv; charset=utf-8',
      '.txt': 'text/plain; charset=utf-8',
      '.zip': 'application/zip'
    };
    res.setHeader('Content-Type', TYPES[ext] || 'application/octet-stream');
    res.setHeader('Content-Length', String(buf.length));
    res.setHeader('Content-Disposition', `attachment; filename="${name}"; filename*=UTF-8''${encodeURIComponent(name)}`);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.send(buf);
  } catch (e) {
    console.error('文档代理异常:', e);
    res.status(500).json({ success: false, error: '文档代理失败' });
  }
});

// ========== 圣诞树（单向留言墙） ==========
// 语义：只有「朋友 → 我」这一个方向。所有留言默认不公开，树主挑中的才会挂到树上。
// 每条留言都会记录提交者 IP，只有树主凭口令才能看到（公开接口只返回挂件和挑中的那几条）。
//
// 数据文件：whisper-data 仓库中的 whispers-xmas.json
// {
//   owner, treeNo, updatedAt,
//   wishes: [{ id, name, text, ornament, ornamentUrl, image, ip, ua, time, ts, pinned, hidden, pinAt }]
// }

const XMAS_CHANNEL = 'xmas';
const XMAS_ORNAMENTS = [
  'snowflake', 'snowman', 'santa', 'gingerbread', 'stocking', 'gift', 'bell', 'candy',
  'holly', 'pinecone', 'cocoa', 'star', 'reindeer', 'candle', 'mitten', 'bow', 'custom'
];
const XMAS_MAX_NAME = 20;
const XMAS_MAX_TEXT = 500;
const XMAS_CAP = 3000;          // 硬上限，防止无限增长
const XMAS_IP_WINDOW = 10 * 60 * 1000;  // 同一 IP 的统计窗口
const XMAS_IP_QUOTA = 3;        // 窗口内同一 IP 最多挂几条

function emptyXmas() {
  return { owner: '食堂打烊', treeNo: 'HRXMAS', updatedAt: null, wishes: [] };
}

async function readXmas() {
  const { list, sha } = await readDataFile(XMAS_CHANNEL);
  const data = (list && typeof list === 'object' && !Array.isArray(list)) ? list : emptyXmas();
  if (!Array.isArray(data.wishes)) data.wishes = [];
  if (!data.owner) data.owner = '食堂打烊';
  if (!data.treeNo) data.treeNo = 'HRXMAS';
  return { data, sha };
}

// 读-改-写。mutator 返回非空字符串表示拒绝（不落盘）。
// sha 冲突（并发写入）时重新读取后重试，最多 3 次。
async function mutateXmas(mutator, attempt = 1) {
  const { data, sha } = await readXmas();
  const blocked = mutator(data);
  if (blocked) return { data, blocked };
  data.updatedAt = new Date().toISOString();
  try {
    await writeDataFile(XMAS_CHANNEL, data, sha);
  } catch (e) {
    if ((e.status === 409 || e.status === 422) && attempt < 3) {
      return mutateXmas(mutator, attempt + 1);
    }
    throw e;
  }
  return { data, blocked: null };
}

// 【接口 5】公开读取圣诞树：只给挂件清单 + 树主挑中公开的那几条正文
app.get("/api/xmas", async (req, res) => {
  try {
    const { data } = await readXmas();
    const visible = data.wishes
      .filter(w => !w.hidden)
      .sort((a, b) => (a.ts || 0) - (b.ts || 0));

    const pinned = visible
      .filter(w => w.pinned)
      .sort((a, b) => (b.pinAt || b.ts || 0) - (a.pinAt || a.ts || 0))
      .map(w => ({
        id: w.id, name: w.name, text: w.text,
        ornament: w.ornament, ornamentUrl: w.ornamentUrl || null,
        image: w.image || null, time: w.time
      }));

    // 其余只给"挂了什么、谁挂的"，不带正文，也不带附图
    const hang = visible.map(w => ({
      id: w.id, name: w.name, ornament: w.ornament,
      ornamentUrl: w.ornamentUrl || null, pinned: !!w.pinned
    }));

    res.json({
      ok: true,
      owner: data.owner,
      treeNo: data.treeNo,
      updatedAt: data.updatedAt || null,
      total: visible.length,
      pinned,
      hang
    });
  } catch (e) {
    console.error("读取圣诞树失败:", e.message);
    res.status(500).json({ ok: false, error: "树暂时没连上" });
  }
});

// 【接口 6】提交一条祝福：只进不出，自动记录 IP / UA / 时间，默认不公开
// 可带一张附图（image）与自定义礼物封面（ornament=custom + ornamentUrl）
app.post("/api/xmas", async (req, res) => {
  try {
    const body = req.body || {};
    const name = String(body.name || '').replace(/\s+/g, ' ').trim().slice(0, XMAS_MAX_NAME);
    const text = String(body.text || '').trim().slice(0, XMAS_MAX_TEXT);
    let ornament = String(body.ornament || 'snowflake');
    const ornamentUrl = safeImg(body.ornamentUrl);
    const image = safeImg(body.image);

    if (XMAS_ORNAMENTS.indexOf(ornament) === -1) ornament = 'snowflake';
    if (ornament === 'custom' && !ornamentUrl) ornament = 'snowflake';

    if (!text && !image) return res.status(400).json({ ok: false, error: '总得写句话吧' });

    const ip = clientIp(req);
    const now = Date.now();
    const id = now.toString(36) + Math.random().toString(36).slice(2, 7);

    const { blocked } = await mutateXmas(function (data) {
      const recent = data.wishes.filter(w => w.ip === ip && now - (w.ts || 0) < XMAS_IP_WINDOW);
      if (recent.length >= XMAS_IP_QUOTA) return 'frequent';
      if (data.wishes.length >= XMAS_CAP) return 'full';
      data.wishes.push({
        id: id,
        name: name || '匿名朋友',
        text: text,
        ornament: ornament,
        ornamentUrl: ornament === 'custom' ? ornamentUrl : null,
        image: image || null,
        ip: ip,
        ua: String(req.headers['user-agent'] || '').slice(0, 220),
        time: beijingTime(now),
        ts: now,
        pinned: false,
        hidden: false
      });
      return null;
    });

    if (blocked === 'frequent') {
      return res.status(429).json({ ok: false, error: '你刚挂过几条啦，歇一会儿再来' });
    }
    if (blocked === 'full') {
      return res.status(429).json({ ok: false, error: '树上挂满了，等树主整理一下' });
    }
    res.json({ ok: true, id: id });
  } catch (e) {
    console.error("写入圣诞树失败:", e);
    res.status(500).json({ ok: false, error: "服务器打了个嗝，稍后再试" });
  }
});

// 【接口 7】树主后台：凭口令查看全部（含 IP）/ 置顶 / 取消置顶 / 隐藏 / 恢复 / 删除
app.post("/api/xmas/admin", async (req, res) => {
  const body = req.body || {};
  const key = String(body.key || req.headers['x-xmas-key'] || '');
  if (!keyOk(key)) {
    return res.status(401).json({ ok: false, error: '口令不对' });
  }

  const action = String(body.action || 'list');

  try {
    if (action === 'list') {
      const { data } = await readXmas();
      const wishes = data.wishes.slice().sort((a, b) => (b.ts || 0) - (a.ts || 0));
      return res.json({
        ok: true,
        owner: data.owner,
        treeNo: data.treeNo,
        updatedAt: data.updatedAt || null,
        total: wishes.length,
        wishes: wishes
      });
    }

    const id = String(body.id || '');
    if (!id) return res.status(400).json({ ok: false, error: '缺少 id' });

    if (action === 'delete') {
      const r = await mutateXmas(function (data) {
        const before = data.wishes.length;
        data.wishes = data.wishes.filter(w => w.id !== id);
        return data.wishes.length === before ? 'missing' : null;
      });
      if (r.blocked) return res.status(404).json({ ok: false, error: '这条留言不在了' });
      return res.json({ ok: true, total: r.data.wishes.length });
    }

    if (action === 'pin' || action === 'unpin' || action === 'hide' || action === 'show') {
      const r = await mutateXmas(function (data) {
        const w = data.wishes.find(x => x.id === id);
        if (!w) return 'missing';
        if (action === 'pin') { w.pinned = true; w.hidden = false; w.pinAt = Date.now(); }
        if (action === 'unpin') { w.pinned = false; }
        if (action === 'hide') { w.hidden = true; w.pinned = false; }
        if (action === 'show') { w.hidden = false; }
        return null;
      });
      if (r.blocked) return res.status(404).json({ ok: false, error: '这条留言不在了' });
      return res.json({ ok: true, total: r.data.wishes.length });
    }

    return res.status(400).json({ ok: false, error: '未知操作' });
  } catch (e) {
    console.error("圣诞树管理失败:", e);
    res.status(500).json({ ok: false, error: e.message });
  }
});

// 启动端口
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("服务启动成功"));

module.exports = app;
