import path from 'node:path';
import { describe, expect, it } from 'vitest';

import {
    assertFileWithExtension,
    AUDIO_FILE_EXTENSIONS,
    IMAGE_FILE_EXTENSIONS,
    resolveWithinRoot,
} from './paths';

describe('resolveWithinRoot', () => {
    const root = path.resolve('/tmp/offline-root');

    it('resolves plain file names inside the root', () => {
        expect(resolveWithinRoot(root, 'abc.mp3')).toBe(path.join(root, 'abc.mp3'));
    });

    it('rejects traversal outside the root', () => {
        expect(() => resolveWithinRoot(root, '../index.json')).toThrow();
        expect(() => resolveWithinRoot(root, '../../etc/passwd')).toThrow();
        expect(() => resolveWithinRoot(root, '/etc/passwd')).toThrow();
        expect(() => resolveWithinRoot(root, 'sub/../../escape')).toThrow();
    });

    it('does not allow a sibling directory whose name shares the prefix', () => {
        expect(() => resolveWithinRoot(root, '../offline-root-evil/x')).toThrow();
    });
});

describe('assertFileWithExtension', () => {
    it('accepts audio files for the tag editor', () => {
        expect(assertFileWithExtension('/music/song.FLAC', AUDIO_FILE_EXTENSIONS)).toBe(
            '/music/song.FLAC',
        );
    });

    it('rejects non-audio files (e.g. ssh keys, shell config)', () => {
        expect(() =>
            assertFileWithExtension('/home/user/.ssh/id_rsa', AUDIO_FILE_EXTENSIONS),
        ).toThrow();
        expect(() =>
            assertFileWithExtension('/home/user/.ssh/authorized_keys', AUDIO_FILE_EXTENSIONS),
        ).toThrow();
        expect(() => assertFileWithExtension('/etc/passwd', AUDIO_FILE_EXTENSIONS)).toThrow();
    });

    it('accepts images for artwork reads and rejects the rest', () => {
        expect(assertFileWithExtension('/music/cover.png', IMAGE_FILE_EXTENSIONS)).toBe(
            '/music/cover.png',
        );
        expect(() => assertFileWithExtension('/music/song.mp3', IMAGE_FILE_EXTENSIONS)).toThrow();
    });

    it('requires absolute paths', () => {
        expect(() => assertFileWithExtension('relative/song.mp3', AUDIO_FILE_EXTENSIONS)).toThrow();
    });
});
