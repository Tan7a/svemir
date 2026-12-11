"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { ItemWithChannels } from "@/lib/types";
import { supabase } from "@/lib/supabase-client";
import { FACET_DIMENSIONS, FACET_DIMENSION_BY_KEY } from "@/lib/constants";
import BlockActions from "./BlockActions";
import BlockConnections from "./BlockConnections";
import { renameBlock, updateBlockDescription } from "@/app/admin/actions";

type Props = {
  block: ItemWithChannels;
  inModal?: boolean;
};

const DIMENSION_ORDER = FACET_DIMENSIONS.map((d) => d.key);

type FacetValue = {
  value: string;
  slug: string;
  count: number;
  /** How THIS paper relates to the theme (per-link, RLS-gated). */
  note: string | null;
  /** What the theme means in general (per-facet). */
  definition: string | null;
};
type FacetGroup = { dimension: string; values: FacetValue[] };

function relativeTime(iso: string): string {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const min = Math.floor(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} minute${min === 1 ? "" : "s"} ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} hour${hr === 1 ? "" : "s"} ago`;
  const day = Math.floor(hr / 24);
  if (day < 30) return `${day} day${day === 1 ? "" : "s"} ago`;
  const mo = Math.floor(day / 30);
  if (mo < 12) return `${mo} month${mo === 1 ? "" : "s"} ago`;
  return `${Math.floor(mo / 12)} year${mo < 24 ? "" : "s"} ago`;
}

/**
 * Detail view for a paper (kind === "paper"). Unlike the generic BlockDetail it
 * leads with the title + authors + metadata, then the abstract and (owner-only)
 * full text - no image. An explicit Edit→Save mode toggles the title and
 * abstract into inputs; Save persists both and exits, surfacing any error (e.g.
 * "Not authorized" when signed out) instead of silently dropping the change.
 */
export default function PaperDetail({ block, inModal = false }: Props) {
  const router = useRouter();
  const authors = block.paper_authors ?? [];

  const [editing, setEditing] = useState(false);
  const [titleDraft, setTitleDraft] = useState(block.title);
  const [abstractDraft, setAbstractDraft] = useState(block.description ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [facetGroups, setFacetGroups] = useState<FacetGroup[]>([]);

  // Owner-only full text, lazy-loaded from the gated route
  // `/api/papers/[id]/content` (403 to the public). Clicking "Read full text"
  // fetches it and opens the SAME full-screen composer that text blocks use
  // (via the svemir:edit-paper-fulltext event → FloatingAdd), where it can be
  // read and edited; saving there writes back through the gated PUT.
  type FullTextState =
    | { status: "idle" }
    | { status: "loading" }
    | { status: "denied" }
    | { status: "error"; message: string };
  const [fullText, setFullText] = useState<FullTextState>({ status: "idle" });

  async function openFullText() {
    setFullText({ status: "loading" });
    try {
      const res = await fetch(`/api/papers/${block.id}/content`);
      if (res.status === 403) return setFullText({ status: "denied" });
      const data = await res.json();
      if (!res.ok) {
        return setFullText({
          status: "error",
          message: data.error ?? "Could not load.",
        });
      }
      window.dispatchEvent(
        new CustomEvent("svemir:edit-paper-fulltext", {
          detail: { id: block.id, title: block.title, text: data.text },
        })
      );
      setFullText({ status: "idle" });
    } catch (e) {
      setFullText({
        status: "error",
        message: e instanceof Error ? e.message : "Could not load.",
      });
    }
  }

  // Theme links are readable only for public papers (block_is_public RLS,
  // migration 0012), so the anon client is the right one: it returns this
  // paper's links + per-link notes when the paper is visible, nothing when not.
  // Never swap in the service-role client here. Grouped by dimension in
  // canonical order.
  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    type FacetRow = {
      dimension: string;
      value: string;
      slug: string;
      paper_count: number;
      definition: string | null;
    };
    supabase
      .from("paper_facet_links")
      .select("note, paper_facets(dimension, value, slug, paper_count, definition)")
      .eq("paper_id", block.id)
      .then(({ data }) => {
        if (cancelled || !data) return;
        const rows = data
          .map((r) => {
            const row = r as { note: string | null; paper_facets: unknown };
            const pf = row.paper_facets;
            const facet = (Array.isArray(pf) ? pf[0] : pf) as FacetRow | null;
            return facet ? { ...facet, note: row.note } : null;
          })
          .filter((r): r is FacetRow & { note: string | null } => r !== null);
        const groups = DIMENSION_ORDER.map((dimension) => ({
          dimension,
          values: rows
            .filter((r) => r.dimension === dimension)
            .sort((a, b) => a.value.localeCompare(b.value))
            .map((r) => ({
              value: r.value,
              slug: r.slug,
              count: r.paper_count,
              note: r.note?.trim() || null,
              definition: r.definition?.trim() || null,
            })),
        })).filter((g) => g.values.length > 0);
        setFacetGroups(groups);
      });
    return () => {
      cancelled = true;
    };
  }, [block.id]);

  function startEdit() {
    setTitleDraft(block.title);
    setAbstractDraft(block.description ?? "");
    setError(null);
    setEditing(true);
  }

  function cancel() {
    setEditing(false);
    setError(null);
  }

  async function save() {
    if (busy) return;
    setBusy(true);
    setError(null);
    const ops: Promise<{ success: true } | { success: false; error: string }>[] = [];
    const nextTitle = titleDraft.trim();
    if (nextTitle && nextTitle !== block.title) {
      ops.push(renameBlock(block.id, nextTitle));
    }
    if (abstractDraft.trim() !== (block.description ?? "").trim()) {
      ops.push(updateBlockDescription(block.id, abstractDraft));
    }
    const results = await Promise.all(ops);
    setBusy(false);
    const failed = results.find((r) => !r.success) as
      | { success: false; error: string }
      | undefined;
    if (failed) {
      setError(failed.error);
      return;
    }
    setEditing(false);
    router.refresh();
  }

  const btn =
    "hover:hover-frame rounded-xl border px-3 py-1.5 text-xs transition-colors disabled:opacity-50";
  const editControls = editing ? (
    <>
      <button
        type="button"
        onClick={save}
        disabled={busy}
        className={`${btn} hover:outline-offset-2 border-neutral-200 bg-neutral-100 text-neutral-900 hover:bg-neutral-50`}
      >
        {busy ? "Saving…" : "Save"}
      </button>
      <button
        type="button"
        onClick={cancel}
        disabled={busy}
        className={`${btn} border-neutral-700 text-neutral-200 hover:bg-neutral-900`}
      >
        Cancel
      </button>
    </>
  ) : (
    <button
      type="button"
      onClick={startEdit}
      className={`${btn} border-neutral-700 text-neutral-200 hover:bg-neutral-900`}
    >
      Edit
    </button>
  );

  // "Read full text" sits in the action row next to Edit, white on black text.
  // Hidden while editing to keep that row focused on Save/Cancel.
  const fullTextButton = !editing ? (
    <button
      type="button"
      onClick={openFullText}
      disabled={fullText.status === "loading"}
      className={`${btn} hover:outline-offset-2 border-neutral-200 bg-neutral-100 text-neutral-900 hover:bg-neutral-50`}
    >
      {fullText.status === "loading" ? "Loading…" : "Read full text"}
    </button>
  ) : null;

  return (
    <div
      className={
        inModal
          ? "relative grid grid-cols-1 gap-8 px-8 py-8 md:grid-cols-[minmax(0,1fr)_24rem] md:gap-x-[76px]"
          : "relative grid h-full grid-cols-1 gap-8 px-8 py-8 md:grid-cols-[minmax(0,1fr)_24rem] md:gap-x-[76px]"
      }
    >
      {/* Left column - title/authors/meta, action row, abstract, themes. Two
          columns on md+ (content left, connections right); stacks on mobile.
          min-w-0 (with the minmax(0,1fr) track) lets it shrink so long
          content never pushes the right column out of the popup. */}
      <div className="flex min-w-0 flex-col gap-5">
      {/* Header - title, authors, metadata (on top) */}
      <header className="flex flex-col gap-3">
        {editing ? (
          <input
            type="text"
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            disabled={busy}
            className="w-full rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-2 text-2xl font-light leading-tight text-neutral-100 outline-none focus:ring-1 focus:ring-neutral-500"
          />
        ) : (
          <h1 className="text-2xl font-light leading-tight text-neutral-100">
            {block.title || "Untitled"}
          </h1>
        )}

        {authors.length > 0 ? (
          <p className="text-sm text-neutral-400">{authors.join(", ")}</p>
        ) : (
          <p className="text-sm text-neutral-600">Authors unknown</p>
        )}

        <dl className="space-y-1.5 text-xs">
          <div className="flex justify-between gap-4">
            <dt className="text-neutral-500">Added</dt>
            <dd className="text-neutral-300">{relativeTime(block.created_at)}</dd>
          </div>
          {block.paper_year && (
            <div className="flex justify-between gap-4">
              <dt className="text-neutral-500">Year</dt>
              <dd className="text-neutral-300">{block.paper_year}</dd>
            </div>
          )}
          {(block.source_name || block.url) && (
            <div className="flex justify-between gap-4">
              <dt className="text-neutral-500">Source</dt>
              <dd className="truncate text-right text-neutral-200">
                {block.url ? (
                  <a
                    href={block.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline"
                  >
                    {block.source_name || new URL(block.url).hostname}
                  </a>
                ) : (
                  block.source_name
                )}
              </dd>
            </div>
          )}
        </dl>
      </header>

      {/* Action row - Connect | Actions | Edit/Save (Edit sits next to Actions) */}
      <BlockActions
        blockId={block.id}
        url={block.url}
        imageUrl={block.image_url}
        inModal={inModal}
        extra={
          <>
            {editControls}
            {fullTextButton}
          </>
        }
      />
      {error && <p className="text-xs text-red-400">{error}</p>}

      {/* Abstract */}
      <section className="flex flex-col gap-2">
        <h2 className="text-xs font-medium uppercase tracking-wide text-neutral-500">
          Abstract
        </h2>
        {editing ? (
          <textarea
            value={abstractDraft}
            onChange={(e) => setAbstractDraft(e.target.value)}
            disabled={busy}
            rows={8}
            className="w-full rounded-xl border border-neutral-700 bg-neutral-950 p-3 text-[15px] leading-relaxed text-neutral-200 outline-none focus:ring-1 focus:ring-neutral-500"
          />
        ) : block.description ? (
          <p
            className={`whitespace-pre-wrap text-[15px] leading-relaxed text-neutral-200 ${
              inModal ? "" : "max-w-prose"
            }`}
          >
            {block.description}
          </p>
        ) : (
          <p className="text-sm text-neutral-600">No abstract.</p>
        )}
      </section>

      {/* Themes - the 5-dimension tags, each with this paper's note (how it
          relates) and the theme's general definition behind a disclosure. */}
      {facetGroups.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-xs font-medium uppercase tracking-wide text-neutral-500">
            Themes
          </h2>
          {facetGroups.map((g) => {
            const dim = FACET_DIMENSION_BY_KEY[g.dimension];
            return (
              <div key={g.dimension} className="flex flex-col gap-2">
                <span className="text-[10px] uppercase tracking-wide text-neutral-500">
                  {dim?.label ?? g.dimension}
                </span>
                <ul className="flex flex-col gap-3">
                  {g.values.map((v) => (
                    <li key={v.slug} className="flex flex-col items-start gap-1.5">
                      <Link
                        href={`/facet/${v.slug}`}
                        title="See all papers with this theme"
                        className="hover:hover-frame rounded-full border border-neutral-700 px-2.5 py-1 text-xs text-neutral-200 transition-colors hover:bg-neutral-900 hover:text-neutral-100"
                      >
                        {v.value}
                        {v.count > 1 && (
                          <span className="ml-1 text-neutral-500">·{v.count}</span>
                        )}
                      </Link>
                      {v.note && (
                        <p
                          className={`pl-1 text-sm leading-relaxed text-neutral-300 ${
                            inModal ? "" : "max-w-prose"
                          }`}
                        >
                          {v.note}
                        </p>
                      )}
                      {v.definition && (
                        <details className="group pl-1 text-xs">
                          <summary className="cursor-pointer list-none text-neutral-500 hover:text-neutral-200 [&::-webkit-details-marker]:hidden">
                            <span className="inline-block w-3 transition-transform group-open:rotate-90">
                              ›
                            </span>
                            What this theme means
                          </summary>
                          <p
                            className={`mt-1.5 pl-3 leading-relaxed text-neutral-400 ${
                              inModal ? "" : "max-w-prose"
                            }`}
                          >
                            {v.definition}
                          </p>
                        </details>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </section>
      )}

      {/* Owner-only full text is opened from the "Read full text" button in the
          action row (into the composer); only the gate messages surface here. */}
      {fullText.status === "denied" && (
        <p className="text-xs text-neutral-500">
          The full text is available to the owner only. Sign in to read it.
        </p>
      )}
      {fullText.status === "error" && (
        <p className="text-xs text-red-400">{fullText.message}</p>
      )}
      </div>

      {/* Right column - channels + block connections. */}
      <aside className="flex flex-col gap-4 text-sm text-neutral-300">
      {/* Connections */}
      <div className="mt-2 border-b border-neutral-800">
        <span className="inline-block border-b-2 border-neutral-200 px-0 py-1.5 text-xs text-neutral-100">
          Connections{" "}
          <span className="ml-1 text-neutral-500">
            {block.channels.length + block.connected_blocks.length}
          </span>
        </span>
      </div>

      <div className="text-xs">
        <div className="mb-2 text-neutral-500">Channels</div>
        {block.channels.length === 0 ? (
          <p className="text-neutral-600">No channels yet.</p>
        ) : (
          <ul className="space-y-1.5">
            {block.channels.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/channel/${c.slug}`}
                  className="text-neutral-200 hover:underline"
                >
                  {c.title}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <BlockConnections
        blockId={block.id}
        initial={block.connected_blocks.map((b) => ({
          id: b.id,
          title: b.title,
          image_url: b.image_url,
          kind: b.kind,
          description: b.description,
        }))}
      />

      {!inModal && (
        <div className="mt-auto pt-6">
          <Link href="/" className="text-xs text-neutral-500 hover:text-neutral-200">
            ← back to svemir
          </Link>
        </div>
      )}
      </aside>
    </div>
  );
}
