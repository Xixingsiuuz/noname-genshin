import fs from 'node:fs';
import assert from 'node:assert/strict';
const read = p => fs.readFileSync(p, 'utf8');
const { default: characters } = await import('../character/character.js');
const lib = { translate: Function(read('character/voices.js').replace('export default', 'return'))() };
const get = { character: () => ({ sex: "female", tempname: [], dieAudios: [characters.sst_rosaria[4].find(s => s.startsWith("die:")).slice(4)] }) };
const Audio = Function('get', 'lib', read('../../noname/get/audio.js').replace(/^import .*;\r?\n/gm, '').replace(/export\s*\{[\s\S]*?\};?\s*$/, '') + ';return Audio')(get, lib);
const tag = characters.sst_rosaria[4].find(s => s.startsWith('die:'));
const audio = Audio.die({ player: 'sst_rosaria', info: tag.slice(4) });
assert.equal(audio.fileList.length, 3);
assert.deepEqual(audio.textList, ['这样也好…', '或许是…命中注定…', '唔…到此为止了吗…']);
for (const file of audio.fileList) {
 const bytes = fs.readFileSync(file.replace(/^ext:原神\//, ''));
 assert.equal(bytes.subarray(0, 4).toString(), 'OggS');
 assert(bytes.length > 1000);
}
console.log('罗莎莉亚：原生阵亡音频解析、三句字幕及本地 OGG 资源检查通过。');

