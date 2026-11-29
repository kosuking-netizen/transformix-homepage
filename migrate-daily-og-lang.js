/**
 * migrate-daily-og-lang.js
 * 既存の daily ページ（日付ページ＋index.html）を generate-daily-html.js の現行テンプレートに揃える。
 *   1) og:image（インサイト専用画像 ogp-insights.png）/ twitter:card=summary_large_image / twitter:image を入れる
 *   2) 言語切替ボタンのonclickを現行版に差し替える（html lang 更新・過去記事リンクへの ?lang=en 引き継ぎ）
 *   3) ?lang=en で開いたら英語表示にする初期化スクリプトを </body> 直前に入れる
 * 何度実行しても同じ結果になる（入っているものは入れ直さない）。
 *
 * 使い方: node migrate-daily-og-lang.js
 */

const fs = require('fs');
const path = require('path');
const { langToggleOnclick, LANG_INIT_SCRIPT, OG_IMAGE_TAGS } = require('./generate-daily-html.js');

const DAILY_DIR = path.join(__dirname, 'daily');
const files = fs.readdirSync(DAILY_DIR)
  .filter(f => f === 'index.html' || /^\d{4}-\d{2}-\d{2}\.html$/.test(f));

let changed = 0;
const problems = [];

for (const f of files) {
  const fp = path.join(DAILY_DIR, f);
  const before = fs.readFileSync(fp, 'utf8');
  let html = before;

  // 1) 共有画像（既存の og:image / twitter:card / twitter:image のまとまりを丸ごと現行版に置き換える）
  const ogBlockRe = /(?:<meta (?:property="og:image(?::\w+)?"|name="twitter:(?:card|image)") content="[^"]*">\r?\n?)+/;
  if (ogBlockRe.test(html)) html = html.replace(ogBlockRe, `${OG_IMAGE_TAGS}\n`);
  else problems.push(`${f}: twitter:card が見つからない`);

  // 2) 言語切替（ja / en それぞれのボタン）
  for (const lang of ['ja', 'en']) {
    const re = new RegExp(`(<button id="btn-${lang}"[^>]*onclick=")[^"]*(")`);
    if (re.test(html)) html = html.replace(re, `$1${langToggleOnclick(lang)}$2`);
    else problems.push(`${f}: btn-${lang} が見つからない`);
  }

  // 3) ?lang=en の初期化
  if (!html.includes(LANG_INIT_SCRIPT)) {
    if (html.includes('</body>')) html = html.replace('</body>', `${LANG_INIT_SCRIPT}\n</body>`);
    else problems.push(`${f}: </body> が見つからない`);
  }

  if (html !== before) {
    fs.writeFileSync(fp, html, 'utf8');
    changed++;
  }
}

console.log(`対象 ${files.length} ファイル / 更新 ${changed} ファイル`);
if (problems.length) {
  console.log('要確認:');
  problems.forEach(p => console.log(`  ${p}`));
  process.exit(1);
}
