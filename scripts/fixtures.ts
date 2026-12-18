import type { SpeechInput } from "../src/lib/writing/speech";

type F = Omit<SpeechInput, "minutes" | "tone">;
const s = (contributor: string, relationship: string, question: string, text: string, starred = false) => ({ contributor, relationship, question, text, starred });

export const FIXTURES: F[] = [
  {
    organiserName: "Maya", role: "maid-of-honour", honoree: "Priya", partner: "Dev", weddingDate: "2027-06-14", voiceSample: "honestly cannot believe she's getting married, i'm so proud of her", creditContributors: true,
    stories: [
      s("Hana", "university flatmate", "How did you and Priya meet?", "We met in halls in first year. Priya knocked on my door at midnight with a tray of flapjacks because she'd made too many."),
      s("Ravi", "her brother", "Tell us a story that's so Priya.", "When our grandmother was ill she organised the whole family rota on a spreadsheet with colour coding.", true),
      s("Sam", "work friend", "What would you say to Priya and Dev now?", "Thank you for always being the calm one in every meeting. Dev, look after her."),
    ],
  },
  {
    organiserName: "Kofi", role: "best-man", honoree: "Tom", partner: "Ellie", weddingDate: "2027-05-01", voiceSample: null, creditContributors: true,
    stories: [
      s("Ollie", "his brother", "How do you know Tom?", "I'm his older brother. When he was ten he built a go-kart out of a pram and a plank. It had no brakes but it had a cup holder."),
      s("Jamie", "university friend", "Tell us a story that's so Tom.", "Camping in second year he packed three kinds of hot sauce and a full set of tools but no tent pegs. He carved pegs from sticks for an hour and wouldn't let anyone help."),
      s("Rosa", "colleague", "What would you say to Tom and Ellie now?", "You two make planning a holiday look like a military operation and somehow it's still fun."),
    ],
  },
  {
    organiserName: "Grace", role: "parent", honoree: "Chloe", partner: "Tunde", weddingDate: "2027-09-10", voiceSample: "We are so very proud of her. She has always known her own mind.", creditContributors: false,
    stories: [
      s("Priyanka", "university friend", "What's a story about Chloe growing up?", "In final exams she made a revision timetable for the whole flat and gave gold stars to anyone who stuck to it. I still have mine."),
      s("Marta", "school friend", "How do you know Chloe?", "Since primary school. When my dad was in hospital she drove me every day for two weeks and never let me pay for parking."),
    ],
  },
  {
    organiserName: null, role: "sibling", honoree: "Leila", partner: "Marcus", weddingDate: null, voiceSample: null, creditContributors: true,
    stories: [
      s("Jo", "nursing college friend", "How do you know Leila?", "We trained together. She labelled her food in the shared fridge and then left notes telling everyone to help themselves."),
      s("Ben", "colleague", "Tell us a story that's so Leila.", "On my first night shift she stayed an extra hour to show me where everything was and pretended she needed to stay anyway."),
      s("Asha", "sister", "What would you say to Leila and Marcus now?", "Marcus, you passed the test the day you found Mum's glasses on her head and didn't laugh."),
    ],
  },
  {
    organiserName: "Lucy", role: "friend", honoree: "Ben", partner: "Zara", weddingDate: "2027-07-20", voiceSample: "ok so basically he is the nicest person at work and it's really annoying", creditContributors: true,
    stories: [
      s("Fran", "his sister", "Tell us a story that's so Ben.", "At twelve he saved for six months to buy Mum a bread maker. It made one loaf and then a lot of noise, and he fixed it on Boxing Day with a butter knife."),
      s("Dad", "his dad", "How do you know Ben?", "He has phoned me every Sunday since he left home, even once from a ferry on the ship's phone. It cost eleven pounds."),
    ],
  },
];
