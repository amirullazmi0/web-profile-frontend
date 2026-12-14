import type { DistrictId } from './projects';

/** An action shown under an answer. */
export type FaqAction =
    | { kind: 'goto'; label: string; district: DistrictId }
    | { kind: 'open'; label: string; slug: string }
    | { kind: 'link'; label: string; href: string };

export interface Faq {
    id: string;
    question: string;
    answer: string;
    actions?: FaqAction[];
}

/** Prepared questions for the in-game "talk to me" dialog. */
export const faqs: Faq[] = [
    {
        id: 'who',
        question: 'Who are you?',
        answer: "I'm Amirull, a full stack developer from South Jakarta. Five years shipping systems end to end, from GPS trackers to the dashboards people read. Right now I'm an IT consultant at Faztrack Consulting.",
        actions: [{ kind: 'open', label: 'See my full profile', slug: 'hq' }],
    },
    {
        id: 'proud',
        question: 'Which project are you proudest of?',
        answer: 'FMS, a fleet system for mining haul trucks. GPS trackers talk raw TCP to a Go server, and every trip from pit to stockpile gets counted with duration, distance and fuel. It runs a real fleet every day.',
        actions: [
            { kind: 'goto', label: 'Drive me there', district: 'fleet' },
            { kind: 'open', label: 'Open FMS', slug: 'fms' },
        ],
    },
    {
        id: 'stack',
        question: 'What tech stack do you use?',
        answer: 'Whatever the problem needs. I am language-agnostic: I pick the language, framework and infrastructure that fit the system, the team and the budget, and get productive in a new stack within days.',
    },
    {
        id: 'ai',
        question: 'Do you build with AI?',
        answer: 'Yes: a regulation intelligence workspace that reads how laws relate, a YOLO traffic counter for Andalalin surveys, and my own AI tooling that scaffolds full-stack projects in one command.',
        actions: [{ kind: 'goto', label: 'Visit the AI district', district: 'ai' }],
    },
    {
        id: 'bots',
        question: 'Is the Solana bot real?',
        answer: 'MaSoul Sniper is real. It finds new tokens, filters them through safety checks, buys through Jupiter and manages its own exits, all controlled from Telegram. It has a dry-run mode, so nobody has to gamble to try it.',
        actions: [{ kind: 'open', label: 'Open MaSoul Sniper', slug: 'masoul-sniper' }],
    },
    {
        id: 'work',
        question: 'Where have you worked?',
        answer: 'Faztrack Consulting now. Before that, Samudera Indonesia Group, where I built IDS for container depots. Then PT Amani Group Indonesia with 8+ ERP and CRM apps, and RSUD dr. Abdul Aziz in Singkawang, plus freelance work since 2021.',
        actions: [{ kind: 'link', label: 'See the timeline', href: '/projects#experience' }],
    },
    {
        id: 'hire',
        question: 'Can I hire you?',
        answer: "Happy to talk. Tell me what you're building and where it hurts, and I'll tell you honestly whether I'm the right person for it.",
        actions: [
            { kind: 'link', label: 'Email me', href: 'mailto:amirullazmi0@gmail.com' },
            { kind: 'link', label: 'GitHub', href: 'https://github.com/amirullazmi0' },
        ],
    },
    {
        id: 'monsters',
        question: 'Why are monsters fighting in your city?',
        answer: "Every city needs a weekend event. The lizard won last week, so it's the alien's turn. Please drive around them.",
    },
];
