import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getProfile, saveProfile } from "../services/privacy";
import type { Person } from "../services/types";

const keyOf = (me: Person) => ["profile", me.id];

export const useProfileQuery = (me: Person) =>
  useQuery({ queryKey: keyOf(me), queryFn: getProfile });

export function useSaveProfile(me: Person) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveProfile,
    onSuccess: (profile) => {
      queryClient.setQueryData(keyOf(me), profile);
      // O nome aparece no menu, e o contato de emergência, em cada viagem
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ["me"] }),
        queryClient.invalidateQueries({ queryKey: ["bookings"] }),
      ]);
    },
  });
}
