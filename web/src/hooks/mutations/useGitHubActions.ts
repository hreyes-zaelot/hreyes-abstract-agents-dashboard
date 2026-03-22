import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  disconnectGitHub,
  getConnectUrl,
  selectRepository,
} from '@/api/github';

export const useConnectGitHub = () => {
  const connect = async () => {
    const res = await getConnectUrl();
    if (res.ok && res.data) {
      window.location.href = res.data.url;
    }
  };
  return { connect };
};

export const useDisconnectGitHub = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await disconnectGitHub();
      if (!res.ok) {
        throw new Error(res.error ?? 'Failed to disconnect GitHub');
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['github', 'connection'],
      });
      void queryClient.invalidateQueries({ queryKey: ['github', 'pipeline'] });
    },
  });
};

export const useSelectRepository = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (fullName: string) => {
      const res = await selectRepository(fullName);
      if (!res.ok || res.data === null) {
        throw new Error(res.error ?? 'Failed to select repository');
      }
      return res.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['github', 'connection'],
      });
      void queryClient.invalidateQueries({
        queryKey: ['github', 'pipeline', 'specs'],
      });
      void queryClient.invalidateQueries({ queryKey: ['spaces'] });
    },
  });
};
