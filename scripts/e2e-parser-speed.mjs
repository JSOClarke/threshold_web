#!/usr/bin/env node
/**
 * Live E2E Parser Speed & Parity Guard (EPUB Reader & Chrome Extension endpoint).
 *
 * Verifies that `https://api.152.67.157.124.sslip.io/api/parse/batch` serves both
 * Spanish (`fast-cpu`) and Japanese (`threshold-ja`) 300-word book pages fast
 * (< 1500 ms median) with valid tokens, normalized UPOS, morph/readings, and defs.
 */

const API_BASE = (process.env.THRESHOLD_API_URL || "https://api.152.67.157.124.sslip.io").replace(/\/+$/, "");
const MAX_MEDIAN_MS = Number(process.env.THRESHOLD_MAX_PAGE_MS || 1500);

const ES_PARAS = [
  "En un lugar de la Mancha, de cuyo nombre no quiero acordarme, no ha mucho tiempo que vivía un hidalgo de los de lanza en astillero, adarga antigua, rocín flaco y galgo corredor. Una olla de algo más vaca que carnero, salpicón las más noches, duelos y quebrantos los sábados, lentejas los viernes, algún palomino de añadidura los domingos, consumían las tres partes de su hacienda.",
  "El resto della concluían sayo de velarte, calzas de velludo para las fiestas, con sus pantuflos de lo mesmo, y los días de entresemana se honraba con su vellorí de lo más fino. Tenía en su casa una ama que pasaba de los cuarenta y una sobrina que no llegaba a los veinte, y un mozo de campo y plaza que así ensillaba el rocín como tomaba la podadera.",
  "Frisaba la edad de nuestro hidalgo con los cincuenta años. Era de complexión recia, seco de carnes, enjuto de rostro, gran madrugador y amigo de la caza. Quieren decir que tenía el sobrenombre de Quijada, o Quesada, que en esto hay alguna diferencia en los autores que deste caso escriben, aunque por conjeturas verosímiles se deja entender que se llamaba Quijana.",
  "Es, pues, de saber que este sobredicho hidalgo, los ratos que estaba ocioso, que eran los más del año, se daba a leer libros de caballerías con tanta afición y gusto, que olvidó casi de todo punto el ejercicio de la caza y aun la administración de su hacienda. Y llegó a tanto su curiosidad y desatino en esto, que vendió muchas hanegas de tierra de sembradura para comprar libros de caballerías en que leer.",
  "Con estas razones perdía el pobre caballero el juicio, y desvelábase por entenderlas y desentrañarles el sentido, que no se lo sacara ni las entendiera el mesmo Aristóteles, si resucitara para solo ello. En resolución, él se enfrascó tanto en su lectura, que se le pasaban las noches leyendo de claro en claro, y los días de turbio en turbio.",
];

const JA_PARAS = [
  "親譲りの無鉄砲で小供の時から損ばかりしている。小学校に居る時分学校の二階から飛び降りて一週間ほど腰を抜かした事がある。なぜそんな無闇をしたと聞く人があるかも知れぬ。別段深い理由でもない。新築の二階から首を出していたら、同級生の一人が冗談に、いくら威張っても、そこから飛び降りる事は出来まい。弱虫やーい。と囃したからである。",
  "小使に負ぶさって帰って来た時、おやじが大きな眼をして二階ぐらいから飛び降りて腰を抜かす奴があるかと云ったから、この次は抜かさずに飛んで見せますと答えた。親類のものから西洋製のナイフを貰って奇麗な刃を日に翳して、友達に見せていたら、一人が光る事は光るが切れそうもないと云った。",
  "切れぬ事があるか、何でも切ってみせると受け合った。そんなら君の指を切ってみろと注文したから、何だ指ぐらいこの通りだと右の手の親指の甲をはすに切り込んだ。幸ナイフが小さいのと、親指の骨が堅かったので、今だに親指は手に付いている。しかし創痕は死ぬまで消えぬ。",
  "庭を東へ二十歩に行き尽すと、南上りにいささかばかりの菜園があって、真中に栗の木が一本立っている。これは命より大事な栗だ。実の熟する時分は起き抜けに背戸を出て落ちた奴を拾ってきて、学校で食う。菜園の向うは山城屋という質屋の庭続きで、この質屋に勘太郎という十三四の倅が居た。",
  "勘太郎は無論弱虫である。弱虫の癖に四つ目垣を乗りこえて、栗を盗みにくる。ある日の夕方折戸の蔭に隠れて、とうとう勘太郎を捕まえてやった。その時勘太郎は逃げ路を失って、一生懸命に飛びかかってきた。向うは二つばかり年上である。弱虫だが力は強い。",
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

async function parseBatch(language, texts) {
  const t0 = performance.now();
  const res = await fetch(`${API_BASE}/api/parse/batch`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      texts,
      language,
      include_definitions: true,
      include_rankings: true,
      include_phrases: true,
    }),
  });
  const ms = Math.round(performance.now() - t0);
  assert(res.ok, `${language.toUpperCase()} /api/parse/batch returned HTTP ${res.status}`);
  const data = await res.json();
  return { ms, data };
}

function median(arr) {
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

async function runLang(language, paras, checkTokens) {
  // 1 warmup + 3 measured runs
  await parseBatch(language, paras);
  const times = [];
  let last = null;
  for (let i = 0; i < 3; i++) {
    const { ms, data } = await parseBatch(language, paras);
    times.push(ms);
    last = data;
  }
  const med = median(times);
  const blocks = last.blocks || [];
  assert(blocks.length === paras.length, `${language}: expected ${paras.length} blocks, got ${blocks.length}`);
  const allTokens = blocks.flatMap((b) => b.tokens || []);
  const wordCount = blocks.reduce((acc, b) => acc + (b.stats?.total_tokens || 0), 0);
  checkTokens(allTokens, wordCount, blocks);
  assert(
    med <= MAX_MEDIAN_MS,
    `${language.toUpperCase()} median ${med} ms exceeded ${MAX_MEDIAN_MS} ms budget (runs=${JSON.stringify(times)}) — check VM 1 -> VM 2 routing!`
  );
  console.log(
    `PASS [${language.toUpperCase()}]: ${wordCount} words across ${paras.length} paras | runs=${JSON.stringify(times)} ms | median=${med} ms (budget <= ${MAX_MEDIAN_MS} ms)`
  );
}

(async () => {
  await runLang("es", ES_PARAS, (tokens, wordCount, blocks) => {
    assert(wordCount >= 300, `ES expected >= 300 words, got ${wordCount}`);
    const phrases = blocks.reduce((acc, b) => acc + (b.phrases?.length || 0), 0);
    assert(phrases >= 3, `ES expected >= 3 detected phrases, got ${phrases}`);
    const quiero = tokens.find((t) => t.surface === "quiero");
    assert(quiero && quiero.pos === "VERB" && quiero.lemma === "querer", `ES 'quiero' check failed: ${JSON.stringify(quiero)}`);
    assert(quiero.morph && quiero.morph.includes("Tense=Pres"), `ES 'quiero' missing Tense=Pres morph: ${quiero.morph}`);
    assert(quiero.canonical?.definitions?.length > 0, "ES 'quiero' missing definitions");
  });

  await runLang("ja", JA_PARAS, (tokens, wordCount) => {
    assert(wordCount >= 280, `JA expected >= 280 words, got ${wordCount}`);
    const badPos = tokens
      .filter((t) => t.canonical?.pos && !VALID_UPOS.has(t.canonical.pos))
      .map((t) => `${t.surface}:${t.canonical.pos}`);
    assert(badPos.length === 0, `JA found non-UPOS canonical.pos tags: ${badPos.slice(0, 10).join(", ")}`);
    const withReading = tokens.filter((t) => t.canonical?.reading).length;
    assert(withReading >= 200, `JA expected >= 200 tokens with kana reading, got ${withReading}`);
    const withDefs = tokens.filter((t) => t.canonical?.definitions?.length > 0).length;
    assert(withDefs >= 200, `JA expected >= 200 tokens with definitions, got ${withDefs}`);
  });

  console.log("E2E PARSER SPEED PASS: Both Spanish (fast-cpu) and Japanese (threshold-ja) passed speed & accuracy guards.");
})();
