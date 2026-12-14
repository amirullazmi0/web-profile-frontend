import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';

/**
 * Procedural facade textures, drawn once on a canvas and shared by every building.
 * One tile = one window bay; buildings set `repeat` to their columns × floors.
 */

export type FacadeStyle = 'glass' | 'apartment' | 'shop' | 'neon';

const cache = new Map<string, Texture>();

function canvasTexture(key: string, size: [number, number], draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
    const hit = cache.get(key);
    if (hit) return hit;
    const c = document.createElement('canvas');
    [c.width, c.height] = size;
    draw(c.getContext('2d')!, c.width, c.height);
    const tex = new CanvasTexture(c);
    tex.wrapS = tex.wrapT = RepeatWrapping;
    tex.anisotropy = 4;
    cache.set(key, tex);
    return tex;
}

/** Color map of one window bay. */
export function facadeMap(style: FacadeStyle) {
    const tex = canvasTexture(`map-${style}`, [64, 64], (g, w, h) => {
        if (style === 'glass') {
            g.fillStyle = '#5fc3c8';
            g.fillRect(0, 0, w, h);
            g.fillStyle = '#8fe0e2';
            g.fillRect(6, 6, w - 12, h - 18);
            g.fillStyle = '#e9f6f6';
            g.fillRect(0, h - 8, w, 8); // floor slab
            g.fillRect(w - 3, 0, 3, h); // mullion
        } else if (style === 'apartment') {
            g.fillStyle = '#eef0f3';
            g.fillRect(0, 0, w, h);
            g.fillStyle = '#4fb3b8';
            g.fillRect(18, 14, 28, 32);
            g.fillStyle = '#d6dbe1';
            g.fillRect(14, 46, 36, 4); // sill
        } else {
            g.fillStyle = '#f4f1ea';
            g.fillRect(0, 0, w, h);
            g.fillStyle = '#62c6cb';
            g.fillRect(6, 10, w - 12, h - 14);
            g.fillStyle = '#ffffff';
            g.fillRect(w / 2 - 1, 10, 2, h - 14);
        }
    });
    tex.colorSpace = SRGBColorSpace;
    return tex;
}

/** Emissive mask: windows white, walls black, so only the glass glows at night. */
export function facadeGlow(style: FacadeStyle) {
    const tex = canvasTexture(`glow-${style}`, [64, 64], (g, w, h) => {
        g.fillStyle = '#000';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#fff';
        if (style === 'glass') g.fillRect(6, 6, w - 12, h - 18);
        else if (style === 'apartment') g.fillRect(18, 14, 28, 32);
        else g.fillRect(6, 10, w - 12, h - 14);
    });
    tex.colorSpace = SRGBColorSpace;
    return tex;
}

/** Striped awning in the given accent color. */
export function awningMap(color: string) {
    const tex = canvasTexture(`awning-${color}`, [64, 16], (g, w, h) => {
        for (let i = 0; i < 8; i++) {
            g.fillStyle = i % 2 ? '#ffffff' : color;
            g.fillRect((i * w) / 8, 0, w / 8, h);
        }
    });
    tex.colorSpace = SRGBColorSpace;
    return tex;
}

/** Text on a sign board, e.g. START. */
export function signMap(text: string, bg: string) {
    const tex = canvasTexture(`sign-${text}-${bg}`, [256, 64], (g, w, h) => {
        g.fillStyle = bg;
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#ffffff';
        g.font = 'bold 40px system-ui, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(text, w / 2, h / 2 + 2);
    });
    tex.colorSpace = SRGBColorSpace;
    return tex;
}

/** Futuristic facade: dark glass bay with a lit window band. */
export function neonFacadeMap() {
    const tex = canvasTexture('map-neon', [64, 64], (g, w, h) => {
        g.fillStyle = '#0e1726';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#16233a';
        g.fillRect(4, 4, w - 8, h - 16);
        g.fillStyle = '#9fe8ff';
        g.fillRect(4, h - 22, w - 8, 5); // window band
        g.fillStyle = '#24324a';
        g.fillRect(w - 2, 0, 2, h);
    });
    tex.colorSpace = SRGBColorSpace;
    return tex;
}

/** Emissive mask for the neon facade: only the window band glows. */
export function neonFacadeGlow() {
    const tex = canvasTexture('glow-neon', [64, 64], (g, w, h) => {
        g.fillStyle = '#000';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#fff';
        g.fillRect(4, h - 22, w - 8, 5);
        g.fillStyle = '#333';
        g.fillRect(10, 10, 8, 6);
        g.fillRect(36, 18, 10, 5);
    });
    tex.colorSpace = SRGBColorSpace;
    return tex;
}

/** Monogram for projects without a logo: initials on the district color. */
export function monogramMap(text: string, color: string) {
    const tex = canvasTexture(`mono-${text}-${color}`, [256, 256], (g, w, h) => {
        g.fillStyle = '#ffffff';
        g.fillRect(0, 0, w, h);
        g.fillStyle = color;
        g.fillRect(16, 16, w - 32, h - 32);
        g.fillStyle = '#0b1020';
        g.font = 'bold 110px system-ui, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(text, w / 2, h / 2 + 6);
    });
    tex.colorSpace = SRGBColorSpace;
    return tex;
}
