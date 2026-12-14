'use client';

import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { gameRuntime } from '@/stores/game.store';

/**
 * Free-look: drag the view to orbit around the car, scroll (or pinch) to zoom,
 * double-click to snap back behind it. Writes offsets the chase camera reads.
 */
export default function CameraDrag() {
    const el = useThree((s) => s.gl.domElement);

    useEffect(() => {
        const cam = gameRuntime.camera;
        let dragging = false;
        let lastX = 0;
        let lastY = 0;
        const pointers = new Map<number, { x: number; y: number }>();
        let pinch = 0;

        const down = (e: PointerEvent) => {
            pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
            dragging = pointers.size === 1;
            lastX = e.clientX;
            lastY = e.clientY;
            if (pointers.size === 2) {
                const [a, b] = [...pointers.values()];
                pinch = Math.hypot(a.x - b.x, a.y - b.y);
            }
        };
        const move = (e: PointerEvent) => {
            if (!pointers.has(e.pointerId)) return;
            pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
            if (pointers.size === 2) {
                const [a, b] = [...pointers.values()];
                const d = Math.hypot(a.x - b.x, a.y - b.y);
                if (pinch) cam.zoom = Math.min(2.4, Math.max(0.45, cam.zoom * (pinch / d)));
                pinch = d;
                return;
            }
            if (!dragging) return;
            cam.yaw -= (e.clientX - lastX) * 0.006;
            cam.pitch = Math.min(1.2, Math.max(-0.45, cam.pitch + (e.clientY - lastY) * 0.004));
            lastX = e.clientX;
            lastY = e.clientY;
        };
        const up = (e: PointerEvent) => {
            pointers.delete(e.pointerId);
            dragging = pointers.size === 1;
            if (pointers.size < 2) pinch = 0;
        };
        const wheel = (e: WheelEvent) => {
            e.preventDefault();
            cam.zoom = Math.min(2.4, Math.max(0.45, cam.zoom * (1 + Math.sign(e.deltaY) * 0.1)));
        };
        const reset = () => {
            cam.yaw = 0;
            cam.pitch = 0;
            cam.zoom = 1;
        };

        el.addEventListener('pointerdown', down);
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', up);
        el.addEventListener('wheel', wheel, { passive: false });
        el.addEventListener('dblclick', reset);
        return () => {
            el.removeEventListener('pointerdown', down);
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', up);
            window.removeEventListener('pointercancel', up);
            el.removeEventListener('wheel', wheel);
            el.removeEventListener('dblclick', reset);
        };
    }, [el]);

    return null;
}
