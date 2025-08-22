"use client";

import { db } from "@/lib/firebase";
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  startAfter,
  where,
  DocumentData,
  QueryDocumentSnapshot,
} from "firebase/firestore";
import useSWRSubscription from "swr/subscription";

// 🔹 List of products with pagination
export function useProducts({
  pageLimit,
  lastSnapDoc,
}: {
  pageLimit?: number;
  lastSnapDoc?: QueryDocumentSnapshot<DocumentData>;
}) {
  const { data, error } = useSWRSubscription(
    ["products", pageLimit, lastSnapDoc?.id],
    ([path], { next }) => {
      const ref = collection(db, path);
      let q = query(ref, limit(pageLimit ?? 10));

      if (lastSnapDoc) {
        q = query(q, startAfter(lastSnapDoc));
      }

      const unsub = onSnapshot(
        q,
        (snapshot) =>
          next(null, {
            list: snapshot.docs.map((snap) => ({
              id: snap.id, // ✅ keep ID
              ...snap.data(),
            })),
            lastSnapDoc: snapshot.docs[snapshot.docs.length - 1] ?? null,
          }),
        (err) => next(err, null)
      );
      return () => unsub();
    }
  );

  return {
    data: data?.list ?? [],
    lastSnapDoc: data?.lastSnapDoc ?? null,
    error: error?.message ?? null,
    isLoading: data === undefined,
  };
}

// 🔹 Single product by ID
export function useProduct({ productId }: { productId: string }) {
  const { data, error } = useSWRSubscription(
    ["products", productId],
    ([path, productId], { next }) => {
      const ref = doc(db, `${path}/${productId}`);

      const unsub = onSnapshot(
        ref,
        (snapshot) =>
          next(
            null,
            snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null
          ),
        (err) => next(err, null)
      );
      return () => unsub();
    }
  );

  return {
    data,
    error: error?.message ?? null,
    isLoading: data === undefined,
  };
}

// 🔹 Products by a list of IDs
export function useProductsByIds({ idsList }: { idsList: string[] }) {
  const { data, error } = useSWRSubscription(
    ["productsByIds", idsList],
    ([, idsList], { next }) => {
      if (!idsList || idsList.length === 0) {
        next(null, []);
        return () => {};
      }

      const ref = collection(db, "products");
      const q = query(ref, where("id", "in", idsList));

      const unsub = onSnapshot(
        q,
        (snapshot) =>
          next(
            null,
            snapshot.docs.map((snap) => ({
              id: snap.id, // ✅ keep ID
              ...snap.data(),
            }))
          ),
        (err) => next(err, null)
      );
      return () => unsub();
    }
  );

  return {
    data: data ?? [],
    error: error?.message ?? null,
    isLoading: data === undefined,
  };
}
