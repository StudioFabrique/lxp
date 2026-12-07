import { useContext, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AuthContext } from "../../../store/AuthProvider";
import { feedbacksApi } from "../api/feedbacks.api";

/** Feedbacks à traiter, rafraîchis à chaque nouveau retour ou traitement. */
export function usePendingFeedbacks() {
  const { socket } = useContext(AuthContext);
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["feedbacks", "pending"],
    queryFn: feedbacksApi.queries.getPendingFeedbacks,
  });

  useEffect(() => {
    if (!socket) return;
    const refresh = () => {
      void queryClient.invalidateQueries({ queryKey: ["feedbacks"] });
    };
    socket.on("new-feedback-received", refresh);
    socket.on("response-feedback-reviewed", refresh);
    return () => {
      socket.off("new-feedback-received", refresh);
      socket.off("response-feedback-reviewed", refresh);
    };
  }, [socket, queryClient]);

  return query;
}
