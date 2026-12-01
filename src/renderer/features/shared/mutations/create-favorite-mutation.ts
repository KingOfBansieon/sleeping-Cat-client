import { useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import isElectron from 'is-electron';
import { useTranslation } from 'react-i18next';

import { api } from '/@/renderer/api';
import { queryKeys } from '/@/renderer/api/query-keys';
import { eventEmitter } from '/@/renderer/events/event-emitter';
import {
    clearFavoriteChange,
    enqueueFavoriteChange,
} from '/@/renderer/features/shared/favorites/favorite-overrides';
import {
    FavoriteDeferredError,
    favoriteMutationRetry,
    handleFavoriteFailure,
    notifyFavoriteQueued,
    shouldDeferFavoriteRequest,
} from '/@/renderer/features/shared/favorites/favorite-sync';
import {
    applyFavoriteOptimisticUpdates,
    PreviousQueryData,
    restoreFavoriteQueryData,
} from '/@/renderer/features/shared/mutations/favorite-optimistic-updates';
import { MutationHookArgs } from '/@/renderer/lib/react-query';
import { toast } from '/@/shared/components/toast/toast';
import { FavoriteArgs, FavoriteResponse, LibraryItem } from '/@/shared/types/domain-types';

const remote = isElectron() ? window.api.remote : null;

const createFavoriteMutationKey = ['set-favorite', true];

export const useCreateFavorite = (args: MutationHookArgs) => {
    const { options } = args || {};
    const queryClient = useQueryClient();
    const { t } = useTranslation();

    return useMutation<FavoriteResponse, AxiosError, FavoriteArgs, PreviousQueryData[]>({
        mutationFn: (args) => {
            // The click is already stored locally, so a request to a server that
            // does not answer is skipped instead of failing in the background.
            if (shouldDeferFavoriteRequest()) {
                throw new FavoriteDeferredError();
            }

            return api.controller.createFavorite({
                ...args,
                apiClientProps: { serverId: args.apiClientProps.serverId },
            });
        },
        mutationKey: createFavoriteMutationKey,
        onError: (_error, variables, context) => {
            // Server gone: the local state stays and the queue retries it later.
            if (handleFavoriteFailure(_error, variables, true)) {
                return;
            }

            clearFavoriteChange(variables, true);

            if (context) {
                restoreFavoriteQueryData(queryClient, context);
            }

            toast.show({
                message: _error.message,
                title: t('error.genericError') as string,
                type: 'error',
            });

            eventEmitter.emit('USER_FAVORITE', {
                favorite: false,
                id: variables.query.id,
                itemType: variables.query.type,
                serverId: variables.apiClientProps.serverId,
            });
        },
        onMutate: (variables) => {
            // Local first: the queue holds the state before the request leaves, so
            // the button and a restart both show it even if the server is gone.
            enqueueFavoriteChange(variables, true);

            if (shouldDeferFavoriteRequest()) {
                notifyFavoriteQueued();
            }

            eventEmitter.emit('USER_FAVORITE', {
                favorite: true,
                id: variables.query.id,
                itemType: variables.query.type,
                serverId: variables.apiClientProps.serverId,
            });

            return applyFavoriteOptimisticUpdates(queryClient, variables, true);
        },
        onSuccess: (_data, variables) => {
            clearFavoriteChange(variables, true);

            if (variables.query.type === LibraryItem.SONG) {
                remote?.updateFavorite(true, variables.apiClientProps.serverId, variables.query.id);
            }
            if (
                variables.query.type === LibraryItem.SONG ||
                variables.query.type === LibraryItem.PLAYLIST_SONG ||
                variables.query.type === LibraryItem.QUEUE_SONG
            ) {
                queryClient.invalidateQueries({
                    queryKey: queryKeys.albumArtists.favoriteSongs(
                        variables.apiClientProps.serverId,
                    ),
                });
            }
        },
        retry: favoriteMutationRetry,
        ...options,
    });
};

export const useIsMutatingCreateFavorite = () => {
    const mutatingCount = useIsMutating({ mutationKey: createFavoriteMutationKey });
    return mutatingCount > 0;
};
