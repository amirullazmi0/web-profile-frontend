'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, X } from 'lucide-react';
import { faqs, type Faq, type FaqAction } from '@/data/faq';
import { districts } from '@/data/projects';
import { profile } from '@/data/profile';
import { HQ_SLUG, useGameStore } from '@/stores/game.store';

/** Small drawn portrait of the character (red cap, long hair) for the dialog box. */
function Portrait() {
    return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden>
            <rect width="64" height="64" fill="#1e293b" />
            <rect x="14" y="20" width="36" height="34" rx="4" fill="#16110f" />
            <rect x="18" y="20" width="28" height="30" rx="3" fill="#f1c9a5" />
            <path d="M16 22c0-10 7-14 16-14s16 4 16 14z" fill="#dc2626" />
            <rect x="26" y="20" width="26" height="4" rx="2" fill="#dc2626" />
            <circle cx="26" cy="33" r="5" fill="none" stroke="#4b5563" strokeWidth="1.6" />
            <circle cx="38" cy="33" r="5" fill="none" stroke="#4b5563" strokeWidth="1.6" />
            <path d="M31 33h2" stroke="#4b5563" strokeWidth="1.6" />
            <circle cx="26" cy="33" r="1.4" fill="#111" />
            <circle cx="38" cy="33" r="1.4" fill="#111" />
            <path d="M28 43q4 3 8 0" fill="none" stroke="#7a3b2e" strokeWidth="1.6" strokeLinecap="round" />
            <rect x="18" y="54" width="28" height="10" fill="#f5f6f8" />
        </svg>
    );
}

/** Types the text out character by character, like a game NPC. */
function useTypewriter(text: string, speed = 18) {
    const [count, setCount] = useState(0);
    useEffect(() => {
        if (count >= text.length) return;
        const id = setTimeout(() => setCount((c) => c + 2), speed);
        return () => clearTimeout(id);
    }, [count, text, speed]);
    return { shown: text.slice(0, count), done: count >= text.length, skip: () => setCount(text.length) };
}

function Answer({ faq, onAction }: { faq: Faq; onAction: (a: FaqAction) => void }) {
    const { shown, done, skip } = useTypewriter(faq.answer);
    return (
        <div onClick={skip} className="cursor-default">
            <p className="min-h-[4.5rem] text-sm leading-relaxed sm:text-base">
                {shown}
                {!done && <span className="ml-0.5 inline-block h-4 w-2 animate-pulse bg-cyan-300 align-middle" />}
            </p>
            {done && faq.actions && (
                <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-3 flex flex-wrap gap-2">
                    {faq.actions.map((a) => (
                        <button
                            key={a.label}
                            type="button"
                            onClick={() => onAction(a)}
                            className="rounded-md border-2 border-cyan-300 bg-cyan-300/10 px-3 py-1 text-xs font-bold text-cyan-200 uppercase transition hover:bg-cyan-300 hover:text-slate-950"
                        >
                            {a.label} <ArrowRight className="ml-0.5 inline h-3.5 w-3.5" />
                        </button>
                    ))}
                </motion.div>
            )}
        </div>
    );
}

/** RPG-style dialog: pick a prepared question, the character answers. */
export default function AskDialog() {
    const open = useGameStore((s) => s.askOpen);
    const setAsk = useGameStore((s) => s.setAsk);
    const select = useGameStore((s) => s.select);
    const teleport = useGameStore((s) => s.teleport);
    const [current, setCurrent] = useState<Faq | null>(null);

    const close = () => {
        setAsk(false);
        setCurrent(null);
    };

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setAsk(false);
                setCurrent(null);
            }
            const n = Number(e.key);
            if (n >= 1 && n <= faqs.length) setCurrent(faqs[n - 1]);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, setAsk]);

    const onAction = (a: FaqAction) => {
        if (a.kind === 'link') {
            window.open(a.href, a.href.startsWith('http') ? '_blank' : '_self');
            return;
        }
        if (a.kind === 'open') {
            close();
            select(a.slug === 'hq' ? HQ_SLUG : a.slug);
            return;
        }
        const d = districts.find((x) => x.id === a.district);
        if (d) {
            const [x, z] = d.position;
            const len = Math.hypot(x, z);
            teleport([x - (x / len) * 18, z - (z / len) * 18]);
        }
        close();
    };

    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    className="absolute inset-x-0 bottom-0 z-30 flex justify-center p-3 sm:p-6"
                    initial={{ opacity: 0, y: 60 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 60 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                >
                    <div className="relative w-full max-w-3xl rounded-xl border-4 border-cyan-300/80 bg-slate-950/95 text-white shadow-[0_0_40px_rgba(34,211,238,0.35)]">
                        <button type="button" onClick={close} aria-label="Close" className="absolute top-2 right-2 rounded p-1 text-slate-300 hover:bg-white/10">
                            <X className="h-5 w-5" />
                        </button>
                        <div className="flex gap-4 p-4 sm:p-5">
                            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border-2 border-cyan-300 sm:h-24 sm:w-24">
                                <Portrait />
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="mb-1 font-mono text-xs font-bold tracking-widest text-cyan-300 uppercase">{profile.name}</div>
                                {current ? (
                                    <Answer key={current.id} faq={current} onAction={onAction} />
                                ) : (
                                    <p className="text-sm sm:text-base">Hey, traveler! Ask me anything below.</p>
                                )}
                            </div>
                        </div>
                        <div className="grid gap-1 border-t-2 border-cyan-300/30 p-3 sm:grid-cols-2">
                            {faqs.map((f, i) => (
                                <button
                                    key={f.id}
                                    type="button"
                                    onClick={() => setCurrent(f)}
                                    className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition sm:text-sm ${
                                        current?.id === f.id ? 'bg-cyan-300 text-slate-950' : 'text-slate-200 hover:bg-white/10'
                                    }`}
                                >
                                    <span className="font-mono text-[10px] opacity-70">[{i + 1}]</span>
                                    <span className="truncate">{f.question}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
