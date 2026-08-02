import { describe, it, expect, beforeEach, vi } from "vitest";
import type { KanbanCard } from "@/lib/kanban";

// CS-76: saveKanbanBoard persists only the local layer (backlog/blocked/
// in-progress) to Postgres and never rewrites the git `done` archive. These
// tests pin that routing without touching a real database.

vi.mock("@/app/studio/auth", () => ({ requireAdmin: vi.fn().mockResolvedValue(undefined) }));

const { deleteManyMock, upsertMock, txMock, ghBoardMock, ghPRsMock } = vi.hoisted(() => ({
  deleteManyMock: vi.fn((args: unknown) => ({ kind: "delete", args })),
  upsertMock: vi.fn((args: unknown) => ({ kind: "upsert", args })),
  txMock: vi.fn().mockResolvedValue(undefined),
  // Phase C re-reads the authoritative git state on every save. Mock it so the
  // suite never touches the network and each test controls what git owns.
  ghBoardMock: vi.fn(),
  ghPRsMock: vi.fn(),
}));

vi.mock("@/lib/roadmap-github", () => ({
  fetchGitHubBoard: ghBoardMock,
  fetchOpenPRs: ghPRsMock,
}));

vi.mock("@/lib/db", () => ({
  db: {
    roadmapCard: { deleteMany: deleteManyMock, upsert: upsertMock, findMany: vi.fn() },
    $transaction: txMock,
  },
}));

import { saveKanbanBoard } from "@/app/studio/board";
import type { KanbanBoard } from "@/lib/kanban";

function card(over: Partial<KanbanCard>): KanbanCard {
  return {
    id: over.csNumber ?? "x", columnId: "backlog", csNumber: "CS-1", title: "t",
    description: "", labels: [], version: "", commitHash: "", completedAt: null,
    order: 0, startedAt: null, dueAt: null, checklist: [], comments: [], prNumber: null, ...over,
  };
}

function board(cards: KanbanCard[]): KanbanBoard {
  return { version: 2, lastUpdated: "x", columns: [], cards };
}

beforeEach(() => {
  deleteManyMock.mockClear();
  upsertMock.mockClear();
  txMock.mockClear();
  // default: git owns nothing, so the ownership gate lets everything through
  ghBoardMock.mockResolvedValue(board([]));
  ghPRsMock.mockResolvedValue([]);
});

describe("saveKanbanBoard — local-layer persistence (CS-76)", () => {
  it("upserts only local-column cards, ignoring git-owned (done) ones", async () => {
    await saveKanbanBoard(board([
      card({ csNumber: "CS-1", columnId: "backlog" }),
      card({ csNumber: "CS-2", columnId: "in-progress" }),
      card({ csNumber: "CS-3", columnId: "done" }),      // git-owned → skip
    ]));

    const upserted = upsertMock.mock.calls.map((c) => (c[0] as { where: { csNumber: string } }).where.csNumber);
    expect(upserted.sort()).toEqual(["CS-1", "CS-2"]);
    expect(upserted).not.toContain("CS-3");
  });

  it("deletes local rows whose CS is no longer present (moved out / removed)", async () => {
    await saveKanbanBoard(board([card({ csNumber: "CS-1", columnId: "backlog" })]));

    expect(deleteManyMock).toHaveBeenCalledTimes(1);
    const where = (deleteManyMock.mock.calls[0][0] as { where: { csNumber: { notIn: string[] } } }).where;
    expect(where.csNumber.notIn).toEqual(["CS-1"]); // keep the surviving local card, delete the rest
  });

  it("skips cards with a blank CS number (no identity to upsert on)", async () => {
    await saveKanbanBoard(board([
      card({ csNumber: "", columnId: "backlog" }),
      card({ csNumber: "CS-9", columnId: "blocked" }),
    ]));

    const upserted = upsertMock.mock.calls.map((c) => (c[0] as { where: { csNumber: string } }).where.csNumber);
    expect(upserted).toEqual(["CS-9"]);
  });
});

describe("saveKanbanBoard — server-side ownership enforcement (CS-76 phase C)", () => {
  it("refuses a write that claims a merged CS as a local card", async () => {
    // git says CS-73 is done; a stale tab submits it as backlog
    ghBoardMock.mockResolvedValue(board([card({ csNumber: "CS-73", columnId: "done" })]));

    await expect(
      saveKanbanBoard(board([card({ csNumber: "CS-73", columnId: "backlog" })]))
    ).rejects.toThrow(/CS-73/);
    // nothing was persisted — the whole save is refused, not partially applied
    expect(txMock).not.toHaveBeenCalled();
  });

  it("refuses a write that claims a CS sitting in an open PR", async () => {
    ghPRsMock.mockResolvedValue([{ csNumber: "CS-76", prNumber: 38, title: "..." }]);

    await expect(
      saveKanbanBoard(board([card({ csNumber: "CS-76", columnId: "in-progress" })]))
    ).rejects.toThrow(/CS-76/);
    expect(txMock).not.toHaveBeenCalled();
  });

  it("still persists when the board only carries git-owned cards in their own columns", async () => {
    // the client posts the whole assembled board every time — done/review cards
    // riding along are not writes and must not trip the gate
    ghBoardMock.mockResolvedValue(board([card({ csNumber: "CS-73", columnId: "done" })]));
    ghPRsMock.mockResolvedValue([{ csNumber: "CS-76", prNumber: 38, title: "..." }]);

    await saveKanbanBoard(board([
      card({ csNumber: "CS-73", columnId: "done" }),
      card({ csNumber: "CS-76", columnId: "review" }),
      card({ csNumber: "CS-90", columnId: "backlog" }),
    ]));

    const upserted = upsertMock.mock.calls.map((c) => (c[0] as { where: { csNumber: string } }).where.csNumber);
    expect(upserted).toEqual(["CS-90"]);
  });

  it("falls back to the git file when GitHub is unreachable (gate still enforced)", async () => {
    ghBoardMock.mockResolvedValue(null); // GitHub down → readGitBoard() fallback
    ghPRsMock.mockResolvedValue(null);

    // the real docs/cs-board.json is read; CS-90 is not a merged card there,
    // so a genuine local write still goes through rather than failing closed
    await saveKanbanBoard(board([card({ csNumber: "CS-90", columnId: "backlog" })]));
    expect(txMock).toHaveBeenCalled();
  });
});
