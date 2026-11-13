import { NLUAnalysisResult, NLUEntity, NLUDetailedIntent } from '../types';

export interface IdiomEntry {
  phrase: string;
  pattern: RegExp;
  meaning: string;
  category: 'technical' | 'conversational';
  exampleUsage: string;
  normalizedAlternative: string;
}

export const KNOWN_IDIOMS: IdiomEntry[] = [
  // --- Technical & Developer Idioms ---
  {
    phrase: 'yak shaving',
    pattern: /\byak\s+shav(?:ing|ed?)\b/i,
    meaning: 'Doing a sequence of seemingly useless or tedious tasks before the main goal can be started',
    category: 'technical',
    exampleUsage: 'I spent all morning yak shaving Docker configs instead of building the feature.',
    normalizedAlternative: 'engaging in prerequisite dependency rabbit-holes'
  },
  {
    phrase: 'bikeshedding',
    pattern: /\bbike[\s-]?shed(?:ding|ded?)?\b/i,
    meaning: 'Giving disproportionate weight to trivial details (e.g. argument names, button colors) while ignoring complex architecture',
    category: 'technical',
    exampleUsage: 'Let us not bikeshed on the modal padding and focus on the database schema.',
    normalizedAlternative: 'debating minor trivialities instead of core technical architecture'
  },
  {
    phrase: 'heisenbug',
    pattern: /\bheisen[\s-]?bugs?\b/i,
    meaning: 'A software bug that seems to disappear or alter its behavior when one attempts to inspect or debug it',
    category: 'technical',
    exampleUsage: 'We are chasing a heisenbug that only manifests in production under high concurrency.',
    normalizedAlternative: 'an elusive transient bug caused by race conditions or memory timing'
  },
  {
    phrase: 'dogfooding',
    pattern: /\b(?:eating\s+our\s+own\s+)?dog[\s-]?food(?:ing|ed?)?\b/i,
    meaning: 'Using one\'s own product or software internally to test and validate real-world usability',
    category: 'technical',
    exampleUsage: 'The team has been dogfooding the new chat assistant for the past month.',
    normalizedAlternative: 'internally testing our own software in real-world workflows'
  },
  {
    phrase: 'spaghetti code',
    pattern: /\bspaghetti\s+code\b/i,
    meaning: 'Unstructured, tangled, and difficult-to-maintain source code with convoluted control flow',
    category: 'technical',
    exampleUsage: 'Refactor this spaghetti code into clean, modular TypeScript functions.',
    normalizedAlternative: 'tangled, tightly-coupled, and unmaintainable legacy code'
  },
  {
    phrase: 'code smell',
    pattern: /\bcode\s+smells?\b/i,
    meaning: 'A surface indication in code that usually corresponds to a deeper architectural design problem',
    category: 'technical',
    exampleUsage: 'Passing 12 props to a single component is a clear code smell.',
    normalizedAlternative: 'symptomatic design flaws or architectural antipatterns'
  },
  {
    phrase: 'rubber ducking',
    pattern: /\brubber\s+duck(?:ing|ed?)?\b/i,
    meaning: 'Debugging code by explaining it line-by-line out loud to an inanimate object or listener',
    category: 'technical',
    exampleUsage: 'Can you act as my rubber duck while I explain this authentication state machine?',
    normalizedAlternative: 'debugging through vocal step-by-step reasoning'
  },
  {
    phrase: 'silver bullet',
    pattern: /\bsilver\s+bullets?\b/i,
    meaning: 'A simple, miraculous solution to a notoriously difficult problem (often nonexistent in software)',
    category: 'technical',
    exampleUsage: 'Microservices are not a silver bullet for bad monolithic architecture.',
    normalizedAlternative: 'a single panacea or effortless complete solution'
  },
  {
    phrase: 'technical debt',
    pattern: /\btech(?:nical)?\s+debt\b/i,
    meaning: 'The implied future cost of additional rework caused by choosing an easy limited solution now over a better approach',
    category: 'technical',
    exampleUsage: 'We need a sprint dedicated to paying down our technical debt in the caching layer.',
    normalizedAlternative: 'accumulated architectural compromises requiring future refactoring'
  },
  {
    phrase: 'dry run',
    pattern: /\bdry\s+runs?\b/i,
    meaning: 'A rehearsal or simulated execution of a process without applying real mutations or production changes',
    category: 'technical',
    exampleUsage: 'Run a dry run of the database migration before executing it on production.',
    normalizedAlternative: 'a simulated trial run without persistent side-effects'
  },
  {
    phrase: 'cold start',
    pattern: /\bcold\s+starts?\b/i,
    meaning: 'The latency delay when a serverless function or container must spin up from an idle zero-instance state',
    category: 'technical',
    exampleUsage: 'How can we minimize cold start latency on Cloud Run or AWS Lambda?',
    normalizedAlternative: 'initialization latency when provisioning an idle compute container'
  },
  {
    phrase: 'bus factor',
    pattern: /\bbus\s+factors?\b/i,
    meaning: 'The minimum number of team members that have to be unavailable before a project stalls due to lack of knowledge',
    category: 'technical',
    exampleUsage: 'Improve codebase documentation to raise our bus factor.',
    normalizedAlternative: 'knowledge concentration risk among team members'
  },

  // --- General Conversational Idioms & Colloquialisms ---
  {
    phrase: 'hit the ground running',
    pattern: /\bhit(?:ting)?\s+the\s+ground\s+running\b/i,
    meaning: 'Starting an activity immediately with high energy and full readiness',
    category: 'conversational',
    exampleUsage: 'Help me hit the ground running with this new Vite project.',
    normalizedAlternative: 'get started immediately and productively'
  },
  {
    phrase: 'cut corners',
    pattern: /\bcut(?:ting)?\s+corners?\b/i,
    meaning: 'Doing something perfunctorily or cheaply in order to save time or money, compromising quality',
    category: 'conversational',
    exampleUsage: 'Do not cut corners on cryptographic key generation.',
    normalizedAlternative: 'take improper shortcuts that degrade quality or security'
  },
  {
    phrase: 'bite the bullet',
    pattern: /\bbite\s+the\s+bullet\b/i,
    meaning: 'Facing an inevitable grim situation with courage and decisiveness',
    category: 'conversational',
    exampleUsage: 'We had to bite the bullet and rewrite the legacy ORM from scratch.',
    normalizedAlternative: 'make the tough but necessary decision'
  },
  {
    phrase: 'spill the beans',
    pattern: /\bspill(?:ing)?\s+the\s+beans\b/i,
    meaning: 'Revealing secret or unannounced information prematurely',
    category: 'conversational',
    exampleUsage: 'Can you spill the beans on the upcoming features in React 19?',
    normalizedAlternative: 'reveal the details or insider facts'
  },
  {
    phrase: 'elephant in the room',
    pattern: /\belephant\s+in\s+the\s+room\b/i,
    meaning: 'An obvious major problem or controversial issue that everyone knows about but avoids discussing',
    category: 'conversational',
    exampleUsage: 'Let us address the elephant in the room: our server response latency.',
    normalizedAlternative: 'the prominent unaddressed issue'
  },
  {
    phrase: 'cut to the chase',
    pattern: /\bcut\s+to\s+the\s+chase\b/i,
    meaning: 'Come directly to the most important point without wasting time on preamble',
    category: 'conversational',
    exampleUsage: 'Cut to the chase: what is the Big-O time complexity of this algorithm?',
    normalizedAlternative: 'get straight to the essential point'
  },
  {
    phrase: 'back to square one',
    pattern: /\bback\s+to\s+square\s+one\b/i,
    meaning: 'Returning to the initial stage or origin after a failed attempt',
    category: 'conversational',
    exampleUsage: 'The migration failed so we are back to square one.',
    normalizedAlternative: 'starting over from the very beginning'
  },
  {
    phrase: 'take with a grain of salt',
    pattern: /\btake\s+(?:it\s+)?with\s+a\s+grain\s+of\s+salt\b/i,
    meaning: 'Viewing information with skepticism or reservation rather than accepting it blindly as factual',
    category: 'conversational',
    exampleUsage: 'Take the synthetic benchmark results with a grain of salt.',
    normalizedAlternative: 'interpret with healthy skepticism and empirical caution'
  },
  {
    phrase: 'see eye to eye',
    pattern: /\bsee(?:ing)?\s+eye\s+to\s+eye\b/i,
    meaning: 'Agreeing completely with someone on a topic or strategy',
    category: 'conversational',
    exampleUsage: 'The architects did not see eye to eye on graph databases versus relational tables.',
    normalizedAlternative: 'share mutual agreement'
  },
  {
    phrase: 'at the eleventh hour',
    pattern: /\bat\s+the\s+eleventh\s+hour\b/i,
    meaning: 'At the very last possible moment before a deadline',
    category: 'conversational',
    exampleUsage: 'They shipped the security patch at the eleventh hour.',
    normalizedAlternative: 'at the last moment right before the deadline'
  },
  {
    phrase: 'play devils advocate',
    pattern: /\bplay(?:ing)?\s+devil'?s\s+advocate\b/i,
    meaning: 'Arguing against a proposition for the sake of exploring all counterarguments and edge cases',
    category: 'conversational',
    exampleUsage: 'Play devil\'s advocate against migrating our database to DynamoDB.',
    normalizedAlternative: 'explore rigorous counterarguments and trade-offs'
  },
  {
    phrase: 'under the weather',
    pattern: /\bunder\s+the\s+weather\b/i,
    meaning: 'Feeling slightly unwell, sick, or fatigued',
    category: 'conversational',
    exampleUsage: 'I am feeling under the weather today.',
    normalizedAlternative: 'feeling unwell or fatigued'
  },
  {
    phrase: 'burn the midnight oil',
    pattern: /\bburn(?:ing)?\s+the\s+midnight\s+oil\b/i,
    meaning: 'Working late into the night with high diligence',
    category: 'conversational',
    exampleUsage: 'I had to burn the midnight oil to finish the release.',
    normalizedAlternative: 'work late into the night'
  }
];

/**
 * Common technical and natural language synonyms
 */
export const SYNONYM_MAP: Record<string, string[]> = {
  'build': ['construct', 'implement', 'scaffold', 'engineer', 'craft', 'create'],
  'bug': ['defect', 'glitch', 'error', 'fault', 'anomaly', 'issue'],
  'fast': ['high-performance', 'performant', 'rapid', 'speedy', 'low-latency'],
  'explain': ['clarify', 'demystify', 'break down', 'elucidate', 'unpack'],
  'refactor': ['clean up', 'restructure', 'modernize', 'modularize', 'optimize'],
  'secure': ['hardened', 'bulletproof', 'tamper-resistant', 'safe', 'authenticated'],
  'big': ['large-scale', 'high-throughput', 'enterprise-grade', 'massive']
};

export interface EntityDefinition {
  name: string;
  category: NLUEntity['category'];
  patterns: RegExp[];
}

export const DOMAIN_ENTITIES_TAXONOMY: EntityDefinition[] = [
  // Programming Languages
  { name: 'TypeScript', category: 'language', patterns: [/\btypescript\b/i, /\bts\b/i] },
  { name: 'JavaScript', category: 'language', patterns: [/\bjavascript\b/i, /\bjs\b/i, /\bes6\b/i] },
  { name: 'Python', category: 'language', patterns: [/\bpython(?:3)?\b/i, /\bpy\b/i] },
  { name: 'Rust', category: 'language', patterns: [/\brust\b/i, /\bcargo\b/i] },
  { name: 'Go / Golang', category: 'language', patterns: [/\bgolang\b/i, /\bgo\s+routine\b/i] },
  { name: 'SQL', category: 'language', patterns: [/\bsql\b/i, /\bpostgres(?:ql)?\b/i, /\bmysql\b/i, /\bsqlite\b/i] },
  { name: 'HTML5', category: 'language', patterns: [/\bhtml(?:5)?\b/i] },
  { name: 'CSS3 / Tailwind', category: 'language', patterns: [/\bcss(?:3)?\b/i, /\btailwind(?:css)?\b/i] },
  { name: 'Bash / Shell', category: 'language', patterns: [/\bbash\b/i, /\bzsh\b/i, /\bshell\b/i] },
  { name: 'C++', category: 'language', patterns: [/\bc\+\+\b/i, /\bcpp\b/i] },

  // Frameworks & Libraries
  { name: 'React', category: 'framework', patterns: [/\breact(?:js)?\b/i, /\bjsx\b/i, /\btsx\b/i] },
  { name: 'Node.js', category: 'framework', patterns: [/\bnode(?:js)?\b/i] },
  { name: 'Express', category: 'framework', patterns: [/\bexpress(?:js)?\b/i] },
  { name: 'Vite', category: 'framework', patterns: [/\bvite(?:js)?\b/i] },
  { name: 'Next.js', category: 'framework', patterns: [/\bnext(?:js)?\b/i] },
  { name: 'Firebase', category: 'framework', patterns: [/\bfirebase\b/i, /\bfirestore\b/i] },
  { name: 'Drizzle ORM', category: 'framework', patterns: [/\bdrizzle\b/i] },
  { name: 'Lucide Icons', category: 'framework', patterns: [/\blucide\b/i] },
  { name: 'Three.js', category: 'framework', patterns: [/\bthree(?:js)?\b/i, /\bwebgl\b/i] },

  // Concepts & Architecture
  { name: 'REST API', category: 'concept', patterns: [/\brest(?:ful)?\s*(?:api|endpoint)?\b/i] },
  { name: 'GraphQL', category: 'concept', patterns: [/\bgraphql\b/i] },
  { name: 'WebSocket', category: 'concept', patterns: [/\bwebsockets?\b/i, /\bsse\b/i] },
  { name: 'OAuth 2.0', category: 'concept', patterns: [/\boauth(?:2(?:\.0)?)?\b/i, /\bjwt\b/i, /\btoken\b/i] },
  { name: 'Docker / Containers', category: 'concept', patterns: [/\bdocker(?:file)?\b/i, /\bcontainer(?:s|ized)?\b/i] },
  { name: 'Server-Sent Events', category: 'concept', patterns: [/\bserver-sent events\b/i, /\bevent-source\b/i] },
  { name: 'Natural Language Understanding', category: 'concept', patterns: [/\bnlu\b/i, /\bnlp\b/i, /\bintent\s+recognition\b/i, /\bentity\s+extraction\b/i] },
  { name: 'Grounding & Search', category: 'concept', patterns: [/\bgrounding\b/i, /\bgoogle\s+search\b/i, /\bweb\s+search\b/i] },
  { name: 'Vector Embeddings / RAG', category: 'concept', patterns: [/\brag\b/i, /\bvector\s+database\b/i, /\bembeddings?\b/i] },

  // Actions
  { name: 'Code Generation', category: 'action', patterns: [/\b(?:create|build|scaffold|write|generate|implement)\s+(?:a|an|the|new)?\s*(?:component|endpoint|function|app|page|class|code)\b/i] },
  { name: 'Debugging & Fix', category: 'action', patterns: [/\b(?:debug|fix|repair|solve|troubleshoot|resolve)\s+(?:bug|error|issue|crash|failure|warning)?\b/i] },
  { name: 'Refactoring', category: 'action', patterns: [/\b(?:refactor|clean\s+up|optimize|streamline|modernize|modularize)\b/i] },
  { name: 'Summarization', category: 'action', patterns: [/\b(?:summarize|summarise|tl;?dr|digest|condense|key\s+takeaways)\b/i] },
  { name: 'Explanation & Teaching', category: 'action', patterns: [/\b(?:explain|demystify|teach\s+me|how\s+does\s+.*work|walk\s+through|deep\s+dive)\b/i] }
];

/**
 * Analyzes natural language input for idioms, syntactic complexity, fine-grained intents, and domain entities.
 */
export function analyzeNaturalLanguage(query: string): NLUAnalysisResult {
  const trimmed = (query || '').normalize('NFKC').trim();
  const detectedIdioms: { phrase: string; meaning: string; category: string }[] = [];

  let normalized = trimmed;

  // 1. Detect and resolve known idioms
  for (const entry of KNOWN_IDIOMS) {
    if (entry.pattern.test(trimmed)) {
      detectedIdioms.push({
        phrase: entry.phrase,
        meaning: entry.meaning,
        category: entry.category
      });
      // Annotated normalized representation
      normalized = normalized.replace(entry.pattern, `[${entry.phrase}: ${entry.normalizedAlternative}]`);
    }
  }

  // 2. Classify Syntactic Complexity based on clauses and subordinating conjunctions
  const complexConjunctions = /\b(notwithstanding|provided that|in the event that|insofar as|whereas|given that|assuming that|unless|although|even though|on the condition that)\b/i;
  const compoundConjunctions = /\b(and|but|yet|so|however|nevertheless|furthermore)\b/i;

  let syntacticComplexity: 'simple' | 'compound' | 'complex' = 'simple';
  if (complexConjunctions.test(trimmed) || (trimmed.match(/,/g) || []).length >= 3) {
    syntacticComplexity = 'complex';
  } else if (compoundConjunctions.test(trimmed) || (trimmed.match(/,/g) || []).length >= 1) {
    syntacticComplexity = 'compound';
  }

  // 3. Extract Typed Domain Entities
  const entities: NLUEntity[] = [];
  for (const entityDef of DOMAIN_ENTITIES_TAXONOMY) {
    let matched = false;
    for (const pat of entityDef.patterns) {
      if (pat.test(trimmed)) {
        matched = true;
        break;
      }
    }
    if (matched && !entities.some(e => e.name === entityDef.name)) {
      entities.push({
        name: entityDef.name,
        category: entityDef.category,
        confidence: 0.94
      });
    }
  }

  // Fallback entity extraction for capitalized nouns and technical keywords
  const words = trimmed.replace(/[^\w\s-]/g, '').split(/\s+/);
  const stopWords = new Set(['the', 'a', 'an', 'is', 'are', 'in', 'on', 'at', 'for', 'to', 'of', 'and', 'or', 'with', 'by', 'from', 'what', 'how', 'why', 'can', 'you', 'please', 'help', 'me', 'this', 'that', 'there', 'here', 'when', 'which', 'where']);
  for (const w of words) {
    const lower = w.toLowerCase();
    if (w.length > 2 && !stopWords.has(lower)) {
      if ((w[0] === w[0].toUpperCase() || w.includes('-') || lower.length > 6) && !entities.some(e => e.name.toLowerCase() === lower)) {
        if (entities.length < 8) {
          entities.push({
            name: w,
            category: 'general',
            confidence: 0.82
          });
        }
      }
    }
  }

  // 4. Fine-grained Intent Classification
  let detailedIntent: NLUDetailedIntent = 'conversational';
  let intentLabel = 'General Conversation';
  let intentConfidence = 0.85;

  const mathPatterns = /\b(math|arithmetic|calculate|calculation|solve|eval|evaluate|multiply|multiplication|divided by|division|times|plus|minus|\badd\b|\bsubtract\b|fraction|fractions|percent|percentage|equation|formula|algebra|geometry|perimeter|area|picture graph|pictograph|bar graph|line plot|frequency table|data table|scale factor|grade math|math problem|how many|how much|\d+\s*[\+\-\*\/x×÷\^]\s*\d+)\b/i;
  const codeGenPatterns = /\b(build|write|create|code|scaffold|generate|implement|add a feature|new component|endpoint|route)\b/i;
  const debugPatterns = /\b(debug|fix|bug|error|fails|exception|broken|crash|cannot|troubleshoot|issue|trace|syntax error)\b/i;
  const archPatterns = /\b(architecture|design|schema|database|system design|scalable|microservice|pattern|infrastructure)\b/i;
  const explainPatterns = /\b(explain|how does|what is|why does|difference between|demystify|walk me through|clarify|teach)\b/i;
  const summarizePatterns = /\b(summarize|summary|summarise|tl;?dr|condense|brief|key takeaways|bullet points of)\b/i;
  const refactorPatterns = /\b(refactor|clean up|optimize|modernize|improve|modularize|performance|speed up)\b/i;
  const commandPatterns = /\b(command|bash|terminal|cli|docker run|npm install|git |shell script)\b/i;
  const factualPatterns = /\b(who is|who was|history of|when was|capital of|where is|population|biography|scientific fact|discovery)\b/i;

  if (mathPatterns.test(trimmed)) {
    detailedIntent = 'math_reasoning';
    intentLabel = 'Math & Quantitative Logic';
    intentConfidence = 0.98;
  } else if (debugPatterns.test(trimmed)) {
    detailedIntent = 'debugging';
    intentLabel = 'Bug Debugging & Troubleshooting';
    intentConfidence = 0.95;
  } else if (refactorPatterns.test(trimmed)) {
    detailedIntent = 'refactoring';
    intentLabel = 'Code Refactoring & Optimization';
    intentConfidence = 0.92;
  } else if (codeGenPatterns.test(trimmed)) {
    detailedIntent = 'code_generation';
    intentLabel = 'Code Generation & Implementation';
    intentConfidence = 0.94;
  } else if (archPatterns.test(trimmed)) {
    detailedIntent = 'architecture_design';
    intentLabel = 'System Architecture & Design';
    intentConfidence = 0.91;
  } else if (summarizePatterns.test(trimmed)) {
    detailedIntent = 'summarization';
    intentLabel = 'Text & Document Summarization';
    intentConfidence = 0.96;
  } else if (commandPatterns.test(trimmed)) {
    detailedIntent = 'system_command';
    intentLabel = 'CLI & System Commands';
    intentConfidence = 0.90;
  } else if (factualPatterns.test(trimmed)) {
    detailedIntent = 'factual_lookup';
    intentLabel = 'Factual Knowledge Lookup';
    intentConfidence = 0.88;
  } else if (explainPatterns.test(trimmed)) {
    detailedIntent = 'explanation';
    intentLabel = 'Conceptual Explanation & Teaching';
    intentConfidence = 0.93;
  }

  // Map to legacy 4-way intent for backward compatibility
  let legacyIntent: 'engineering' | 'factual' | 'conversational' | 'hybrid' = 'conversational';
  if (detailedIntent === 'math_reasoning' || detailedIntent === 'code_generation' || detailedIntent === 'debugging' || detailedIntent === 'architecture_design' || detailedIntent === 'refactoring' || detailedIntent === 'system_command') {
    legacyIntent = 'engineering';
  } else if (detailedIntent === 'factual_lookup') {
    legacyIntent = 'factual';
  } else if (detailedIntent === 'explanation' || detailedIntent === 'summarization') {
    legacyIntent = 'hybrid';
  }

  return {
    detectedIdioms,
    normalizedQuery: normalized,
    intent: legacyIntent,
    detailedIntent,
    intentLabel,
    intentConfidence,
    syntacticComplexity,
    keyEntities: entities.map(e => e.name).slice(0, 8),
    entities
  };
}

/**
 * Few-shot linguistic training exemplars injected into Gemini context
 * to enhance model NLU comprehension of idioms, metaphors, intents, entities, and complex syntax.
 */
export function getNLUTrainingSystemPrompt(analysis?: NLUAnalysisResult): string {
  let prompt = `[ADVANCED NATURAL LANGUAGE UNDERSTANDING (NLU) ENGINE ACTIVE]:
You are operating in deep semantic comprehension mode with real-time Natural Language Understanding.
Primary Capabilities:
1. Intent Recognition: Identify the precise operational goal of the user (e.g. math reasoning, code generation, deep debugging, architecture design, conceptual explanation).
2. Entity Extraction: Pinpoint all domain-specific technologies, libraries, architectural concepts, metrics, quantities, and data structures.
3. Idiom & Colloquialism Resolution: Deconstruct and interpret idioms, metaphors, and informal phrasing (e.g. "yak shaving", "bikeshedding", "heisenbug", "cut corners", "bite the bullet", "elephant in the room") by extracting the underlying semantic intent rather than taking the literal words.
4. Complex Syntactic Processing: Handle complex sentences with nested conditions, concessive clauses ("notwithstanding...", "assuming that...", "unless..."), and multiple interdependent requirements without getting confused.
5. Direct, Production-Grade Output: Align your tone and output structure directly with the recognized intent and technical entities.`;

  if (analysis) {
    if (analysis.detailedIntent && analysis.intentLabel) {
      prompt += `\n\n[DETECTED INTENT]: ${analysis.intentLabel} (${analysis.detailedIntent}) [Confidence: ${Math.round((analysis.intentConfidence || 0.9) * 100)}%]`;
    }

    if (analysis.detailedIntent === 'math_reasoning') {
      prompt += `\n\n[SUPREME MATHEMATICAL ACCURACY & STEP-BY-STEP REASONING DIRECTIVE]:
This request involves mathematical calculation, school arithmetic, word problems, or data interpretation (from 3rd-grade elementary arithmetic to advanced math).
1. Step-by-Step Breakdown: Identify given information, numbers, and scale keys.
2. Picture Graphs & Pictographs:
   - For picture graphs with a key (e.g. "Key: 1 circle = 5 animals"): divide each total by the key value (e.g. 30 ÷ 5 = 6 circles, 20 ÷ 5 = 4 circles, 50 ÷ 5 = 10 circles, 10 ÷ 5 = 2 circles).
   - Render the complete picture graph visually using circles (⚪⚪⚪⚪⚪⚪) or symbols.
   - Describe which multiple-choice option (A, B, C, or D) matches the calculated row counts.
3. Verification: Double-check all intermediate addition, subtraction, multiplication, and division operations.
4. Conclude with a clear, unambiguous final statement (e.g. **Final Answer:** [value/choice]).`;
    }

    if (analysis.entities && analysis.entities.length > 0) {
      prompt += `\n[EXTRACTED ENTITIES]: ${analysis.entities.map(e => `${e.name} (${e.category})`).join(', ')}`;
    }

    if (analysis.detectedIdioms.length > 0) {
      prompt += `\n\n[DETECTED IDIOMS - RESOLVED MEANINGS]:`;
      for (const item of analysis.detectedIdioms) {
        prompt += `\n- "${item.phrase}": ${item.meaning}`;
      }
    }

    if (analysis.syntacticComplexity === 'complex') {
      prompt += `\n\n[COMPLEX SYNTAX DIRECTIVE]:
The user's query contains complex conditional clauses or multi-part dependencies. Systematically address each condition, premise, and trade-off in your response.`;
    }
  }

  return prompt;
}

