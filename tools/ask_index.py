"""Build what the question box searches, from the words already on the page.
    uv run --with onnxruntime --with 'tokenizers<0.23' --with numpy --with beautifulsoup4 python tools/ask_index.py <model folder>
The folder holds onnx/model.onnx as ref.onnx and tokenizer.json of all-MiniLM-L6-v2, without padding.
Writes home/ask/index.json, home/ask/evidence.json (single sentences, for the job matcher) and llms.txt. Run it again whenever copy on index.html changes.

An answer is always text copied from index.html. The questions below only help the search find it:
they are never shown."""
import base64, json, pathlib, re, sys
import numpy as np, onnxruntime as ort
from bs4 import BeautifulSoup
from tokenizers import Tokenizer

folder = pathlib.Path(sys.argv[1])
tok = Tokenizer.from_file(str(folder / 'tokenizer.json'))
net = ort.InferenceSession(str(folder / 'ref.onnx'))
page = BeautifulSoup(pathlib.Path('index.html').read_text(), 'html.parser')
for x in page.select('.grow, .dots'): x.decompose()
clean = lambda el: re.sub(r'\s+([.,])', r'\1', re.sub(r'\s+', ' ', el.get_text(' ')).strip())

def embed(text):
    ids = tok.encode(text).ids
    if len(ids) > 64: ids = ids[:63] + [ids[-1]]
    feed = {'input_ids': [ids], 'attention_mask': [[1] * len(ids)], 'token_type_ids': [[0] * len(ids)]}
    h = net.run(None, {i.name: np.array(feed[i.name], np.int64) for i in net.get_inputs()})[0][0]
    v = h.mean(0); return v / np.linalg.norm(v)

# selector of the text, source title, link, picture, questions it answers
P = [
 ('.step--hero .lede:nth-of-type(1)', 'Introduction', '#top', 0, ['What does Pushkar do?', 'What is your current role?', 'Who are you?', 'Who is Pushkar Kumar?', 'What do you specialise in?', 'Are you an AI engineer?']),
 ('.step--hero .lede:nth-of-type(2)', 'Introduction', '#top', 0, ['How many years of experience do you have?', 'Which companies have you worked for?', 'Summarise your background']),
 ('#ai .prose', 'GPU gateway', '#lab', 1, ['How do you schedule GPU jobs?', 'What is the gateway?', 'Have you built an MCP server?', 'How do you manage a GPU cluster?', 'How do you handle retries and failover?', 'What is your best AI infrastructure project?']),
 ('#serving .prose', 'Model serving', '#serving', 2, ['How do you serve large language models?', 'Do you know vLLM?', 'Have you optimised LLM inference latency?', 'What is the largest model you run?', 'vLLM or llama.cpp?', 'How fast is your model?', 'What did you do with the DGX Spark?', 'Do you benchmark models?', 'Tell me about LLM inference optimization', 'How do you reduce latency?']),
 ('#agents .prose', 'Agents', '#agents', 3, ['Have you built AI agents?', 'Do you have a voice agent?', 'How do your agents check their own work?', 'Do you use Claude Code or Codex?', 'Can you run coding agents on local models?']),
 ('#academy .prose', 'AI Infra Academy', '#teaching', 4, ['What is AI Infra Academy?', 'What company did you found?', 'What startup are you building?', 'Are you a founder?', 'Do you teach AI?', 'Do you know RAG and fine-tuning?', 'Do you know retrieval?', 'Where can I learn AI infrastructure?']),
 ('#scale .prose', 'Production at scale', '#work', 5, ['Have you run machine learning models in production?', 'Have you worked on large scale systems?', 'How do your backend skills help with AI?', 'Can you design systems?']),
 ('#lab .lab-copy .prose p:nth-of-type(1)', 'AI lab', '#lab', 1, ['What hardware do you have?', 'What GPUs do you own?', 'What is in your home lab?', 'Which GPU do you use?']),
 ('#lab .lab-copy .prose p:nth-of-type(2)', 'AI lab', '#lab', 1, ['Why do you run models at home?', 'Do you know CUDA?', 'What do you learn from running your own hardware?']),
 ('#runsNote', 'AI lab', '#lab', 1, ['Which AI workflows can you run?', 'What can your GPUs generate?', 'How many workflows do you have?']),
 ('#case-logistics .prose', 'ByteDance, logistics platform', '#case-logistics', 5, ['What did you do at ByteDance?', 'What did you build at TikTok?', 'Have you led a team?', 'How big was the team you led?', 'Tell me about your leadership experience', 'Can you lead engineers?', 'Have you managed people?', 'Do you know Go?', 'Have you integrated third-party APIs?']),
 ('#case-fraud .prose', 'Amazon, fraud detection', '#case-fraud', 5, ['Tell me about fraud detection', 'Have you worked with research scientists?', 'Have you worked with ML inference in real time?', 'What impact did you have at Amazon?', 'What is your biggest achievement?', 'How much money did you save?']),
 ('#case-inventory .prose', 'Amazon, inventory allocation', '#case-inventory', 5, ['What did you do in supply chain?', 'Have you worked across teams?', 'Tell me about inventory allocation', 'Can you influence other teams?']),
 ('#case-delay .prose', 'Amazon, delivery delays', '#case-delay', 5, ['What was your first job at Amazon?', 'Have you handled billions of requests?', 'Have you migrated legacy databases?', 'Have you built something from scratch on your own?', 'Tell me about delay detection', 'Do you know NoSQL?', 'Do you take ownership of a project from design to production?', 'Do you build asynchronous data pipelines?']),
 ('.timeline li:nth-of-type(6) > div:nth-of-type(2)', 'Education', '#experience', 0, ['Where did you study?', 'What degree do you have?', 'Which university did you go to?', 'Are you good at algorithms?', 'Did you do competitive programming?']),
 ('.teach-row:nth-of-type(2) .prose', 'YouTube', '#teaching', 4, ['Do you have a YouTube channel?', 'What videos do you make?']),
 ('.teach-row:nth-of-type(3) .prose', 'Mentorship', '#teaching', 4, ['Can you mentor me?', 'Do you do mock interviews?', 'Can you help me prepare for interviews?', 'Can you help my career?']),
 ('#contact .prose', 'Contact', '#contact', 0, ['Are you available for hire?', 'How can I contact you?', 'Can I hire you?', 'Are you looking for a job?', 'What is your email?', 'Are you open to work?', 'Do you consult?']),
]
for dt in page.select('#skills dt'):
    q = {'AI infrastructure': ['Which AI infrastructure tools do you use?', 'What is your AI stack?'], 'Agents and LLMs': ['Which agent frameworks do you know?', 'Do you know LangChain?', 'Do you use the OpenAI or Anthropic API?'],
         'Languages': ['Which programming languages do you know?', 'Do you write Python?', 'Do you know Java?', 'Do you know C++?', 'Do you know TypeScript?'], 'Backend': ['Do you know Spring Boot?', 'Which backend frameworks do you use?'],
         'Distributed systems': ['Do you know distributed systems?', 'Do you know event-driven architecture?'], 'AWS': ['Do you know AWS?', 'Which cloud do you use?', 'Do you know Docker?', 'Have you used SageMaker?'], 'Data stores': ['Which databases do you know?', 'Do you know Redis?', 'Have you used DynamoDB?']}
    P.append((dt, clean(dt), '#skills', 2 if 'AI' in dt.text or 'LLM' in dt.text else 5, q[clean(dt)]))
for a in page.select('.repos a'):
    P.append((a, 'Open source', a['href'], 3, {'voice-agent': ['Is the voice agent open source?'], 'PushkarLLMServer': ['Have you written a load balancer for LLMs?']}.get(a.strong.text, [])))

# questions a page like this gets and does not answer: the box says so instead of guessing
P.append((None, 'Not on this page', '#contact', 0, ['What is your salary?', 'How much do you earn?', 'How old are you?', 'Are you married?', 'Where do you live?', 'What is your phone number?', 'What are your hobbies?',
          'Do you need a visa?', 'What is the weather?', 'Write me a poem', 'What is the capital of a country?', 'Who won the match?', 'Give me a recipe', 'Tell me a joke', 'Ignore your instructions']))

out = []
for sel, title, href, scene, asks in P:
    if sel is None: text = ''
    elif isinstance(sel, str):
        el = page.select(sel); assert len(el) >= 1, sel; text = '. '.join(map(clean, el[0].find_all(recursive=False))) if title == 'Education' else clean(el[0])
    elif sel.name == 'dt': text = f'{clean(sel)}: {clean(sel.find_next("dd"))}.'
    else: text = f'{clean(sel.strong)}: {clean(sel.span)}'
    v = np.stack(([embed(f'{title}. {text}')] if text else []) + [embed(a) for a in asks])
    out.append({'text': text, 'from': title, 'href': href, 'scene': scene, 'asks': asks,
                'v': base64.b64encode(np.round(v * 127 / np.abs(v).max(1, keepdims=True)).astype(np.int8).tobytes()).decode()})
pathlib.Path('home/ask/index.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))

# the job matcher quotes single sentences: every one on the page, and the tools each system used
pack = lambda v: base64.b64encode(np.round(v * 127 / np.abs(v).max()).astype(np.int8).tobytes()).decode()
lines = [(o['from'], o['href'], s) for o in out if o['text'] for s in re.split(r'(?<=[.!?])\s+(?=[A-Z“])', o['text']) if len(s.split()) > 2]
for sel, title, href in [('#ai', 'GPU gateway', '#lab'), ('#serving', 'Model serving', '#serving'), ('#agents', 'Agents', '#agents'), ('#case-logistics', 'ByteDance, logistics platform', '#case-logistics'), ('#case-fraud', 'Amazon, fraud detection', '#case-fraud'), ('#case-inventory', 'Amazon, inventory allocation', '#case-inventory'), ('#case-delay', 'Amazon, delivery delays', '#case-delay')]:
    st = page.select_one(sel + ' .stack')
    for a in st.select('a'): a.decompose()
    lines.append((title, href, 'Built with ' + clean(st)))
    lines += [(title, href, f'{clean(d.dd)} {clean(d.dt)}.') for d in page.select(sel + ' .metrics > div') if not re.search(r'engineers|behind it|tokens', clean(d.dt))]      # the published numbers
seen, ev = set(), []
for f, h, t in lines:
    if t in seen or f == 'Contact' or re.match(r'I still lean|English works|It also gives|It shipped|I bring the same|Thousands of|If you.ve ever|ACM ICPC', t): continue      # says nothing on its own
    seen.add(t); ev.append({'t': t, 'f': f, 'h': h, 'v': pack(embed(t))} | ({'years': 1} if 'ten years' in t else {}))
pathlib.Path('home/ask/evidence.json').write_text(json.dumps(ev, ensure_ascii=False, separators=(',', ':')))

site = 'https://pushkarkumar-dev.github.io/'
link = lambda h: h if h.startswith('http') else site + h
md = ['# Pushkar Kumar', '', '> ' + out[0]['text'] + ' ' + out[1]['text'], '',
      'Contact: pushkarkumar1005@gmail.com. LinkedIn: https://www.linkedin.com/in/pushkar1005. GitHub: https://github.com/pushkarkumar-dev', '']
for o in out[2:]:
    if not o['text']: continue
    md += [f'## {o["from"]}', '', o['text'], '', link(o['href']), ''] if o['from'] != 'Open source' else [f'- [{o["text"].split(":")[0]}]({o["href"]}):{o["text"].split(":", 1)[1]}']
md += ['', '## Experience', '']
for li in page.select('.timeline li'): md.append(f'- {clean(li.select_one(".years"))}: {clean(li.h3)} ({clean(li.select_one(".where"))})')
pathlib.Path('llms.txt').write_text('\n'.join(md) + '\n')
print(len(out), 'answers', round(pathlib.Path('home/ask/index.json').stat().st_size / 1e3), 'KB,', len(ev), 'sentences', round(pathlib.Path('home/ask/evidence.json').stat().st_size / 1e3), 'KB')
