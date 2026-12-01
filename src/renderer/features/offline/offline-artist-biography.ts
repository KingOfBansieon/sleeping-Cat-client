import { queryOptions } from '@tanstack/react-query';
/**
 * Artist biographies for the offline mode. The server is gone, so the text comes
 * from ListenBrainz (MBID plus Wikidata link) and the English Wikipedia summary.
 * Results are cached, a failed lookup only shows a short hint in the profile.
 */
import axios, { isAxiosError } from 'axios';

import { logger } from '/@/renderer/utils/logger';

const CACHE_STORAGE_KEY = 'sleeping-cat.artist-biographies';
const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 30;
const FETCH_BUDGET_MS = 25000;
const LISTENBRAINZ_METADATA_URL = 'https://api.listenbrainz.org/1/metadata/artist/';
const MAX_CACHE_ENTRIES = 200;
const MUSICBRAINZ_ARTIST_SEARCH_URL = 'https://musicbrainz.org/ws/2/artist/';
const MUSICBRAINZ_MAX_ATTEMPTS = 3;
const MUSICBRAINZ_MIN_INTERVAL_MS = 1100;
const MUSICBRAINZ_MIN_SCORE = 90;
const NEGATIVE_CACHE_TTL_MS = 1000 * 60 * 10;
/**
 * Pages that are about an album, a film or a list of meanings never describe the
 * artist itself.
 */
const NON_ARTIST_TITLE_PATTERN =
    /\((album|disambiguation|film|novel|song|soundtrack|video game)\)/i;
const REQUEST_TIMEOUT_MS = 10000;
const USER_AGENT = 'SleepingCat ( offline artist biography )';
const WIKIDATA_API_URL = 'https://www.wikidata.org/w/api.php';
const WIKIDATA_ENTITY_PATTERN = /wikidata\.org\/(?:entity|wiki)\/(Q\d+)/i;
const WIKIPEDIA_API_URL = 'https://en.wikipedia.org/w/api.php';
const WIKIPEDIA_MAX_SUMMARY_CHECKS = 3;
const WIKIPEDIA_SEARCH_LIMIT = 5;
const WIKIPEDIA_SUMMARY_URL = 'https://en.wikipedia.org/api/rest_v1/page/summary/';
const WORD_PATTERN = /[\p{L}\p{N}]+/gu;

export interface ArtistWebBiography {
    extract: string;
    mbid: null | string;
    thumbnailUrl: null | string;
    url: null | string;
}

interface CacheEntry {
    expiresAt: null | number;
    value: ArtistWebBiography | null;
}

interface ListenBrainzArtistMetadata {
    rels?: Record<string, string | string[]>;
}

interface MusicBrainzArtistSearchResponse {
    artists?: Array<{ id?: string; score?: number }>;
}

interface StoredBiography {
    storedAt: number;
    value: ArtistWebBiography;
}

interface WikidataEntitiesResponse {
    entities?: Record<string, { sitelinks?: { enwiki?: { title?: string } } }>;
}

interface WikipediaSearchResponse {
    query?: { search?: Array<{ title?: string }> };
}

interface WikipediaSummaryResponse {
    content_urls?: { desktop?: { page?: string } };
    extract?: string;
    thumbnail?: { source?: string };
    type?: string;
}

const memoryCache = new Map<string, CacheEntry>();

let lastMusicBrainzRequestAt = 0;
let storedCache: Map<string, StoredBiography> | null = null;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const cacheKey = (args: { mbid: null | string; name: string }) => {
    const mbid = args.mbid?.trim().toLowerCase();

    if (mbid) {
        return `mbid:${mbid}`;
    }

    return `name:${args.name.trim().toLowerCase()}`;
};

const readStoredCache = () => {
    if (storedCache) {
        return storedCache;
    }

    const cache = new Map<string, StoredBiography>();
    storedCache = cache;

    try {
        const raw = localStorage.getItem(CACHE_STORAGE_KEY);

        if (!raw) {
            return cache;
        }

        const parsed = JSON.parse(raw) as Record<string, StoredBiography>;

        for (const [key, entry] of Object.entries(parsed)) {
            const value = entry?.value;

            if (
                typeof entry?.storedAt === 'number' &&
                typeof value?.extract === 'string' &&
                (value.url === null || typeof value.url === 'string') &&
                (value.thumbnailUrl === null || typeof value.thumbnailUrl === 'string') &&
                (value.mbid === null || typeof value.mbid === 'string')
            ) {
                cache.set(key, entry);
            }
        }
    } catch (error) {
        logger.warn('Could not read the cached artist biographies', { error });
    }

    return cache;
};

const writeStoredCache = (key: string, value: ArtistWebBiography) => {
    const now = Date.now();
    const cache = readStoredCache();

    // The cache lives in the local storage, stale artists are dropped on write.
    for (const [entryKey, entry] of cache) {
        if (now - entry.storedAt > CACHE_TTL_MS) {
            cache.delete(entryKey);
        }
    }

    cache.set(key, { storedAt: now, value });

    const oldest = [...cache.entries()]
        .sort((a, b) => a[1].storedAt - b[1].storedAt)
        .slice(0, Math.max(0, cache.size - MAX_CACHE_ENTRIES));

    for (const [entryKey] of oldest) {
        cache.delete(entryKey);
    }

    try {
        localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(Object.fromEntries(cache)));
    } catch (error) {
        logger.warn('Could not store the artist biographies', { error });
    }
};

const requestJson = async <T>(args: {
    headers?: Record<string, string>;
    signal?: AbortSignal;
    url: string;
}): Promise<T> => {
    const response = await axios.get<T>(args.url, {
        headers: args.headers,
        signal: args.signal,
        timeout: REQUEST_TIMEOUT_MS,
    });

    return response.data;
};

const isRetryable = (error: unknown) => {
    if (!isAxiosError(error) || error.code === 'ERR_CANCELED') {
        return false;
    }

    const status = error.response?.status;

    // The web service answers with 503 while it is busy, a missing response is a
    // timeout or a dropped connection: both are worth one more try.
    return status === 429 || status === 503 || status === undefined;
};

const requestMusicBrainz = async <T>(url: string, signal?: AbortSignal): Promise<T> => {
    for (let attempt = 1; attempt <= MUSICBRAINZ_MAX_ATTEMPTS; attempt += 1) {
        const waitMs = lastMusicBrainzRequestAt + MUSICBRAINZ_MIN_INTERVAL_MS - Date.now();

        if (waitMs > 0) {
            await sleep(waitMs);
        }

        lastMusicBrainzRequestAt = Date.now();

        try {
            return await requestJson<T>({
                headers: { 'User-Agent': USER_AGENT },
                signal,
                url,
            });
        } catch (error) {
            if (attempt === MUSICBRAINZ_MAX_ATTEMPTS || !isRetryable(error)) {
                throw error;
            }

            await sleep(MUSICBRAINZ_MIN_INTERVAL_MS * attempt);
        }
    }

    throw new Error('MusicBrainz request failed');
};

const searchMusicBrainzArtistId = async (name: string, signal?: AbortSignal) => {
    const url = `${MUSICBRAINZ_ARTIST_SEARCH_URL}?fmt=json&limit=1&query=${encodeURIComponent(
        `artist:"${name}"`,
    )}`;
    const response = await requestMusicBrainz<MusicBrainzArtistSearchResponse>(url, signal);
    const [artist] = response?.artists ?? [];

    if (!artist?.id) {
        return null;
    }

    if (typeof artist.score === 'number' && artist.score < MUSICBRAINZ_MIN_SCORE) {
        return null;
    }

    return artist.id;
};

const fetchListenBrainzWikidataUrl = async (mbid: string, signal?: AbortSignal) => {
    const url = `${LISTENBRAINZ_METADATA_URL}?artist_mbids=${encodeURIComponent(mbid)}`;
    const response = await requestJson<ListenBrainzArtistMetadata[]>({ signal, url });
    const [metadata] = Array.isArray(response) ? response : [];
    const wikidata = metadata?.rels?.wikidata;

    if (typeof wikidata === 'string' && wikidata.length > 0) {
        return wikidata;
    }

    if (Array.isArray(wikidata)) {
        return wikidata.find((entry) => typeof entry === 'string' && entry.length > 0) ?? null;
    }

    return null;
};

const fetchWikipediaTitle = async (wikidataUrl: string, signal?: AbortSignal) => {
    const entityId = WIKIDATA_ENTITY_PATTERN.exec(wikidataUrl)?.[1]?.toUpperCase();

    if (!entityId) {
        return null;
    }

    const url = `${WIKIDATA_API_URL}?action=wbgetentities&format=json&ids=${entityId}&origin=*&props=sitelinks&sitefilter=enwiki`;
    const response = await requestJson<WikidataEntitiesResponse>({ signal, url });

    return response?.entities?.[entityId]?.sitelinks?.enwiki?.title ?? null;
};

const fetchWikipediaSummary = async (title: string, signal?: AbortSignal) => {
    const url = `${WIKIPEDIA_SUMMARY_URL}${encodeURIComponent(title.trim().replace(/\s+/g, '_'))}`;
    const response = await requestJson<WikipediaSummaryResponse>({ signal, url });

    // A disambiguation page lists meanings, it never describes a single artist.
    if (response?.type === 'disambiguation') {
        return null;
    }

    const extract = typeof response?.extract === 'string' ? response.extract.trim() : '';

    if (!extract) {
        return null;
    }

    return {
        extract,
        thumbnailUrl: response.thumbnail?.source ?? null,
        url: response.content_urls?.desktop?.page ?? null,
    };
};

const normalizeName = (value: string) => value.replace(/\s+/g, ' ').trim().toLowerCase();

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The name has to stand on its own, "Air" must not be a hit on "chair". The
 * Wikipedia search is only used when the article really is about the artist.
 */
const containsArtistName = (text: string, name: string) => {
    const needle = normalizeName(name);

    if (!needle) {
        return false;
    }

    const pattern = new RegExp(
        `(?<![\\p{L}\\p{N}])${escapeRegExp(needle)}(?![\\p{L}\\p{N}])`,
        'iu',
    );

    return pattern.test(normalizeName(text));
};

const searchWikipediaTitles = async (name: string, signal?: AbortSignal) => {
    const url = `${WIKIPEDIA_API_URL}?action=query&format=json&list=search&origin=*&srlimit=${WIKIPEDIA_SEARCH_LIMIT}&srsearch=${encodeURIComponent(name)}`;
    const response = await requestJson<WikipediaSearchResponse>({
        headers: { 'User-Agent': USER_AGENT },
        signal,
        url,
    });
    const results = response?.query?.search ?? [];

    return results
        .map((entry) => entry.title)
        .filter((title): title is string => typeof title === 'string' && title.length > 0);
};

/**
 * "The Cure" or "Air (French band)": the qualifier only separates the artist from
 * the other meanings of the name. A name inside a longer title ("Air-to-air
 * missile") is not enough.
 */
const isArtistTitle = (title: string, name: string) => {
    const needle = normalizeName(name);

    if (!needle) {
        return false;
    }

    const normalizedTitle = normalizeName(title);

    return normalizedTitle === needle || normalizedTitle.startsWith(`${needle} (`);
};

/**
 * A title that only shares a word with the name is a weak hint ("Cure (band)" for
 * "The Cure"), the extract has to confirm the artist then.
 */
const sharesArtistNameWord = (title: string, name: string) => {
    const nameWords = new Set(
        (normalizeName(name).match(WORD_PATTERN) ?? []).filter((word) => word.length > 2),
    );

    return (normalizeName(title).match(WORD_PATTERN) ?? []).some((word) => nameWords.has(word));
};

/** Single words like "Air" are too generic to be confirmed by an extract alone. */
const isMultiWordName = (name: string) => normalizeName(name).split(' ').filter(Boolean).length > 1;

/** Exact title first, then "name (qualifier)", the rest keeps the search order. */
const rankWikipediaTitles = (titles: string[], name: string) => {
    const needle = normalizeName(name);
    const exact: string[] = [];
    const qualified: string[] = [];
    const rest: string[] = [];

    for (const title of titles) {
        if (normalizeName(title) === needle) {
            exact.push(title);
        } else if (normalizeName(title).startsWith(`${needle} (`)) {
            qualified.push(title);
        } else {
            rest.push(title);
        }
    }

    return [...exact, ...qualified, ...rest];
};

/**
 * Fallback for artists without a usable MBID: search the English Wikipedia and
 * only take a page whose title or extract carries the artist name.
 */
const loadWikipediaBiography = async (
    name: string,
    signal?: AbortSignal,
): Promise<ArtistWebBiography | null> => {
    const titles = await searchWikipediaTitles(name, signal);

    if (titles.length === 0) {
        return null;
    }

    const candidates = rankWikipediaTitles(titles, name).slice(0, WIKIPEDIA_MAX_SUMMARY_CHECKS);
    let extractHit: ArtistWebBiography | null = null;

    for (const title of candidates) {
        if (NON_ARTIST_TITLE_PATTERN.test(title)) {
            continue;
        }

        const summary = await fetchWikipediaSummary(title, signal).catch((error) => {
            logger.warn('Wikipedia summary failed', { error, title });

            return null;
        });

        if (!summary) {
            continue;
        }

        if (isArtistTitle(title, name)) {
            return { ...summary, mbid: null };
        }

        // The article is titled differently but names the artist. That is only
        // taken for names specific enough to be confirmed by an extract, so the
        // profile shows a hint instead of the wrong article.
        if (
            !extractHit &&
            isMultiWordName(name) &&
            sharesArtistNameWord(title, name) &&
            containsArtistName(summary.extract, name)
        ) {
            extractHit = { ...summary, mbid: null };
        }
    }

    return extractHit;
};

const loadFromMusicBrainzId = async (
    mbid: string,
    signal?: AbortSignal,
): Promise<ArtistWebBiography | null> => {
    const wikidataUrl = await fetchListenBrainzWikidataUrl(mbid, signal).catch((error) => {
        logger.warn('ListenBrainz artist metadata failed', { error, mbid });

        return null;
    });

    if (!wikidataUrl) {
        return null;
    }

    const title = await fetchWikipediaTitle(wikidataUrl, signal).catch((error) => {
        logger.warn('Wikidata lookup failed', { error, wikidataUrl });

        return null;
    });

    if (!title) {
        return null;
    }

    const summary = await fetchWikipediaSummary(title, signal).catch((error) => {
        logger.warn('Wikipedia summary failed', { error, title });

        return null;
    });

    if (!summary) {
        return null;
    }

    return { ...summary, mbid };
};

const resolveMusicBrainzId = async (args: {
    mbid: null | string;
    name: string;
    signal?: AbortSignal;
}) => {
    const mbid = args.mbid?.trim();

    if (mbid) {
        return mbid;
    }

    const name = args.name.trim();

    if (!name) {
        return null;
    }

    try {
        return await searchMusicBrainzArtistId(name, args.signal);
    } catch (error) {
        logger.warn('MusicBrainz artist lookup failed', { error, name });

        return null;
    }
};

const loadArtistWebBiography = async (args: {
    mbid: null | string;
    name: string;
    signal?: AbortSignal;
}): Promise<ArtistWebBiography | null> => {
    const mbid = await resolveMusicBrainzId(args);

    if (mbid) {
        // A known MBID stays the preferred route, ListenBrainz links its Wikidata entry.
        const fromMusicBrainz = await loadFromMusicBrainzId(mbid, args.signal);

        if (fromMusicBrainz) {
            return fromMusicBrainz;
        }
    }

    if (!args.name.trim()) {
        return null;
    }

    // Offline copies carry no MBID and the search endpoint often answers with 503,
    // so the English Wikipedia search is the fallback.
    return loadWikipediaBiography(args.name, args.signal).catch((error) => {
        logger.warn('Wikipedia artist search failed', { error, name: args.name });

        return null;
    });
};

/**
 * Returns the biography of an artist from ListenBrainz and Wikipedia. `null` means
 * that nothing was found, the caller shows its own fallback text then.
 */
export const fetchArtistWebBiography = async (args: {
    mbid: null | string;
    name: string;
    signal?: AbortSignal;
}): Promise<ArtistWebBiography | null> => {
    const key = cacheKey(args);

    if (!args.mbid?.trim() && !args.name.trim()) {
        return null;
    }

    const now = Date.now();
    const memory = memoryCache.get(key);

    if (memory && (memory.expiresAt === null || memory.expiresAt > now)) {
        return memory.value;
    }

    const stored = readStoredCache().get(key);

    if (stored && now - stored.storedAt < CACHE_TTL_MS) {
        memoryCache.set(key, { expiresAt: null, value: stored.value });

        return stored.value;
    }

    // The whole chain shares one budget, the profile never shows its loader for
    // longer than that.
    const budget = AbortSignal.timeout(FETCH_BUDGET_MS);
    const signal = args.signal ? AbortSignal.any([args.signal, budget]) : budget;

    const value = await loadArtistWebBiography({ ...args, signal });

    if (value) {
        memoryCache.set(key, { expiresAt: null, value });
        writeStoredCache(key, value);
    } else if (!args.signal?.aborted) {
        // The page was closed, that says nothing about the artist.
        memoryCache.set(key, { expiresAt: now + NEGATIVE_CACHE_TTL_MS, value: null });
    }

    return value;
};

export const offlineArtistBiographyQuery = (args: {
    enabled: boolean;
    mbid: null | string;
    name: string;
}) =>
    queryOptions({
        enabled: args.enabled,
        gcTime: 1000 * 60 * 60 * 24,
        queryFn: ({ signal }) =>
            fetchArtistWebBiography({ mbid: args.mbid, name: args.name, signal }),
        queryKey: ['offline', 'artist-biography', args.mbid ?? '', args.name.trim().toLowerCase()],
        retry: 1,
        staleTime: 1000 * 60 * 60,
    });
