'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useSyncExternalStore } from 'react';
import { useTheme } from 'next-themes';
import { AnimatePresence, motion } from 'framer-motion';
import { useProgress } from '@react-three/drei';
import { Button } from '@/components/ui/button';
import { profile } from '@/data/profile';
import { useGameStore } from '@/stores/game.store';
import Hud from './ui/Hud';
import ProjectPanel from './ui/ProjectPanel';
import AskDialog from './ui/AskDialog';

const Scene = dynamic(() => import('./Scene'), { ssr: false });

let webglCache: boolean | undefined;
function hasWebGL() {
    if (webglCache !== undefined) return webglCache;
    try {
        const canvas = document.createElement('canvas');
        webglCache = Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
    } catch {
        webglCache = false;
    }
    return webglCache;
}

const noopSubscribe = () => () => {};

/** null on the server, the browser value after hydration. */
function useClientValue<T>(read: () => T): T | null {
    return useSyncExternalStore<T | null>(noopSubscribe, read, () => null);
}


/**
 * Straight into 3D: a short loading veil that starts the game by itself once the
 * assets are in. Without WebGL it points to classic mode instead.
 */
function LoadingOverlay({ webgl }: { webgl: boolean }) {
    const started = useGameStore((s) => s.started);
    const start = useGameStore((s) => s.start);
    const { active, progress } = useProgress();
    const ready = webgl && !active;

    useEffect(() => {
        if (ready && !started) start();
    }, [ready, started, start]);

    return (
        <AnimatePresence>
            {!started && (
                <motion.div
                    initial={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.6 }}
                    className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-[#e9eef3] p-4 text-slate-800"
                >
                    <div className="pointer-events-auto w-full max-w-sm text-center">
                        <h1 className="text-3xl font-bold tracking-tight">{profile.name}</h1>
                        <p className="mt-1 text-sm text-slate-500">{profile.role}</p>
                        {webgl ? (
                            <div className="mx-auto mt-6 h-2 w-56 overflow-hidden rounded-full bg-slate-300">
                                <div className="h-full rounded-full bg-cyan-500 transition-all" style={{ width: `${Math.max(8, progress)}%` }} />
                            </div>
                        ) : (
                            <div className="mt-6 flex flex-col items-center gap-3">
                                <p className="text-sm text-amber-600">This browser cannot run WebGL.</p>
                                <Link href="/projects">
                                    <Button size="lg">Open classic mode</Button>
                                </Link>
                            </div>
                        )}
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

export default function GameExperience() {
    const { resolvedTheme } = useTheme();
    const webgl = useClientValue(hasWebGL);

    const night = resolvedTheme === 'dark';

    return (
        <main className="fixed inset-0 overflow-hidden bg-[#e9eef3]">
            {webgl && <Scene night={night} />}
            {webgl && <Hud />}
            {webgl !== null && <LoadingOverlay webgl={webgl} />}
            <ProjectPanel />
            {webgl && <AskDialog />}
        </main>
    );
}
