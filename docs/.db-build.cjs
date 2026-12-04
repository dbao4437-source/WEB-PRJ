const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { once } = require('node:events');
const http = require('node:http');
const { withEdge } = require('../backend/test/edge-browser.cjs');

const [original, scratch] = process.argv.slice(2);
const originalXml = execFileSync('tar.exe', ['-xOf', original, 'word/document.xml'], { encoding: 'utf8' });
const sections = [];
const add = (style, text) => sections.at(-1).push({ style, text });
require('./.db-content.cjs')({
  h1: (text) => { sections.push([]); add('Heading1', text); },
  h2: (text) => add('Heading2', text),
  p: (text) => add('Normal', text),
  bullet: (text) => add('Bullet', text),
  code: (text) => add('Code', text),
  source: (text) => add('Source', `Tra mã nguồn — ${text}`),
  table: (headers, rows, widths) => sections.at(-1).push({ style: 'table', headers, rows, widths }),
});

const escape = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
const inline = (s, br) => s.split('\n').map(escape).join(br);
const paragraph = ({ style, text }, pageBreak = false, afterTable = false) => {
  const runs = text.split('\n').map((line) => `<w:t xml:space="preserve">${escape(line)}</w:t>`).join('<w:br/>');
  return `<w:p><w:pPr><w:pStyle w:val="${style}"/>${pageBreak ? '<w:pageBreakBefore/>' : ''}${style === 'Bullet' ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>' : ''}${afterTable && style === 'Normal' ? '<w:spacing w:before="130"/>' : ''}</w:pPr><w:r>${runs}</w:r></w:p>`;
};
const row = (cells, widths, header = false) => '<w:tr><w:trPr><w:cantSplit/>' + (header ? '<w:tblHeader/>' : '') + '</w:trPr>' +
  cells.map((text, i) => `<w:tc><w:tcPr><w:tcW w:w="${widths[i]}" w:type="dxa"/>${header ? '<w:shd w:val="clear" w:fill="DFE8F1"/>' : ''}<w:vAlign w:val="top"/></w:tcPr>${paragraph({ style: header ? 'TableHeader' : 'TableText', text })}</w:tc>`).join('') + '</w:tr>';
const table = ({ headers, rows, widths }) => {
  const columns = widths.map((w) => Math.round(w * 9360));
  const borders = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((x) => `<w:${x} w:val="single" w:sz="5" w:color="D9D9D9"/>`).join('');
  return `<w:tbl><w:tblPr><w:tblW w:w="9360" w:type="dxa"/><w:tblBorders>${borders}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="74" w:type="dxa"/><w:left w:w="110" w:type="dxa"/><w:bottom w:w="74" w:type="dxa"/><w:right w:w="110" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${columns.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${row(headers, columns, true)}${rows.map((cells) => row(cells, columns)).join('')}</w:tbl>`;
};
const addition = sections.map((blocks, s) => blocks.map((block, i) => block.style === 'table' ? table(block) : paragraph(block, s === 0 && i === 0, blocks[i - 1]?.style === 'table')).join('')).join('');
if (!originalXml.includes('19. Tra cứu API') || originalXml.includes('20. Cơ sở dữ liệu MongoDB')) {
  throw new Error('Không đúng phiên bản tài liệu để bổ sung.');
}
const revision = originalXml
  .replace('</w:tbl>', row(['Cơ sở dữ liệu và sơ đồ liên kết', '20–24. MongoDB và demo dữ liệu'], [5710, 3650]) + '</w:tbl>')
  .replace('<w:sectPr>', addition + '<w:sectPr>');
const draft = path.join(scratch, 'draft.docx');
const raw = path.join(scratch, 'document.xml');
fs.copyFileSync(original, draft);
fs.writeFileSync(raw, revision, 'utf8');
execFileSync('powershell.exe', ['-NoProfile', '-File', path.join(__dirname, '.db-zip.ps1'), draft, raw], { stdio: 'inherit' });

const htmlTable = ({ headers, rows, widths }) => {
  const tr = (cells, tag) => '<tr>' + cells.map((v) => `<${tag}>${inline(v, '<br>')}</${tag}>`).join('') + '</tr>';
  return '<table><colgroup>' + widths.map((w) => `<col style="width:${100*w}%">`).join('') + '</colgroup><thead>' +
    tr(headers, 'th') + '</thead><tbody>' + rows.map((r) => tr(r, 'td')).join('') + '</tbody></table>';
};
const html = sections.flat().map(({ style, text, ...block }) => {
  if (style === 'table') return htmlTable(block);
  const tag = style === 'Heading1' ? 'h1' : style === 'Heading2' ? 'h2' : 'p';
  return `<${tag} class="${style}">${style === 'Bullet' ? '• ' : ''}${inline(text, '<br>')}</${tag}>`;
}).join('');
const markup = '<!doctype html><meta charset="utf-8"><title>Bản xem trước phần cơ sở dữ liệu</title>' + `
<style>
body{margin:0;background:#eee;font:12pt/1.1 "Times New Roman",serif;color:#000}
.page{position:relative;box-sizing:border-box;background:white;width:816px;height:1056px;padding:96px;margin:0 auto 12px}main{display:flow-root}
p,h1,h2{margin:0 0 6pt}.Heading1{font-size:15pt;margin:12pt 0 8pt}.Heading2{font-size:12pt;margin:7pt 0 3.75pt}
main>:first-child{margin-top:0}table+p{margin-top:6.5pt}.Bullet{padding-left:17pt;text-indent:-17pt;margin-bottom:5pt}.Code{font-weight:bold;font-size:10.5pt;margin:5.5pt 0 6.5pt}
.Source{font-size:10pt;font-style:italic;margin:6.5pt 0 2.5pt;overflow-wrap:anywhere}
table{width:100%;table-layout:fixed;border-collapse:collapse;font-size:11pt;line-height:1.055}td,th{padding:3.7pt 5.5pt;vertical-align:top;border:1px solid #d9d9d9;text-align:left;overflow-wrap:anywhere}
th{background:#dfe8f1}footer{position:absolute;bottom:45px;left:0;right:0;text-align:center;font-size:10pt}
</style><section>${html}</section><script>
const original=document.querySelector('section');let pageBody, pageNo=0;
function newPage(){
 const container=document.createElement('article');container.className='page';pageBody=document.createElement('main');
 const footer=document.createElement('footer');footer.textContent='Phần cơ sở dữ liệu, bản xem trước '+ ++pageNo;
 container.append(pageBody,footer);document.body.append(container);
}
const items=[...original.children];newPage();
while(items.length){
 const group=[items.shift()];
 while(items.length && (group.at(-1).matches('h1,h2') || items[0].matches('.Source')))group.push(items.shift());
 const hadContent=pageBody.childElementCount>0;pageBody.append(...group);
 if(hadContent && pageBody.getBoundingClientRect().height>840){newPage();pageBody.append(...group);}
}
original.remove();
</script>`;

(async () => {
  const server = http.createServer((_req, res) => { res.setHeader('Content-Type', 'text/html; charset=UTF-8'); res.end(markup); });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    await withEdge(async ({ send, evaluate, until }) => {
      await send('Emulation.setDeviceMetricsOverride', { width: 816, height: 1060, deviceScaleFactor: 1, mobile: false });
      await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}` });
      await until(() => evaluate(() => document.querySelectorAll('.page').length), 'bố cục database');
      const pages = await evaluate(() => [...document.querySelectorAll('.page')].map((page) => ({
        y: page.offsetTop, gap: Math.round(page.getBoundingClientRect().bottom - page.querySelector('main').getBoundingClientRect().bottom),
      })));
      for (const [i, page] of pages.entries()) {
        const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: page.y, width: 816, height: 1056, scale: 1 } });
        fs.writeFileSync(path.join(scratch, `page-${i + 1}.png`), Buffer.from(data, 'base64'));
      }
      console.log(`Preview: ${pages.length} pages; margins ${pages.map(({ gap }) => gap).join(', ')}`);
    });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
