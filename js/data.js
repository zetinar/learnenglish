// Sample content. Replace the tutors with real people before launch.
window.DATA = {
  focuses: { everyday: "Everyday conversation", business: "Business English", exam: "IELTS / TOEFL", kids: "Kids" },

  // hours: local start hours the tutor offers. off: weekdays off (0 = Sunday).
  tutors: [
    { id: "t1", name: "Sample Tutor A", from: "United Kingdom", focus: ["everyday", "business"], bio: "Rehearsals for meetings, presentations and job interviews.", hours: [9, 10, 11, 19, 20], off: [0] },
    { id: "t2", name: "Sample Tutor B", from: "Philippines", focus: ["everyday", "kids"], bio: "Patient lessons built on games and pictures.", hours: [16, 17, 18, 19], off: [1] },
    { id: "t3", name: "Sample Tutor C", from: "South Africa", focus: ["exam", "everyday"], bio: "Timed practice for the speaking section.", hours: [12, 13, 20, 21, 22], off: [6] },
    { id: "t4", name: "Sample Tutor D", from: "Canada", focus: ["business", "exam"], bio: "Clear, concise speaking for technical teams.", hours: [18, 19, 20, 21], off: [0, 6] },
    { id: "t5", name: "Sample Tutor E", from: "Türkiye", focus: ["everyday", "kids"], bio: "Beginner lessons at a comfortable pace.", hours: [10, 11, 14, 15, 16], off: [0] },
    { id: "t6", name: "Sample Tutor F", from: "Ireland", focus: ["everyday"], bio: "Open conversation about news and travel.", hours: [8, 9, 21, 22], off: [3] },
    // featured: shown first on a wide card. Hours are placeholders until Andrei confirms them.
    { id: "andrei", name: "Andrei Dela", featured: true, photo: "img/andrei-dela.jpg", from: "ESL teacher", focus: ["everyday", "kids"],
      bio: "Speaking, grammar and pronunciation for all ages and levels.",
      facts: ["7 years of experience", "TEFL and TESOL certified", "All ages and levels"],
      about: [
        "Hello! I'm Teacher Andrei, an ESL teacher with 7 years of experience and TEFL–TESOL certifications. I have taught students of all ages and levels, focusing on speaking, grammar, pronunciation, and conversational fluency.",
        "My interactive and engaging classes are tailored to each learner's goals, and I aim to make English learning fun, practical, and confidence-building. I create a supportive environment where students feel comfortable expressing themselves and improving at their own pace.",
        "I look forward to helping you become a more confident and effective English speaker."
      ], hours: [18, 19, 20, 21], off: [0] }
  ],

  // Documents every visitor can open. Put the file in materials/ and add a line here.
  // PDF, images, text and audio open on the page, other types download.
  materials: [
    { tutorId: "t1", title: "Phrases for meetings", file: "materials/meeting-phrases.html" },
    { tutorId: "t1", title: "Job interview practice", file: "materials/interview-questions.html" },
    { tutorId: "t2", title: "Tell a story in five steps", file: "materials/picture-story.html" },
    { tutorId: "t3", title: "Two-minute talk practice", file: "materials/speaking-part-two.html" },
    { tutorId: "t4", title: "Explain a system simply", file: "materials/explaining-a-system.html" },
    { tutorId: "t5", title: "Your first conversation", file: "materials/first-lesson.html" },
    { tutorId: "t6", title: "Travel talk", file: "materials/travel-talk.html" }
  ],

  // Hero timeline: who = s (student) or t (tutor), from / to in minutes.
  timeline: [
    { who: "t", from: 0, to: 1.2, text: "What did you do last weekend?" },
    { who: "s", from: 1.3, to: 4.6, text: "I go to Izmir and see my old friends." },
    { who: "t", from: 4.7, to: 5.6, text: "I went, I saw. Tell me the story again." },
    { who: "s", from: 5.7, to: 10.2, text: "I went to Izmir and saw my old friends." },
    { who: "t", from: 10.3, to: 11.3, text: "Better. What was the best moment?" },
    { who: "s", from: 11.4, to: 16.8, text: "We sat by the sea and talked until midnight." },
    { who: "t", from: 16.9, to: 17.8, text: "Now ask me the same questions." },
    { who: "s", from: 17.9, to: 20, text: "What did you do last weekend?" }
  ],

  // Questions go from easy to hard, two per band.
  test: [
    { q: "She ___ from Ankara.", o: ["is", "are", "be"], a: 0 },
    { q: "There ___ two books on the table.", o: ["is", "are", "has"], a: 1 },
    { q: "We ___ to the cinema yesterday.", o: ["go", "gone", "went"], a: 2 },
    { q: "This bag is ___ than that one.", o: ["cheap", "cheaper", "cheapest"], a: 1 },
    { q: "I have lived here ___ 2019.", o: ["for", "since", "from"], a: 1 },
    { q: "If it rains, we ___ at home.", o: ["will stay", "stayed", "would stay"], a: 0 },
    { q: "The report ___ before the meeting started.", o: ["has finished", "had been finished", "was finishing"], a: 1 },
    { q: "She suggested ___ the earlier train.", o: ["to take", "take", "taking"], a: 2 },
    { q: "Hardly ___ down when the phone rang.", o: ["I had sat", "had I sat", "did I sat"], a: 1 },
    { q: "The plan fell ___ because of the budget.", o: ["through", "over", "down"], a: 0 }
  ],

  decks: [
    { id: "everyday", name: "Everyday conversation", cards: [
      ["to run late", "to be later than planned", "Sorry, I'm running late."],
      ["to catch up", "to share news after time apart", "Let's catch up over coffee."],
      ["to figure out", "to understand or solve", "I can't figure out this map."],
      ["to look forward to", "to feel excited about something coming", "I look forward to our lesson."],
      ["to be worth it", "to deserve the time or money", "The long trip was worth it."],
      ["to change one's mind", "to make a different decision", "I changed my mind about the red one."]] },
    { id: "business", name: "Business English", cards: [
      ["deadline", "the latest time to finish something", "The deadline is Friday."],
      ["to follow up", "to check on something again later", "I'll follow up by email."],
      ["agenda", "the list of topics for a meeting", "What's on the agenda today?"],
      ["to postpone", "to move to a later time", "Can we postpone the call?"],
      ["to be in charge of", "to be responsible for", "She is in charge of sales."],
      ["to sum up", "to give the main points briefly", "To sum up, we need more time."]] },
    { id: "travel", name: "Travel", cards: [
      ["boarding pass", "the pass that lets you onto a plane", "May I see your boarding pass?"],
      ["round trip", "a journey there and back", "A round trip ticket, please."],
      ["to check out", "to pay and leave a hotel", "We check out at noon."],
      ["delay", "a wait longer than planned", "There is a two-hour delay."],
      ["luggage", "bags you travel with", "My luggage is missing."],
      ["to get around", "to travel from place to place", "What's the best way to get around?"]] }
  ],

  // Prompt cards shown inside the lesson room.
  prompts: [
    "Describe a place you would like to live in. Why there?",
    "Tell a story about a day when everything went wrong.",
    "Explain your job or school to a ten-year-old.",
    "Convince your partner to try your favourite food.",
    "What did you believe five years ago that you don't believe now?",
    "You are at a hotel and your room is noisy. Solve the problem.",
    "Compare two cities you know well.",
    "Ask your partner five questions about their weekend."
  ],

  faq: [
    ["How do lessons work?", "In a video room that opens in your browser. There is nothing to install. Open the lesson link and allow your camera and microphone."],
    ["What is speaking share?", "During the lesson the site measures the volume of both microphones and shows how much each person speaks. No audio is recorded."],
    ["Can I cancel a booking?", "Yes. Cancel it from your dashboard and the lesson credit returns to your account."],
    ["I don't know my level. What should I do?", "Take the 10-question test. It gives you a rough starting point, and your tutor refines it in the first lesson."]
  ]
};
