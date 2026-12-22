// ============================================================
// Checking a job description against this page, line by line.
//
//   const doc = parse(text)                       blocks of text, with the requirements picked out
//   await match(doc.wants, { onLine, onProgress }) -> { gpu, ms, model }
//
// Every requirement becomes a vector on the visitor's GPU (engine.js) and is compared with every
// sentence of the page (evidence.json, written by tools/ask_index.py). The answer is always a
// sentence copied from the page. Tools a line names are looked up by name as well: being close in
// meaning is not enough to say "Kubernetes" when the page never does.
// ============================================================
import { loadEngine, loadIndex, words } from './ask.js';

const DIM = 384, YES = 0.45, NEAR = 0.4, MAX = 40;

// name: how a job writes it, and how the page does when that differs
const T = (name, job, page) => ({ name, job, page: page || job });
const TOOLS = [
  T('Kubernetes', /\b(kubernetes|k8s|eks|gke|aks)\b/i), T('Terraform', /\bterraform\b/i), T('Helm', /\bhelm\b/i), T('Docker', /\bdocker\b|\bcontainers?\b|containeri[sz]/i, /\bdocker\b/i),
  T('PyTorch', /\bpytorch\b/i), T('TensorFlow', /\btensorflow\b/i), T('JAX', /\bJAX\b/), T('scikit-learn', /scikit|sklearn/i), T('Hugging Face', /hugging ?face/i), T('CUDA', /\bcuda\b/i), T('ROCm', /\brocm\b/i), T('Triton', /\btriton\b/i),
  T('TensorRT', /\btensorrt/i), T('ONNX', /\bonnx\b/i), T('vLLM', /\bvllm\b/i), T('SGLang', /\bsglang\b/i), T('llama.cpp', /\bllama\.cpp\b/i), T('Ollama', /\bollama\b/i), T('Ray', /\bRay\b(?! ?-?Ban)/), T('Slurm', /\bslurm\b/i),
  T('distributed training', /distributed training|\b(fsdp|deepspeed|megatron)\b/i), T('InfiniBand', /\b(infiniband|rdma|nccl|nvlink)\b/i), T('Kubeflow', /\bkubeflow\b/i), T('MLflow', /\bmlflow\b/i), T('Airflow', /\bairflow\b/i), T('LoRA', /\bq?lora\b/i), T('fine-tuning', /fine-?\s?tun/i), T('RLHF', /\b(rlhf|dpo|grpo)\b/i),
  T('retrieval', /\bRAG\b|retrieval[- ]augmented|\bretrieval\b/, /\bretrieval\b/i), T('vector databases', /vector (db|database|store|search|index)|\b(pinecone|weaviate|milvus|pgvector|faiss|qdrant)\b/i), T('quantization', /quanti[sz]/i), T('LangChain', /\blang(chain|graph)\b/i, /\blangchain\b/i), T('LlamaIndex', /\bllama ?index\b/i),
  T('MCP', /\bMCP\b|model context protocol/i), T('OpenAI', /\bopenai\b/i), T('Anthropic', /\banthropic\b|\bclaude\b/i), T('ComfyUI', /\bcomfyui\b/i), T('SageMaker', /\bsagemaker\b/i), T('Bedrock', /\bbedrock\b/i), T('Vertex AI', /\bvertex\b/i),
  T('AWS', /\baws\b|amazon web services/i), T('Azure', /\bazure\b/i), T('Google Cloud', /\bgcp\b|google cloud/i), T('EC2', /\bec2\b/i), T('ECS', /\becs\b/i), T('Lambda', /\blambdas?\b/i), T('Step Functions', /step functions/i), T('S3', /\bs3\b/i), T('SQS', /\bsqs\b/i), T('SNS', /\bsns\b/i), T('CloudWatch', /cloudwatch/i),
  T('Python', /\bpython\b/i), T('Java', /\bjava\b/i), T('Go', /\bGo\b(?![- ](?:to|live|getter))|\bgolang\b/), T('C++', /\bC\+\+/i), T('C#', /\bC#|\.NET\b/), T('Rust', /\bRust\b/), T('Scala', /\bScala\b/), T('Kotlin', /\bkotlin\b/i), T('Swift', /\bSwift(UI)?\b/), T('Ruby', /\bruby\b|\brails\b/i), T('PHP', /\bphp\b/i), T('Elixir', /\belixir\b/i),
  T('JavaScript', /\bjavascript\b/i), T('TypeScript', /\btypescript\b/i), T('React', /\bReact(?:\.js|JS)?\b/), T('Vue', /\bvue(\.js)?\b/i), T('Angular', /\bangular\b/i), T('Next.js', /\bnext\.?js\b/i), T('Node.js', /\bnode\.?js\b|\bNode\b/), T('CSS', /\bcss\b/i), T('WebAssembly', /\bwebassembly\b|\bwasm\b/i), T('GraphQL', /\bgraphql\b/i), T('gRPC', /\bgrpc\b/i), T('REST APIs', /\brest(ful)?\b[ -]?(api|service|interface)/i, /\bREST\b/),
  T('Spring', /\bspring( ?boot)?\b/i), T('Django', /\bdjango\b/i), T('Flask', /\bflask\b/i), T('FastAPI', /\bfastapi\b/i), T('microservices', /micro-?services?/i), T('iOS', /\bios\b/i), T('Android', /\bandroid\b/i),
  T('PostgreSQL', /\bpostgres(ql)?\b/i), T('MySQL', /\bmysql\b/i), T('SQL', /\bSQL\b/), T('NoSQL', /\bnosql\b/i), T('DynamoDB', /\bdynamo ?db\b/i), T('MongoDB', /\bmongo ?db\b|\bmongo\b/i), T('Cassandra', /\bcassandra\b/i), T('Redis', /\bredis\b/i), T('Elasticsearch', /elastic ?search|opensearch/i), T('Kafka', /\bkafka\b/i), T('RabbitMQ', /rabbitmq/i), T('Kinesis', /\bkinesis\b/i), T('Flink', /\bflink\b/i),
  T('Apache Spark', /(?<!DGX )\bspark\b/i, /apache spark|pyspark/i), T('Snowflake', /\bsnowflake\b/i), T('dbt', /\bdbt\b/), T('BigQuery', /\bbigquery\b/i), T('Redshift', /\bredshift\b/i), T('Databricks', /\bdatabricks\b/i), T('Hadoop', /\bhadoop\b/i), T('Tableau', /\btableau\b|\blooker\b|power ?bi/i),
  T('CI/CD', /\bci ?\/ ?cd\b/i), T('Jenkins', /\bjenkins\b/i), T('Prometheus', /\bprometheus\b/i), T('Grafana', /\bgrafana\b/i), T('Datadog', /\bdatadog\b/i), T('OpenTelemetry', /open ?telemetry/i), T('Linux', /\blinux\b/i),
  T('open source', /\bopen[- ]source\b/i), T('Figma', /\bfigma\b/i), T('Unity', /\bUnity\b/), T('Unreal', /\bunreal\b/i), T('RTOS', /\brtos\b/i), T('Salesforce', /\bsalesforce\b/i), T('SAP', /\bSAP\b/),
  T('a PhD', /\bph\.?\s?d\b|\bdoctorate\b/i), T("a master's degree", /\bmaster'?s?\b(?=.*\b(degree|science|computer|engineering|phd|field)\b)|\bM\.?S\.?(?=[ ,/].*\b(computer|engineering|science|degree)\b)|\bMBA\b/i),
  T("a bachelor's degree", /\bbachelor|\bB\.?S\.?c?(?=[ ,/].*\b(computer|engineering|science|degree)\b)|\bundergraduate degree\b/i, /\bB\.Tech\b/),
];
// one of these is enough: "Python, Go or C++", "vLLM or similar"
const ANY = /\b(or|such as|e\.g\.|for example|like|similar|one of|any of|including|equivalent|preferably)\b|\w\/\w/i;

const WANT = /requirement|qualification|responsibilit|what you|you('ll| will| have| bring| are)\b|skills|must.have|nice.to.have|preferred|who you are|looking for|minimum|basic|bonus|the role|the job|duties|day.to.day|experience|expect/i;
const SKIP = /benefit|perk|compensation|salary|\bpay\b|about (us|the company|the team|our)|who we are|equal|diversity|inclusion|our (values|culture|mission|story)|how to apply|location|we offer|why (join|us|work)|legal|privacy|accommodation|interview process/i;
const LEGAL = /equal opportunity|regardless of|accommodation|401\(?k|\$ ?\d|salary|dental|\bPTO\b|paid time off|background check|applicants|e-verify|sponsor|privacy (policy|notice)|protected (veteran|status)|cover letter|click apply/i;
const CUE = /experience|years|knowledge|proficien|familiar|expertise|abilit|degree|skill|understanding|track record|background|^\W*(you'?(ll| will)\s+)?(build|design|develop|lead|own|manage|optimi|deploy|maintain|write|collaborat|drive|architect|implement|scal|operat|train|research|improv|work|partner|mentor|create|deliver|run|integrat|automat|benchmark|define|take|monitor|debug)/i;

export function parse(text) {
  const blocks = [], wants = [];
  let zone = '', cut = 0;
  for (const raw of text.replace(/\r/g, '').split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const bullet = /^([•●◦▪‣·*–—-]|\d{1,2}[.)])\s+/.test(line), body = line.replace(/^([•●◦▪‣·*–—-]|\d{1,2}[.)])\s+/, '').replace(/\*\*/g, ''), n = body.split(/\s+/).length;
    const head = !bullet && n <= 9 && !/[.;,]$/.test(body) && (/:$/.test(body) || /^#+\s/.test(body) || WANT.test(body) || SKIP.test(body) || n <= 4) && !/\d+\+? years/i.test(body);
    if (head) {
      const h = body.replace(/^#+\s*/, '');
      zone = SKIP.test(h) ? 'skip' : WANT.test(h) ? 'want' : zone === 'skip' ? 'skip' : zone;
      blocks.push({ head: true, parts: [{ text: h }] }); continue;
    }
    const pieces = body.length > 150 ? body.match(/[^.!?]+(?:[.!?](?!\s|$)[^.!?]*)*[.!?]*\s*/g) || [body] : [body];
    const parts = pieces.map((p) => {
      const s = p.trim(), k = s.split(/\s+/).length;
      const want = zone !== 'skip' && !LEGAL.test(s) && k >= 2 && k <= 70 && ((zone === 'want' && (bullet || CUE.test(s))) || (bullet && k >= 3) || (zone !== 'want' && CUE.test(s) && k >= 4) || TOOLS.some((x) => x.job.test(s)));
      const part = { text: p.trimEnd() + (pieces.length > 1 ? ' ' : '') };
      if (want) { if (wants.length < MAX) { part.want = wants.length; wants.push({ text: s.replace(/[.;]$/, '') }); } else cut += 1; }
      return part;
    });
    blocks.push({ bullet, parts });
  }
  return { blocks, wants, cut };
}

const unpack = (b64) => { const q = new Int8Array(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer), v = Float32Array.from(q), n = Math.hypot(...v); return v.map((x) => x / n); };
const dot = (a, b) => { let d = 0; for (let i = 0; i < DIM; i++) d += a[i] * b[i]; return d; };
let store;
const loadEvidence = () => (store ??= Promise.all([fetch(new URL('evidence.json', import.meta.url)).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }), loadIndex()]).then(([list, index]) => {
  for (const u of list) { u.vector = unpack(u.v); u.words = new Set(words(u.t)); u.all = `${u.f}. ${u.t}`; u.plain = !/^Built with/.test(u.t); }
  return { list, index };
}).catch((e) => { store = undefined; throw e; }));

// the verdict on one line. vector is null when there is no model: then only shared words count.
export function judge(line, vector, { list, index }) {
  const asked = [...new Set(words(line))], weight = asked.reduce((n, w) => n + index.rare(w), 0) || 1;
  const shared = (set) => asked.reduce((n, w) => n + (set.has(w) ? index.rare(w) : 0), 0) / weight;
  const near = list.map((u) => (vector ? dot(u.vector, vector) : shared(u.words) * 0.7));
  const best = (ok) => { let k = -1; near.forEach((s, i) => { if (ok(list[i], i) && (k < 0 || s > near[k])) k = i; }); return k; };
  const say = (state, k, more = {}) => ({ state, score: k < 0 ? 0 : near[k], quote: k < 0 ? '' : list[k].t, from: k < 0 ? '' : list[k].f, href: k < 0 ? '' : list[k].h, missing: [], note: '', ...more });

  const years = line.match(/(\d{1,2})\s*\+?\s*(?:(?:-|–|to)\s*\d{1,2}\s*\+?\s*)?(?:years|yrs)/i), asks = years ? Number(years[1]) : 0;
  const named = TOOLS.filter((x) => x.job.test(line)), found = named.filter((x) => list.some((u) => x.page.test(u.all)));
  const missing = named.filter((x) => !found.includes(x)).sort((a, b) => line.search(a.job) - line.search(b.job)).map((x) => x.name);
  const note = asks ? `The line asks for ${asks} years. The page gives ten in total, not per skill.` : '';

  if (named.length) {
    if (!found.length) return say('no', -1, { missing });
    // the sentence that names the most of them, then the closest in meaning
    const count = (u) => found.filter((x) => x.page.test(u.all)).length, top = Math.max(...list.map(count)), k = best((u) => count(u) === top);
    return say(!missing.length || ANY.test(line) ? 'yes' : 'near', k, { missing, note });
  }
  if (asks && /software|distributed|back-?end|engineering|systems|development|infrastructure|industry|professional/i.test(line)) {
    const k = best((u) => u.years);
    if (k >= 0) return say(asks <= 10 ? 'yes' : 'near', k, asks > 10 ? { note: `The line asks for ${asks} years. The page says ten.` } : {});
  }
  let k = best((u) => u.plain), score = near[k];
  if (vector) {                                                    // the questions behind each passage help find it; the quote is still its own sentence
    let p = null, hit = 0, q;
    for (const x of index) for (const v of x.vectors.slice(x.text ? 1 : 0)) { const d = dot(v, vector); if (d > hit) { hit = d; p = x; q = v; } }
    if (p && !p.text && hit > 0.5 && hit > score) return say('no', -1, { note: 'That one is a question for me.' });
    if (p?.text && hit - 0.04 > score && hit > 0.5) {
      const inside = list.map((u, i) => (u.f === p.from && p.text.includes(u.t) ? near[i] + dot(u.vector, q) : -9)), j = inside.indexOf(Math.max(...inside));
      if (inside[j] > -9) { k = j; score = hit - 0.04; }
    }
  } else {
    const p = index.filter((x) => x.text).reduce((a, x) => (shared(x.words) > shared(a.words) ? x : a)), s = shared(p.words) * 0.7;
    if (s > score) { const j = best((u) => u.f === p.from && p.text.includes(u.t)); if (j >= 0) { k = j; score = s; } }
  }
  if (score >= YES) return say('yes', k, { note, score });
  if (score >= NEAR) return say('near', k, { note, score });
  return say('no', -1, { score });
}

export async function match(wants, { model = true, onProgress, onLine } = {}) {
  const [data, net] = await Promise.all([loadEvidence(), model ? loadEngine(onProgress) : null]);
  let ms = 0;
  for (const [i, w] of wants.entries()) {
    const run = net ? await net.run(w.text) : null;
    ms += run?.ms || 0;
    Object.assign(w, judge(w.text, run?.vector || null, data));
    await onLine?.(i, w);
  }
  return { gpu: net?.gpu, model: !!net, ms };
}
