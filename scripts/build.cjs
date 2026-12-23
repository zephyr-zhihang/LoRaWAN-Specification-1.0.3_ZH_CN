#!/usr/bin/env node
'use strict';

/**
 * 在临时目录中把 `lorawan1.0.3/docs/` 的中英对照 Markdown 整理成适读的网页章节，
 * 再调用 HonKit 构建到仓库根目录的 `_book/`。
 *
 * 设计目标：
 *  - 不修改仓库内上游译文原文（lorawan1.0.3/docs/ 保持原样，方便与原作者仓库同步）；
 *  - 原译文的正文大多以 4 空格缩进书写，直接交给新的 Markdown 解析器会变成代码块；
 *    这里在构建副本中把缩进段落还原为普通段落（英文 + 中文分色显示），并把竖线表格整理为 HTML 表格。
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DOCS = path.join(ROOT, 'lorawan1.0.3', 'docs');
const OUT = path.join(ROOT, '_book');
const STAGE = fs.mkdtempSync(path.join(os.tmpdir(), 'lorawan103-book-'));

const CHAPTERS = [
  ['1.Introduction.md', '01-introduction.md', '第1章 介绍'],
  ['2.Introduction-on-LoRaWAN-options.md', '02-lorawan-options.md', '第2章 LoRaWAN 选项介绍'],
  ['3.ClassA-Physical-Message-Formats.md', '03-physical-message-formats.md', '第3章 物理消息格式'],
  ['4.ClassA-MAC-Message-Formats.md', '04-mac-message-formats.md', '第4章 MAC 消息格式'],
  ['5.ClassA-MAC-Commands.md', '05-mac-commands.md', '第5章 MAC 命令'],
  ['6.ClassA-End-Device-Activation.md', '06-end-device-activation.md', '第6章 终端激活'],
  ['7.ClassA-Retransmissions-back-off.md', '07-retransmissions-back-off.md', '第7章 重传退避'],
  ['8.ClassB-Introduction-to-ClassB.md', '08-introduction-to-classb.md', '第8章 Class B 介绍'],
  ['9.ClassB-Principle-of-synchronous-network-initiated-downlink.md', '09-sync-network-initiated-downlink.md', '第9章 下行同步网络发起原理'],
  ['10.Uplink-frame-in-ClassB-mode.md', '10-uplink-frame-in-classb-mode.md', '第10章 Class B 模式的上行帧'],
  ['11.Downlink-Ping-frame-format.md', '11-downlink-ping-frame-format.md', '第11章 下行 Ping 帧格式'],
  ['12.Beacon-acquisition-and-tracking.md', '12-beacon-acquisition-and-tracking.md', '第12章 信标的捕获与跟踪'],
  ['13.ClassB-Downlink-slot-timing.md', '13-classb-downlink-slot-timing.md', '第13章 Class B 下行时隙时序'],
  ['14.ClassB-MAC-commands.md', '14-classb-mac-commands.md', '第14章 Class B MAC 命令'],
  ['15.Beaconing.md', '15-beaconing.md', '第15章 信标（Class B 选项）'],
  ['16.ClassB-unicast-multicast-downlink-channel-frequencies.md', '16-classb-downlink-channel-frequencies.md', '第16章 Class B 单播/多播下行信道频率'],
  ['17.ClassC-Continuously-listening-end-device.md', '17-classc-continuously-listening-end-device.md', '第17章 Class C：持续监听终端'],
  ['21.Revisions', '21-revisions.md', '附录：修订记录'],
  ['Glossary.md', 'glossary.md', '附录：术语表'],
];

const CJK_RE = /[\u3400-\u9fff\uf900-\ufaff]/;

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function joinLines(lines, lang) {
  let out = '';
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (!out) {
      out = line;
      continue;
    }
    if (lang === 'en') {
      out += ' ' + line;
    } else if (/[A-Za-z0-9)]$/.test(out) && /^[A-Za-z0-9(]/.test(line)) {
      out += ' ' + line;
    } else {
      out += line;
    }
  }
  return out;
}

function renderProse(lines) {
  const runs = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const lang = CJK_RE.test(line) ? 'zh' : 'en';
    const last = runs[runs.length - 1];
    if (last && last.lang === lang) {
      last.lines.push(line);
    } else {
      runs.push({ lang, lines: [line] });
    }
  }
  return runs
    .map((run) => `<p class="tx-${run.lang}">${esc(joinLines(run.lines, run.lang))}</p>`)
    .join('\n');
}

function isSeparatorRow(line) {
  const t = line.trim();
  return /^\|?[\s:+\-|]+\|?$/.test(t) && /-{2,}/.test(t);
}

function splitCells(line) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

function renderPipeBlock(block) {
  const labels = [];
  const rows = [];
  for (const raw of block) {
    const t = raw.trim();
    if (!t) continue;
    if (t.startsWith('|')) {
      if (isSeparatorRow(t)) continue;
      rows.push(splitCells(t));
    } else {
      labels.push(t);
    }
  }

  let html = '';
  for (const label of labels) {
    html += `<p class="field-diagram-title">${esc(label)}</p>\n`;
  }
  if (!rows.length) return html.trimEnd();

  const maxCols = Math.max.apply(null, rows.map((r) => r.length));
  const norm = rows.map((r) => {
    const cells = r.slice();
    while (cells.length < maxCols) cells.push('');
    return cells;
  });

  // 单个位域行：直接渲染为条纹表格
  if (norm.length === 1) {
    html += '<div class="table-wrap"><table class="spec-table spec-strip"><tbody><tr>';
    html += norm[0].map((c) => `<td>${esc(c)}</td>`).join('');
    html += '</tr></tbody></table></div>';
    return html;
  }

  const header = norm[0];
  const body = norm.slice(1);

  html += '<div class="table-wrap"><table class="spec-table">\n';
  html += '<thead><tr>' + header.map((c) => `<th>${esc(c)}</th>`).join('') + '</tr></thead>\n';
  if (body.length) {
    html += '<tbody>\n';
    for (const cells of body) {
      // 信标 BCNPayload 表的分组行（Compulsory common part / Optional part）
      if (maxCols === 7 && cells[1] === 'Compulsory common part' && cells[2] === 'Optional part') {
        html += `<tr><td>${esc(cells[0])}</td><td colspan="4" class="group-cell">${esc(cells[1])}</td><td colspan="2" class="group-cell">${esc(cells[2])}</td></tr>\n`;
      } else {
        html += '<tr>' + cells.map((c) => `<td>${esc(c)}</td>`).join('') + '</tr>\n';
      }
    }
    html += '</tbody>\n';
  }
  html += '</table></div>';
  return html;
}

function renderBlock(block) {
  if (block.some((line) => line.trim().startsWith('|'))) {
    return renderPipeBlock(block);
  }
  return renderProse(block);
}

function transformMarkdown(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      out.push('');
      i++;
      continue;
    }

    if (/^#{1,6}\s/.test(line)) {
      out.push(line.trimEnd());
      out.push('');
      i++;
      continue;
    }

    const img = line.match(/^\s*!\[[^\]]*\]\(\.\/([^)]+)\)\s*$/);
    if (img) {
      out.push(`![示意图](../images/${path.basename(img[1])})`);
      out.push('');
      i++;
      continue;
    }

    if (line.startsWith('    ')) {
      const block = [];
      while (i < lines.length && lines[i].startsWith('    ')) {
        block.push(lines[i].slice(4));
        i++;
      }
      while (block.length && !block[block.length - 1].trim()) block.pop();
      out.push(renderBlock(block));
      out.push('');
      continue;
    }

    // 其余顶层行（如 Glossary.md 的 GFM 表格）原样保留，不加空行以维持表格连续
    out.push(line);
    i++;
  }

  return out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
}

function runHonkit(command) {
  const cli = require.resolve('honkit/bin/honkit.js');
  const res = spawnSync(process.execPath, [cli, command], { cwd: STAGE, stdio: 'inherit' });
  if (res.error) throw res.error;
  if (res.status !== 0) throw new Error(`honkit ${command} failed (exit ${res.status})`);
}

try {
  fs.mkdirSync(path.join(STAGE, 'chapters'), { recursive: true });
  fs.mkdirSync(path.join(STAGE, 'images'), { recursive: true });
  fs.mkdirSync(path.join(STAGE, 'styles'), { recursive: true });

  // 1. 配置文件与前言
  fs.cpSync(path.join(ROOT, 'book.json'), path.join(STAGE, 'book.json'));
  fs.cpSync(path.join(ROOT, 'README.md'), path.join(STAGE, 'README.md'));
  fs.cpSync(path.join(ROOT, 'styles', 'website.css'), path.join(STAGE, 'styles', 'website.css'));

  // 2. 图片资源（全部复制，以便所有引用可用）
  for (const file of fs.readdirSync(DOCS)) {
    if (/\.(png|jpe?g|gif|svg|webp)$/i.test(file)) {
      fs.cpSync(path.join(DOCS, file), path.join(STAGE, 'images', file));
    }
  }

  // 3. 目录（SUMMARY.md）
  let summary = '# Summary\n\n* [前言：关于本书](README.md)\n';
  for (const [, dest, title] of CHAPTERS) {
    summary += `\n* [${title}](chapters/${dest})\n`;
  }
  fs.writeFileSync(path.join(STAGE, 'SUMMARY.md'), summary, 'utf8');

  // 4. 章节内容
  for (const [src, dest] of CHAPTERS) {
    const srcPath = path.join(DOCS, src);
    if (!fs.existsSync(srcPath)) {
      throw new Error(`找不到章节文件: ${src}`);
    }
    const raw = fs.readFileSync(srcPath, 'utf8');
    const content = src === 'Glossary.md' ? raw.replace(/\r\n/g, '\n') : transformMarkdown(raw);
    fs.writeFileSync(path.join(STAGE, 'chapters', dest), content, 'utf8');
  }

  // 5. 构建
  runHonkit('build');

  // 6. 兜底复制静态资源（防止 HonKit 因未识别引用而未复制图片/样式）
  const built = path.join(STAGE, '_book');
  fs.cpSync(path.join(STAGE, 'images'), path.join(built, 'images'), { recursive: true });
  if (!fs.existsSync(path.join(built, 'styles'))) {
    fs.cpSync(path.join(STAGE, 'styles'), path.join(built, 'styles'), { recursive: true });
  }

  // 7. 输出到仓库根目录
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.cpSync(built, OUT, { recursive: true });

  console.log(`Build finished -> ${OUT}`);
  console.log(`Chapters: ${CHAPTERS.length + 1} pages (+ images, styles)`);
} finally {
  fs.rmSync(STAGE, { recursive: true, force: true });
}
