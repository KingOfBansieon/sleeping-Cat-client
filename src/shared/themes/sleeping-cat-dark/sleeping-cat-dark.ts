import { AppThemeConfiguration } from '/@/shared/themes/app-theme-types';

/**
 * Palette based dark theme. Colors mirror src/shared/styles/palette.css:
 * background uses --color-2, background-alternate --color-1, surface --color-neutral-100,
 * foreground --color-accent-50, primary --color-accent-500 and state-info --color-accent-400.
 */
export const sleepingCatDark: AppThemeConfiguration = {
    app: {
        'overlay-header':
            'linear-gradient(transparent 0%, rgb(16 4 33 / 85%) 100%), var(--theme-background-noise)',
        'overlay-subheader':
            'linear-gradient(180deg, rgb(16 4 33 / 5%) 0%, var(--theme-colors-background) 100%), var(--theme-background-noise)',
        'scrollbar-handle-active-background': 'rgba(165, 112, 237, 40%)',
        'scrollbar-handle-background': 'rgba(165, 112, 237, 20%)',
        'scrollbar-handle-hover-background': 'rgba(165, 112, 237, 60%)',
    },
    colors: {
        background: 'rgb(16, 4, 33)',
        'background-alternate': 'rgb(4, 6, 33)',
        black: 'rgb(4, 6, 33)',
        foreground: 'rgb(241, 232, 252)',
        'foreground-muted': 'rgb(255, 255, 255)',
        primary: 'rgb(114, 33, 228)',
        'state-error': 'rgb(204, 50, 50)',
        'state-info': 'rgb(139, 73, 232)',
        'state-success': 'rgb(50, 204, 50)',
        'state-warning': 'rgb(255, 120, 120)',
        surface: 'rgb(25, 20, 41)',
        'surface-foreground': 'rgb(241, 232, 252)',
        white: 'rgb(241, 232, 252)',
    },
    mode: 'dark',
};
