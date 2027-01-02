import type { Chapter } from './types.ts'

export const cafe: Chapter = {
  id: 'cafe',
  title: 'At the café',
  titleFi: 'Kahvilassa',
  outcome: 'Order a drink and a bun, understand what staff ask you, and pay.',
  steps: {
    listen: { name: 'Read along', about: 'A short café conversation' },
    phrases: { name: 'Phrases', about: 'What you say, and what they ask you' },
    pattern: { name: 'One coffee, two coffees', about: 'Spot what changes after a number' },
    roleplay: { name: 'Order from the barista', about: 'Put it all together' },
    quick: { name: 'Quick round', about: 'The same phrases, a little faster' },
    mission: { name: 'Order a real coffee', about: 'Your mission in Finland' },
  },
  conversation: {
    intro:
      "You're next in the queue. Read what the customer in front of you and the barista say. You won't know every word, and that's fine.",
    lines: [
      { who: 'them', fi: 'Hei! Mitä saisi olla?', en: 'Hi! What would you like?', spoken: 'Moi! Mitä sais olla?' },
      {
        who: 'you',
        fi: 'Hei! Kaksi kahvia ja yksi pulla, kiitos.',
        en: 'Hi! Two coffees and one bun, please.',
        spoken: 'Moi! Kaks kahvia ja yks pulla, kiitos.',
      },
      { who: 'them', fi: 'Tuleeko muuta?', en: 'Anything else?' },
      {
        who: 'you',
        fi: 'Ei muuta, kiitos. Paljonko se maksaa?',
        en: 'Nothing else, thanks. How much is it?',
        spoken: 'Ei muuta, kiitos. Paljonks se maksaa?',
      },
      {
        who: 'them',
        fi: 'Seitsemän euroa. Kortilla vai käteisellä?',
        en: 'Seven euros. By card or in cash?',
        spoken: 'Seittemän euroo. Kortilla vai käteisellä?',
      },
      { who: 'you', fi: 'Kortilla, kiitos.', en: 'By card, please.' },
      { who: 'them', fi: 'Ole hyvä!', en: 'Here you are!', spoken: 'Oo hyvä!' },
      { who: 'you', fi: 'Kiitos! Hei hei!', en: 'Thank you! Bye!', spoken: 'Kiitti! Moi moi!' },
    ],
    gist: {
      question: 'What did the customer order?',
      options: ['One tea', 'Two coffees and a bun', 'A coffee and two buns'],
      answer: 'Two coffees and a bun',
    },
    detail: { question: 'How did they pay?', options: ['By card', 'In cash'], answer: 'By card' },
    everydayTip:
      "This is closer to what you'll hear at the counter. Learn to recognise it. Your own standard Finnish will be understood everywhere.",
  },
  words: [
    { id: 'kahvi', fi: 'kahvi', en: 'coffee' },
    { id: 'tee', fi: 'tee', en: 'tea' },
    {
      id: 'pulla',
      fi: 'pulla',
      en: 'sweet bun',
      note: 'Hold the ll a little longer. Length matters: tuli is fire, tulli is customs.',
    },
    { id: 'kiitos', fi: 'kiitos', en: 'thank you', note: 'Also does the job of "please".' },
    { id: 'saisinko', fi: 'Saisinko kahvin?', en: 'Could I have a coffee?', note: 'Learn this one whole for now.' },
    { id: 'yksi', fi: 'yksi', en: 'one', spoken: 'yks' },
    { id: 'kaksi', fi: 'kaksi', en: 'two', spoken: 'kaks' },
    { id: 'korvapuusti', fi: 'korvapuusti', en: 'cinnamon bun', note: 'Literally a slap on the ear.' },
    { id: 'kaksikahvia', fi: 'Kaksi kahvia, kiitos.', en: 'Two coffees, please.', spoken: 'Kaks kahvia, kiitos.' },
    { id: 'eimuuta', fi: 'Ei muuta, kiitos.', en: 'Nothing else, thanks.' },
    { id: 'paljonko', fi: 'Paljonko se maksaa?', en: 'How much is it?', spoken: 'Paljonks se maksaa?' },
    { id: 'kortilla', fi: 'Kortilla, kiitos.', en: 'By card, please.' },
    { id: 'mitasaisi', fi: 'Mitä saisi olla?', en: 'What would you like?', spoken: 'Mitä sais olla?', receptive: true },
    { id: 'tuleeko', fi: 'Tuleeko muuta?', en: 'Anything else?', receptive: true },
    { id: 'kortillavai', fi: 'Kortilla vai käteisellä?', en: 'By card or in cash?', receptive: true },
    { id: 'olehyva', fi: 'Ole hyvä!', en: 'Here you are!', receptive: true },
    // Not taught in this chapter's groups. Kept so words already in someone's review still work.
    { id: 'maito', fi: 'maito', en: 'milk' },
    { id: 'mehu', fi: 'mehu', en: 'juice' },
    { id: 'kolme', fi: 'kolme', en: 'three' },
    { id: 'nelja', fi: 'neljä', en: 'four' },
    { id: 'viisi', fi: 'viisi', en: 'five', spoken: 'viis' },
    { id: 'kuusi', fi: 'kuusi', en: 'six', spoken: 'kuus' },
    { id: 'seitseman', fi: 'seitsemän', en: 'seven' },
    { id: 'kahdeksan', fi: 'kahdeksan', en: 'eight' },
    { id: 'yhdeksan', fi: 'yhdeksän', en: 'nine' },
    { id: 'kymmenen', fi: 'kymmenen', en: 'ten' },
    { id: 'otan', fi: 'Minä otan teen.', en: "I'll have a tea.", spoken: 'Mä otan teen.' },
  ],
  groups: [
    { title: 'Ordering one thing', ids: ['kahvi', 'pulla', 'kiitos', 'saisinko'] },
    { title: 'What they ask you', ids: ['mitasaisi', 'tuleeko', 'kortillavai', 'olehyva'] },
    { title: 'Ordering more', ids: ['tee', 'yksi', 'kaksi', 'korvapuusti', 'kaksikahvia'] },
    { title: 'Paying', ids: ['eimuuta', 'paljonko', 'kortilla'] },
  ],
  phrasesDone:
    'Hyvä! You have everything you need to order. Anything you missed comes back in review, soon at first and then less and less often.',
  spareTiles: ['kahvin', 'muuta', 'kortilla'],
  noticing: {
    intro: "Look at each pair. What's different?",
    pairs: [
      ['yksi kahvi', 'kaksi kahvia'],
      ['yksi pulla', 'kaksi pullaa'],
      ['yksi tee', 'kaksi teetä'],
    ],
    ask: {
      question: 'What happens after kaksi?',
      options: ['The word gets a new ending', 'The word gets shorter', 'Nothing changes'],
      answer: 'The word gets a new ending',
    },
  },
  drills: [
    {
      id: 'rule-partitive',
      topicId: 'partitive',
      lesson: [
        {
          kind: 'gap',
          before: 'kaksi',
          base: 'kahvi',
          answers: ['kahvia'],
          en: 'two coffees',
          why: 'After two or more, kahvi adds -a.',
        },
        {
          kind: 'gap',
          before: 'yksi',
          base: 'korvapuusti',
          answers: ['korvapuusti'],
          en: 'one cinnamon bun',
          why: 'After yksi, nothing is added.',
        },
        {
          kind: 'gap',
          before: 'kaksi',
          base: 'pulla',
          answers: ['pullaa'],
          en: 'two buns',
          why: 'Pulla already ends in a, so adding -a makes a long aa.',
        },
        {
          kind: 'gap',
          before: 'kaksi',
          base: 'tee',
          answers: ['teetä'],
          en: 'two teas',
          why: 'Tee ends in two vowels, so it adds -tä.',
        },
      ],
      more: [
        {
          kind: 'gap',
          before: 'kolme',
          base: 'kahvi',
          answers: ['kahvia'],
          en: 'three coffees',
          why: 'Every number above one works the same way: kolme kahvia.',
        },
        {
          kind: 'build',
          prompt: 'Two teas, please.',
          tiles: ['kiitos', 'teetä', 'kaksi', 'tee'],
          answers: ['Kaksi teetä, kiitos.'],
          why: 'After kaksi, tee becomes teetä.',
        },
        {
          kind: 'gap',
          before: 'neljä',
          base: 'korvapuusti',
          answers: ['korvapuustia'],
          en: 'four cinnamon buns',
          why: 'One vowel at the end, so it adds -a.',
        },
        {
          kind: 'gap',
          before: 'yksi',
          base: 'tee',
          answers: ['tee'],
          en: 'one tea',
          why: 'After yksi, nothing is added.',
        },
        {
          kind: 'gap',
          before: 'viisi',
          base: 'pulla',
          answers: ['pullaa'],
          en: 'five buns',
          why: 'Pulla adds -a after any number above one.',
        },
      ],
    },
  ],
  patternDone: [
    "You don't need to get it right every time. People will understand ",
    { fi: 'kaksi kahvi' },
    ', and the ending will settle in as you meet it again and again.',
  ],
  grammar: [
    {
      id: 'partitive',
      title: 'After a number',
      term: 'The partitive',
      summary: 'After any number above one, the word gets an ending.',
      glance: 'yksi kahvi, kaksi kahvia',
      rules: [
        { text: 'After yksi, nothing is added.', examples: [{ fi: 'yksi kahvi', en: 'one coffee' }] },
        {
          text: 'One vowel at the end: add -a or -ä.',
          examples: [
            { fi: 'kaksi kahvi', ending: 'a', en: 'two coffees' },
            { fi: 'kaksi pulla', ending: 'a', en: 'two buns' },
            { fi: 'kaksi päivä', ending: 'ä', en: 'two days' },
          ],
        },
        {
          text: 'Two vowels at the end: add -ta or -tä.',
          examples: [
            { fi: 'kaksi maa', ending: 'ta', en: 'two countries' },
            { fi: 'kaksi tee', ending: 'tä', en: 'two teas' },
          ],
        },
        {
          text: 'a or ä? Words with a, o or u in them take a. The rest take ä.',
          examples: [
            { fi: 'kaksi korvapuusti', ending: 'a', en: 'two cinnamon buns' },
            { fi: 'kaksi tee', ending: 'tä', en: 'two teas' },
          ],
        },
      ],
      note: 'Some words work differently, such as many that end in a single -e or in a consonant. They come in later chapters.',
      practise: 'pattern',
    },
    {
      id: 'sounds',
      title: 'Long and short sounds',
      summary: 'A double letter is held longer, and that makes a different word.',
      glance: 'tuli, tuuli, tulli',
      rules: [
        {
          text: 'A double vowel is a long vowel.',
          examples: [
            { fi: 'tuli', en: 'fire' },
            { fi: 'tuuli', en: 'wind' },
            { fi: 'tapan', en: 'I kill' },
            { fi: 'tapaan', en: 'I meet' },
          ],
        },
        {
          text: 'A double consonant is held too.',
          examples: [
            { fi: 'tuli', en: 'fire' },
            { fi: 'tulli', en: 'customs' },
            { fi: 'kuka', en: 'who' },
            { fi: 'kukka', en: 'flower' },
            { fi: 'mato', en: 'worm' },
            { fi: 'matto', en: 'rug' },
          ],
        },
      ],
      note: 'Finnish is written almost exactly as it sounds, so the spelling tells you how long to hold each sound.',
    },
  ],
  quick: ['saisinko', 'tuleeko', 'eimuuta', 'kaksikahvia', 'kortillavai', 'kortilla', 'paljonko', 'mitasaisi'],
  mission: {
    task: 'Order something in Finnish at a real café.',
    script: [
      { fi: 'Hei! Saisinko kahvin?', en: 'Hi! Could I have a coffee?' },
      { fi: 'Ei muuta, kiitos.', en: 'Nothing else, thanks.' },
      { fi: 'Kortilla, kiitos.', en: 'By card, please.' },
    ],
    rescue: { fi: 'Voidaanko puhua suomea?', en: 'Can we speak Finnish?' },
  },
}

/** `ending` is what gets added to `base` after a number above one. */
export const counting: { base: string; ending: string; en: string }[] = [
  { base: 'kahvi', ending: 'a', en: 'coffee' },
  { base: 'pulla', ending: 'a', en: 'sweet bun' },
  { base: 'korvapuusti', ending: 'a', en: 'cinnamon bun' },
  { base: 'tee', ending: 'tä', en: 'tea' },
]
