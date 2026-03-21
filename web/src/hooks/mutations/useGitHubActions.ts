import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  disconnectGitHub,
  getConnectUrl,
  selectRepository,
} from '@/api/github';

export const useConnectGitHub = () => {
  const connect = async () => {
    const { url } = await getConnectUrl();
    window.location.href = url;
  };
  return { connect };
};

export const useDisconnectGitHub = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: disconnectGitHub,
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
    mutationFn: (fullName: string) => selectRepository(fullName),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['github', 'connection'],
      });
      void queryClient.invalidateQueries({
        queryKey: ['github', 'pipeline', 'specs'],
      });
    },
  });
};
