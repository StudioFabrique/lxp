/**
 * Hook personnalisé pour gérer la pagination des médias (images, vidéos, audios et ressources)
 * Utilise useReducer pour gérer l'état de la pagination de manière efficace
 * Permet de gérer le chargement, le tri et le filtrage des médias par type
 */

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { mediathequeApi } from "../api/mediatheque.api";
import toast from "react-hot-toast";
import {
  getStoredItemsPerPage,
  storeItemsPerPage,
} from "../../../components/table/pagination-storage";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";

/**
 * Interface définissant la structure de l'état de pagination
 * @template T Type générique représentant le type des éléments de la liste
 */
type PaginationState<T> = {
  page: number;
  perPage: number;
  totalPages: number;
  list: T[];
  type: "image" | "video" | "audio" | "resource";
  sort: "createdAt" | "size" | "used" | "name";
  search: string;
};

/**
 * État initial de la pagination avec les valeurs par défaut
 */
const initialState = {
  page: 1,
  perPage: 6,
  totalPages: 0,
  list: [],
  type: "image",
  sort: "createdAt",
  search: "",
};

/**
 * Types d'actions possibles pour le reducer
 */
type PaginationAction<T> =
  | { type: "SET_PAGE"; payload: number }
  | { type: "SET_LIMIT"; payload: number }
  | { type: "SET_TOTAL_PAGES"; payload: number }
  | { type: "SET_LIST"; payload: { list: T[]; totalPages: number } }
  | { type: "SET_TYPE"; payload: "image" | "video" | "audio" | "resource" }
  | { type: "SET_SORT"; payload: "createdAt" | "size" | "used" | "name" }
  | { type: "SET_SEARCH"; payload: string };

/**
 * Reducer qui gère les différentes actions de pagination
 */
const paginationReducer = <T>(
  state: PaginationState<T>,
  action: PaginationAction<T>
): PaginationState<T> => {
  switch (action.type) {
    case "SET_PAGE":
      return { ...state, page: action.payload };
    case "SET_LIMIT":
      return { ...state, page: 1, perPage: action.payload };
    case "SET_TOTAL_PAGES":
      return { ...state, totalPages: action.payload };
    case "SET_LIST":
      return {
        ...state,
        list: action.payload.list,
        totalPages: action.payload.totalPages,
      };
    case "SET_TYPE":
      return { ...state, page: 1, type: action.payload };
    case "SET_SORT":
      return { ...state, page: 1, sort: action.payload };
    case "SET_SEARCH":
      return { ...state, page: 1, search: action.payload };
    default:
      return state;
  }
};

/**
 * Hook principal qui gère la pagination des médias
 */
const usePaginatedMediatheque = <T>(paginationStorageLocation?: string) => {
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadedRequest, setLoadedRequest] = useState<string | null>(null);
  const requestId = useRef(0);
  const [total, setTotal] = useState(0);
  const [state, dispatch] = useReducer(
    paginationReducer,
    initialState as PaginationState<T>,
    (state) => ({
      ...state,
      perPage: getStoredItemsPerPage(
        paginationStorageLocation,
        state.perPage,
      ),
    }),
  );
  const currentRequest = JSON.stringify([state.page, state.perPage, state.type, state.sort, state.search]);

  const setPage = useCallback((page: number) => {
    dispatch({ type: "SET_PAGE", payload: page });
  }, []);

  const setLimit = useCallback(
    (limit: number) => {
      storeItemsPerPage(paginationStorageLocation, limit);
      dispatch({ type: "SET_LIMIT", payload: limit });
    },
    [paginationStorageLocation],
  );

  const setTotalPages = useCallback((totalPages: number) => {
    dispatch({ type: "SET_TOTAL_PAGES", payload: totalPages });
  }, []);

  const setList = useCallback((list: T[], totalPages: number) => {
    dispatch({
      type: "SET_LIST",
      payload: { list, totalPages },
    });
  }, []);

  const setType = useCallback(
    (type: "image" | "video" | "audio" | "resource") => {
      dispatch({ type: "SET_TYPE", payload: type });
    },
    []
  );

  const setSort = useCallback(
    (sort: "createdAt" | "size" | "used" | "name") => {
      dispatch({ type: "SET_SORT", payload: sort });
    },
    []
  );

  const setSearch = useCallback((search: string) => {
    dispatch({ type: "SET_SEARCH", payload: search });
  }, []);

  const getPaginatedList = useCallback(() => {
    const activeRequestId = ++requestId.current;
    const applyData = (data: {
      medias: T[];
      total: number;
      totalPages: number;
    }) => {
      if (activeRequestId !== requestId.current) return;
      setList(data.medias, data.totalPages);
      setTotal(data.total);
    };
    setIsLoading(true);
    setError("");
    mediathequeApi.queries
      .getPaginated<T>({
        page: state.page,
        limit: state.perPage,
        type: state.type,
        sort: state.sort,
        search: state.search || undefined,
      })
      .then(applyData)
      .catch((err) => {
        if (activeRequestId !== requestId.current) return;
        const errorMessage =
          getApiErrorMessage(err, "Erreur inconnue");
        setError(errorMessage);
      })
      .finally(() => {
        if (activeRequestId !== requestId.current) return;
        setLoadedRequest(currentRequest);
        setIsLoading(false);
      });
  }, [
    currentRequest,
    setList,
    state.page,
    state.perPage,
    state.search,
    state.sort,
    state.type,
  ]);

  useEffect(() => {
    getPaginatedList();
  }, [getPaginatedList]);

  useEffect(() => {
    if (error.length > 0) {
      toast.error(error);
    }
  }, [error]);

  return {
    isLoading: isLoading || loadedRequest !== currentRequest,
    error,
    list: state.list,
    page: state.page,
    perPage: state.perPage,
    setLimit,
    setList,
    setPage,
    setTotalPages,
    setType,
    setSort,
    setSearch,
    search: state.search,
    total,
    refetch: getPaginatedList,
    totalPages: state.totalPages,
    type: state.type,
  };
};

export default usePaginatedMediatheque;
