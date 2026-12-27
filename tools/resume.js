const { Document, Packer, Paragraph, TextRun, ExternalHyperlink, TabStopType, LevelFormat, AlignmentType, BorderStyle, HeadingLevel } = require('docx');
// The project section comes from projects.json. A phone number is only added when PHONE is set, never in this repository.
const fs = require('fs'), PROJECTS = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), OUT = process.argv[3], PHONE = process.env.PHONE;
const F = 'Cambria', W = 11906 - 2 * 1080, SZ = 21;
const t = (s, o = {}) => new TextRun({ text: s, font: F, size: SZ, ...o }), b = (s) => t(s, { bold: true }), i = (s) => t(s, { italics: true });
const a = (s, link) => new ExternalHyperlink({ link, children: [t(s, { size: 20 })] });
const h = (s) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: s, font: F })], border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '000000', space: 2 } } });
const p = (kids, o = {}) => new Paragraph({ children: kids, spacing: { before: 0, after: 0, line: 262 }, ...o });
const row = (left, right, first) => p([...left, t('\t' + right)], { tabStops: [{ type: TabStopType.RIGHT, position: W }], keepNext: true, spacing: { before: first ? 0 : 120, after: 0, line: 262 } });
const li = (s) => new Paragraph({ numbering: { reference: 'b', level: 0 }, children: [t(s)], spacing: { before: 20, after: 0, line: 262 } });
const project = (name, stack, bullets, first) => [p([b(name), t(' | '), i(stack)], { keepNext: true, spacing: { before: first ? 0 : 120, after: 0, line: 262 } }), ...bullets.map(li)];
const c = (s) => t(s, { size: 20 }), centre = { alignment: AlignmentType.CENTER };
const kids = [
  p([new TextRun({ text: 'Siddharth T. Selvan', font: F, size: 44, bold: true })], { ...centre, spacing: { before: 0, after: 20 } }),
  p([t('AI and Machine Learning Engineer', { size: 23 })], { ...centre, spacing: { before: 0, after: 50 } }),
  p([c('Bengaluru, India | '), ...(PHONE ? [c(PHONE + ' | ')] : []), a('siddharth.selvan@gmail.com', 'mailto:siddharth.selvan@gmail.com'), c(' | '), a('agreeablestructure95.github.io', 'https://agreeablestructure95.github.io/')], centre),
  p([a('linkedin.com/in/siddharth-thamarai-selvan-443687273', 'https://www.linkedin.com/in/siddharth-thamarai-selvan-443687273/'), c(' | '), a('github.com/agreeablestructure95', 'https://github.com/agreeablestructure95')], centre),
  h('PROFESSIONAL SUMMARY'),
  p([t('AI Intern at Bosch and final-year Computer Science student who builds and deploys Large Language Model (LLM) agents, Retrieval-Augmented Generation (RAG) and computer vision applications in Python and PyTorch, and tests them on held-out data. Available full-time from July 2027, remote or in India.')]),
  h('WORK EXPERIENCE'),
  row([b('AI Intern'), t(', Bosch Global Software Technologies, Bengaluru, India')], 'Jul 2026 – Present', true),
  li('Work on model optimization in a Quantum-AI project, aimed at reducing AI model size and compute requirements for cost-efficient deployment on edge devices'),
  row([b('Web Development Intern'), t(', WorxWide Consulting, Gurugram, India')], 'Jun 2023 – Jul 2023'),
  li('Developed responsive, cross-browser web pages and reusable front-end components'),
  h('PROJECTS'),
  ...PROJECTS.flatMap((x, n) => project(x.title, x.stack, x.bullets, n === 0)),
  h('TECHNICAL SKILLS'),
  p([b('Generative AI: '), t('LLMs, AI agents, tool use, RAG, embeddings, vector search, fine-tuning, LLM evaluation')]),
  p([b('Machine Learning: '), t('PyTorch, Hugging Face Transformers, scikit-learn, LightGBM, OpenCV, ONNX, NLP')]),
  p([b('Programming Languages: '), t('Python, TypeScript, JavaScript, SQL, Java, C++')]),
  p([b('Frameworks and APIs: '), t('FastAPI, Flask, React, Node.js, REST APIs')]),
  p([b('Tools and Cloud: '), t('Docker, Git, GitHub Actions (CI/CD), Vercel, Cloudflare Workers, MongoDB, Firebase')]),
  h('EDUCATION'),
  row([b('Integrated Master of Technology (M.Tech)'), t(', Computer Science and Engineering')], '2022 – 2027 (Expected)', true),
  p([t('Vellore Institute of Technology (VIT), Vellore, India | CGPA: 7.64/10')]),
];
const doc = new Document({ creator: 'Siddharth T. Selvan', title: 'Siddharth T. Selvan - Resume', description: '', keywords: 'AI Engineer, Machine Learning Engineer, LLM, RAG, Python, PyTorch',
  styles: { default: { document: { run: { font: F, size: SZ } }, heading1: { run: { font: F, size: 23, bold: true, color: '000000' }, paragraph: { spacing: { before: 200, after: 90 }, keepNext: true } } } },
  numbering: { config: [{ reference: 'b', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 280, hanging: 200 } } } }] }] },
  sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 820, bottom: 700, left: 1080, right: 1080 } } }, children: kids }] });
Packer.toBuffer(doc).then((x) => fs.writeFileSync(OUT, x));
