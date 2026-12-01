import path from 'node:path';

/**
 * Resolves `fileName` against `root` and throws when the result escapes the
 * root (../, absolute paths, symlinks resolved by path.resolve semantics).
 */
export const resolveWithinRoot = (root: string, fileName: string): string => {
    const resolvedRoot = path.resolve(root);
    const resolved = path.resolve(resolvedRoot, fileName);

    if (resolved !== resolvedRoot && !resolved.startsWith(resolvedRoot + path.sep)) {
        throw new Error('Path escapes the allowed root');
    }

    return resolved;
};

/** File types the tag editor may read/write. Anything else is rejected, so the IPC
 * bridge cannot be used to read or modify e.g. ~/.ssh or shell config files. */
export const AUDIO_FILE_EXTENSIONS = new Set([
    '.aac',
    '.ape',
    '.flac',
    '.m4a',
    '.mp3',
    '.mp4',
    '.mpc',
    '.ogg',
    '.opus',
    '.wav',
    '.wma',
]);

export const IMAGE_FILE_EXTENSIONS = new Set(['.bmp', '.gif', '.jpeg', '.jpg', '.png', '.webp']);

export const assertFileWithExtension = (filePath: string, allowed: Set<string>): string => {
    if (typeof filePath !== 'string' || !path.isAbsolute(filePath)) {
        throw new Error('Absolute file path required');
    }

    const extension = path.extname(filePath).toLowerCase();

    if (!allowed.has(extension)) {
        throw new Error(`File extension not allowed: ${extension || '(none)'}`);
    }

    return filePath;
};
