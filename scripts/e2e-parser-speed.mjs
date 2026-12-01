#!/usr/bin/env node
/**
 * Truthful Live E2E Parser Speed & Parity Benchmark (EPUB Reader & Chrome Extension).
 *
 * Unlike synthetic single-page warmups, this sends 3 DISTINCT ~300-word pages
 * (simulating turning pages 1 -> 2 -> 3 of a real book) WITH a real logged-in
 * `user_id`, `include_definitions`, `include_monolingual`, `include_rankings`,
 * and `include_phrases` — matching what the EPUB reader & Chrome extension send.
 *
 * Also runs a 4th comparison request without `user_id` to isolate Supabase
 * vocabulary-lookup overhead from VM 2 parser latency.
 */

const API_BASE = (process.env.THRESHOLD_API_URL || "https://api.152.67.157.124.sslip.io").replace(/\/+$/, "");
const USER_ID = process.env.THRESHOLD_TEST_USER_ID || "bea69176-593a-4f41-a6f7-97c710e03edd";
const MAX_REAL_PAGE_MS = Number(process.env.THRESHOLD_MAX_PAGE_MS || 2500);

// 3 distinct ~300-word Spanish pages with rich, varied vocabulary (not repeated!)
const ES_PAGES = [
  [
    "La heroica ciudad dormía la siesta. El viento Sur, caliente y perezoso, empujaba las nubes blanquecinas que se rasgaban al correr hacia el Norte. En las calles no había más ruido que el rumor estridente de los remolinos de polvo, trapos, pajas y papeles que iban de arroyo en arroyo, de acera en acera, de esquina en esquina revolando y persiguiéndose.",
    "Cual mariposas que se buscan y huyen y que el aire envuelve en sus pliegues invisibles, las hojas secas danzaban sobre el empedrado húmedo. Las tiendas estaban cerradas, los balcones entornados, y apenas algún transeúnte solitario atravesaba la plaza mayor buscando la sombra estrecha de los soportales antiguos.",
    "En la torre de la catedral, cuya aguja se perdía en la calina dorada de octubre, las campanas guardaban silencio mientras los vencejos trazaban círculos vertiginosos alrededor de las gárgolas desgastadas por siglos de lluvia y salitre atlántico.",
    "Desde lo alto del campanario se divisaban los tejados rojizos, los huertos cercados de piedra musgosa, y más allá las colinas verdes donde pastaban rebaños dispersos bajo un cielo pálido que presagiaba tormenta al caer la tarde.",
    "El campanero, hombre enjuto de mirada perspicaz y manos callosas, observaba el horizonte con un catalejo de latón heredado de su abuelo marino, anotando mentalmente cada movimiento sospechoso en las callejuelas laberínticas del casco viejo.",
  ],
  [
    "Cuando despertó aquella madrugada invernal, la escarcha cubría por completo los cristales del mirador y dibujaba helechos translúcidos que impedían distinguir el contorno de los álamos junto al río. Encendió la lámpara de petróleo con dedos entumecidos y escuchó el crujido persistente de las vigas de roble.",
    "Sobre el escritorio de nogal descansaban cuadernos repletos de ecuaciones inacabadas, cartas lacradas sin remitente y un reloj de bolsillo cuya esfera esmaltada marcaba inexorablemente las cinco y cuarto desde el otoño anterior.",
    "Bajó las escaleras procurando no despertar a los huéspedes de la pensión, atravesó el zaguán penumbroso y abrió el portón de hierro forjado. Una ráfaga helada le azotó el rostro mientras la niebla ascendía lentamente desde el cauce del arroyo.",
    "Caminó aprisa hacia la estación ferroviaria sorteando charcos congelados y carretas cargadas de carbón mineral. Los faroles de gas parpadeaban con un resplandor amarillento que apenas lograba perforar la bruma espesa del amanecer.",
    "En el andén desierto aguardaba ya el expreso nocturno exhalando columnas de vapor blanco; el maquinista consultó su cronómetro de plata, tiró de la palanca de bronce y un silbido agudo resonó contra las montañas nevadas.",
  ],
  [
    "Durante la expedición botánica por la cordillera andina, los naturalistas recolectaron centenares de especímenes desconocidos que crecían en quebradas brumosas a más de tres mil metros de altitud. Cada ejemplar era prensado meticulosamente entre pliegos absorbentes y etiquetado con tinta ferrogálica.",
    "Las mulas avanzaban con paso cauteloso por senderos estrechos excavados en la roca caliza, bordeando precipicios vertiginosos donde rugían torrentes cristalinos alimentados por el deshielo perpetuo de los glaciares vecinos.",
    "Al caer el crepúsculo montaban el campamento junto a un manantial termal, encendían fogatas con ramas resinosas y discutían apasionadamente sobre la taxonomía de las orquídeas epífitas, la presión barométrica y la migración estacional de los cóndores.",
    "El cartógrafo trazaba perfiles topográficos a la luz vacilante de una vela protegida por un fanal de vidrio, corrigiendo antiguos mapas coloniales plagados de ríos imaginarios y lagunas inexistentes que habían extraviado a tantos viajeros.",
    "Semanas después, al descender finalmente hacia el valle templado cubierto de cafetales en flor, llevaban consigo baúles impermeables rebosantes de semillas, láminas acuareladas y diarios de campo que transformarían los herbarios europeos.",
  ],
];

// 3 distinct ~300-word Japanese pages with varied vocabulary
const JA_PAGES = [
  [
    "わたくしはその人を常に先生と呼んでいた。だからここでもただ先生と書くだけで本名は打ち明けない。これは世間を憚かる遠慮というよりも、その方が私にとって自然だからである。私はその人の記憶を呼び起すごとに、すぐ「先生」といいたくなる。",
    "私が先生と知り合いになったのは鎌倉である。その時私はまだ若々しい書生であった。暑中休暇を利用して海水浴に行った友達からぜひ来いという端書を受け取ったので、私は多少の金を工面して、出掛ける事にした。",
    "私は金の工面に二、三日を費やした。ところが私が鎌倉に着いて三日と経たないうちに、私を呼び寄せた友達は、急に国元から帰れという電報を受け取った。電報には母が病気だからと断ってあったけれども友達はそれを信じなかった。",
    "友達はかねてから国元にいる親たちに勧まない結婚を強いられていた。彼は現代の習慣からいうと結婚するにはあまり年が若過ぎた。それに肝心の当人が気に入らなかった。それで夏休みに当然帰るべきところを、わざと避けて東京の近くで遊んでいたのである。",
    "彼は電報を私に見せてどうしようと相談をした。私にはどうしていいか分らなかった。けれども実際彼の母が病気であるとすれば彼は固より帰るべきはずであった。それで彼はとうとう帰る事になった。折角来た私は一人取り残された。",
  ],
  [
    "吾輩は猫である。名前はまだ無い。どこで生れたかとんと見当がつかぬ。何でも薄暗いじめじめした所でニャーニャー泣いていた事だけは記憶している。吾輩はここで始めて人間というものを見た。",
    "しかもあとで聞くとそれは書生という人間中で一番獰悪な種族であったそうだ。この書生というのは時々我々を捕えて煮て食うという話である。しかしその当時は何という考もなかったから別段恐しいとも思わなかった。",
    "ただ彼の掌に載せられてスーと持ち上げられた時何だかフワフワした感じがあったばかりである。掌の上で少し落ちついて書生の顔を見たのがいわゆる人間というものの見始であろう。この時妙なものだと思った感じが今でも残っている。",
    "第一毛をもって装飾されべきはずの顔がつるつるしてまるで薬缶だ。その後猫にもだいぶ逢ったがこんな片輪には一度も出会わした事がない。のみならず顔の真中があまりに突起している。そうしてその穴の中から時々ぷうぷうと煙を吹く。",
    "どうも咽せぽくて実に弱った。これが人間の飲む煙草というものである事はようやくこの頃知った。この書生の掌の裏でしばらくはよい心持に坐っておったが、しばらくすると非常な速力で運転し始めた。",
  ],
  [
    "国境の長いトンネルを抜けると雪国であった。夜の底が白くなった。信号所に汽車が止まった。向側の座席から娘が立って来て、島村の前のガラス窓を落した。雪の冷気が流れこんだ。娘は窓いっぱいに乗り出して、遠くへ叫ぶように駅長を呼んだ。",
    "明りをさげてゆっくり雪を踏んで来た男は、襟巻で鼻の上まで包み、耳に帽子の毛皮を垂れていた。もうそんな寒さかと島村は外を眺めると、鉄道の官舎らしいバラックが山裾に寒々と散らばっているだけで、雪の色はそこまで行かぬうちに闇に呑まれていた。",
    "駅長は娘の弟の様子を尋ねながら、今年の雪は例年より早く降り始めたのだと穏やかに語った。汽車の窓ガラスに映る娘の横顔と、その向こうを流れてゆく山の灯火とが重なり合って、不思議な幻想のような光景を作り出していた。",
    "やがて発車の合図が響き、蒸気機関車は白い煙を夜空へ吐き出しながら静かに動き出した。車内の暖房はよく効いており、乗客たちは外套を脱いで思い思いの姿勢で眠りについていたが、島村だけは眠れぬまま暗い車窓を見つめ続けた。",
    "温泉宿に到着した頃には粉雪が音もなく降り積もり、杉林の向こうから遠い川のせせらぎが微かに聞こえてきた。宿の女中は熱いお茶と菓子を運びながら、明日の朝はきっと一面の銀世界になりますよと微笑んだ。",
  ],
];

const VALID_UPOS = new Set([
  "NOUN", "PROPN", "PRON", "VERB", "ADJ", "ADV", "ADP", "AUX",
  "CCONJ", "SCONJ", "DET", "INTJ", "PART", "NUM", "PUNCT", "SYM", "X",
]);

function assert(cond, msg) {
  if (!cond) {
    console.error(`FAIL: ${msg}`);
    process.exit(1);
  }
}

async function parseBatch(language, texts, userId) {
  const t0 = performance.now();
  const res = await fetch(`${API_BASE}/api/parse/batch`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      texts,
      language,
      user_id: userId,
      include_definitions: true,
      include_monolingual: true,
      include_rankings: true,
      include_phrases: true,
    }),
  });
  const ms = Math.round(performance.now() - t0);
  assert(res.ok, `${language.toUpperCase()} /api/parse/batch returned HTTP ${res.status}`);
  const data = await res.json();
  const blocks = data.blocks || [];
  const words = blocks.reduce((acc, b) => acc + (b.stats?.total_tokens || 0), 0);
  return { ms, words, blocks, data };
}

async function runRealisticPages(language, pages, verify) {
  console.log(`\n=== ${language.toUpperCase()} — Real Book Page-Turn Benchmark (3 DISTINCT pages, logged-in user_id) ===`);
  const pageTimes = [];
  for (let i = 0; i < pages.length; i++) {
    const { ms, words, blocks } = await parseBatch(language, pages[i], USER_ID);
    pageTimes.push(ms);
    verify(blocks, words, i + 1);
    console.log(`  Page ${i + 1} (fresh text, WITH user_id):    ${ms} ms  (${words} words, ${pages[i].length} paras)`);
  }
  // Ablation: re-send Page 3 WITH user_id vs WITHOUT user_id (both warm) to isolate Supabase user_id overhead
  const warmWithUser = await parseBatch(language, pages[2], USER_ID);
  const warmNoUser = await parseBatch(language, pages[2], null);
  console.log(`  Page 3 (warm cache, WITH user_id):    ${warmWithUser.ms} ms`);
  console.log(`  Page 3 (warm cache, WITHOUT user_id): ${warmNoUser.ms} ms  (user_id delta: ~${Math.max(0, warmWithUser.ms - warmNoUser.ms)} ms)`);

  const maxMs = Math.max(...pageTimes);
  assert(
    maxMs <= MAX_REAL_PAGE_MS,
    `${language.toUpperCase()} real page latency ${maxMs} ms exceeded budget ${MAX_REAL_PAGE_MS} ms (pages=${JSON.stringify(pageTimes)})`
  );
}

(async () => {
  await runRealisticPages("es", ES_PAGES, (blocks, words, pageNum) => {
    assert(words >= 170, `ES page ${pageNum} expected >= 170 words, got ${words}`);
    const tokens = blocks.flatMap((b) => b.tokens || []);
    const resolved = tokens.filter((t) => !t.is_punct && t.canonical?.definitions?.length > 0).length;
    assert(resolved >= 110, `ES page ${pageNum} expected >= 110 resolved words with defs, got ${resolved}`);
  });

  await runRealisticPages("ja", JA_PAGES, (blocks, words, pageNum) => {
    assert(words >= 170, `JA page ${pageNum} expected >= 170 words, got ${words}`);
    const tokens = blocks.flatMap((b) => b.tokens || []);
    const badPos = tokens.filter((t) => t.canonical?.pos && !VALID_UPOS.has(t.canonical.pos));
    assert(badPos.length === 0, `JA page ${pageNum} has non-UPOS canonical.pos: ${badPos[0]?.canonical?.pos}`);
    const withRdg = tokens.filter((t) => t.canonical?.reading).length;
    assert(withRdg >= 130, `JA page ${pageNum} expected >= 130 tokens with reading, got ${withRdg}`);
  });

  console.log("\nTRUTHFUL E2E PARSER BENCHMARK PASS.");
})();
